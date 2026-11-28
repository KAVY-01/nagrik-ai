// Real ways to reach the body that looks after a spot. ONLY entries with a source that opens.
// Add a verified official contact (ward office, municipal council, gram panchayat secretary...) to
// VERIFIED_WHATSAPP with where you got it; the bot then offers "send to them on WhatsApp" directly.
// Never add a number you haven't checked: the citizen's complaint (with photo) would go to a stranger.

export type Channel = {
  label: string;
  kind: "phone" | "whatsapp" | "web" | "app";
  value: string;     // phone digits, or a URL
  source: string;    // where we found it (URL)
};

type Where = { level: "imc" | "test" | "city" | "town" | "rural"; city: string | null; state: string | null };

/** Official WhatsApp numbers of a body, verified by the team. Empty until someone verifies one. */
export const VERIFIED_WHATSAPP: Array<{ city?: string; state?: string; authority: string; number: string; source: string; verifiedOn: string }> = [];

const IMC: Channel[] = [
  { label: "Indore 311 app (IMC)", kind: "app", value: "https://www.smartcityindore.org/311-app/", source: "https://www.smartcityindore.org/311-app/" },
  { label: "IMC call centre", kind: "phone", value: "07314071717", source: "https://imcindore.mp.gov.in/contact" },
];

const STATE: Record<string, Channel[]> = {
  "Madhya Pradesh": [{ label: "CM Helpline (MP)", kind: "phone", value: "181", source: "https://cmhelpline.mp.gov.in/" }],
};

const SWACHHATA: Channel = { label: "Swachhata-MoHUA app (urban sanitation)", kind: "app", value: "https://play.google.com/store/apps/details?id=com.ichangemycity.swachhbharat", source: "https://play.google.com/store/apps/details?id=com.ichangemycity.swachhbharat" };
const GRAM_SWARAJ: Channel = { label: "eGramSwaraj (gram panchayat portal)", kind: "web", value: "https://egramswaraj.gov.in/", source: "https://egramswaraj.gov.in/" };
const CPGRAMS: Channel = { label: "CPGRAMS (national public grievance portal)", kind: "web", value: "https://pgportal.gov.in/", source: "https://pgportal.gov.in/" };

export function channelsFor(w: Where): Channel[] {
  const out: Channel[] = [];
  const wa = VERIFIED_WHATSAPP.find((v) => (v.city && w.city && v.city.toLowerCase() === w.city.toLowerCase()) || (!v.city && v.state && v.state === w.state));
  if (wa) out.push({ label: `${wa.authority} (WhatsApp)`, kind: "whatsapp", value: wa.number, source: wa.source });
  if (w.level === "imc") out.push(...IMC);
  if (w.state && STATE[w.state]) out.push(...STATE[w.state]);
  if (w.level === "city" || w.level === "town") out.push(SWACHHATA);
  if (w.level === "rural") out.push(GRAM_SWARAJ);
  if (w.level !== "test") out.push(CPGRAMS);
  return out;
}
