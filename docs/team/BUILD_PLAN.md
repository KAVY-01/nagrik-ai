# Nagrik AI: Build Plan

The one rule behind everything: **the AI only perceives, and code decides.**
Gemini looks at a photo, voice note or text and describes it in a fixed JSON shape. Plain code
decides everything that matters: location, ward, department, deadline, duplicates, and whether a
closure passes. Any field the AI can get wrong is checked, has a fallback, or is confirmed by a human.

---

## 1. Anti-hallucination guardrails (apply to every step)

| Risk | Guardrail |
|---|---|
| AI invents a category | Category comes from a fixed **enum** in the response schema; output is **re-validated with zod**. Anything invalid → retry once → `needs_review`. Never guess. |
| AI is unsure | `confidence < 0.7` → bot asks the citizen: "Is this about *garbage*? Reply 1 = yes, 2 = no". Their answer wins. |
| AI invents a location | **The AI never decides location.** Location comes only from the WhatsApp location pin (or EXIF GPS). If there's none, the bot asks "Please share your location 📍". `location_hint` is shown as text and never used for routing. |
| Wrong ward or department | Ward = point-in-polygon on the official 85-ward GeoJSON (Turf.js). Department + SLA = lookup table in `src/lib/triage.ts`. No AI involved. Point outside Indore → polite reject. |
| A missed emergency | Keyword pre-check (आग, fire, accident, एक्सीडेंट, करंट, …) **plus** the AI category. Either one fires → reply "Call 112 now" and do not file a civic ticket. |
| Fake officer closure | Truth-check = 3 independent checks, all done in code except the photo comparison: (1) GPS of the "after" photo ≤ 50 m from the complaint, (2) timestamp later than the complaint, (3) AI says same place + issue fixed. **Any fail → flagged for review**, never auto-closed. Citizen ✅/❌ is final. |
| AI misses faces or number plates (privacy) | Public map shows **no photo** unless it has been blurred. Blur uses bounding boxes from Gemini, then `sharp`. If unsure, no photo. Phone numbers are always masked (`98xxxxxx21`). |
| Model drift or prompt changes | Model name pinned in `GEMINI_MODEL`, temperature 0.1. Every prompt change → rerun the **eval set** (below) before merging. |
| "Our AI is 95% accurate" claims | We only quote numbers from our own eval script on **real, labelled Indore photos**, with the date and sample size. No invented stats, ever. |
| Silent failures | Every AI call logs the raw input type, raw output, model and latency to `ai_logs`. Bad outputs can be audited. |

---

## 2. Data model (Supabase / Postgres + PostGIS)

```
wards          id, ward_no, name, zone, geom (polygon)
complaints     id, public_id (NGR-0001), category, confidence, severity,
               summary_en, summary_hi, transcript, location (point), ward_id,
               department, sla_due_at, status (open|in_progress|resolved_pending|closed|flagged|needs_review),
               upvotes, parent_id (duplicate of), phone_hash, created_at
media          id, complaint_id, kind (before|after), storage_path, blurred_path,
               exif_lat, exif_lng, exif_time
events         id, complaint_id, type (created|duplicate|assigned|after_photo|truth_check|citizen_confirm), payload jsonb, created_at
ai_logs        id, complaint_id, task (triage|compare|blur), model, input_kinds, output jsonb, ok, ms
```
Phone numbers are stored **hashed** (for "your complaints"); the raw number only lives in Twilio.

---

## 3. Build steps (in order: each has a "done when" check)

### Day 1 · Tue 24: Triage ✅ code written
1. ✅ Next.js app, `POST /api/triage` (text/photo/voice → JSON).
2. ⬜ Put the Gemini key in `.env.local`, run 5 hand tests (Hindi voice, Hinglish text, photo only, selfie → `not_civic`, "accident hua hai" → `emergency`).
   **Done when:** all 5 give a sensible category and valid JSON.
