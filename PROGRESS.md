# Nagrik AI: Progress Log

BUILD 2036 hackathon (TiE Global Summit / Hack2skill), Frontier 06 "Rise of New India".
**Submit by Sun 29 Nov** (hard deadline Mon 30 Nov). Finale: Indore, 14–15 Dec.
Team: Kavy + Sid (team size: confirm on dashboard).

## ▶ Next steps
> Full step-by-step plan: [BUILD_PLAN.md](BUILD_PLAN.md).
> Already done one of these? Don't worry about it. Skip it, tick it here, and move on.

- [ ] Copy `.env.example` → `.env.local` and paste your own Gemini key (never commit it)
- [ ] `npm install && npm run dev`, then test triage:
      `curl -F "text=गली में कचरे का ढेर लगा है" -F "image=@photo.jpg" localhost:3000/api/triage`
- [x] Push to GitHub: github.com/KAVY-01/nagrik-ai (private, SSH)
- [ ] Kavy: invite Sid as collaborator (repo Settings → Collaborators)
- [ ] Create Supabase project, **Mumbai region** (Wed: DB)
- [ ] Download the 85-ward Indore GeoJSON (bharatlas.com/view/wards_indore, backup: datameet) (Wed)
- [ ] Book a TiE mentor · start collecting 30–50 real Indore photos (needed by Thu)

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
