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

## Run 2: 28 Nov 2026, 34 openly licensed photos (other cities)
- **Photos:** 34 from Wikimedia Commons (CC0 / CC BY / CC BY-SA / public domain), mostly Indian cities (Kolkata, Chennai, Delhi, Goa, Bengaluru…) plus a few UK/Europe bins and leaks. Chosen to cover the categories Run 1 had no photos for. **Not Indore.** Sources, authors and licences: [`open-sources.csv`](open-sources.csv). Images are not in git (re-download from the source links).
- **Labels:** proposed by Claude from looking at each photo, before running the AI ([`labels-open.csv`](labels-open.csv)). Not outside labels.
- **Model:** gemini-3.5-flash-lite (2 photos fell back to gemini-3.1-flash-lite).

| Subset | Correct | Accuracy |
|---|---|---|
| Clear photos | 18 / 20 | 90% |
| Ambiguous photos | 9 / 14 | 64% |
| **All** | **27 / 34** | **79%** |

**Now covers all 10 civic categories** across both runs (dead animal has only 1 photo; emergency isn't tested with photos).

### Where it went wrong (7)
- Garbage trucks full of waste → garbage_dump (o08, o13). Arguably a labelling problem: our category "garbage_vehicle" means a missed/late collection, which a photo can't really show.
- Open trench with barricades → water_leak (o27); hole with rubbish → sewer_drainage (o32, could be an open manhole); bent lamppost → dangerous_other (o16, defensible).
- Countryside stream by a road → not_civic (o12); pipe repair with cones → sewer_drainage (o14).

### Combined (Run 1 + Run 2, both labelled by us)
**Clear photos: 34 / 37 (92%). All photos: 51 / 69 (74%).** Still needs an outside labeller to count as evidence (TESTING.md, Test 2).
