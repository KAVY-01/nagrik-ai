import { randomUUID } from "node:crypto";
import { sql, storage } from "./db";
import { checkFix, type FixCheck } from "./fixcheck";
import { decryptPhone, hashToken, sameHash } from "./secure";
import { sendMetaButtons, sendMetaText } from "./meta";
import type { MediaPart } from "./triage";
import { blurForPublic } from "./privacy";
import { uploadBlurred } from "./blurstore";
import { photoHash, REUSE_MAX_BITS } from "./phash";
import { escalationMessage, shareShortUrl, waShare } from "./handoff";

export type OfficerComplaint = {
  id: string; public_id: string; category: string; summary_en: string; summary_hi: string; severity: string;
  ward_no: number | null; ward_name: string | null; department: string | null; status: string;
  lat: number; lng: number; created_at: string; sla_due_at: string | null; upvotes: number;
  before_url: string | null; after_url: string | null; fix_check: FixCheck | null; reopen_count: number; is_test: boolean;
  authority: string | null; urgent: boolean;
};

const sign = async (path: string | null) => {
  if (!path) return null;
  const { data } = await storage().createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
};

export async function listForOfficer(opts: { department?: string; status?: string }) {
  const db = sql();
  const rows = await db`
    select c.id, c.public_id, c.category, c.summary_en, c.summary_hi, c.severity, c.ward_no, coalesce(w.ward_name, case when c.is_test then 'TEST · Hyderabad (not IMC)' end) as ward_name, c.is_test, c.department, c.status,
           c.lat, c.lng, c.created_at, c.sla_due_at, c.upvotes, c.fix_check, c.reopen_count,
           coalesce((select e.payload->>'authority' from events e where e.complaint_id = c.id and e.payload ? 'authority' order by e.created_at desc limit 1),
                    case when c.ward_no is not null then 'Indore Municipal Corporation (IMC)' end) as authority,
           coalesce((select (e.payload->>'urgent')::boolean from events e where e.complaint_id = c.id and e.payload ? 'urgent' order by e.created_at desc limit 1), false) as urgent,
           (select storage_path from media m where m.complaint_id = c.id and m.kind = 'before' order by created_at limit 1) as before_path,
           (select storage_path from media m where m.complaint_id = c.id and m.kind = 'after' order by created_at desc limit 1) as after_path
    from complaints c left join wards w on w.ward_no = c.ward_no
    where c.parent_id is null and c.lat is not null
      and ${opts.department && opts.department !== "all" ? db`c.department = ${opts.department}` : db`true`}
      and ${opts.status === "done" ? db`c.status in ('resolved_pending','closed')` : opts.status === "flagged" ? db`c.status = 'flagged'` : db`c.status in ('open','in_progress','needs_confirmation','flagged')`}
    order by (c.sla_due_at is null), c.sla_due_at asc, c.created_at desc
    limit 100`;
  return Promise.all(rows.map(async (r) => ({
    ...r, created_at: new Date(r.created_at).toISOString(), sla_due_at: r.sla_due_at ? new Date(r.sla_due_at).toISOString() : null,
    before_url: await sign(r.before_path), after_url: await sign(r.after_path), before_path: undefined, after_path: undefined,
  }))) as unknown as Promise<OfficerComplaint[]>;
}

async function download(path: string): Promise<MediaPart | null> {
  const { data } = await storage().download(path);
  if (!data) return null;
  return { mimeType: data.type || "image/jpeg", data: Buffer.from(await data.arrayBuffer()).toString("base64") };
}

type Device = { lat: number; lng: number; accuracy?: number } | null;
type BrowserExif = { lat: number | null; lng: number | null; takenAt: Date | null; aiMeta?: string | null } | null;

