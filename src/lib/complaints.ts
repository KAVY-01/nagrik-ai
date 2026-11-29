import { createHash, randomUUID } from "node:crypto";
import { triage, ROUTING, GENERIC_DEPARTMENT, type Category, type MediaPart } from "./triage";
import { resolveArea, type Area } from "./place";
import { verifyTriage } from "./understand";
import { authorityMessage, shareShortUrl, waShare } from "./handoff";
import type { Channel } from "../data/authorities";
import { looksLikeEmergency, looksUrgent, EMERGENCY_REPLY, URGENT_NOTE } from "./emergency";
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
  /** Signed result from /api/understand for this exact content: reuse it instead of a second AI call. */
  signedTriage?: string;
  /** The citizen pressed "Urgent". Danger words in the message also make it urgent. */
  urgent?: boolean;
};

export type Outcome =
  | { kind: "emergency"; reply: string }
  | { kind: "not_civic"; reply: string }
  | { kind: "outside_area"; reply: string }
  | { kind: "duplicate"; publicId: string; upvotes: number; reply: string }
  | { kind: "created"; publicId: string; id: string; status: string; category: string; department: string | null;
      wardNo: number | null; wardName: string | null; slaDueAt: string | null; reply: string; confirmToken?: string;
      authority: string | null; address: string | null; filedAt: string; summary: string; description: string; test: boolean;
      escalation: string | null; channels: Channel[]; handoffText: string | null; handoffUrl: string | null; officialTarget: boolean;
      urgent: boolean };

export const hashPhone = (p?: string) =>
  p ? createHash("sha256").update(p + (process.env.PHONE_HASH_SALT ?? "")).digest("hex") : null;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** The whole pipeline. AI only fills the triage fields; every decision below is plain code. */
