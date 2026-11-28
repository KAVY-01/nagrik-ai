import { createHash, randomUUID } from "node:crypto";
import { triage, type MediaPart } from "./triage";
import { findPlace } from "./ward";
import { looksLikeEmergency, EMERGENCY_REPLY } from "./emergency";
import { sql, storage } from "./db";
import { encryptPhone, hashToken, newToken } from "./secure";
import { blurForPublic } from "./privacy";
import { uploadBlurred } from "./blurstore";
import { photoHash } from "./phash";

export const LOW_CONFIDENCE = 0.7;
export const DUPLICATE_RADIUS_M = 50;
/** Marker the WhatsApp sender looks for to attach a "Send location" button. */
export const ASK_LOCATION = "Now send the location of the problem";

export type NewComplaint = {
  text?: string;
  image?: MediaPart;
  audio?: MediaPart;
  lat?: number;
  lng?: number;
  channel: "whatsapp" | "web";
  phone?: string;
};

export type Outcome =
  | { kind: "emergency"; reply: string }
  | { kind: "not_civic"; reply: string }
  | { kind: "outside_imc"; reply: string }
  | { kind: "duplicate"; publicId: string; upvotes: number; reply: string }
  | { kind: "created"; publicId: string; id: string; status: string; category: string; department: string | null;
      wardNo: number | null; wardName: string | null; slaDueAt: string | null; reply: string; confirmToken?: string };

export const hashPhone = (p?: string) =>
  p ? createHash("sha256").update(p + (process.env.PHONE_HASH_SALT ?? "")).digest("hex") : null;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** The whole pipeline. AI only fills the triage fields; every decision below is plain code. */
