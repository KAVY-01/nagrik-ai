# Polish later (after the prototype works)

Prototype first. These are known catches to fix in the polish pass (Sat 28). Add to this list, don't fix now unless blocking.

- [ ] **AI speed**: 3.8/3.7-flash were overloaded (503), answers came from 3.5-flash after 20–70 s. Re-test speed; maybe make 3.5 primary.
- [ ] **Real accuracy number**: current 7/7 is easy hand-written cases + 2 synthetic voices. Need real Indore photos + real voice notes.
- [ ] **Ward check**: verify Rajwada→58, Vijay Nagar sq→29, Palasia sq→47 against the official IMC ward map.
- [ ] **Zones**: ward→zone list for IMC needs a source. Not in ward data.
- [ ] **SLA hours** in `src/lib/triage.ts` are placeholders. Replace with sourced IMC timelines.
- [ ] **Free-tier limits / demo day**: check quota in AI Studio; add billing or Cloud trial before demo.
- [ ] **Privacy**: check Google's terms on whether free-tier inputs are used to improve its products before sending real citizen photos.
- [ ] **Sid's GitHub**: own account for commit credit (currently shared KAVY-01 login).
