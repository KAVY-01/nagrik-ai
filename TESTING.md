# Tests someone other than us can run

Each test has a fixed procedure, a pass bar decided **before** running it, and a results table to fill in. Nobody on the team helps during a test.

---

## Test 1: A resident files a complaint, unaided, in under 60 seconds

**Who:** 5 Indore residents who have never seen Nagrik AI, at least 2 of them over 45 and at least 2 more comfortable in Hindi than English.
**Phone:** their own Android, ideally a budget model (any phone under ₹10,000), on mobile data, not Wi-Fi.
**Setup:** their number is added as a Meta test recipient beforehand (up to 5 allowed). Give them only this card:

> "Nagrik AI पर WhatsApp करें: +1 555-174-0332. आपके आसपास की कोई समस्या (कचरा, गड्ढा, लाइट…) की शिकायत करें।"
> ("WhatsApp Nagrik AI at +1 555-174-0332. Report a civic problem near you.")

**Procedure:** start a stopwatch when they open WhatsApp; stop it when they receive the "Complaint NGR-… filed" reply. Don't answer questions; note where they hesitate. Afterwards ask one question: "Did it go to the right department?"

**Pass:** at least 4 of 5 finish unaided **and** the median time is under 60 s **and** at least 4 of 5 tickets have the right category and ward.

| # | Age | Phone model | Language used | Time (s) | Unaided? | Category right? | Ward right? | Where they hesitated |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |
| 2 | | | | | | | | |
| 3 | | | | | | | | |
| 4 | | | | | | | | |
| 5 | | | | | | | | |

Comparison: the same people file the same problem on Indore 311 (count taps and time), if they're willing.

---

## Test 2: Accuracy on Indore photos labelled by an outsider

**Photos:** 30–50 real photos of civic problems taken **in Indore** (anyone can take them; WhatsApp-forwarded is fine).
**Ready-made sheet (28 Nov):** 34 openly licensed photos from other cities, on one page the labeller fills on their phone: https://claude.ai/artifact/4GLgP61KRwsbJ1bKX6HXpz (Kavy must share it with them; answers save for us, or they tap Copy and send on WhatsApp). Compare against the AI with the labels in `eval/labels-open.csv`'s photo ids.
**Labeller:** one person **outside the team** labels each photo with one of the 12 categories, using only this sheet: [`src/lib/triage.ts` category list](src/lib/triage.ts). They don't see the AI's answer. Write the labels in `eval/labels-indore.csv` as `photo,category`.
**Run:** put photos in `eval/photos/<category>/indore_*.jpg` per the outsider's labels, then:

```bash
npm run eval -- indore
```

**Report:** overall accuracy, accuracy per category, and the confusion list, with the date, model and number of photos (results are saved to `eval/results-<date>.json`). **Pass bar (set now):** ≥ 80% overall on clear photos. Our only previous number is 16/17 clear and 24/35 overall on Hyderabad photos labelled by us (see `eval/RESULTS.md`). It doesn't count as outside evidence.

---

## Test 3: Speed on a slow connection

**Who:** anyone. **Tools:** Google Chrome DevTools, or [PageSpeed Insights](https://pagespeed.web.dev/) (mobile).
**Procedure A (pages):** run PageSpeed Insights on `https://nagrik-ai-ochre.vercel.app/`, `/try` and `/map`, mobile, 3 runs each, and record the median Largest Contentful Paint (LCP) and Performance score.
**Procedure B (the bot):** in Chrome DevTools → Network → throttle "Slow 4G" (or "3G"), open `/try`, send the sample "Rajwada ke paas…" message and the Rajwada location; time from tapping send on the location to the ticket appearing. Repeat 5 times.

**Pass:** LCP < 2.5 s on mobile for all three pages, and median time-to-ticket < 15 s on Slow 4G.

| Page / test | Run 1 | Run 2 | Run 3 | Median | Pass? |
|---|---|---|---|---|---|
| / LCP | | | | | |
| /try LCP | | | | | |
| /map LCP | | | | | |
| Ticket on Slow 4G (5 runs) | | | | | |

---

## Test 4: The fix check catches fake "resolved" photos

**Who:** someone outside the team acting as the officer at `/officer` (passcode from Kavy).
**Procedure:** for 3 open complaints, upload (a) a photo where the problem is still visible, (b) an unrelated photo, (c) a genuine after photo of the same spot once it's actually fixed (needs a real fix in Indore).
**Pass:** (a) and (b) are flagged, (c) passes and the citizen is asked "Is it fixed?".

What we ran ourselves on 28 Nov (not outside evidence): (a) → flagged, the AI said "The garbage dump is still clearly visible"; (b) a road photo 2,379 m away → flagged on place and AI. (c) not run yet: no real same-spot before/after pair exists.
