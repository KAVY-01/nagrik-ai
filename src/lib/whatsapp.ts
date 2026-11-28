// The bot's WhatsApp number (Meta test number for now: it only replies to verified test recipients).
export const WA_NUMBER = process.env.NEXT_PUBLIC_WA_NUMBER ?? "15551740332";
export const WA_DISPLAY = process.env.NEXT_PUBLIC_WA_DISPLAY ?? "+1 555 174 0332";
export const waLink = (text = "Hi") => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
