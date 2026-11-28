# Polish later (after the prototype works)

Prototype first. These are known catches to fix in the polish pass (Sat 28). Add to this list, don't fix now unless blocking.

- [ ] **AI speed + free quota**: 3.8/3.7-flash gave 503 (overloaded) then 429 (free quota used up). Switched primary to 3.5-flash (16–34 s per complaint, still slow for WhatsApp). One complaint failed when all 3 models failed. Before demo: billing/Cloud trial, re-measure, consider a faster Lite model.
- [ ] **Real accuracy number**: current 7/7 is easy hand-written cases + 2 synthetic voices. Need real Indore photos + real voice notes.
- [ ] **Ward check**: verify Rajwada→58, Vijay Nagar sq→29, Palasia sq→47 against the official IMC ward map.
- [ ] **Zones**: ward→zone list for IMC needs a source. Not in ward data.
- [x] ~~SLA placeholders~~ → IMC's published 24 h 311 SLA (smartcityindore.org/311-app).
- [ ] **Free-tier limits / demo day**: check quota in AI Studio; add billing or Cloud trial before demo.
- [ ] **Privacy**: check Google's terms on whether free-tier inputs are used to improve its products before sending real citizen photos.
- [ ] **Media test**: only a voice note has been stored so far; no real photo through the full pipeline yet.
- [ ] **Map on a real phone**: tested in a 375×812 emulator only; check on a real phone over HTTPS (needed for locate-me) after deploy. Swipe on the sheet handle not tested with a real finger.
- [ ] **Twilio trial limits (big for the demo)**: sandbox number +1 737 221 2163, code `join twilio-trial`; only **100 free messages** and only **one verified recipient active at a time**. Judges can't text the bot themselves → the web Try-it page is how they test. For the finale: upgrade Twilio or move to Meta Cloud API.
- [ ] **Meta permanent token**: the dashboard's temporary token expires quickly (Meta docs). Before demo, create a System User token (Business Settings → System users) with whatsapp_business_messaging + whatsapp_business_management.
- [ ] **Meta Graph API version**: set to v23.0 (from Meta's own get-started sample); docs also mention v26.0. Confirm/bump via `META_GRAPH_VERSION`.
- [ ] **Meta government/political use rules**: WhatsApp Business terms link "government and political use restrictions". Read before any real launch with IMC.
- [ ] **Vercel 2FA**: Vercel prompted to set up an authenticator app; do it (the account holds all keys).
- [ ] **Vercel: META_WA_TOKEN / META_APP_SECRET / META_VERIFY_TOKEN were saved as "Config" (readable), not "Secret"**. Re-add them as Secret type (Vercel flags them "Needs Attention").
- [ ] **Lite vs Flash accuracy**: switched to gemini-3.5-flash-lite (Flash models gave 503 overload; Lite answers in 2–5 s). Both Lite models 7/7 on starter cases; compare on the real photo eval.
- [ ] **Prompt tuning from photo eval** (eval/RESULTS.md): pothole vs drain/manhole and rubble vs garbage confusions; wrong answers still had 0.75–0.95 confidence, so consider always asking the citizen to confirm the category (one tap) instead of relying on the 0.7 threshold. Re-run `npm run eval -- photo` after changes.
- [ ] **More eval categories**: no photos yet for water leak, toilet, dead animal, dustbin, garbage van.
- [x] **Abuse protection on /api/complaints** (done 28 Nov: 6/10 min, 30/day per IP) (public, calls Gemini): add a simple rate limit per IP and mark /try entries as demo (`channel=web`) so they can be filtered or cleared.
- [ ] **Test data cleanup**: NGR-0001…0007 are test complaints; delete before seeding real demo data.
- [ ] **Remove "Coming next" tags** on step 03 (home + /try) once the officer page + fix-check is built.
- [ ] **OSM tile usage**: fine for a demo; for real traffic use a tile provider with a key (CARTO now needs one).
- [ ] **Photo licences**: home uses 5 CC BY-SA photos from Wikimedia Commons, credited in the footer (shown greyscale via CSS, files unaltered). Keep credits if images change.
- [ ] **Home page copy to confirm**: department-to-category mapping and "12 hours to 7 days" target (placeholders until IMC SLAs are sourced).
- [ ] **WhatsApp "Is it fixed?" after 24 h**: Meta only allows free-form messages within 24 h of the citizen's last message. Production needs an approved utility template for the fix question.
- [ ] **Officer auth**: one shared demo passcode (`OFFICER_PASSCODE`). Real deployment: per-officer IMC logins.
- [ ] **Clean test data before the demo**: NGR-0001…0011 (NGR-0001 is flagged and NGR-0011 closed by tests).
- [ ] **Sid's GitHub**: own account for commit credit (currently shared KAVY-01 login).
- [ ] Blur is AI-detected: a missed face/plate would show. Spot-check public photos before the demo; consider a stricter fallback (blur whole lower third if a vehicle is detected but no plate).
- [ ] Blur runs even for complaints that end as emergency/duplicate (one wasted AI call); fine at demo scale.
- [x] (done 28 Nov; heavy crops still pass) **Duplicate "after" photo check:** an officer could reuse one after photo for several complaints (seen on Smart City Indore's own before/after page: one photo used for two streets). Store a perceptual hash of every after photo; flag if it matches an earlier one. See `eval/FIXCHECK-INDORE.md`.
- [ ] AI `same_place` is unreliable alone (accepted a different street); keep GPS as the deciding place check and tell supervisors the AI place answer is advisory.
- [ ] Photos with no EXIF time fall back to upload time, so an old photo (e.g. from 2020) passes the time check. Consider requiring the in-app camera for officers, or flag "no photo time" as a warning.
- [ ] WhatsApp "Send location" button (interactive location_request_message) not yet seen on a real phone; falls back to plain text if Meta rejects it.
