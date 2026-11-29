# Nagrik AI

**Report a civic problem by sending a WhatsApp message. It stays open until the fix is proven.**

BUILD 2036 (TiE Global Summit × Hack2skill), Frontier 06 "Rise of New India". Built for Indore, works anywhere in India.

| Try it | Link |
|---|---|
| Website (start here) | **https://nagrik-ai-ochre.vercel.app** |
| Web chat, same bot as WhatsApp (no phone needed) | [/try](https://nagrik-ai-ochre.vercel.app/try) |
| Live public map | [/map](https://nagrik-ai-ochre.vercel.app/map) |
| Officer view | [/officer](https://nagrik-ai-ochre.vercel.app/officer) (demo passcode **1234**, also shown on the page) |
| Research and sources | [/research](https://nagrik-ai-ochre.vercel.app/research) |
| WhatsApp bot | +1 555 174 0332 (Meta test number: replies only to registered testers during the pilot) |

### Judge it in 3 minutes (no phone or login needed)

1. **Report:** open [/try](https://nagrik-ai-ochre.vercel.app/try), tap an example (or send a photo or voice note), then share a place. You get a ticket with the ward, department, deadline and who it escalates to.
2. **See it public:** tap **See it on the live map**. Overdue complaints turn red.
3. **Try to fake a fix:** open [/officer](https://nagrik-ai-ochre.vercel.app/officer) (passcode 1234), pick a complaint and upload an unrelated photo as the "after" photo. It gets **flagged**, not closed.
4. **Citizen has the last word:** back in your chat ticket, tap **Fixed now? Send an after photo**, or see "You get the last word" on the home page.

The WhatsApp number is a Meta test number during the pilot, so it only replies to registered testers. The web chat is the same bot.

> Team (Kavy, Sid): start at [docs/team/HANDOFF.md](docs/team/HANDOFF.md) and [docs/team/PROGRESS.md](docs/team/PROGRESS.md).

---

## The problem (sourced)

Indore already has an official complaint app, **Indore 311**, with a published **24-hour** fix target and an officer "resolved" photo as proof ([Smart City Indore](https://www.smartcityindore.org/311-app/)). People still struggle with it:

- **3.4★ from 8.9K reviews** on Google Play ([Play Store](https://play.google.com/store/apps/details?id=com.everythingcivic.indore&hl=en_IN), read 27 Nov 2026).
- We read 280 reviews: **189 were 1–2★**. The most common problems: app bugs (81), login/OTP (62), slow fixes (28), complaints ignored (26), and **"marked resolved without fixing" (15)**. Method and raw data: [research/RESEARCH.md](research/RESEARCH.md).

So the gap isn't another app. It's **no install, no login, and a fix check nobody can fake.**

## How it works

| Step | What the citizen does | What Nagrik AI does |
|---|---|---|
| 1. Send it | WhatsApps a photo, a Hindi/Hinglish voice note or text (or uses the web chat) | AI reads it and **says back what it understood** (one of 12 categories, Hindi + English summary). A selfie or a plain "hi" is never filed; it asks when unsure |
| 2. Say where | Taps **Send location** (WhatsApp's one-tap button), uses current location, types an address, or taps the map | Finds the place in code. **Indore:** the ward (85 IMC wards), IMC's own department and IMC's published 24 h target. **Elsewhere in India:** the right city corporation, town council or gram panchayat, with Nagrik AI's own 24-hour target |
| 3. Get a receipt | Gets ticket `NGR-xxxx` with where it goes, the deadline and who it escalates to | Same problem within 50 m becomes "+1" on one ticket. **Danger to people** (live wire, open manhole) → filed as **urgent** (4 h target, 112 and the local helpline shown). Emergencies with someone hurt → "call 112", never filed |
| 4. Hand it over | Taps one button: WhatsApp opens with the complaint already written to the officials | The message carries the photo, map pin, deadline and a **private fix link** |
| 5. Public map | Anyone sees it on the live map | Overdue complaints turn red and escalate (daily job). Faces and number plates are blurred before any photo is public |
| 6. **Fix check** | Whoever fixes it uploads an after photo through the fix link (or the officer view) | Code checks **place** (≤ 50 m), **time** (taken after the complaint), **AI before/after** (is the problem gone?), **reuse** (photo not used before) and **real photo** (not AI-made: AI labels in the file, Gemini's ✦ watermark, AI tells; pixel grain as a hint). Any failure → **flagged**, not closed |
| 7. Citizen decides | Gets "Is it really fixed?" → Yes / Not fixed | Yes → closed. Not fixed → reopened and counted |

The bot can't message officials directly yet: Meta only allows that with approved templates and a real business number. Step 4 is how it works today; templates are the next step.

## Architecture

```mermaid
flowchart LR
  subgraph Citizen
    WA["WhatsApp<br/>photo · voice · text · location"]
    WEB["/try web chat"]
  end
  subgraph Vercel["Next.js on Vercel (Mumbai)"]
    HOOK["/api/meta-whatsapp<br/>signature check · dedupe"]
    API["/api/complaints<br/>rate limit per IP"]
    CORE["understand → place → route<br/>emergency · urgent · duplicate"]
    BLUR["privacy blur<br/>faces + plates"]
    FIXL["/fix link + /officer"]
    FIX["fix check<br/>place · time · AI · reuse"]
    MAP["/map + /api/public<br/>safe fields only"]
    CRON["daily overdue job"]
  end
  GEM[("Gemini Flash-Lite<br/>with fallbacks")]
  DB[("Supabase Mumbai<br/>Postgres + PostGIS<br/>private storage")]
  WA -- Meta Cloud API --> HOOK --> CORE
  WEB --> API --> CORE
  CORE <--> GEM
  CORE --> BLUR --> DB
  CORE -- "receipt + one-tap hand-over" --> WA
  FIXL --> FIX <--> GEM
  FIX --> DB
  FIX -- "Is it fixed? Yes / No" --> WA
  DB --> MAP
  CRON --> DB
```

**Rule we built by:** the AI only *perceives* (what's in the photo, what was said). Code *decides* (place, office, deadline, duplicate, whether a fix passes). Every AI answer is schema-checked (zod) and logged.

## Privacy and safety (DPDP Act 2023)

- Phone numbers: stored only as a salted hash (for matching) and AES-256-GCM encrypted (to ask "is it fixed?"). Never shown.
- Photos: private bucket. Public views get only a **blurred copy** (faces and number plates found by AI, pixelated in code, EXIF stripped). If detection fails, no photo is shown.
- Public map pins are rounded to about 11 m. No transcripts, phone data or internal IDs in the public API.
- Row-level security on every table, with no public policies; only the server reads data. Data stored in India (Mumbai).
- Web chat rate-limited per IP (kept only as a hash). WhatsApp webhook: Meta signature verified, each message processed once. Fix links use per-complaint keys derived on the server.
- Known limit: on Gemini's free tier, Google may review inputs. A real deployment uses the paid tier.

## Evidence so far (honest)

| What | Result | Caveat |
|---|---|---|
| Photo category accuracy | **34/37 clear photos (92%)**, 51/69 overall (74%) | 35 Hyderabad photos + 34 openly licensed photos from other Indian cities, all 10 civic categories, labelled by us (not outside evidence yet). [eval/RESULTS.md](eval/RESULTS.md) |
| Fix check catches fakes | Unfixed garbage photo at the spot → flagged ("garbage dump is still clearly visible"). Unrelated photo 2,379 m away → flagged. Same photo re-sent for another complaint → flagged | Run by us, 28 Nov. [eval/FIXCHECK-INDORE.md](eval/FIXCHECK-INDORE.md) |
| Filing time | 3.7 s from photo upload to ticket (blur included) | One local run |
| Speed on a budget phone, slow 4G | Chat ready in 1.7 s, home in 2.7 s | Our own throttled-browser test, 29 Nov |

Tests that **someone outside the team** can run (a resident filing in under 60 s on a cheap Android, accuracy on Indore photos labelled by an outsider, speed on Slow 4G, fake-fix detection) are written down with pass bars set in advance: [TESTING.md](TESTING.md).

## What's next

1. A pilot in one IMC zone, with officers using the fix links.
2. Approved WhatsApp templates and a business number, so the bot can message officials and send reminders itself.
3. An outside accuracy test on real Indore photos and voice notes.
4. Verified WhatsApp contacts for ward offices, councils and panchayats.

## Run it yourself

```bash
npm install
cp .env.example .env.local   # fill in your own keys
npm run db:migrate
npm run dev
```

Stack: Next.js 16 · React 19 · Tailwind v4 · Gemini (`@google/genai`) · Supabase Postgres + PostGIS · Meta WhatsApp Cloud API · Leaflet + OpenStreetMap · Photon (address search) · sharp · Turf. Installable as an app on Android (share a photo from the gallery straight to Nagrik AI).

Code: MIT licence ([LICENSE](LICENSE)). Data: 85 IMC wards from OpenCity (CC0). Map © OpenStreetMap contributors. Photo on the site: Wikimedia Commons (credited on the page).

More: [research/RESEARCH.md](research/RESEARCH.md) (sources) · [TESTING.md](TESTING.md) · [DEMO.md](DEMO.md) (3-minute demo) · [docs/team/HANDOFF.md](docs/team/HANDOFF.md)
