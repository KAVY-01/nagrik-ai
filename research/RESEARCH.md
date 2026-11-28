# How Indore reports civic problems today (research, 27–28 Nov 2026)

Every claim below has a source you can open. "Not found" means we looked and the source doesn't say.

## 1. Existing channels

| Channel | What it is | Source |
|---|---|---|
| **Indore 311 app** (official) | IMC's complaint app, built by Civic Solutions Pvt. Ltd. IMC's own site links to Play Store id `com.everythingcivic.indore`. Citizen takes a photo, picks a category (Garbage, Pothole, Health Issues, Dangerous Condition, Re-Development, Police Issue, Environment Issue, Noise, other), optional text, submits. **Needs registration** and internet. | [IMC services page](https://imcindore.mp.gov.in/our-services) · [Smart City Indore: 311 app](https://www.smartcityindore.org/311-app/) |
| 311's process | Complaint → central server → zonal officer / CSI / Health Officer gets it on their phone with the geotagged photo. **"The Service-level-agreement (SLA) time-line for complaint redressal is 24 hours."** Officer uploads a photo of the resolved area "as a proof". A feedback call is made; closed after a satisfactory remark. | [Smart City Indore: 311 app](https://www.smartcityindore.org/311-app/) |
| 311 numbers | Play Store: **3.4★, 8.9K reviews, 10 lakh+ downloads, updated 25 Nov 2026**. App Store: 3.2★, 160 ratings. | [Google Play](https://play.google.com/store/apps/details?id=com.everythingcivic.indore&hl=en_IN) · [App Store](https://apps.apple.com/in/app/indore-311/id1135167189) |
| **IMC WhatsApp chatbot** (announced) | Patrika, 8 Aug 2025: IMC will issue an official WhatsApp number linked to 311; citizen sends "Hi", picks an option, sends **photo, location and description**; an AI feature will suggest department/category. "Will start soon", trial first. **No number, no SLA, no voice input mentioned.** We could not confirm it is live. | [Patrika, 8 Aug 2025](https://www.patrika.com/indore-news/municipal-corporation-new-chatbot-system-for-complaint-19847288) |
| Phone lines | IMC call centre 0731-4071717; **dead animal 0731-2535555**; CM Helpline (MP) **181**. | [IMC contact → helplines](https://imcindore.mp.gov.in/contact) · [IMC home](https://imcindore.mp.gov.in/) |
| CM Helpline / CPGRAMS | State and national grievance systems. A JSI study notes CM Helpline covers 48 departments while 311 focuses on 11. | [JSI report (PDF)](https://publications.jsi.com/JSIInternet/Inc/Common/_download_pub.cfm?id=23212&lid=3) |

## 2. What 311 users complain about (Play Store, 280 reviews)

Collected 27 Nov 2026 from Google Play ("Most relevant" order, first 280 loaded). Reviewer names not stored. Grouped by keyword rules, so counts are approximate and a review can fall in several groups. Raw data: [`indore311-playstore-reviews.json`](indore311-playstore-reviews.json).

- **189 of 280 are 1–2 stars** (170 one-star). 69 are dated 2024–2026.

| Recurring problem | Reviews | What Nagrik AI does about it |
|---|---|---|
| App bugs, crashes, blank pages, broken updates | 81 | No app: it runs inside WhatsApp |
| Login / OTP / registration problems | 62 | No login: your WhatsApp number is enough |
| Slow resolution | 28 | Same 24 h target, shown on the live board with overdue in red |
| Complaint ignored, no action | 26 | Public live board + map: every open complaint is visible |
| Photo upload problems | 17 | Photo, voice note or text all work |
| **Marked resolved / closed without fixing** | 15 | **Automatic fix check** (place ≤50 m + time + AI before/after) and the citizen's yes/no decides |
| Category / location problems (blank category page, wrong area) | 13 | AI picks the category; the ward comes from the pin |

Example (1★, 29 Jul 2026): "none of them are resolved just they moved complaint from pending to done".

## 3. IMC's structure (official)

- **22 zones** (IMC's Department Head page: "Revenue Department … for Zone No. 1 to 22"; up from 19 per [FPJ, 14 Jan 2024](https://www.freepressjournal.in/amp/indore/indore-vijayvargiya-bhargav-gaurstart-temple-cleaning-campaignindore-city-to-have-22-zones-instead-of-19)), **85 wards**.
- Departments used for routing, by IMC's own names: Health / Swachh Bharat Mission, CT/PT (public toilets), PWD, Electricity & Mechanical, Sewerage (NMCG), Fire, Zonal/Building offices. [IMC Department Heads](https://imcindore.mp.gov.in/contact#hodTab)
- **Not found:** an official ward→zone list for the 22 zones; **IMC's "Citizen Charter Timeline" section shows no timelines** (only login/status links) as of 27 Nov 2026. [IMC services](https://imcindore.mp.gov.in/our-services)
- Smart City Indore's own charter (ISCDL, not IMC) has 3–15 working-day timelines; not used for civic complaints. [ISCDL charter](https://www.smartcityindore.org/citizen-charter/)

## 4. What changed in the product because of this

- Fix target: our invented 12 h–7 day table → **IMC's published 24 h** for every civic category.
- Department names → IMC's own.
- Dead-animal replies now give IMC's dedicated line.
- Positioning: 311 already asks officers for a "resolved" photo; reviews show that isn't enough. Our addition is **checking that photo automatically** and letting the citizen reopen.

## 5. Honest gaps

- 311's internal resolution data and the chatbot's live status: not public.
- Ward→zone mapping: not published; zones are not shown in the product.
- Review grouping is keyword-based on 280 of 8.9K reviews.
