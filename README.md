# Nagrik AI

**Report a civic problem in Indore by sending a WhatsApp message. Nobody can close it until the fix is proven.**

BUILD 2036 (TiE Global Summit × Hack2skill), Frontier 06 "Rise of New India".
Live: **https://nagrik-ai-ochre.vercel.app** · Try it without WhatsApp: [/try](https://nagrik-ai-ochre.vercel.app/try) · Live map: [/map](https://nagrik-ai-ochre.vercel.app/map) · Officer view: [/officer](https://nagrik-ai-ochre.vercel.app/officer) (passcode on request)

> Team (Kavy, Sid): start at [PROGRESS.md](PROGRESS.md) → "Next steps". Already done a step? Skip it.

---

## The problem (sourced)

Indore already has an official complaint app, **Indore 311**, with a published **24-hour** fix target and an officer "resolved" photo as proof ([Smart City Indore](https://www.smartcityindore.org/311-app/)). People still struggle with it:

- **3.4★ from 8.9K reviews** on Google Play ([Play Store](https://play.google.com/store/apps/details?id=com.everythingcivic.indore&hl=en_IN), read 27 Nov 2026).
- We read 280 reviews: **189 were 1–2★**. The most common problems were app bugs (81), login/OTP (62), slow fixes (28), complaints ignored (26), and **"marked resolved without fixing" (15)**. Method and raw data: [research/RESEARCH.md](research/RESEARCH.md).

So the gap isn't another app. It's **no install, no login, and a fix check nobody can fake.**

## What it does

| Step | Citizen | System |
|---|---|---|
| 1. Report | Sends a photo, a Hindi/Hinglish voice note or text on WhatsApp, plus a location pin | AI reads it: one of 12 categories, severity, Hindi + English summary. Asks "is this X?" when unsure |
| 2. Route | Gets ticket `NGR-xxxx` with ward, department and fix-by time | Ward from the pin (85 IMC wards), IMC's own department name, IMC's 24 h target. Same problem within 50 m → "+1" instead of a duplicate. Emergencies → "call 112", never routed to IMC |
| 3. Public | Sees it on the live map | Every open complaint is public, overdue ones in red. Faces and number plates are blurred before any photo is shown |
| 4. Fix | — | Officer uploads an "after" photo at `/officer` |
| 5. **Fix check** | — | Code checks **place** (GPS/EXIF ≤ 50 m from the complaint), **time** (taken after the complaint), **AI before/after** (is the problem gone?) and **reuse** (the photo wasn't already used for another complaint). Any failure → **flagged**, not closed |
| 6. Citizen decides | Gets "Is it really fixed?" with Yes / Not fixed buttons | Yes → closed. Not fixed → reopened and counted |

## Architecture

```mermaid
flowchart LR
  subgraph Citizen
    WA["WhatsApp<br/>photo · voice · text · pin"]
    WEB["/try web page"]
  end
  subgraph Vercel["Next.js on Vercel (Mumbai)"]
    HOOK["/api/meta-whatsapp<br/>signature check · dedupe"]
    API["/api/complaints<br/>rate limit per IP"]
    CORE["createComplaint<br/>emergency → triage → ward → duplicate → route"]
    BLUR["privacy blur<br/>faces + plates"]
    OFF["/officer<br/>passcode"]
    FIX["fix check<br/>place · time · AI before/after"]
    MAP["/map + /api/public<br/>safe fields only"]
  end
  GEM[("Gemini Flash-Lite<br/>with fallbacks")]
  DB[("Supabase Mumbai<br/>Postgres + PostGIS<br/>private storage")]
  WA -- Meta Cloud API --> HOOK --> CORE
  WEB --> API --> CORE
  CORE <--> GEM
  CORE --> BLUR
  BLUR <--> GEM
  CORE --> DB
  OFF --> FIX
  FIX <--> GEM
  FIX --> DB
  FIX -- "Is it fixed? Yes / No" --> WA
  DB --> MAP
```

**Rule we built by:** the AI only *perceives* (what's in the photo, what was said). Code *decides* (ward, department, deadline, duplicate, whether a fix passes). Every AI answer is schema-checked (zod) and logged.

## Privacy and safety (DPDP Act 2023)

- Phone numbers: stored only as a salted hash (for matching) and AES-256-GCM encrypted (to send the "is it fixed?" message). Never shown.
- Photos: private bucket. Public views get only a **blurred copy** (faces and number plates found by AI, pixelated in code, EXIF stripped). If detection fails, no photo is shown.
- Public map pins are rounded to about 11 m. No transcripts, phone data or internal IDs in the public API.
- Row-level security is on for every table, with no public policies; only the server reads data.
- Web form rate-limited per IP (IP kept only as a hash). WhatsApp webhook: Meta signature verified, each message processed once.

## Evidence so far (honest)

| What | Result | Caveat |
|---|---|---|
| Photo category accuracy | **34/37 clear photos (92%)**, 51/69 overall (74%) | 35 Hyderabad photos + 34 openly licensed photos from other cities, all 10 civic categories, labelled by us (not outside evidence yet). [eval/RESULTS.md](eval/RESULTS.md) |
| Fix check catches fakes | Unfixed garbage photo at the spot → flagged ("garbage dump is still clearly visible"). Unrelated photo 2,379 m away → flagged | Run by us, 28 Nov. A genuine passing fix needs a real repair in Indore |
| Filing time | 3.7 s from photo upload to ticket (blur included) | One local run |

Tests that **someone outside the team** can run (a resident filing in under 60 s on a cheap Android, accuracy on Indore photos labelled by an outsider, speed on Slow 4G, fake-fix detection) are written down with pass bars set in advance: [TESTING.md](TESTING.md).

## Run it yourself

```bash
npm install
cp .env.example .env.local   # fill in your own keys
npm run db:migrate
npm run dev
```

Stack: Next.js 16 · React 19 · Tailwind v4 · Gemini (`@google/genai`) · Supabase Postgres + PostGIS · Meta WhatsApp Cloud API · Leaflet + OpenStreetMap · sharp · Turf.

Ward boundaries: 85 IMC wards from OpenCity (CC0). Photos on the site: Wikimedia Commons (credits on the page and in `public/img/credits.json`).

More: [research/RESEARCH.md](research/RESEARCH.md) (sources) · [TESTING.md](TESTING.md) · [DEMO.md](DEMO.md) (3-minute demo) · [BUILD_PLAN.md](BUILD_PLAN.md)
