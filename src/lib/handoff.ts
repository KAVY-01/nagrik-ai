import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import type { Area } from "./place";
import { CATEGORY_INFO } from "./categories";

// Handing a complaint to the body that fixes it, FROM THE CITIZEN'S OWN WHATSAPP.
// The bot can't message officials itself (Meta only lets a business message people who wrote to it first,
// and the test number only reaches verified testers), so the citizen taps one link: WhatsApp opens with the
// complaint already written. If we have a verified number for that body the chat opens with them; otherwise the
// citizen picks who to send it to (their ward member, sarpanch, councillor, RWA group).
// The message carries a private fix link: whoever fixes it uploads an after photo there and the bot checks it.

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nagrik-ai-ochre.vercel.app").replace(/\/$/, "");

const key = () => Buffer.from(hkdfSync("sha256", process.env.PHONE_HASH_SALT ?? "", "nagrik-fix-link", "v1", 32));
/** Per-complaint key for the fix link. Derived, so nothing new is stored. */
export const fixKey = (publicId: string) => createHmac("sha256", key()).update(publicId).digest("base64url").slice(0, 22);
export const fixKeyOk = (publicId: string, k: string | null) => {
  if (!k) return false;
  const want = fixKey(publicId);
  return want.length === k.length && timingSafeEqual(Buffer.from(want), Buffer.from(k));
};
export const fixUrl = (publicId: string) => `${SITE}/fix/${publicId}?k=${fixKey(publicId)}`;
/** Short link that opens WhatsApp with the message for the authority (used in WhatsApp receipts). */
export const shareShortUrl = (publicId: string) => `${SITE}/s/${publicId}/${fixKey(publicId)}`;

const fmt = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;

export function authorityMessage(o: {
  publicId: string; category: string; summary: string; area: Area; department: string | null;
  lat: number; lng: number; filedAt: Date | string; due: Date | string | null; hasPhoto: boolean; urgent?: boolean;
}): string {
  const label = CATEGORY_INFO[o.category]?.label ?? o.category.replaceAll("_", " ");
  return [
    o.urgent ? `🚨 URGENT: danger to the public. Please act now.` : null,
    `Civic complaint ${o.publicId} (filed via Nagrik AI)`,
    `To: ${o.area.authority}${o.department ? ` · ${o.department}` : ""}`,
    "",
    `Problem: ${label}. ${o.summary}`,
    `Where: ${o.area.address ?? "see map"}`,
    `Map: https://maps.google.com/?q=${o.lat.toFixed(5)},${o.lng.toFixed(5)}`,
    o.hasPhoto ? `Photo: ${SITE}/api/public/complaints/${o.publicId}/photo` : null,
    `Filed: ${fmt(o.filedAt)} IST`,
    o.due ? `Please fix by: ${fmt(o.due)}` : null,
    "",
    `When it's fixed, upload a photo from the spot here (it is checked for place, time and the fix): ${fixUrl(o.publicId)}`,
    o.area.escalation ? (o.urgent ? `Urgent, so ${o.area.escalation} is being told as well.` : `If not fixed in time, this goes to: ${o.area.escalation}.`) : null,
  ].filter((l) => l !== null).join("\n");
}

/** wa.me link: opens WhatsApp on the citizen's phone with the message ready. number = verified contact, if any. */
export const waShare = (text: string, number?: string) =>
  `https://wa.me/${number ? number.replace(/[^\d]/g, "") : ""}?text=${encodeURIComponent(text)}`;

/** When the target time passes: a ready message for the next office up (e.g. the District Collector). */
export function escalationMessage(o: { publicId: string; authority: string | null; escalation: string | null; summary: string; address: string | null;
  lat: number; lng: number; filedAt: Date | string; due: Date | string | null }): string {
  return [
    `Escalation: civic complaint ${o.publicId} is past its deadline (filed via Nagrik AI)`,
    o.escalation ? `To: ${o.escalation}` : null,
    o.authority ? `It was sent to ${o.authority} and is still not fixed.` : "It is still not fixed.",
    "",
    `Problem: ${o.summary}`,
    `Where: ${o.address ?? "see map"}`,
    `Map: https://maps.google.com/?q=${o.lat.toFixed(5)},${o.lng.toFixed(5)}`,
    `Filed: ${fmt(o.filedAt)} IST · deadline was ${fmt(o.due)}`,
    "",
    `Fix photo upload link: ${fixUrl(o.publicId)}`,
  ].filter((l) => l !== null).join("\n");
}