/** Officer (or whoever got the fix link) submits an "after" photo. Passes → resolved_pending + ask the citizen; fails → flagged. */
export async function submitFix(publicId: string, after: MediaPart, device: Device, browserExif: BrowserExif = null) {
  const db = sql();
  const [c] = await db`select id, public_id, category, summary_en, lat, lng, created_at, status, channel, phone_enc
                       from complaints where public_id = ${publicId} and parent_id is null`;
  if (!c) throw new Error("Complaint not found");
  if (c.status === "closed") throw new Error("Already closed by the citizen");
  const { check, path } = await checkAndStore(c as unknown as FixRow, after, device, browserExif);

  const status = check.ok ? "resolved_pending" : "flagged";
  await db`update complaints set status = ${status}, fix_check = ${db.json(check as unknown as Parameters<typeof db.json>[0])},
             resolved_at = ${check.ok ? db`now()` : null}, updated_at = now() where id = ${c.id}`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'fix_check', ${db.json(check as unknown as Parameters<typeof db.json>[0])})`;

  let notified: "whatsapp" | "web" | "none" = "none";
  if (check.ok && c.channel === "whatsapp" && c.phone_enc) {
    try {
      const to = decryptPhone(c.phone_enc).replace(/[^\d]/g, "");
      await sendMetaButtons(to,
        `🛠️ ${c.public_id}: the department says this is fixed and sent a photo that passed our check (same spot, taken after your complaint).\nIs it really fixed? / क्या यह सच में ठीक हो गया?`,
        [{ id: `fix_yes:${c.public_id}`, title: "✅ Yes, fixed" }, { id: `fix_no:${c.public_id}`, title: "❌ Not fixed" }]);
      notified = "whatsapp";
    } catch (e) { console.error("notify failed", e); }
  } else if (check.ok && c.channel === "web") notified = "web";

  return { status, check, notified, afterUrl: await sign(path) };
}

/**
 * The citizen sends their own "after" photo. They are the one who complained, so the bar is:
 * AI sees the problem gone, not a different spot, taken after the complaint, not a reused photo.
 * Phone GPS must match if the photo has it (WhatsApp strips it, so "no location" doesn't fail).
 * Passes → closed. Fails → stays open, with the reasons.
 */
export async function citizenFixPhoto(publicId: string, proof: { token?: string; phoneHash?: string }, after: MediaPart, device: Device, browserExif: BrowserExif = null) {
  const db = sql();
  const [c] = await db`select id, public_id, category, summary_en, lat, lng, created_at, status, channel, phone_enc, citizen_token_hash, phone_hash
                       from complaints where public_id = ${publicId} and parent_id is null`;
  if (!c) return { ok: false as const, error: "not_found" };
  const allowed = (proof.token && c.citizen_token_hash && sameHash(hashToken(proof.token), c.citizen_token_hash))
    || (proof.phoneHash && c.phone_hash && sameHash(proof.phoneHash, c.phone_hash));
  if (!allowed) return { ok: false as const, error: "forbidden" };
  if (c.status === "closed") return { ok: false as const, error: "already_closed" };
  if (c.lat == null) return { ok: false as const, error: "no_location" };
  const { check } = await checkAndStore(c as unknown as FixRow, after, device, browserExif);
  const placeFine = check.place.ok || check.place.source === "none";
  const fixed = check.ai.fixed && check.ai.samePlace !== false && check.time.ok && (check.reuse?.ok ?? true) && placeFine;
  const reasons = fixed ? [] : check.reasons.filter((r) => placeFine ? !/m from the complaint|No location/i.test(r) : true);
  if (fixed) await db`update complaints set status = 'closed', closed_at = now(), updated_at = now() where id = ${c.id}`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'citizen_fix_photo', ${db.json({ fixed, check } as unknown as Parameters<typeof db.json>[0])})`;
  return { ok: true as const, fixed, reasons: reasons.length ? reasons : fixed ? [] : ["The AI couldn't see that the problem is gone."], aiReason: check.ai.reason, status: fixed ? "closed" : c.status as string };
}

type FixRow = { id: string; public_id: string; category: string; summary_en: string; lat: number; lng: number; created_at: Date | string };

/** Runs the fix check (place, time, AI before/after, reuse) and stores the after photo. */
async function checkAndStore(c: FixRow, after: MediaPart, device: Device, browserExif: BrowserExif) {
  const db = sql();
  const [b] = await db`select storage_path from media where complaint_id = ${c.id} and kind = 'before' order by created_at limit 1`;
  const before = b ? await download(b.storage_path) : null;

  const blurredP = blurForPublic(after).catch(() => null); // in parallel with the check
  const phash = await photoHash(after);
  const check = await checkFix({
    complaint: { lat: c.lat, lng: c.lng, createdAt: new Date(c.created_at), category: c.category, summary: c.summary_en },
    before, after, device, browserExif,
  });

  // 4. REUSE: has this exact photo been uploaded before (as any complaint's before or after photo)?
  if (phash !== null) {
    const [m] = await db`
      select c2.public_id, m.kind, bit_count((m.phash # ${phash.toString()}::bigint)::bit(64))::int as bits
      from media m join complaints c2 on c2.id = m.complaint_id
      where m.phash is not null and bit_count((m.phash # ${phash.toString()}::bigint)::bit(64)) <= ${REUSE_MAX_BITS}
      order by (c2.id = ${c.id}) desc, bits limit 1`;
    check.reuse = { ok: !m, matchId: m?.public_id ?? null, matchKind: m?.kind ?? null, bitsDifferent: m?.bits ?? null };
    if (m) {
      check.ok = false;
      check.reasons.push(m.public_id === c.public_id && m.kind === "before"
        ? "This is the citizen's own photo, not a new one."
        : `This photo was already used for ${m.public_id} (${m.kind === "after" ? "as a fix photo" : "as a complaint photo"}). A new photo is needed.`);
    }
  }

  const ext = after.mimeType.includes("png") ? "png" : after.mimeType.includes("webp") ? "webp" : "jpg";
  const path = `${c.id}/after-${randomUUID()}.${ext}`;
  const { error } = await storage().upload(path, Buffer.from(after.data, "base64"), { contentType: after.mimeType });
  if (error) throw new Error(`storage upload failed: ${error.message}`);
  const blurredPath = await uploadBlurred(c.id, await blurredP);
  await db`insert into media (complaint_id, kind, storage_path, blurred_path, phash, mime, exif_lat, exif_lng, exif_time)
           values (${c.id}, 'after', ${path}, ${blurredPath}, ${phash?.toString() ?? null}, ${after.mimeType}, ${device?.lat ?? null}, ${device?.lng ?? null}, ${check.time.takenAt})`;

  return { check, path };
}