export async function createComplaint(input: NewComplaint): Promise<Outcome> {
  // Privacy blur runs alongside triage (same wait). Only the blurred copy is ever shown publicly.
  const blurred = input.image ? blurForPublic(input.image).catch(() => null) : Promise.resolve(null);
  const db = sql();

  // 1. Emergency keyword pre-check (before spending an AI call)
  if (looksLikeEmergency(input.text)) return { kind: "emergency", reply: EMERGENCY_REPLY };

  // 2. AI triage (perception only)
  const t0 = Date.now();
  const kinds = [input.text && "text", input.image && "image", input.audio && "audio"].filter(Boolean) as string[];
  let t;
  try {
    t = await triage(input);
  } catch (e) {
    await db`insert into ai_logs (task, input_kinds, output, ok, ms)
             values ('triage', ${kinds}, ${db.json({ error: String(e) })}, false, ${Date.now() - t0})`;
    throw e;
  }
  const logAi = (complaintId: string | null) =>
    db`insert into ai_logs (complaint_id, task, model, input_kinds, output, ok, ms)
       values (${complaintId}, 'triage', ${t.model}, ${kinds}, ${db.json(JSON.parse(JSON.stringify(t)))}, true, ${Date.now() - t0})`;

  if (t.category === "emergency" || looksLikeEmergency(t.transcript)) {
    await logAi(null);
    return { kind: "emergency", reply: EMERGENCY_REPLY };
  }
  if (t.category === "not_civic") {
    await logAi(null);
    return { kind: "not_civic", reply: "This doesn't look like a civic complaint. Send a photo or voice note of the problem (garbage, pothole, streetlight, drain, water leak…)." };
  }

  // 3. Location → ward (code only; AI's location_hint is never used here)
  const hasLoc = Number.isFinite(input.lat) && Number.isFinite(input.lng);
  const ward = hasLoc ? findPlace(input.lat!, input.lng!) : null;
  if (hasLoc && !ward) {
    await logAi(null);
    return { kind: "outside_imc", reply: "📍 This location is outside Indore Municipal Corporation limits, so we can't file it with IMC." };
  }

  // 4. Duplicate check: same category, still open, within 50 m → +1 on the existing one
  if (hasLoc) {
    const [dup] = await db`
      select id, public_id from complaints
      where category = ${t.category} and parent_id is null
        and status in ('open','in_progress','needs_confirmation')
        and extensions.st_dwithin(location, extensions.st_point(${input.lng!}, ${input.lat!})::extensions.geography, ${DUPLICATE_RADIUS_M})
      order by extensions.st_distance(location, extensions.st_point(${input.lng!}, ${input.lat!})::extensions.geography)
      limit 1`;
    if (dup) {
      const [{ upvotes }] = await db`update complaints set upvotes = upvotes + 1, updated_at = now()
                                     where id = ${dup.id} returning upvotes`;
      await db`insert into events (complaint_id, type, payload)
               values (${dup.id}, 'duplicate', ${db.json({ channel: input.channel, phone_hash: hashPhone(input.phone) })})`;
      await logAi(dup.id);
      return { kind: "duplicate", publicId: dup.public_id, upvotes,
        reply: `👍 This was already reported as ${dup.public_id}. We added your report to it (${upvotes + 1} people so far).` };
    }
  }

  // Web complaints get a private token so that browser can later confirm the fix; WhatsApp ones keep an
  // encrypted phone so the bot can ask "is it fixed?". Neither is ever shown publicly.
  const confirmToken = input.channel === "web" ? newToken() : undefined;

  // 5. Status: decided by rules, not by the AI
  const status = !hasLoc ? "awaiting_location" : t.confidence < LOW_CONFIDENCE ? "needs_confirmation" : "open";

  const [row] = await db`
    insert into complaints (category, confidence, severity, summary_en, summary_hi, transcript, location_hint,
                            lat, lng, location, ward_no, department, sla_hours, sla_due_at, status, channel,
                            phone_hash, has_faces_or_plates, model, phone_enc, citizen_token_hash, is_test)
    values (${t.category}, ${t.confidence}, ${t.severity}, ${t.summary_en}, ${t.summary_hi}, ${t.transcript},
            ${t.location_hint}, ${input.lat ?? null}, ${input.lng ?? null},
            ${hasLoc ? db`extensions.st_point(${input.lng!}, ${input.lat!})::extensions.geography` : null},
            ${ward?.ward_no ?? null}, ${t.department}, ${t.slaHours},
            ${t.slaHours ? db`now() + make_interval(hours => ${t.slaHours})` : null},
            ${status}, ${input.channel}, ${hashPhone(input.phone)}, ${t.contains_faces_or_plates}, ${t.model},
            ${input.phone ? encryptPhone(input.phone) : null}, ${confirmToken ? hashToken(confirmToken) : null}, ${ward?.test ?? false})
    returning id, public_id, sla_due_at`;

  // 6. Store media privately
  for (const [kind, part] of [["before", input.image], ["voice", input.audio]] as const) {
    if (!part) continue;
    const path = `${row.id}/${kind}-${randomUUID()}.${EXT[part.mimeType] ?? part.mimeType.split("/")[1] ?? "bin"}`;
    const { error } = await storage().upload(path, Buffer.from(part.data, "base64"), { contentType: part.mimeType });
    if (error) throw new Error(`storage upload failed: ${error.message}`);
    const blurredPath = kind === "before" ? await uploadBlurred(row.id, await blurred) : null;
    const phash = kind === "before" ? await photoHash(part) : null;
    await db`insert into media (complaint_id, kind, storage_path, blurred_path, phash, mime) values (${row.id}, ${kind}, ${path}, ${blurredPath}, ${phash?.toString() ?? null}, ${part.mimeType})`;
  }
  await db`insert into events (complaint_id, type, payload) values (${row.id}, 'created', ${db.json({ channel: input.channel, status })})`;
  await logAi(row.id);

  const due = row.sla_due_at ? new Date(row.sla_due_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : null;
  const reply =
    status === "awaiting_location"
      ? `📝 Got it: ${t.summary_en}\n\n${ASK_LOCATION} 📍\nTap the *Send location* button below. If you don't see it: 📎 → Location → Send your current location.\n\nअब समस्या की लोकेशन भेजें: नीचे *Send location* बटन दबाएँ।`
      : status === "needs_confirmation"
      ? `🤔 Is this about *${t.category.replaceAll("_", " ")}*? Reply 1 = yes, 2 = no.`
      : ward!.test
      ? testReply(row.public_id, t.summary_en, t.department, due)
      : `✅ Complaint ${row.public_id} filed.\n${t.summary_en}\nWard ${ward!.ward_no} (${ward!.ward_name}) → ${t.department}.${due ? `\nTarget: ${due} (IMC's 24-hour target)` : ""}${t.category === "dead_animal" ? "\nIMC dead animal line: 0731-2535555" : ""}`;

  return { kind: "created", id: row.id, publicId: row.public_id, status, category: t.category,
    department: t.department, wardNo: ward?.ward_no ?? null, wardName: ward?.ward_name ?? null,
    slaDueAt: row.sla_due_at ? new Date(row.sla_due_at).toISOString() : null, reply, confirmToken };
}

const fmtDue = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : null;

const testReply = (id: string, summary: string, dept: string | null, due: string | null) =>
  `🧪 TEST complaint ${id} filed (Hyderabad test area, NOT sent to IMC).\n${summary}\nIn Indore this would go to ${dept}.${due ? `\nTest target: ${due}` : ""}`;

/** WhatsApp follow-up: citizen sent a location pin for their latest complaint that was waiting for one. */
export async function attachLocation(phone: string, lat: number, lng: number): Promise<string | null> {
  const db = sql();
  const [c] = await db`select id, public_id, category, confidence, department, sla_hours, summary_en from complaints
                       where phone_hash = ${hashPhone(phone)} and status = 'awaiting_location'
                         and created_at > now() - interval '24 hours'
                       order by created_at desc limit 1`;
  if (!c) return null; // no pending complaint → caller treats the pin as a fresh message
  const ward = findPlace(lat, lng);
  if (!ward) return "📍 This location is outside Indore Municipal Corporation limits. Please send the location of the problem inside Indore.";

  const [dup] = await db`
    select id, public_id from complaints
    where category = ${c.category} and parent_id is null and id <> ${c.id}
      and status in ('open','in_progress','needs_confirmation')
      and extensions.st_dwithin(location, extensions.st_point(${lng}, ${lat})::extensions.geography, ${DUPLICATE_RADIUS_M})
    order by extensions.st_distance(location, extensions.st_point(${lng}, ${lat})::extensions.geography) limit 1`;
  if (dup) {
    const [{ upvotes }] = await db`update complaints set upvotes = upvotes + 1, updated_at = now() where id = ${dup.id} returning upvotes`;
    await db`update complaints set parent_id = ${dup.id}, lat = ${lat}, lng = ${lng}, ward_no = ${ward.ward_no}, is_test = ${ward.test},
             location = extensions.st_point(${lng}, ${lat})::extensions.geography, status = 'closed', updated_at = now()
             where id = ${c.id}`;
    await db`insert into events (complaint_id, type, payload) values (${dup.id}, 'duplicate', ${db.json({ from: c.public_id })})`;
    return `👍 This was already reported as ${dup.public_id}. We added your report to it (${upvotes + 1} people so far).`;
  }

  const status = c.confidence < LOW_CONFIDENCE ? "needs_confirmation" : "open";
  const [row] = await db`
    update complaints set lat = ${lat}, lng = ${lng}, ward_no = ${ward.ward_no}, is_test = ${ward.test},
      location = extensions.st_point(${lng}, ${lat})::extensions.geography,
      sla_due_at = ${c.sla_hours ? db`now() + make_interval(hours => ${c.sla_hours})` : null},
      status = ${status}, updated_at = now()
    where id = ${c.id} returning sla_due_at`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'location_added', ${db.json({ ward: ward.ward_no })})`;
  if (status === "needs_confirmation")
    return `🤔 Is this about *${String(c.category).replaceAll("_", " ")}*? Reply 1 = yes, 2 = no.`;
  const due = fmtDue(row.sla_due_at);
  if (ward.test) return testReply(c.public_id, c.summary_en, c.department, due);
  return `✅ Complaint ${c.public_id} filed.\n${c.summary_en}\nWard ${ward.ward_no} (${ward.ward_name}) → ${c.department}.${due ? `\nTarget: ${due}` : ""}`;
}

/** WhatsApp follow-up: citizen answered "1" (yes) or "2" (no) to "Is this about X?". */
export async function confirmCategory(phone: string, yes: boolean): Promise<string | null> {
  const db = sql();
  const [c] = await db`select id, public_id, department, sla_due_at, ward_no, is_test, summary_en from complaints
                       where phone_hash = ${hashPhone(phone)} and status = 'needs_confirmation'
                         and created_at > now() - interval '24 hours'
                       order by created_at desc limit 1`;
  if (!c) return null;
  await db`update complaints set status = ${yes ? "open" : "needs_review"}, updated_at = now() where id = ${c.id}`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'citizen_confirm', ${db.json({ category_ok: yes })})`;
  if (!yes) return `Thanks. A person will check ${c.public_id} and send it to the right department.`;
  const due = fmtDue(c.sla_due_at);
  if (c.is_test) return testReply(c.public_id, c.summary_en, c.department, due);
  return `✅ Complaint ${c.public_id} filed → ${c.department}, ward ${c.ward_no}.${due ? `\nTarget: ${due}` : ""}`;
}
