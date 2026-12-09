# Little Way Home — verification notes
Local checks: December 8, 2026. Public browser checks: December 9, 2026. These checks were performed by Codex, not classmates.

## Local integration suite
Command: npm test in the animal-rescue directory.
Result: 28 tests, 28 passed, 0 failed, 0 skipped; exit code 0.

The suite uses isolated temporary data and checks API input validation, stored records across restart, uploads, owner access, origin restrictions, international review, two-client real-time updates, simultaneous increments, failed storage, and cooldown behavior. It does not access private live form records.

## Donation interface in the browser
- USD 5, 10, 15 and 20 each update the displayed amount.
- Custom USD 25.50 is displayed correctly.
- Zero shows a validation error; Enter does not navigate or submit payment.
- Arrow keys change the selected native radio option.
- At a 390-pixel viewport, the page has no horizontal overflow and the card becomes one column.
- The payment control remains disabled and Coming soon remains visible.

## Public Railway browser checks — December 9
URL: https://little-way-home-production.up.railway.app

- Safari loaded the homepage, cover illustration and before/after care photographs for minji, anan and Yuanbao.
- Two tabs at /#care were connected simultaneously; the page count showed 2.
- Tab B sent Love for minji. Tab A updated to 1 without a refresh and identified the activity as from someone here.
- Tab A sent Cheer for anan. Tab B updated to 1 without a refresh and showed Cheering on anan from someone here.
- Donations stayed disabled and labeled Coming soon.
- /api/health returned {"ok":true,"app":"Little Way Home"}.
- /api/admin/international and /api/admin/inquiries each returned {"error":"The owner studio is not configured yet."}; no private records were exposed.
- No adoption or flight-volunteer forms were submitted. The two public reactions are real demonstration records.

## Railway restart persistence — December 9
Railway logs showed the volume remount at 18:11:30 GMT+8, followed by SIGTERM and a new Node process listening on port 8080 at 18:11:31. After a browser reload of /#care, the board connected and retained minji: 1, anan: 1 and Yuanbao: 0. The recent activity still included Cheering on anan and A little love for minji. The live page count was 1, which correctly reflects connections rather than saved visitors.

## Scope of evidence
The public homepage, bidirectional two-tab realtime behavior, health endpoint, private-route protection and the tested care records across a Railway restart are verified. Real participant feedback is still unverified. No successful donations, adoptions or flight matches are claimed. The source archive omits private submissions and credentials.