/** Citizen's final say. Proof is either the web token or the WhatsApp phone that filed it. */
export async function citizenConfirm(publicId: string, fixed: boolean, proof: { token?: string; phoneHash?: string }) {
  const db = sql();
  const [c] = await db`select id, status, citizen_token_hash, phone_hash from complaints where public_id = ${publicId}`;
  if (!c) return { ok: false as const, error: "not_found" };
  const allowed = (proof.token && c.citizen_token_hash && sameHash(hashToken(proof.token), c.citizen_token_hash))
    || (proof.phoneHash && c.phone_hash && sameHash(proof.phoneHash, c.phone_hash));
  if (!allowed) return { ok: false as const, error: "forbidden" };
  if (c.status !== "resolved_pending") return { ok: false as const, error: "not_waiting", status: c.status };
  if (fixed) await db`update complaints set status = 'closed', closed_at = now(), updated_at = now() where id = ${c.id}`;
  else await db`update complaints set status = 'open', resolved_at = null, reopen_count = reopen_count + 1, updated_at = now() where id = ${c.id}`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'citizen_confirm', ${db.json({ fixed })})`;
  return { ok: true as const, status: fixed ? "closed" : "open" };
}

/** For the citizen's own view (web token): status + after photo + the check summary. */
export async function citizenStatus(publicId: string, token: string) {
  const db = sql();
  const [c] = await db`select id, public_id, status, citizen_token_hash, fix_check, summary_en, lat, lng, created_at, sla_due_at,
                              (sla_due_at is not null and sla_due_at < now() and status in ('open','in_progress','needs_confirmation','needs_review','flagged')) as overdue,
                              (select e.payload from events e where e.complaint_id = complaints.id and e.payload ? 'authority' order by e.created_at desc limit 1) as area
                       from complaints where public_id = ${publicId}`;
  if (!c || !c.citizen_token_hash || !sameHash(hashToken(token), c.citizen_token_hash)) return null;
  const [a] = await db`select blurred_path from media where complaint_id = ${c.id} and kind = 'after' order by created_at desc limit 1`;
  const area = (c.area ?? {}) as { authority?: string; escalation?: string; address?: string };
  const escalate = c.overdue ? {
    escalation: area.escalation ?? null,
    url: waShare(escalationMessage({ publicId: c.public_id, authority: area.authority ?? null, escalation: area.escalation ?? null, summary: c.summary_en,
      address: area.address ?? null, lat: c.lat, lng: c.lng, filedAt: c.created_at, due: c.sla_due_at })),
  } : null;
  // Blurred copy only: the officer's photo may show passers-by. No blurred copy → no photo.
  return { status: c.status as string, fixCheck: c.fix_check as FixCheck | null, afterUrl: c.status === "resolved_pending" || c.status === "closed" ? await sign(a?.blurred_path ?? null) : null,
    overdue: !!c.overdue, escalate };
}

export async function sendText(to: string, body: string) { return sendMetaText(to, body); }

/**
 * Daily: complaints past their target that were filed on WhatsApp get one reminder with the escalation step.
 * Meta only delivers free-form messages within 24 h of the citizen's last message, so older chats may not get it
 * (production needs an approved template). Each complaint is nudged once; attempts are logged either way.
 */
export async function nudgeOverdue(limit = 50) {
  const db = sql();
  const rows = await db`
    select c.id, c.public_id, c.summary_en, c.phone_enc,
           (select e.payload->>'escalation' from events e where e.complaint_id = c.id and e.payload ? 'authority' order by e.created_at desc limit 1) as escalation
    from complaints c
    where c.parent_id is null and not c.is_test and c.channel = 'whatsapp' and c.phone_enc is not null
      and c.sla_due_at < now() and c.status in ('open','in_progress','needs_confirmation','needs_review','flagged')
      and not exists (select 1 from events e where e.complaint_id = c.id and e.type = 'overdue_nudge')
    order by c.sla_due_at limit ${limit}`;
  let sent = 0, failed = 0;
  for (const c of rows) {
    let ok = true;
    try {
      await sendMetaText(decryptPhone(c.phone_enc).replace(/[^\d]/g, ""),
        `⏰ ${c.public_id} has passed its fix-by time and is still open: ${c.summary_en}\n` +
        (c.escalation ? `Next step: ${c.escalation}.\n` : "") +
        `Send it to them again from your WhatsApp: ${shareShortUrl(c.public_id)}\nAlready fixed? Send a photo of the spot with the word *fixed*.`);
      sent++;
    } catch (e) { ok = false; failed++; console.error("overdue nudge failed", c.public_id, e); }
    await db`insert into events (complaint_id, type, payload) values (${c.id}, 'overdue_nudge', ${db.json({ ok })})`;
  }
  return { checked: rows.length, sent, failed };
}

