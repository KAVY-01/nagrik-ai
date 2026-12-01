# Polish later (after the prototype works)

Known weak spots. The prototype works end to end; these are what to fix next, most urgent first.
Add to this list rather than fixing mid-build unless it blocks. Tidied 28 Nov night (Sid); re-checked 29 Nov evening.

## 🔴 Before submitting (Sun 29 Nov) — only Kavy/Sid can do these
- [ ] **Privacy: Gemini free tier.** Google's terms for unpaid Gemini API use: inputs may be used "to provide, improve, and develop Google products", "human reviewers may read, annotate, and process your API input and output", and "Do not submit sensitive, confidential, or personal information to the Unpaid Services" ([Gemini API terms](https://ai.google.dev/gemini-api/terms), read 28 Nov). Citizen photos (faces, plates) go to Gemini *before* blurring. → Turn on billing (paid tier) before real citizen photos, and say so honestly in the pitch.
- [x] **WhatsApp token**: fixed; the live bot replied and filed NGR-0026 from WhatsApp on 29 Nov.
- [ ] **Vercel security**: set up 2FA (the account holds all keys); re-save `META_WA_TOKEN`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `OFFICER_PASSCODE` as Sensitive (Vercel flags them "Needs Attention"). (`CRON_SECRET` ✅ added as a Secret on 29 Nov; the overdue job now refuses calls without it.)
- [ ] **Delete test complaints NGR-0001 … NGR-0029** (all are team tests, incl. fake-fix tests and the Hyderabad test area) — only once the team agrees. The home page now says honestly that most live complaints are our tests.
- [ ] **Real phone check**: WhatsApp "Send location" button ✅ works (29 Nov). Still to try: map locate-me, sheet swipe, mic recording, Android "Share → Nagrik AI".
- [ ] **Free quota on demo day**: check Gemini quota in AI Studio; 503/429s happened before (one complaint failed when all 3 models failed). Billing (above) fixes both.

## 🟠 Before the finale (14–15 Dec)
- [ ] **Admin delete (after judging, not before 5 Dec)**: code is live (officer view → "Delete complaint (admin only)"), but Vercel has no matching `ADMIN_PASSCODE` yet (two saves didn't stick; live API returns 401). Add it as a Secret from `.env.local`, redeploy, test with a missing id (expect 404).
- [ ] **Bot can't message officials itself**: Meta only allows business-initiated messages with approved templates, and the test number only reaches verified testers. Today the citizen forwards from their own WhatsApp. → Approved utility templates (also needed for "Is it fixed?" after 24 h and the overdue reminder) + a real business number.
- [ ] **Verified official contacts**: `src/data/authorities.ts` → `VERIFIED_WHATSAPP` is empty. Add ward offices / councils / panchayats one by one, each with a source.
- [ ] **Meta permanent token**: create a System User token (Business Settings → System users) with whatsapp_business_messaging + whatsapp_business_management; the 60-day token ends 27 Jan 2027.
- [ ] **Meta government/political use rules**: read WhatsApp Business "government and political use restrictions" before any real launch with IMC.
- [ ] **Real accuracy number**: eval is on photos we labelled ourselves (34/37 clear, 51/69 overall). Get an outside labeller (photo-sorting page) and real Indore photos + real voice notes. No photos yet for water leak, toilet, dead animal, dustbin, garbage van.
- [ ] **Prompt tuning** (eval/RESULTS.md): pothole vs drain/manhole and rubble vs garbage confusions; wrong answers still had 0.75–0.95 confidence. (Web chat now shows the type before filing and lets the citizen correct it; WhatsApp still asks "1/2" only below 0.7.)
- [ ] **Ward check**: verify Rajwada→58, Vijay Nagar sq→29, Palasia sq→47 against the official IMC ward map.
- [ ] **City → body names** in `src/lib/place.ts`: check each against the body's own website.
- [ ] **Officer auth**: one shared passcode (`OFFICER_PASSCODE`), now shown on the sign-in page for judges (anyone can upload fix photos; the fix check still runs). Before a real launch: per-officer logins per body, and remove the shown passcode.
- [ ] **Sid's GitHub credit**: commits are authored KAVY-01 (Vercel Hobby blocks other authors).

## 🟡 Known limits of the fix check
- [ ] AI `same_place` is unreliable alone (accepted a different street) → GPS stays the deciding place check; tell supervisors the AI place answer is advisory.
- [ ] Photos with no EXIF time fall back to upload time, so an old photo passes the time check. → Require the in-app camera for officers, or flag "no photo time".
- [ ] Heavy crops can beat the reused-photo fingerprint check.
- [ ] Citizen after photos sent on WhatsApp have no GPS (WhatsApp strips it), so the place check is skipped for the citizen's own photo; AI before/after + time + reuse still apply.
- [ ] Fix links are bearer links: anyone the message is forwarded to can upload a fix photo. The fix check + citizen confirmation still guard closing.
- [ ] Blur is AI-detected: a missed face/plate would show. Spot-check public photos; consider blurring the lower third when a vehicle is seen but no plate.

## 🟢 Scale and data sources
- [ ] Outside Indore there is no department login and no published deadline; the receipt says "routed to", not "delivered to", and the 7-day / 4-hour targets are Nagrik AI's own.
- [ ] Rural detection uses OpenStreetMap tags (city/town/village); some places are tagged wrong.
- [ ] Nominatim policy: max 1 request/second; OSM tiles: fine for a demo. Production needs a geocoder and tile provider with a key.
- [ ] IMC zones: ward→zone list needs a source (not in the ward data).
- [ ] Hyderabad TEST box wins over GHMC routing; set `TEST_AREA=off` once real Hyderabad complaints should go to GHMC.
- [ ] Meta Graph API version is v23.0 (`META_GRAPH_VERSION`); confirm/bump.
- [ ] Blur runs even for complaints that end as emergency/duplicate (one wasted AI call); fine at demo scale.
- [ ] Photo licences: home uses CC BY-SA photos from Wikimedia Commons, credited in the footer. Keep credits if images change.

## ✅ Done
- [x] SLA placeholders → IMC's published 24 h 311 SLA (smartcityindore.org/311-app).
- [x] Rate limit on web filing (6 per 10 min, 30/day per IP) and on chat reading.
- [x] Reused "after" photo check (perceptual hash), see eval/FIXCHECK-INDORE.md.
- [x] Twilio sandbox limits → no longer relevant: the bot runs on Meta's WhatsApp Cloud API (Twilio kept as backup).
- [x] "Coming next" tags removed; "12 hours to 7 days" copy replaced by sourced/labelled targets.
- [x] Map opened only on Indore → India-wide with an "All India" button (28 Nov).
- [x] Web "Is this about X?" dead end → web citizens see the type before sharing the place and can correct it; WhatsApp keeps 1/2 (28 Nov).
- [x] Real photo through the AI on the live site (Khan river photo described and sorted, 28 Nov).