3. ⬜ `scripts/eval.ts`: runs every photo in `eval/photos/` against `eval/labels.csv` and prints accuracy + confusion list.
   **Done when:** script runs (even on 5 photos). It grows as real photos arrive.

### Day 2 · Wed 25: Location, ward, database, map
4. Download ward GeoJSON (bharatlas, backup datameet). Check: exactly 85 features, coordinates around 22.7°N 75.8°E. Load into `wards`.
5. `lib/ward.ts`: point → ward/zone with Turf. Test with 3 known landmarks (Rajwada, Vijay Nagar, Airport) against the official ward map.
6. Supabase tables above + storage bucket `media` (private).
7. `POST /api/complaints`: triage → ward → department/SLA → duplicate check (`ST_DWithin` 50 m, same category, still open → +1 upvote, link `parent_id`) → save.
8. `/map`: Leaflet + OSM, pins coloured by category, ward boundaries, filter by department/status.
   **Done when:** a complaint created by curl shows up on the map in the right ward.

### Day 3 · Thu 26: WhatsApp + "Try it" page
9. Twilio sandbox → `POST /api/whatsapp`. **Validate the Twilio signature** first. Reply "Got it ⏳" within 15 s, do the AI work in `after()`, then send the result with the Twilio REST API.
10. Conversation state machine (in DB, not memory): `awaiting_location` → `awaiting_confirm` (low confidence) → `filed`. The reply includes ticket ID, department and the deadline.
11. `/try`: web form (photo, voice record, text, map-click for location) hitting the same pipeline, so reviewers don't need WhatsApp. Label it clearly as a test.
    **Done when:** Sid sends a real Hindi voice note + photo + pin from his phone and gets a ticket back.

### Day 4 · Fri 27: Officer flow, truth-check, deploy
12. `/officer` (simple password-protected page for the demo): list by department, open complaint, upload "after" photo.
13. `lib/truthcheck.ts`: EXIF GPS distance (haversine ≤ 50 m), time order, Gemini compare (before vs after → `{same_place, issue_resolved, confidence, reason}`). All pass → `resolved_pending` + WhatsApp the citizen "Fixed? Reply ✅ or ❌". Any fail → `flagged`, with the reasons shown.
14. Blur + phone masking for anything public.
15. Deploy to Vercel (Mumbai region `bom1`), env vars in the Vercel dashboard only.
    **Done when:** full loop works on the live URL: complaint → map → officer closes → citizen confirms.

### Day 5 · Sat 28: Hardening, seed data, video
16. Run the eval on all real photos; fix the prompt where it's wrong; **record the real accuracy number + sample size**.
17. Seed the map with **real** complaints only (our photos, real locations, marked as demo data).
18. Failure tests: no location, blurry photo, 5-minute voice note, English-only, spam, 2 complaints at the same spot.
19. 3-minute demo video: live WhatsApp on a phone, not a mock-up.

### Day 6 · Sun 29: Submit
20. README (setup, architecture diagram, guardrails table above), impact case with **source links for every number**, Open311-style `GET /api/requests` if there's time. Make the repo public only if Hack2skill requires it. **SUBMIT.**

---

## 4. How we work with Claude (so it doesn't hallucinate code either)
- One step at a time, from this file. Each step ends with its "done when" check actually run, not assumed.
- Next.js 16 and `@google/genai` APIs: Claude reads `node_modules/.../docs` or the `.d.ts` files before writing code, and doesn't trust its memory.
- `npm run build && npm run lint` after every step; commit + push when green.
- Claude says "not tested" when something wasn't run. PROGRESS.md log says what was verified and how.

## 5. Human tasks that feed the build
- **30–50 real Indore photos by Thu 26** → `eval/photos/` + one line each in `eval/labels.csv`. Without them there's no honest accuracy number.
- 5–10 resident interviews → quotes for the impact case.
- IMC official / councillor "we'd use this" quote by Fri 27.
- Book a TiE mentor.
- Get real IMC SLA timelines (or cite the source we use) → replace the placeholders.