export async function createComplaint(input: NewComplaint): Promise<Outcome> {
  // Privacy blur runs alongside triage (same wait). Only the blurred copy is ever shown publicly.
  const blurred = input.image ? blurForPublic(input.image).catch(() => null) : Promise.resolve(null);
  const db = sql();

  // 1. Danger words: a person at risk → 112. But a hazard that needs fixing (live wire, open manhole) is still
  //    filed, as URGENT, so someone actually fixes it. The AI decides which of the two it is.
  const risk = looksLikeEmergency(input.text);

  // 2. AI triage (perception only)
  const t0 = Date.now();
  const kinds = [input.text && "text", input.image && "image", input.audio && "audio"].filter(Boolean) as string[];
  let t = verifyTriage(input.signedTriage, input);
  // Web chat: the citizen already saw "This looks like X" (and could correct it) before sharing the place.
  const shownToCitizen = !!t;
  try {
    t ??= await triage(input);
  } catch (e) {
    await db`insert into ai_logs (task, input_kinds, output, ok, ms)
             values ('triage', ${kinds}, ${db.json({ error: String(e) })}, false, ${Date.now() - t0})`;
    if (risk) return { kind: "emergency", reply: EMERGENCY_REPLY }; // AI down: never sit on a possible emergency
    throw e;
  }
  const tr = t;
  const logAi = (complaintId: string | null) =>
    db`insert into ai_logs (complaint_id, task, model, input_kinds, output, ok, ms)
       values (${complaintId}, 'triage', ${tr.model}, ${kinds}, ${db.json(JSON.parse(JSON.stringify(tr)))}, true, ${Date.now() - t0})`;

  if (t.category === "emergency") {
    await logAi(null);
    return { kind: "emergency", reply: EMERGENCY_REPLY };
  }
  if (t.category === "not_civic") {
    await logAi(null);
    const saw = t.description_en ? `${input.image ? "📷 In your photo I can see: " : "I understood: "}${t.description_en}\n\n` : "";
    return { kind: "not_civic", reply: `${saw}That doesn't look like a civic problem, so nothing was filed. Send a photo, voice note or message about garbage, a pothole, a streetlight, a drain, a water leak or another public problem.` };
  }

  // 3. Location → civic body + ward (code only; AI's location_hint is never used here)
  const hasLoc = Number.isFinite(input.lat) && Number.isFinite(input.lng);
  const area = hasLoc ? await resolveArea(input.lat!, input.lng!) : null;
  if (hasLoc && !area) {
    await logAi(null);
    return { kind: "outside_area", reply: OUTSIDE_REPLY };
  }
  const urgent = isUrgent(input.urgent, t, input.text);
  const route = routeFor(t.category, area, urgent, isElectrical(input.text, t.transcript, t.summary_en, t.description_en));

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
  const status = !hasLoc ? "awaiting_location" : t.confidence < LOW_CONFIDENCE && !shownToCitizen ? "needs_confirmation" : "open";

  const [row] = await db`
    insert into complaints (category, confidence, severity, summary_en, summary_hi, transcript, location_hint,
                            lat, lng, location, ward_no, department, sla_hours, sla_due_at, status, channel,
                            phone_hash, has_faces_or_plates, model, phone_enc, citizen_token_hash, is_test)
    values (${t.category}, ${t.confidence}, ${urgent ? "high" : t.severity}, ${t.summary_en}, ${t.summary_hi}, ${t.transcript},
            ${t.location_hint}, ${input.lat ?? null}, ${input.lng ?? null},
            ${hasLoc ? db`extensions.st_point(${input.lng!}, ${input.lat!})::extensions.geography` : null},
            ${area?.wardNo ?? null}, ${route.department}, ${route.slaHours},
            ${route.slaHours ? db`now() + make_interval(hours => ${route.slaHours})` : null},
            ${status}, ${input.channel}, ${hashPhone(input.phone)}, ${t.contains_faces_or_plates}, ${t.model},
            ${input.phone ? encryptPhone(input.phone) : null}, ${confirmToken ? hashToken(confirmToken) : null}, ${area?.test ?? false})
    returning id, public_id, sla_due_at, created_at`;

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
  await db`insert into events (complaint_id, type, payload) values (${row.id}, 'created', ${db.json({ channel: input.channel, status, urgent, ...areaPayload(area) })})`;
  await logAi(row.id);

  const seen = (t.description_en ? `${input.image ? "📷 In your photo I can see: " : "I understood: "}${t.description_en}` : `📝 ${t.summary_en}`)
    + (urgent ? `\n\n${URGENT_NOTE}` : "");
  const reply =
    status === "awaiting_location"
      ? `${seen}\n\nThis looks like: *${t.category.replaceAll("_", " ")}*.\n\n${ASK_LOCATION} 📍\nTap the *Send location* button below. If you don't see it: 📎 → Location → Send your current location.\n\nअब समस्या की लोकेशन भेजें: नीचे *Send location* बटन दबाएँ।`
      : status === "needs_confirmation"
      ? `${seen}\n\n🤔 Is this about *${t.category.replaceAll("_", " ")}*? Reply 1 = yes, 2 = no.`
      : receipt({ publicId: row.public_id, summary: t.summary_en, category: t.category, area: area!, department: route.department, filedAt: row.created_at, due: row.sla_due_at,
          lat: input.lat!, lng: input.lng!, hasPhoto: !!input.image, urgent });
  const handoff = area && !area.test && hasLoc ? handoffFor({ publicId: row.public_id, category: t.category, summary: t.summary_en, area, department: route.department,
    lat: input.lat!, lng: input.lng!, filedAt: row.created_at, due: row.sla_due_at, hasPhoto: !!input.image, urgent }) : null;

  return { kind: "created", id: row.id, publicId: row.public_id, status, category: t.category,
    department: route.department, wardNo: area?.wardNo ?? null, wardName: area?.wardName ?? null,
    slaDueAt: row.sla_due_at ? new Date(row.sla_due_at).toISOString() : null, reply, confirmToken,
    authority: area?.authority ?? null, address: area?.address ?? null, filedAt: new Date(row.created_at).toISOString(),
    summary: t.summary_en, description: t.description_en || t.summary_en, test: area?.test ?? false,
    escalation: area?.escalation ?? null, channels: area?.channels ?? [], handoffText: handoff?.text ?? null, handoffUrl: handoff?.url ?? null,
    officialTarget: !!area?.imc && !urgent, urgent };
}

type HandoffInput = Parameters<typeof authorityMessage>[0];
/** The ready-to-send WhatsApp message for the body, and the link that opens it on the citizen's phone. */
function handoffFor(o: HandoffInput) {
  const text = authorityMessage(o);
  const wa = o.area.channels.find((c) => c.kind === "whatsapp");
  return { text, url: waShare(text, wa?.value) };
}

export const OUTSIDE_REPLY = "📍 This location is outside India, so we can't route it to a municipal body. Please send the location of the problem.";

/** Nagrik AI's own target outside Indore: 7 days. Not an official deadline (none is published that we can cite). */
export const NAGRIK_TARGET_HOURS = 7 * 24;
/** Nagrik AI's own target for urgent hazards, everywhere (inside IMC's published 24 h). Not an official deadline. */
export const URGENT_TARGET_HOURS = 4;

