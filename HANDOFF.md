# Nagrik AI — handoff brief (28 Nov 2026, evening)

Paste this whole file into Claude Code inside `~/code/nagrik-ai` (after `git pull`). Also read `CLAUDE.md`, `PROGRESS.md`, `POLISH_LATER.md`, `README.md`, `TESTING.md`, `research/RESEARCH.md`, `eval/RESULTS.md`.

## What it is
WhatsApp-first AI civic complaint system for Indore. BUILD 2036 (TiE × Hack2skill), Frontier 06. **Submit by Sun 29 Nov 2026** (hard deadline Mon 30). Finale in Indore 14–15 Dec. Team: Kavy + Sid.

Citizen sends photo / Hindi-Hinglish voice / text on WhatsApp → Gemini reads it (12 categories) → code finds the ward (85 IMC wards, Turf) + IMC department + IMC's 24 h target → public live map → officer uploads after-photo → **fix check** (place ≤50 m, taken after complaint, AI before/after, photo not reused) → citizen taps Yes/Not fixed (reopens on "no").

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
- Migrations: `npm run db:migrate` (001–006 applied). Eval: `npm run eval -- <filter>`.

## Key files
`src/lib/`: `triage.ts` (Gemini + IMC routing), `complaints.ts` (createComplaint, attachLocation, confirmCategory, ASK_LOCATION), `inbox.ts` (WhatsApp logic, HELP text), `meta.ts` (send text/buttons/location request), `fixcheck.ts`, `fixloop.ts` (officer queue, submitFix, reuse check, citizenConfirm), `privacy.ts` (face/plate blur → `blurred_path`), `phash.ts`, `ward.ts` (+ Hyderabad TEST area, `TEST_AREA=off` disables), `ratelimit.ts`, `secure.ts`.
API: `/api/complaints` (web filing, rate-limited), `/api/meta-whatsapp` (webhook), `/api/officer/...`, `/api/public/complaints` (+`/[id]/photo` blurred only), `/api/geocode` (Photon, Indore bbox).
UI: `src/app/page.tsx` (home, dark "room" design, graphite #18191b + orange #ff4a1f, Switzer font from fontshare), `src/components/TryChat.tsx` (ChatGPT-style chat: sidebar with 3-step tracker, centred empty state), `LocationSheet.tsx` (current location / address search / spots / map), `ComplaintMap.tsx` (Google-Maps-style trackpad on desktop), `OfficerConsole.tsx`, `src/app/research/page.tsx`. PWA + Android "Share → Nagrik AI" (`manifest.ts`, `public/sw.js`).

## State right now
Done and live: full loop, officer page + fix check + reuse check, blur, rate limit, test area, PWA share target, research page, README + DEMO.md, eval (34/37 clear photos, 51/69 overall, all labelled by us), location UX.

**BROKEN NOW — fix first:** the live WhatsApp bot receives messages but cannot reply. Cause (diagnosed): Vercel's `META_WA_TOKEN` is the short-lived Meta token (expired). The 60-day token (valid to 27 Jan 2027) is in Kavy's `.env.local`. Fix: Vercel → nagrik-ai → Settings → Environment Variables → `META_WA_TOKEN` → paste the `.env.local` value (mark Sensitive) → Redeploy → send "hi". Then test the new WhatsApp "Send location" button (send a text-only complaint). Sending with the right token was verified from local.

## Still to do (in order)
1. Fix the Vercel token (above) and test the WhatsApp Send-location button on a phone.
2. Check what Hack2skill's submission form needs (video? slides? public repo? team size) and do it.
3. One genuine before/after fix (can be in Hyderabad TEST area: report litter, clean it, officer after-photo from same spot, tap Yes).
4. Record the 3-minute demo video (`DEMO.md`).
5. Delete the 17 test complaints (NGR-0001…0017) before submitting — only when Kavy says so.
6. Outside tests (`TESTING.md`): friend labels photos via the sheet; 5 resident tests; PageSpeed.
7. Before finale: IMC/councillor or resident quote, TiE mentor, switch Vercel META_* / OFFICER_PASSCODE to Sensitive, add Sid as Meta test recipient, `TEST_AREA=off`.
See `POLISH_LATER.md` for known weaknesses (EXIF-less photos pass time check, AI same-place unreliable, heavy crops beat reuse check, etc.).

## Rules (from Kavy)
Never fake demos or statistics; every number needs a source. Keep `PROGRESS.md` updated with a dated log. Explain things in plain, simple words; end every reply with a one-line **TL;DR:**. The /try chat stays ChatGPT style; the website is product-led and must make the project obvious to judges in seconds.
