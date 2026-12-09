# Little Way Home — plan and play-testing kit
Tongye | Independent final project | Prepared December 8, 2026; deployment status updated December 9, 2026

This document reconstructs the current project plan. It is not evidence that a proposal was posted on November 18 or that classroom testing happened on December 2.

## Project idea and plan
**Label:** Little Way Home — a personal animal rescue website connecting stories with possible support.

**Concept:** How can visitors move from seeing an animal's photograph to understanding its needs and choosing a way to help? The site connects animal stories, shared encouragement and private interest forms.

**Inspiration:** My own experience rescuing and continuing to care for animals in China. Finding a home can take much longer than the first rescue, and the responsibility stays with me while I wait.

**Source material:** My photographs of minji, anan and Yuanbao, the current website, and the generated family illustration based on my portrait and a supplied hand-drawn reference. Animal photographs document the actual care moments shown; the illustration is decorative.

**Context:** Visitors may be prospective adopters, travelers leaving China, or people who want to encourage rescue work. The website is the first contact point. Further arrangements need personal review.

**Production:** The existing prototype has HTML/CSS/JavaScript, an Express server, lowdb storage and a Socket.io care board. The final additions include the personal cover and introduction, international participation and the support amount preview. The public homepage, bidirectional two-tab live encouragement, health endpoint and private-route protection have been checked in Safari. The tested care records also survived a Railway restart and page reload. Remaining work includes confirmation of instructor access to the code and real participant testing.

**Code repository:** https://github.com/tl4880-code/little-way-home (private; instructor access must be confirmed). The current source archive contains the complete local implementation. The public demo is https://little-way-home-production.up.railway.app.

**Questions for the instructor:** Is the shared encouragement board a meaningful enough connection between users? Is the amount of information in the adoption and flight forms manageable? Is it clear that the support section is a future feature rather than a working payment system?

## Five-minute test session
Use two people on separate browsers at https://little-way-home-production.up.railway.app. The agent-run two-tab online check is technical evidence, not a test with classmates. Record real participant observations separately. Explain that the session tests a prototype, and ask testers to think aloud. Do not coach them through the first attempt.

1. Spend about 30 seconds on the homepage and explain what you think the site is for.
2. Find one dog, open its story and describe what you learn from the photos.
3. Tester A sends love to minji; tester B watches for the shared update without refreshing. Switch roles using anan.
4. Find the international adoption form, then the flight volunteer form. Explain what each asks you to do. During this walkthrough, stop before submitting personal information.
5. Find Support, select USD 15, then enter a custom amount. Explain whether you think a payment has happened.
6. Share one confusing moment and one thing you would keep.

## Ten questions to investigate
1. After the first screen, can a visitor explain who is behind this project?
2. Can they find an animal's story without instructions?
3. Do they understand what the two photos actually show?
4. Can they distinguish an animal's care update from confirmed adoption availability?
5. Do they notice the live count changing on another page?
6. Do they understand that a reaction is encouragement rather than a donation or application?
7. Can they choose between adoption interest and flight volunteering?
8. Which form fields feel unclear, excessive or missing?
9. Is it clear that the Support amount selector cannot take payment yet?
10. On a phone, can they read the content, reach the controls and close the dialogs easily?

## Observation record — complete only after a real session
| Field | Record |
|---|---|
| Test date and device | Not yet recorded |
| Participant alias | Not yet recorded |
| Tasks attempted and completed without help | Not yet recorded |
| Exact words or observed actions | Not yet recorded |
| Where the participant hesitated | Not yet recorded |
| Change suggested by the observation | Not yet recorded |
| Change made and retest result | Not yet recorded |

Keep technical test results separate from these observations. Do not turn suggested questions into invented participant answers.

## Feedback when testing someone else's project
Describe what you expect, what you click and what happens. At the end, give one specific point of confusion, one useful or interesting moment and one question. Base the response on the actual project you used; do not submit generic invented feedback.
