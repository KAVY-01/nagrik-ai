// Display info only (safe for client). Colour = category on the map.
export const CATEGORY_INFO: Record<string, { label: string; hi: string; color: string }> = {
  garbage_dump: { label: "Garbage dump", hi: "कचरे का ढेर", color: "#8b5a2b" },
  garbage_vehicle: { label: "Garbage vehicle missed", hi: "कचरा गाड़ी नहीं आई", color: "#a0522d" },
  dustbin_overflow: { label: "Dustbin overflow", hi: "डस्टबिन भरा", color: "#cd853f" },
  dead_animal: { label: "Dead animal", hi: "मृत पशु", color: "#6b7280" },
  public_toilet: { label: "Public toilet", hi: "सार्वजनिक शौचालय", color: "#7c3aed" },
  pothole_road: { label: "Pothole / road", hi: "गड्ढा / सड़क", color: "#ea580c" },
  streetlight: { label: "Streetlight", hi: "स्ट्रीट लाइट", color: "#eab308" },
  sewer_drainage: { label: "Sewer / drain", hi: "सीवर / नाली", color: "#15803d" },
  water_leak: { label: "Water leak / supply", hi: "पानी लीकेज", color: "#2563eb" },
  dangerous_other: { label: "Hazard", hi: "खतरा", color: "#dc2626" },
};

export const STATUS_LABEL: Record<string, string> = {
  needs_confirmation: "Needs confirmation",
  open: "Open",
  in_progress: "In progress",
  resolved_pending: "Fixed? (citizen to confirm)",
  closed: "Closed ✅",
  flagged: "Flagged ⚠️",
  needs_review: "Needs review",
};