const ELECTRICAL = /\b(wire|wires|electric|electricity|current|transformer|pole|spark|sparking|short circuit|cable|karant|bijli|taar)\b|करंट|तार|बिजली|ट्रांसफार्मर|खंभा/i;
/** Does the complaint (text, voice transcript or what the AI read) talk about electricity? Code check, no AI. */
const isElectrical = (...xs: Array<string | null | undefined>) => xs.some((x) => !!x && ELECTRICAL.test(x));

/** Urgent = the citizen said so, danger words in the message/voice, or the AI sees a high-severity hazard. Code decides. */
function isUrgent(asked: boolean | undefined, t: { category: string; severity: string; transcript: string | null }, text?: string) {
  return !!asked || looksUrgent(text) || looksUrgent(t.transcript) || (t.severity === "high" && t.category === "dangerous_other");
}

/** Department + target for a category in this place. IMC names and IMC's 24 h target only inside Indore (and the test area). */
function routeFor(category: Category, area: Area | null, urgent = false, electrical = false): { department: string | null; slaHours: number | null } {
  // Electrical hazards (live wire, sparking pole, transformer) go to the electrical department, not the general hazard desk.
  const cat: Category = category === "dangerous_other" && electrical ? "streetlight" : category;
  const imc = ROUTING[cat];
  const base = !area || area.imc || area.test ? imc : { department: GENERIC_DEPARTMENT[cat], slaHours: GENERIC_DEPARTMENT[cat] ? NAGRIK_TARGET_HOURS : null };
  return urgent && base.department ? { ...base, slaHours: URGENT_TARGET_HOURS } : base;
}

const areaPayload = (a: Area | null) =>
  a ? { authority: a.authority, level: a.level, escalation: a.escalation, city: a.city, district: a.district, state: a.state,
        address: a.address, place: a.wardName, imc: a.imc } : {};

const fmtWhen = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;

