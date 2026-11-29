@AGENTS.md

# Nagrik AI: session start (for Kavy and Sid)

At the start of every session, before anything else:
1. Read `docs/team/PROGRESS.md` (and `docs/team/BUILD_PLAN.md` for how we build) and show the **▶ Next steps** list as a short preview.
2. Check each step against the repo (files, git log, `.env.local` exists — never print its contents). Mark ones that look done as "✓ looks done, skip it" and tell the person not to worry about those.
3. Ask which step they want to take on.

When work finishes: tick finished steps, add new ones, and add a dated line to the Log in `docs/team/PROGRESS.md`.

# Key notes (don't miss these)
- Deadline: submit **Sun 29 Nov 2026** (hard: Mon 30). Finale Indore 14–15 Dec.
- Code lives in `~/code/nagrik-ai` (not iCloud: node_modules breaks there).
- Next.js **16**: read `node_modules/next/dist/docs/` before coding. `export const runtime` in routes breaks the build (cacheComponents is on).
- Gemini via `@google/genai`; models picked in `src/lib/gemini.ts` (fast Flash-Lite pair first, racing + fallbacks).
- Supabase must be **Mumbai region**. Twilio = sandbox only for the hackathon.
- Emergency category → reply "call 112", never route it to IMC.
- Privacy (DPDP Act): blur faces/number plates and mask phone numbers before anything is shown publicly.
- GitHub: private repo `KAVY-01/nagrik-ai` (remote `origin` over SSH, key `~/.ssh/id_ed25519_github`). This Mac has no `gh` or Homebrew.
- Repo is **private**; make it public only at submission, if Hack2skill requires it.
- Research with sources: `research/RESEARCH.md`. Outside tests: `TESTING.md`. Fix target = IMC's published 24 h (311 SLA); department names are IMC's own.
- Remind the human: resident interviews · 30–50 real Indore photos by Thu 26 · IMC/councillor quote by Fri 27 · book TiE mentor early.

- Prototype first. Catches go in `docs/team/POLISH_LATER.md`; remind the humans of it once the full loop works.

# Rules
- Follow `docs/team/BUILD_PLAN.md`: AI only perceives, code decides. One step at a time; run its "done when" check.
- Never fake demos or statistics. Every number in the pitch needs a source link that opens.
- API keys only in `.env.local` (git-ignored). Never in chat, code, or commits.
- SLA hours in `src/lib/triage.ts` are placeholders until sourced from IMC.
