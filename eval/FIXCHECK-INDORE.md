# AI before/after check on real Indore photos (28 Nov 2026)

**Source:** Smart City Indore "Before After" page, https://www.smartcityindore.org/before-after/ (© Indore Municipal Corporation; images not stored in this repo).
**What's there:** 19 images, mostly heritage restoration, landfill bio-remediation, solar and underground (UG) cabling projects from 2018–2020. None are citizen complaints. Only the 5 UG-cabling images are same-street before/after pairs. They have no EXIF/GPS (re-saved), so only the **AI part** of our fix check can be tested on them, not place or time.
**Run:** `aiCompare` from `src/lib/fixcheck.ts` (gemini-3.5-flash-lite), category `dangerous_other`, description "Tangled overhead electric wires and poles hanging over the street". Each image split into left/right halves.

| Pair | same_place | fixed | Right? |
|---|---|---|---|
| UG1 as labelled on the site | true | true | unclear: the side labelled AFTER still shows poles and wires; the labels may be swapped |
| UG1 halves swapped | false | false | unclear (see above) |
| UG2 before → after | **false** | false | **wrong**: same street, but very different camera angle |
| UG3 before → after | true | true | right |
| UG4 before → after | true | true | right |
| UG5 before → after | true | true | right |
| UG2 before → UG5 after (different street) | **true** | true | **wrong**: AI accepted a different street |
| UG3 before → same photo again (nothing fixed) | true | false | right |

## What this teaches us
1. **The AI's "same place" answer is not reliable alone.** It accepted a different street and rejected the same street from a new angle. This is why the place check uses GPS/EXIF distance (≤ 50 m), not the AI.
2. **The same "after" photo appears on the page for two different "before" streets (UG3 and UG4, both stamped 10.01.2020 13:27).** The AI passed both. Nothing in our check would catch an officer re-using one photo for two complaints, except the time check when EXIF is missing. → add a duplicate-photo check (see POLISH_LATER).
3. Faking "nothing changed" (same photo twice) is caught.

This is a small set (8 comparisons) we ran ourselves. It is not outside evidence.

## Follow-up: reused-photo check (added 28 Nov)
Every photo now gets a 64-bit fingerprint. An officer's fix photo that matches any earlier photo (≤ 6 of 64 bits different) is flagged with the complaint it was used for.

| Test | Bits different | Result |
|---|---|---|
| Same photo, shrunk + recompressed (like a WhatsApp re-send) | 0 | caught |
| Same photo, slightly cropped | 5 | caught |
| The site's reused photo (UG3 vs UG4, cropped differently) | 16 | **not caught** |
| Genuinely different photos | 30–37 | not matched (correct) |

End to end on the local server: NGR-0013 fix photo → passed; the same photo (shrunk) for NGR-0014 → **flagged: "already used for NGR-0013"**; the citizen's own photo sent back as the fix → flagged by both the AI and the fingerprint.
Limit: a heavily cropped or edited copy gets past the fingerprint. The place (GPS) and time checks still apply.