/** The filed-complaint message: who it went to, when, where, and by when. Same text on WhatsApp and the web chat. */
export function receipt(o: { publicId: string; summary: string; category: string; area: Area; department: string | null; filedAt: Date | string; due: Date | string | null;
  lat: number; lng: number; hasPhoto: boolean; urgent?: boolean }): string {
  const { area } = o;
  const handoff = area.test ? null : handoffFor(o);
  const phones = area.channels.filter((c) => c.kind === "phone").map((c) => `${c.label}: ${c.value}`);
  const webs = area.channels.filter((c) => c.kind === "web" || c.kind === "app").slice(0, 2).map((c) => `${c.label}: ${c.value}`);
  const where = area.imc ? `Ward ${area.wardNo}, ${area.wardName}` : area.wardName;
  const due = fmtWhen(o.due);
  const lines = [
    area.test ? `🧪 TEST complaint ${o.publicId} filed (Hyderabad test area, NOT sent to any authority).` : o.urgent ? `🚨 URGENT complaint ${o.publicId} filed.` : `✅ Complaint ${o.publicId} filed.`,
    o.urgent ? "If anyone is hurt or in danger right now, call *112* first." : null,
    o.summary,
    "",
    `🏛 Routed to: ${area.test ? `(in Indore this would go to IMC)` : area.authority}`,
    o.department ? `🧰 Department: ${o.department}` : null,
    `📍 Where: ${[where, area.address].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ") || "your pin"}`,
    `🕒 Filed: ${fmtWhen(o.filedAt)} (IST)`,
    due ? `⏱ Fix by: ${due}${o.urgent ? " (Nagrik AI's 4-hour urgent target; not an official deadline)" : area.imc ? " (IMC's 24-hour target)" : area.test ? " (IMC's 24-hour target, as it would be in Indore)" : " (Nagrik AI's 7-day target; no official deadline published)"}` : null,
    o.category === "dead_animal" && area.imc ? "📞 IMC dead animal line: 0731-2535555" : null,
    area.escalation ? `⬆️ ${o.urgent ? "Urgent, so also tell right away" : "If not fixed in time, goes up to"}: ${area.escalation}` : null,
    handoff ? `\n📲 *Next step: forward it to the office on WhatsApp* (it's already written for you, with a private link where they upload the "fixed" photo):\n${shareShortUrl(o.publicId)}` : null,
    phones.length ? `☎️ ${phones.join(" · ")}` : null,
    webs.length ? `🌐 ${webs.join(" · ")}` : null,
    area.test ? null : `\n📸 Fixed? Send a photo of the same spot with the word *fixed* and I'll check it.`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}

/** WhatsApp follow-up: citizen sent a location pin for their latest complaint that was waiting for one. */
export async function attachLocation(phone: string, lat: number, lng: number): Promise<string | null> {
  const db = sql();
  const [c] = await db`select id, public_id, category, confidence, summary_en from complaints
                       where phone_hash = ${hashPhone(phone)} and status = 'awaiting_location'
                         and created_at > now() - interval '24 hours'
                       order by created_at desc limit 1`;
  if (!c) return null; // no pending complaint → caller treats the pin as a fresh message
  const area = await resolveArea(lat, lng);
  if (!area) return OUTSIDE_REPLY;
  const [ev] = await db`select (payload->>'urgent')::boolean as urgent from events where complaint_id = ${c.id} and type = 'created' limit 1`;
  const urgent = !!ev?.urgent;
  const route = routeFor(c.category, area, urgent, isElectrical(c.summary_en));

  const [dup] = await db`
    select id, public_id from complaints
    where category = ${c.category} and parent_id is null and id <> ${c.id}
      and status in ('open','in_progress','needs_confirmation')
      and extensions.st_dwithin(location, extensions.st_point(${lng}, ${lat})::extensions.geography, ${DUPLICATE_RADIUS_M})
    order by extensions.st_distance(location, extensions.st_point(${lng}, ${lat})::extensions.geography) limit 1`;
  if (dup) {
    const [{ upvotes }] = await db`update complaints set upvotes = upvotes + 1, updated_at = now() where id = ${dup.id} returning upvotes`;
    await db`update complaints set parent_id = ${dup.id}, lat = ${lat}, lng = ${lng}, ward_no = ${area.wardNo}, is_test = ${area.test},
             location = extensions.st_point(${lng}, ${lat})::extensions.geography, status = 'closed', updated_at = now()
             where id = ${c.id}`;
    await db`insert into events (complaint_id, type, payload) values (${dup.id}, 'duplicate', ${db.json({ from: c.public_id })})`;
    return `👍 This was already reported as ${dup.public_id}. We added your report to it (${upvotes + 1} people so far).`;
  }

  const status = c.confidence < LOW_CONFIDENCE ? "needs_confirmation" : "open";
  const [row] = await db`
    update complaints set lat = ${lat}, lng = ${lng}, ward_no = ${area.wardNo}, is_test = ${area.test},
      location = extensions.st_point(${lng}, ${lat})::extensions.geography,
      department = ${route.department}, sla_hours = ${route.slaHours},
      sla_due_at = ${route.slaHours ? db`now() + make_interval(hours => ${route.slaHours})` : null},
      status = ${status}, updated_at = now()
    where id = ${c.id} returning sla_due_at, updated_at`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'location_added', ${db.json({ ward: area.wardNo, urgent, ...areaPayload(area) })})`;
  if (status === "needs_confirmation")
    return `🤔 Is this about *${String(c.category).replaceAll("_", " ")}*? Reply 1 = yes, 2 = no.`;
  return receipt({ publicId: c.public_id, summary: c.summary_en, category: c.category, area, department: route.department, filedAt: row.updated_at, due: row.sla_due_at,
    lat, lng, hasPhoto: await hasBeforePhoto(c.id), urgent });
}

/** WhatsApp follow-up: citizen answered "1" (yes) or "2" (no) to "Is this about X?". */
export async function confirmCategory(phone: string, yes: boolean): Promise<string | null> {
  const db = sql();
  const [c] = await db`select id, public_id, category, department, sla_due_at, ward_no, is_test, summary_en, lat, lng from complaints
                       where phone_hash = ${hashPhone(phone)} and status = 'needs_confirmation'
                         and created_at > now() - interval '24 hours'
                       order by created_at desc limit 1`;
  if (!c) return null;
  const [{ now }] = await db`update complaints set status = ${yes ? "open" : "needs_review"}, updated_at = now() where id = ${c.id} returning updated_at as now`;
  await db`insert into events (complaint_id, type, payload) values (${c.id}, 'citizen_confirm', ${db.json({ category_ok: yes })})`;
  if (!yes) return `Thanks. A person will check ${c.public_id} and send it to the right department.`;
  const area = c.lat != null ? await resolveArea(c.lat, c.lng) : null;
  if (!area) return `✅ Complaint ${c.public_id} filed → ${c.department}.`;
  return receipt({ publicId: c.public_id, summary: c.summary_en, category: c.category, area, department: c.department, filedAt: now, due: c.sla_due_at,
    lat: c.lat, lng: c.lng, hasPhoto: await hasBeforePhoto(c.id) });
}

const hasBeforePhoto = async (id: string) =>
  !!(await sql()`select 1 from media where complaint_id = ${id} and kind = 'before' and blurred_path is not null limit 1`).length;
