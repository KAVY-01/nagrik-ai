# Nagrik AI — handoff brief (updated 29 Nov 2026, afternoon)

Paste this whole file into Claude Code inside `~/code/nagrik-ai` (after `git pull`). Also read `CLAUDE.md`, `docs/team/PROGRESS.md`, `docs/team/POLISH_LATER.md`, `README.md`, `TESTING.md`, `research/RESEARCH.md`, `eval/RESULTS.md`.

## What it is
WhatsApp-first AI civic complaint system for Indore. BUILD 2036 (TiE × Hack2skill), Frontier 06. **Hack2skill prototype submission closes Mon 30 Nov 2026, 11:59 PM IST** (confirmed on the dashboard). Judging 30 Nov–4 Dec, finalists Sat 5 Dec, finale Indore Mon 14 Dec, winners Tue 15 Dec. Team: Kavy + Sid.

Citizen sends photo / Hindi-Hinglish voice / text on WhatsApp (or the web chat) → Gemini reads it and says what it understood (12 categories; selfies/"hi" never filed) → location (current location, address search, map, or WhatsApp's Send-location button) → code routes it: Indore = 85 IMC wards + IMC department + 24 h target; elsewhere in India = its city corporation / town council / gram panchayat with Nagrik AI's own 24-hour target; urgent = 4 h + call 112/helpline → public live map → citizen forwards the ready message to officials on WhatsApp → whoever fixes it uploads an after-photo via a fix link → **fix check** (place ≤50 m, taken after, AI before/after, photo not reused) → citizen taps Yes/Not fixed (reopens on "no"); overdue complaints escalate.

## Links
- Live: https://nagrik-ai-ochre.vercel.app (`/try` web chat, `/map`, `/map?test=1`, `/officer`, `/research`)
- Repo: github.com/KAVY-01/nagrik-ai (private). Commits must be authored `KAVY-01 <kavy.webs@gmail.com>` or Vercel Hobby blocks the deploy.
- WhatsApp test bot: +1 555-174-0332 (Meta test number; only verified test recipients get replies — Kavy's number is added, Sid's is not yet).
- Officer passcode: in `.env.local` as `OFFICER_PASSCODE` (ask Kavy; never commit it).
- Photo-sorting sheet for an outside labeller: https://claude.ai/artifact/4GLgP61KRwsbJ1bKX6HXpz (Kavy must share it).

## Stack and gotchas
Next.js 16.4 (App Router, Turbopack, `cacheComponents`), React 19, Tailwind v4, TypeScript. Supabase Postgres+PostGIS (Mumbai) via `postgres` driver; private storage bucket `media`. Gemini via `@google/genai` (primary `gemini-3.5-flash-lite`, fallbacks in env). Meta WhatsApp Cloud API (Graph v23). Vercel (bom1).
- `export const runtime` breaks the build. Route params are a Promise.
- Dev server does not reload `globals.css`: kill it, `rm -rf .next`, restart.
- Running `npm run build` while `next dev` runs breaks dev: restart dev after.
- Keys only in `.env.local` (git-ignored) and Vercel. Never in chat or git. Claude must not paste keys into websites — the human does.
- Pixel CSS lives in `@layer components` in `globals.css` (unlayered CSS would override Tailwind `hidden`). next.config `images.qualities` must list any `quality` used (55, 75).
- Migrations: `npm run db:migrate` (001–006 applied). Eval: `npm run eval -- <filter>`.

## Key files
`src/lib/`: `triage.ts` (Gemini + IMC routing), `complaints.ts` (createComplaint, attachLocation, confirmCategory, ASK_LOCATION), `inbox.ts` (WhatsApp logic, HELP text), `meta.ts` (send text/buttons/location request), `fixcheck.ts`, `fixloop.ts` (officer queue, submitFix, reuse check, citizenConfirm), `privacy.ts` (face/plate blur → `blurred_path`), `phash.ts`, `ward.ts` (+ Hyderabad TEST area, `TEST_AREA=off` disables), `ratelimit.ts`, `secure.ts`.
API: `/api/complaints` (web filing, rate-limited), `/api/meta-whatsapp` (webhook), `/api/officer/...`, `/api/public/complaints` (+`/[id]/photo` blurred only), `/api/geocode` (Photon, Indore bbox).
UI and design (current, approved by Kavy — keep it):
- **Design system = pixel art, inspired by typesafe.ai (Jev), in the "Clean-city green" palette**: ground #F4F6F1, deep green ink/buttons #12372A, lime accent #8BCB4A (+ #5E9A2A, pale #D9F2C4), white cards. Fonts (next/font in `src/app/layout.tsx`): **DotGothic16** = thin pixel headings/buttons (`.font-pixel`, `font-display`, `.disp`), **VT323** = bitmap labels/window titles (`.font-bit`), **Inter** = reading text. Building blocks: `src/components/Pixel.tsx` (`Win` retro window with striped title bar, `PixelIcon` 8x8 bitmap icons, `Bit` label) and `globals.css` (`.win`, `.px-btn` chunky pressable buttons with hard shadow, `.dither` lime dot clouds, `.px-dash`) inside `@layer components`.
- `src/app/page.tsx` (home for judges): hero → How it works (4 step windows) → See one complaint go through (chat / ticket / fix_check windows, lime section) → Try it: you decide (`home/StatesDemo.tsx`, clickable) → Why this exists (189/280 + reviews chart) → Open right now (`home/LiveBoard.tsx`, real data) → Tested honestly + privacy → CTA → footer. `home/NavLinks.tsx` = eased smooth scroll + scroll-spy highlight.
- `src/components/TryChat.tsx` (web chat): ChatGPT layout (sidebar with 3-step tracker, centred "What's the problem?" empty state) in pixel style. `LocationSheet.tsx` = current location / Indore address search (`/api/geocode`, Photon) / spots / map. `TryChatLoader.tsx` paints the first screen instantly.
- Also: `ComplaintMap.tsx` (Google-Maps-style trackpad, all-India view), `OfficerConsole.tsx`, `FixUpload.tsx` (fix link), `AppTabBar.tsx` (phone tab bar), `src/app/research/page.tsx`, PWA + Android Share target (`manifest.ts`, `public/sw.js`). Sid's newer logic: `understand.ts`, `place.ts` (India-wide bodies), `handoff.ts`, `fixForm*.ts`.

## State right now
Done and live: full loop (India-wide), officer page + fix links + fix check + reuse check, urgent option, overdue escalation, blur, rate limit, Hyderabad test area, PWA share target, research page, README + DEMO.md, eval (34/37 clear, 51/69 overall, labelled by us), easy location, mobile speed (chat first screen 0.6 s on slow 4G), pixel redesign, smooth nav. All pages load live; `tsc` and build are clean.

**Check first:** was Vercel's `META_WA_TOKEN` replaced with the 60-day token from `.env.local` and redeployed? If the live bot still doesn't reply to "hi", that's why (diagnosed: the webhook receives; sending fails; sending with the `.env.local` token works). Then test the WhatsApp "Send location" button with a text-only complaint.
Mentor: there is no booking on the Hack2skill dashboard. Kavy emailed support+build2036@hack2skill.com on 28 Nov asking how to book; watch kavy.webs@gmail.com for the reply.

## Still to do (in order)
1. Confirm the WhatsApp token fix (above) and test the Send-location button on a real phone.
2. Open the Hack2skill Submissions form (dashboard → Build 2036 → Submissions), check exactly what it needs (video, deck, repo link, public repo?) and submit before **Mon 30 Nov 11:59 PM IST**.
3. Record the 3-minute demo video (`DEMO.md`; update it to the current site and flow).
4. Turn on Gemini billing (the free tier lets Google read inputs; photos reach Gemini before blurring) or say so honestly; check quota.
5. Vercel: 2FA, keys as Sensitive, add `CRON_SECRET` (daily overdue job).
6. Delete the test complaints (NGR-0001 onward) before submitting, only when Kavy says so.
7. One genuine before/after fix (Hyderabad TEST area is fine) for the demo.
8. Before the finale: outside tests (`TESTING.md`, photo-sorting sheet), resident/IMC quote, add Sid as a Meta test recipient, `TEST_AREA=off`, approved WhatsApp templates + a real business number.
See `POLISH_LATER.md` (sorted by priority) for known weaknesses.

## Rules (from Kavy)
Never fake demos or statistics; every number needs a source. Keep `PROGRESS.md` updated with a dated log. Explain things in plain, simple words; end every reply with a one-line **TL;DR:**. Kavy approved the current pixel design ("nailed it"): change only what is asked, keep the palette and pixel style, keep fonts thin and readable. The website must make the project obvious to judges in seconds; the chat keeps the ChatGPT layout in pixel style.
