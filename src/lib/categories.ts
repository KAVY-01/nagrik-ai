// Display info only (safe for client). Colour = category on the map.
export const CATEGORY_INFO: Record<string, { label: string; hi: string; color: string }> = {
  garbage_dump: { label: "Garbage pile", hi: "कचरे का ढेर", color: "#111111" },
  garbage_vehicle: { label: "Garbage vehicle missed", hi: "कचरा गाड़ी नहीं आई", color: "#3a3a3a" },
  dustbin_overflow: { label: "Overflowing dustbin", hi: "डस्टबिन भरा", color: "#5c5c5a" },
  dead_animal: { label: "Dead animal", hi: "मृत पशु", color: "#111111" },
  public_toilet: { label: "Public toilet", hi: "सार्वजनिक शौचालय", color: "#3a3a3a" },
  pothole_road: { label: "Pothole or broken road", hi: "गड्ढा / सड़क", color: "#5c5c5a" },
  streetlight: { label: "Streetlight not working", hi: "स्ट्रीट लाइट", color: "#111111" },
  sewer_drainage: { label: "Blocked drain or sewer", hi: "सीवर / नाली", color: "#3a3a3a" },
  water_leak: { label: "Water leak or supply", hi: "पानी लीकेज", color: "#5c5c5a" },
  dangerous_other: { label: "Hazard or danger", hi: "खतरा", color: "#111111" },
};

export const STATUS_LABEL: Record<string, string> = {
  needs_confirmation: "Needs confirmation",
  open: "Open",
  in_progress: "In progress",
  resolved_pending: "Fixed? (citizen to confirm)",
  closed: "Closed",
  flagged: "Flagged ⚠️",
  needs_review: "Needs review",
};
