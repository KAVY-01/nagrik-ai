# AI triage accuracy: real photos

Only quote numbers from this file, with the date, sample size and caveats.

## Run 1: 27 Nov 2026, 35 real Hyderabad photos
- **Photos:** 35, taken in Hyderabad on 26 Nov 2026 (mostly at night, several blurry), sent through WhatsApp, so compressed like real citizen photos. Stored locally only (`eval/photos/`, not on GitHub).
- **Labels:** proposed by Claude from looking at each photo; the team accepted them without changes. `sure` = clear photo, `unsure` = ambiguous even to a human. See `labels-hyd.csv`.
- **Model:** gemini-3.5-flash-lite (1 photo fell back to gemini-3.1-flash-lite). Same prompt as production.
- **Speed:** 1.6–7.6 s per photo, mostly about 2 s.

| Subset | Correct | Accuracy |
|---|---|---|
| Clear photos | 16 / 17 | 94% |
| Ambiguous photos | 8 / 18 | 44% |
| **All** | **24 / 35** | **69%** |

**Covers 6 of 12 categories** (garbage dump 15, pothole/road 9, streetlight 5, hazard 3, drain 2, not civic 1). No water leak, toilet, dead animal, dustbin or garbage-van photos yet.

### Where it went wrong (11)
- Pothole ↔ drain/manhole confusion: p08, p22, p33 (round road damage near manholes)
- Rubble or debris called pothole, drain or dead animal: p20, p21, p28, p35
- Open pit with cones → drain (p30), which is arguably correct (it may be drain work)
- Night/tree photos with no visible fault: p15 → not_civic, p16 → hazard (the photo really doesn't show a broken light)
- Lakeside dumping → not_civic (p18)

### What this means
- On clear photos it's reliable. Ambiguous photos are hard for people too. That's why the product **asks the citizen to confirm** when the AI is unsure, and lets the department re-route.
- Low-confidence threshold (0.7) did **not** catch these misses (wrong answers had 0.75–0.95 confidence) → confidence alone isn't a safety net. See POLISH_LATER.
