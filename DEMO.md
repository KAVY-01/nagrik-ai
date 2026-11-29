# 3-minute demo script

For the submission video and the finale. Two screens: a **phone** (WhatsApp) and a **laptop** (website). Everything shown is live; nothing is mocked.

## Before you record

- [ ] The phone number is a Meta test recipient, and the bot replies to "hi".
- [ ] Laptop tabs open: home page, `/map`, `/officer` (signed in with the demo passcode).
- [ ] Test complaints deleted (only real ones left on the map).
- [ ] Two photos ready on the phone: **before** (a real problem, e.g. litter on your street) and **after** (the same spot cleaned, taken from the same place). Plus one "fake" after photo (the problem still visible).
- [ ] Record in a quiet room; phone screen recording on; laptop at 100% zoom.

If the WhatsApp bot misbehaves, do steps 2–4 in the web chat at `/try` instead: it is the same bot.

## Script

| Time | Say | Show |
|---|---|---|
| 0:00–0:20 | "Indore already has a complaint app with a 24-hour promise. It's rated 3.4 stars from 8,900 reviews. We read 280: the top complaints are crashes and OTP login, and 15 say complaints were marked resolved without anything being fixed." | Home page → scroll to **Why this exists** (189/280 and the reviews chart) |
| 0:20–0:45 | "With Nagrik AI there's nothing to install. You just WhatsApp it, in Hindi if you like." | Phone: send the **before** photo with a voice note ("Yahan 3 din se kachra pada hai") |
| 0:45–1:05 | "It tells you what it understood, then asks where. One tap sends the location." | Phone: the bot's "I understood…" reply → tap **Send location** |
| 1:05–1:25 | "A ticket in seconds: the right ward, IMC's own department, the 24-hour deadline, and who it escalates to. One more tap hands it to the officials, with a private fix link." | Phone: the receipt (`NGR-…`, ward, department, fix-by) → tap **Send it to them** (WhatsApp opens with the message written) |
| 1:25–1:40 | "It's public. Anyone can see what's open and what's overdue. Faces and number plates are blurred automatically." | Laptop: `/map` → tap the new pin |
| 1:40–2:15 | "Here's the problem today: someone can mark it done without fixing it. Watch what happens if they try." | Laptop: `/officer` → open the ticket → upload the **fake** after photo → **Flagged**: AI says the problem is still visible. Then upload the real **after** photo → passes place (≤ 50 m), time, AI and new-photo checks |
| 2:15–2:35 | "And the citizen still has the last word." | Phone: "Is it really fixed?" → tap **Yes** → the ticket closes on the map. (Mention: "Not fixed" reopens it.) |
| 2:35–3:00 | "No app, no login, works anywhere in India, and a fix nobody can fake. Faces, plates and phone numbers stay private. Next: a pilot with one IMC zone." | Home page → **Tested, honestly** and the privacy window |

## Rules

- Only say numbers that appear in README, RESEARCH or TESTING with a source.
- If something hasn't been tested by outsiders yet, say so ("tested by us so far").
- Say clearly that the WhatsApp number is a test number during the pilot, if asked.
