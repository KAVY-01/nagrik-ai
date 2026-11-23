@AGENTS.md

# Nagrik AI: session start (for Kavy and Sid)

At the start of every session, before anything else:
1. Read `PROGRESS.md` and show the **▶ Next steps** list as a short preview.
2. Check each step against the repo (files, git log, `.env.local` exists — never print its contents). Mark ones that look done as "✓ looks done, skip it" and tell the person not to worry about those.
3. Ask which step they want to take on.

When work finishes: tick finished steps, add new ones, and add a dated line to the Log in `PROGRESS.md`.

# Rules
- Never fake demos or statistics. Every number in the pitch needs a source link that opens.
- API keys only in `.env.local` (git-ignored). Never in chat, code, or commits.
- SLA hours in `src/lib/triage.ts` are placeholders until sourced from IMC.
