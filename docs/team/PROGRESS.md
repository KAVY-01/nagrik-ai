# Nagrik AI: Progress Log

BUILD 2036 hackathon (TiE Global Summit / Hack2skill), Frontier 06 "Rise of New India".
**Submit by Sun 29 Nov** (hard deadline Mon 30 Nov). Finale: Indore, 14–15 Dec.
Team: Kavy + Sid (team size: confirm on dashboard).

## ▶ Next steps
> Full step-by-step plan: [BUILD_PLAN.md](BUILD_PLAN.md).
> Already done one of these? Don't worry about it. Skip it, tick it here, and move on.

- [x] Gemini key in `.env.local` (each person uses their own; copy `.env.example`)
- [x] Triage smoke test: `npm run eval` → 7/7 on starter cases (see Log for caveats)
- [x] Push to GitHub: github.com/KAVY-01/nagrik-ai (private, SSH)
- [x] 85-ward GeoJSON + `findWard(lat,lng)` (`npx tsx scripts/ward-check.mts`)
- [ ] **Kavy/Sid: check ward-check results against the official IMC ward map** (Rajwada→58 Emli Bazaar, Vijay Nagar sq→29, Palasia sq→47)
- [ ] Find a sourced ward→zone list for IMC (zones are NOT in the ward data; don't invent them)
- [x] Supabase (Mumbai) + tables + 85 wards loaded + `POST /api/complaints` (each person needs the 3 Supabase values in `.env.local`; ask Kavy)
- [x] Live map `/map` (ward outlines, pins by category, filters, popups, 30 s refresh)
- [x] Twilio account + WhatsApp sandbox (+1 737 221 2163, `join twilio-trial`)
- [x] WhatsApp webhook `/api/whatsapp` (signature check, ack + reply after, location pin + 1/2 follow-ups)
- [x] Twilio Auth Token saved; deployed to Vercel: https://nagrik-ai-ochre.vercel.app (map: /map)
- [x] Meta WhatsApp Cloud API: app "Nagrik AI" (2666182303886777), test number +1 555-174-0332, webhook https://nagrik-ai-ochre.vercel.app/api/meta-whatsapp subscribed to `messages`. Twilio kept as backup.
- [x] First real WhatsApp complaint end to end (photo → AI → NGR-0005 pothole 0.95 → location → "outside IMC" correctly). Kavy's number is a Meta test recipient; Sid still to be added.
- [x] Photo accuracy test: 24/35 (69%) on 35 Hyderabad photos; 16/17 (94%) on clear photos. Details in `eval/RESULTS.md`.
- [x] Try-it page `/try`: photo (shrunk in browser), voice note (recorded as WAV), text, map pin or sample spots; shows the WhatsApp-style reply.
- [x] Officer page `/officer` + automatic fix check (place ≤50 m, time, AI before/after) + citizen yes/no (WhatsApp buttons or Try-it chat)
- [x] `OFFICER_PASSCODE` + long-lived Meta token (expires 27 Jan 2027) in Vercel
- [x] Privacy blur: faces + number plates on every public photo (map card, citizen's after photo); no blurred copy → no photo
- [x] Web form rate limit: 6 per 10 min, 30 per day per IP
- [x] README (architecture diagram, sourced problem, evidence), DEMO.md (3-minute script)
- [x] Bot confirmed working with the long-lived token (28 Nov, 11:40)
- [x] Reused-photo check: officer fix photos fingerprinted; reuse → flagged (eval/FIXCHECK-INDORE.md)
- [x] Installable web app + Android "Share → Nagrik AI" from the gallery (manifest share_target + public/sw.js → /try). iPhone can't do this for web apps.
- [ ] **Kavy/Sid: test on a real Android phone:** open the site in Chrome → Install app (or ⋮ → Add to Home screen) → Gallery → Share → Nagrik AI
- [x] Hyderabad TEST area: complaints there are filed as TEST (not IMC), hidden from public lists; officer can still fix-check them. Turn off with `TEST_AREA=off`.
- [ ] **Kavy: real fix loop in Hyderabad:** report litter on your street → clean it → officer page after-photo at the same spot → tap Yes on WhatsApp
- [x] 34 openly licensed photos for the untested categories: AI 27/34 (79%), 18/20 clear (eval/RESULTS.md Run 2)
- [ ] **Kavy: share the photo-sorting page with one friend outside the team** (https://claude.ai/artifact/4GLgP61KRwsbJ1bKX6HXpz)
- [ ] **Delete the 16 test complaints (NGR-0001…0015)** before real Indore data, once the team agrees
- [ ] Kavy: switch Vercel `META_*` and `OFFICER_PASSCODE` to Sensitive
- [ ] **Kavy: turn on Gemini billing before real citizen photos** (free-tier inputs may be read by Google's human reviewers; see POLISH_LATER.md top item)
- [ ] **Team: one real fix in Indore** (before + after photo of the same spot) to complete a genuine loop
- [ ] Run the outside tests in `TESTING.md`
- [ ] Book a TiE mentor · collect 30–50 real Indore photos into `eval/photos/<category>/` (needed by Thu)
- [ ] **Sid: test the new chat with real keys** (needs `.env.local`): "yo" → greeting; selfie → "not a civic problem"; pothole photo → description + category → location → ticket with authority, address, filed time. Same on WhatsApp after the Vercel token fix.
- [ ] Check the city → municipal body names in `src/lib/place.ts` against each body's website before the finale
- [ ] **Team: add verified official WhatsApp numbers** (ward office, municipal council, gram panchayat) to `src/data/authorities.ts` → `VERIFIED_WHATSAPP`, each with a source. Until then "Send on WhatsApp" opens WhatsApp and the citizen picks who to send it to.
- [ ] Kavy: add `CRON_SECRET` (any long random value) in Vercel → env vars, so only Vercel's scheduler can run the daily overdue reminder (`/api/cron/overdue`, 9:00 IST)
- [ ] Test with real keys: fix link (`/fix/NGR-xxxx?k=…`) upload at the spot; citizen after photo on web ("Fixed? Send an after photo") and on WhatsApp (photo + caption "fixed")

## What we're building
WhatsApp-first AI civic complaint system for Indore. Photo / Hindi-Hinglish voice / text →
AI triage (12 categories) → ward/zone (85-ward GeoJSON) → IMC department + SLA → live map →
officer "after" photo → AI truth-check (photo compare + GPS ≤50 m + timestamp) → citizen ✅/❌.

Stack: Next.js on Vercel · Supabase (Mumbai) · Gemini Flash · Twilio WhatsApp sandbox · Leaflet/OSM.

## Schedule
| Day | Plan | Status |
|---|---|---|
| Tue 24 | Setup + AI triage | in progress |
| Wed 25 | Ward lookup + DB + map | |
| Thu 26 | WhatsApp + Try-it page | |
| Fri 27 | Truth-check + deploy | |
| Sat 28 | Bugs + seed data + video | |
| Sun 29 | README, diagram, impact case, SUBMIT | |

## Accounts
- [x] GitHub (kavy.webs)
- [x] Google AI Studio (Gemini key → `.env.local` only)
- [ ] Supabase (Mumbai region)
- [ ] Vercel
- [ ] Twilio (WhatsApp sandbox)

## Non-code tasks (don't drop these)
- [ ] (12) 5–10 resident interviews
- [ ] (13) 30–50 real Indore photos: **needed by Wed/Thu (Day 3)**
- [ ] (14) "We'd use this" quote from an IMC official or councillor: **by Fri (Day 5)**
- [ ] (15) Book a TiE mentor: **do this now**

## Rules
- No fake demos or stats. Every number in the pitch has an openable source link.
- API keys live only in `.env.local` (git-ignored). Never in chat or commits.

## Log
- **Tue 24 Nov**: Next.js 16 app scaffolded in `~/code/nagrik-ai`. `POST /api/triage` (Gemini Flash; text/photo/voice → 12 categories + department + target SLA) builds. Not yet tested live with a real key. SLA hours in `src/lib/triage.ts` are our placeholders, not official IMC numbers.
- **Tue 24 Nov (cont.)**: `gemini-2.5-flash` is closed to new users → default now `gemini-3.8-flash` with automatic fallback to 3.7 → 3.5 (`GEMINI_FALLBACK_MODELS`), 30 s timeout per try; the answering model is recorded. Eval on 7 starter cases (5 text, 2 **synthetic** macOS Hindi voice): **7/7, but all answered by 3.5-flash** because 3.8 returned 503 "high demand" and 3.7 also failed; latency 23–74 s per case (mostly failed tries). Not a real accuracy number: easy hand-written cases, no photos yet. Ward data: 85 wards, CC0, OpenCity via bharatlas (see `src/data/SOURCES.md`); lookup verified only on 5 smoke points, not against the official map.
- **Tue 24 Nov (DB)**: Supabase migrated (`npm run db:migrate`), 85 wards loaded (`npm run db:wards`); DB ward lookup matches code on 3 landmarks; RLS on for all tables; private `media` bucket. `POST /api/complaints` tested end to end on the local dev server: new complaint (NGR-0001, ward 58 → Health), duplicate within 50 m → +1, accident → 112 reply, Bhopal → outside IMC, no location → awaiting_location, synthetic Hindi voice + Vijay Nagar → NGR-0002 streetlight, ward 29, voice stored. One run failed when every model hit its free quota (429) or timed out; it worked on retry. Primary model now 3.5-flash. Test rows NGR-0001..0003 are in the DB: delete them before seeding real data.
- **Tue 24 Nov (map)**: `/map` built with Leaflet + OSM. Public API `/api/public/complaints` returns only safe fields (no phone hash, transcript or media; pins rounded to ~11 m; duplicates hidden). `/api/public/wards` serves the 85 ward outlines. Checked in the browser: map, 2 pins, stats and the NGR-0001 popup all render; no console errors. Not checked on a phone-sized screen yet.
- **Tue 24 Nov (map v2)**: Mobile-first map: top bar + scrollable category chips, bottom sheet (peek/full, swipe on handle), Google-Maps-style place card when a pin is tapped (map flies the pin above the sheet), locate-me button, tappable stat tiles as filters, list view, Directions link. Speed: one canvas for all pins and wards, polling skips redraws when nothing changed and pauses in background tabs, tiles load when panning stops. Tested in the browser at 375×812 and desktop; no console errors.
- **Tue 24 Nov (WhatsApp)**: Webhook built: checks Twilio's signature (unsigned → 403 verified locally), replies "checking…" at once, then does AI + DB work after the response and sends the result via Twilio's API. Handles photo, voice note (ogg), text, location pins (fills in a complaint waiting for location), and 1/2 replies to "is this about X?". Not tested with real WhatsApp yet: needs a public URL (Vercel).
- **Tue 24 Nov (deploy)**: Live on Vercel (Mumbai region). Checked: /, /map, /api/public/* = 200 in <1 s, DB connected, /api/whatsapp rejects unsigned (403). Twilio sandbox webhook setting is behind "Upgrade" on the new trial console → WhatsApp not connected yet. Decision pending: Meta Cloud API (recommended) vs paid Twilio.
- **Thu 26 Nov**: Meta app created (personal FB login needed; business-only login blocked developers.facebook.com). Token + app secret saved locally and in Vercel. Vercel had silently **blocked every deploy since 24 Nov** because commits were authored by an email not on KAVY-01 → repo now commits as KAVY-01 <kavy.webs@gmail.com>; deploys work. Live: verify handshake OK, webhook registered and active via Graph API. Not yet tested with a real WhatsApp message.
- **Thu 26 Nov (WhatsApp works)**: Real photo via WhatsApp → gemini-3.5-flash-lite in 4.6 s → pothole_road 0.95 → NGR-0005 awaiting location → Hyderabad pin → "outside IMC limits". Flash models were all 503 overloaded → switched to Flash-Lite first (7/7 on starter cases, 2–5 s). Short texts (".", "ok") now get help text without an AI call.
- **Fri 27 Nov**: Eval on 35 real Hyderabad photos (labels proposed by Claude, accepted by Kavy): 24/35 overall, 16/17 clear, 8/18 ambiguous, gemini-3.5-flash-lite, ~2 s per photo. Results in eval/RESULTS.md.
- **Fri 27 Nov (Try-it)**: /try built. Tested locally: text → NGR-0006 drain, ward 58 → Water Work & Drainage; photo → NGR-0007; WAV voice → merged into NGR-0002 (duplicate). Phone layout checked at 375×812. Mic recording not tested on a real phone yet.
- **Fri 27 Nov (Try-it v2)**: /try rebuilt as a WhatsApp-style chat with the bot (Kavy: the first version looked like a government portal). 📎 menu with Camera / Gallery / Location (gallery upload was broken: `capture` forced the camera), mic button records WAV, sample messages, location sheet with map + sample spots, result as a ticket card. Desktop: story column + phone frame. Tested at 375×812 and 1440×900: text → location → NGR-0008 pothole → ward 47 → PWD. Dev badge turned off (it covered the 📎 button).
- **Fri 27 Nov (premium UI)**: Whole site restyled in forest #1F3D2B + sand #E8DCC4 + marigold accent, Geist + Instrument Serif. New home page (was the Next.js template). Chat: forest bubbles, ticket-style result card, smooth animations, Back button closes sheets instead of leaving, chat survives Back/reload (sessionStorage), warning before leaving mid-complaint, no pull-to-refresh bounce. "See it on the live map" opens /map?focus=NGR-xxxx on that complaint. Map: calm sand-toned tiles (OSM + CSS filter; CARTO needs an API key now), palette applied. Tested at 375×812.
- **Fri 27 Nov (design-taste redesign)**: Ran the design-taste-frontend skill. Direction "The well-kept board" (seed 2024835662), palette kept from brand (forest/sand + marigold), type League Spartan + Figtree. Idea: Indore's own complaint tickets and 85 wards become the tiles of the board; live thing = departure board of real complaints from the DB. Home rebuilt as a tile board with 5 credited Indore photos (Wikimedia Commons, CC BY-SA, greyscale). /try: laptop split with story tiles, tablet centred chat panel, location sheet becomes a dialog on wide screens. /map fits Indore into the area not covered by the panel. Inspector: home 0 FAIL (2 WARN defended: user's sand palette; no honest Indore video clip exists in open collections). /try's remaining 2 FAILs are app-screen rules (few pictures, no headline on phone) that don't fit a chat screen.
- **Sat 28 Nov (credible-winner pass)**: Research in `research/RESEARCH.md`: Indore 311 is the official app (3.4★, 8.9K reviews, 10L+ downloads) with a **published 24 h SLA** and officer "resolved" photos; 189/280 reviews are 1–2★ (bugs 81, OTP/login 62, slow 28, ignored 26, photo 17, **marked resolved without fixing 15**). IMC announced a WhatsApp chatbot (Aug 2025; live status unconfirmed). Routing now uses IMC's department names + 24 h target; IMC has 22 zones but no published ward→zone list; IMC's charter page shows no timelines. Built officer queue + fix check + citizen confirm. Tested: unfixed photo at the spot → flagged; unrelated photo 2.4 km away → flagged; wrong passcode 401; wrong citizen token 403/404; confirm before fix 409; 'not fixed' reopens; 'yes' closes (status set directly on test complaint NGR-0011 to test the code path; no real passing photo exists yet). `TESTING.md` has 4 outside-tester protocols.
- 28 Nov: Privacy blur (Gemini finds faces/plates, sharp pixelates; tested on Hyderabad photos, plates unreadable) wired into filing, fix upload, map card and citizen view. Per-IP rate limit on web form (migration 004). README rewritten for judges + DEMO.md.
- 28 Nov: Tested our AI fix check on Smart City Indore's before/after photos (eval/FIXCHECK-INDORE.md): AI 'same place' unreliable alone; site reuses one after photo for two streets → added photo fingerprint reuse check (migration 005).
- 28 Nov: Share-from-gallery on Android (installable app, service worker catches the shared photo, opens it in the chat; photo stays on the phone until sent). Tested in headless Chrome: installable, no manifest errors, photo + text arrive in chat.
- 28 Nov: Welcome message: namaste emoji removed, full Hindi version added (WhatsApp + /try).
- 28 Nov: Hyderabad TEST area (migration 006). 34 open photos (Wikimedia, credited) → AI 27/34, all 10 civic categories now covered. Photo-sorting page for an outside labeller.
- 28 Nov evening: Dark product-led website, ChatGPT-style chat with step tracker, easy location (current/search/map) + WhatsApp Send-location button. Live bot can't reply: Vercel META_WA_TOKEN is the expired short-lived token; replace with the 60-day one from .env.local and redeploy. Handoff in HANDOFF.md.
- 28 Nov night (Sid): Chat now reads what you send before asking where (new `/api/understand`): greetings like "yo" get a greeting (no AI call), non-problems are told nothing was filed, photos are described back ("In your photo I can see…") with the category. The AI answer is signed, so filing reuses it (no second AI call). Works anywhere in India: Indore keeps ward + IMC departments + 24 h target; other cities get their municipal body (11 big cities named, else "local municipal body for <city>"), plain department types and no invented deadline; outside India is refused (`src/lib/place.ts`, Photon reverse lookup, no new DB columns — stored in the event payload). Ticket and WhatsApp receipt now show routed-to body, department, ward/area, address, filed date+time (IST) and fix-by. Fixed home page freeze after leaving the chat (Next keeps the hidden chat mounted, so the `html:has(.app-screen)` scroll lock stayed on → now a class added/removed by the chat). Phone bottom tab bar (Home · Report · Map · WhatsApp) and WhatsApp buttons on home + chat. Tested locally without keys: greetings, place lookup (Indore, Mumbai, Delhi, Jabalpur, Hyderabad test box, London), signature checks, home scroll after leaving chat, ticket layout at 375×812, `npm run build` passes. AI + DB paths NOT tested yet (no `.env.local` on Sid's Mac).
- 28 Nov night (Sid, part 2): Pushed part 1 (0806e1e). Then: (1) Any spot in India → its body: Indore = IMC wards; city = municipal corporation; town = municipal council / nagar panchayat; village, outskirts, hills, desert = gram panchayat with block/tahsil; every place gets District Collector as escalation (Nominatim/OSM, Photon fallback). Tested on 9 places: Indore, Mumbai, Dewas, Kedarnath, Manali, Mhow outskirts, Barmer desert, Bihar village, Spiti. (2) Contacts: `src/data/authorities.ts` has only sourced channels (IMC 311 + call centre, MP CM Helpline 181, Swachhata-MoHUA for towns/cities, eGramSwaraj for villages, CPGRAMS everywhere); no invented officials' numbers. (3) "Send on WhatsApp" from the citizen's own WhatsApp: wa.me link with the complaint, photo link, map pin, deadline and a private fix link. (4) Fix link page `/fix/[id]?k=` (HMAC key, nothing stored): whoever fixes it uploads an after photo → same fix check as the officer page → citizen asked to confirm. (5) Citizen's own after photo (web button, WhatsApp photo + "fixed") → AI before/after + time + reuse check → closed if fixed, else reasons. (6) Outside Indore the target is Nagrik AI's own 7 days, labelled as not official; IMC keeps its published 24 h. Build passes; AI + DB paths still untested (no `.env.local` on Sid's Mac).
- 28 Nov night (Sid, live test on nagrik-ai-ochre.vercel.app after deploy ca24ffd): "yo" → greeting, nothing filed ✓. "cricket score" → not civic, nothing filed ✓. Text streetlight complaint → described + category → address search "Palasia Square" → NGR-0020, IMC, ward 47, Electricity & Mechanical, filed time, 24 h fix-by, Commissioner escalation, WhatsApp handoff message with fix link ✓. Khan river photo → described ("grey, polluted water and white foam…") → drain/sewer ✓. Bus photo → not civic ✓. Fix link: wrong key refused ✓; wrong photo 3 km away → flagged (place + AI) ✓. Citizen after photo (unrelated) → still open with reason ✓. Village near Mhow → NGR-0021 routed to Gram Panchayat of Panda (Mhow), 7-day target, District Collector Indore ✓. Not tested: a genuine passing fix photo at the spot, anything on WhatsApp (token still expired). **Test complaints to delete before submitting: NGR-0020 (flagged by the test), NGR-0021.**
- 28 Nov night (Sid, part 3): Home "How it works" now shows the new flow (bot says what it understood, ticket with routed-to body + filed time + escalation, "send from your WhatsApp"); no more "Got it". WhatsApp receipt uses a short link `/s/NGR-xxxx/<key>` (key = fix key) instead of a 1,000-character wa.me link. Map was locked to Indore (maxBounds + minZoom 11), so complaints elsewhere were invisible: now India-wide with an "All India / Indore" button. Overdue: web chat shows "missed its deadline → Escalate on WhatsApp" (ready message to the District Collector / Commissioner); daily Vercel cron `/api/cron/overdue` sends WhatsApp users one reminder (Meta's 24 h window may block old chats; logged as `overdue_nudge`). Officer page: filter by authority (IMC, councils, gram panchayats) and the plain department types used outside Indore.
- 28 Nov night (Sid, part 4): **Urgent option.** "🚨 Urgent? Danger to people" button in the chat; danger words (live wire, open manhole, fallen tree, flooding, "turant", "khatra"…) or a high-severity hazard also make it urgent (code decides). Urgent = Nagrik AI's 4-hour target (labelled, not official), red URGENT ticket with Call 112 + local helpline, authority message starts "🚨 URGENT" and the escalation office is told at once, top of the officer queue, badge on map + home list. Fixed: hazards like "current lag sakta hai" used to get only "call 112" and were never filed; now a person-at-risk still gets 112 only, a hazard is filed as urgent with the 112 note. Fixed: a second complaint in the same web chat didn't show the location buttons.
- 28 Nov night (Sid, live test of urgent, deploy 726ecc5): "live wire hanging… current lag sakta hai" → understood as hazard, marked URGENT ✓; "accident… chot lagi" → call 112 only, not filed ✓; filed urgent at Rajwada → **NGR-0023** (test, delete before submitting): IMC, 4-hour target, Commissioner told at once, short WhatsApp link ✓. Urgent button toggles in the chat ✓. Note: the AI put the live wire under Zonal Office (hazard), not Electricity & Mechanical.
- 28 Nov night (Sid): Electrical hazards (live wire, sparking pole, transformer, "karant", "तार", "बिजली") now route to Electricity & Mechanical (outside Indore: "Street lighting / electrical") instead of Zonal Office. Plain-code word check on the message, voice transcript and AI summary.
- 28 Nov night (Sid): POLISH_LATER.md tidied and sorted by priority (before submitting / before finale / fix-check limits / scale; done items ticked). New top item: Gemini free-tier terms say inputs may be read by human reviewers and not to send personal info → billing needed before real citizen photos. Fixed: web complaints with an unsure category no longer get stuck in "Is this about X? 1/2" (web citizens see the type before sharing the place and can correct it).
- 29 Nov: Mobile speed pass; Clean-city green palette; pixel design system (TypeSafe/Jev-inspired) across the site and chat; thinner pixel font (DotGothic16); smooth nav glide. Mentor email sent to Hack2skill. HANDOFF.md updated.

## 29 Nov 2026 (evening) — more Gemini models
- New `src/lib/gemini.ts`: one shared model list used by triage, privacy blur and fix check. Order: 3.5-flash-lite > 3.1-flash-lite > 3.6-flash > 4-hydrogen > 3.8-flash > 3.7-flash > 3.5-flash (each has its own free-tier limit).
- Tested each with a photo, a Hindi voice note and the blur prompt: all exist on our key; 3.8/3.7/4-hydrogen were busy (503) at times, 3.5-flash is slow (up to ~30 s). Not available on our key (404): 2.5-flash-lite, 3-flash-preview, 3.1-flash-lite-preview, *-latest aliases.
- Time budget per call (triage 24 s, blur 20 s, fix check 35 s) so trying many models never breaks the route time limit. A model that answers busy/rate-limited/timeout is skipped for 60 s.
- Forced-failure test (first model broken) → switched to the next model in ~2 s.
- Later the same evening: `gemini.ts` rebuilt for speed + reliability. Racing (if the first model hasn't answered in 3 s the next starts too; first valid answer wins), instant switch on errors, our own per-minute pacing (free tier: Flash-Lites 15/min + 500/day, others 5/min + 20/day; read from AI Studio → Rate limit), daily-limit cool-down until Google's reset, backup models run with minimal thinking (3.6 Flash: ~5 s → ~2 s).
- Measured: text 1.0 s, voice 2.0 s, photo complaint incl. blur 2.1–2.8 s (was 3.7 s). Main model forced stuck for 12 s → answer in 8 s. Simulated: busy main → 1.7 s; both Flash-Lites busy → 2.0 s; everything down → clean "busy, try again" in 6 s.


- 29 Nov night: judge audit fixes. WhatsApp buttons say "pilot testers only" and point judges to the web chat; outside-Indore complaints show their local body (e.g. Gram Panchayat of Panda); fix-link page in pixel style; README "Judge it in 3 minutes"; MIT LICENSE; team docs moved to docs/team/; DEMO.md opens with the fake fix being flagged.

- 29 Nov late: 24-hour target everywhere (IMC's published one in Indore, Nagrik AI's own elsewhere; urgent stays 4 h). WhatsApp/web receipt rewritten: bold title, one-line summary, short label lines.

- 29 Nov late: web chat asks for the location by itself right after the problem is understood (browser Allow pop-up); Allow → sent and filed automatically; Block or rough (>300 m) → buttons stay. Tested allow/deny/rough with filing stubbed.

- 29 Nov late: 5th fix check "Real photo": AI labels in the file (IPTC trainedAlgorithmicMedia, "Made with Google AI", OpenAI/Midjourney/etc.; browser scans the original before shrinking), Gemini ✦ watermark via an enlarged bottom-right crop given to the vision model, AI tells; pixel grain (Immerkær) only as a hint. Tests: labelled file caught; sparkle caught; 6/6 real photos passed; real-photo grain 1.23–15.6 vs over-smooth copy 0.44.

- 30 Nov: reliability for judging. Example buttons answered from a saved real AI answer (instant, no quota); repeated texts cached 24 h; if every model is down, text complaints are sorted by keywords (confidence 0.55, bot says it is not fully sure). Simulated all-models-down: examples 0.00 s, keyword complaints filed, non-problems still get the friendly busy message. Quota check 30 Nov evening: Flash-Lite 2/500 used.
