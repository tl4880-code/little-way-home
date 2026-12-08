# Little Way Home

A minimal English website about animal rescue, continued care, adoption and live encouragement. Black text, warm white space and soft pink accents.

## Run

Requires Node.js 20 or newer.

```sh
npm install
npm start
```

Open http://127.0.0.1:4173. The story studio is at http://127.0.0.1:4173/studio.

For development, use `npm run dev`. To run the integration tests, use `npm test`.

## What works

- Send encouragement to minji, anan and 元宝 in **Send a little love** (`/#care`). Counts and recent activity update in every open tab through Socket.io.
- Filter stories by species and care status.
- Open each animal’s story, drag the before/after comparison, and read ongoing updates.
- Submit an adoption interest form for animals looking for a home.
- Use the story studio to add or edit profiles, upload your own before/after images, update care status and review inquiries.
- Register international adoption interest and flight volunteer routes from **Across borders** on the original homepage. Each real dog’s story also opens the international form with that dog selected.
- Review both lists in `/international-studio.html`, add private notes, change review status and link a possible volunteer with the same destination country.
- Stories and inquiries persist in `data/rescues.json` using lowdb. Uploaded photos are stored in `public/uploads/`.

## Support preview

The homepage's **Support** section (`/#support`) lets visitors preview a one-time amount in USD: $5, $10, $15, $20, or a custom amount. Amount choices stay in the page only; they are not stored or sent anywhere.

The owner requested the interface first and has not connected a receiving account. The section therefore displays **Coming soon**, and its payment button is disabled. It does not create payments, pledges, receipts, or donation totals. Connect an owner-approved payment provider before enabling a real checkout; never treat an amount selection or a return URL as proof of payment.

## Add your real rescue stories

1. Open the story studio and choose **Add a story**.
2. Upload a before photo and an after photo (JPG, PNG or WebP, up to 8 MB each).
3. Write the animal’s story and current needs, and select the right care status.
4. Add dated follow-up notes. Save, then return to the website.

The public website shows three real rescue stories, in this order: **minji**, **anan**, and **元宝**. Their photographs belong to the owner’s rescue records, and their adoption availability is pending. The illustrated examples remain in the dataset and API but are hidden from the public homepage: Xiaohui is the simulated dog case from the class project; Momo and Bean demonstrate adoption states. These examples are not verified rescue or adoption records. Xiaohui’s image is an AI-generated illustration; its prompt is recorded in `public/assets/illustration-notes.txt`. The example cats are SVG illustrations.

## Local preview and public hosting

Local development binds to `127.0.0.1:4173`. Use `PORT` to change the port. Production (`NODE_ENV=production`) listens on `0.0.0.0` and Railway's `process.env.PORT`.

Public owner routes require HTTP Basic authentication over HTTPS. Set `ADMIN_PASSWORD` to a unique random value of at least 20 characters in Railway Variables. The username is `owner`. Without that variable, the online studio and private APIs stay disabled. The studio also uses its existing CSRF token. Local preview remains accessible to the person using the computer.

No email is sent, no payment is collected and no adoption is automatically arranged. Never commit `data/`, uploads, backups or passwords to GitHub. Rescue photos included in `public/assets/` are the supplied public story images.

Built with Node.js, Express, Socket.io and lowdb. No build step is required. This classroom version uses one server instance and one JSON database.

## Deploy to Railway

1. Push the source to a dedicated GitHub repository. Do not include `node_modules`, `data`, `backups`, `.env` or private form submissions.
2. Create a Railway service from that repository. Use `npm start` as the start command and `/api/health` as the healthcheck. Install dependencies using the committed lockfile (`npm ci`).
3. Attach one persistent volume at `/data`. Set `NODE_ENV=production`, `DATA_DIR=/data`, and `UPLOAD_DIR=/data/uploads`.
4. Generate a Railway public domain. The app reads `RAILWAY_PUBLIC_DOMAIN` automatically. A custom domain needs `PUBLIC_URL=https://your-domain.example`.
5. Optionally configure `ADMIN_PASSWORD` as described above. Use one replica, because lowdb is a single-process file store.
6. Deploy and verify the actual public URL in two browser tabs. Refresh and restart the service to verify the stored counts survive. A trial account must remain active for the website to stay online.

Initial hosted data comes from `seed.js` and `rescue-dogs.js`; local inquiries and private details are not published. Attaching durable storage is required for submissions, counters and future uploaded photos to survive redeployment.

Official setup references: [Socket.io server initialization](https://socket.io/docs/v4/server-initialization/), [Railway Express deployment](https://railway.com/guides/express), [Railway volumes](https://docs.railway.com/volumes).

## Course requirements and live flow

- Client emit: `socket.timeout(8000).emit('care:send', { animalId, kind }, callback)` in `public/realtime.js`.
- Server emit: `io.emit('care:state', snapshot())` in `realtime.js`.
- Open `/#care` twice, send encouragement in one tab and observe the other update without refreshing. Try both directions.
- The server validates each reaction, applies a short cooldown, saves through lowdb, then broadcasts only public counters and recent activity. Adoption applications and volunteer contacts stay private.
- Reloaded or reconnected clients receive the current snapshot. The active-page count is not a count of unique people.

See [English course pack](docs/COURSEWORK.md) and [Chinese course pack](docs/COURSEWORK_ZH.md) for the posts, tester request and presentation script. Actual publishing and course submission status is recorded in [delivery status](docs/DELIVERY_STATUS.md).

## Across borders

The international section collects interest for dogs leaving China. Destination countries are preferences for individual review, not a list of approved routes. Existing dog records remain unchanged; choosing a dog does not confirm adoption availability or travel eligibility.

Both forms open on the original homepage at `/#international`; the original rescue photos, stories and adoption inquiry remain in place. Older `/international.html` links redirect to this section.

- **Adopters:** enter a destination, optional preferred dog, timing and home information. The form records interest, not a purchase or a confirmed adoption.
- **Flight volunteers:** register an upcoming route, flight date and whether the trip is planned or booked. Registration does not reserve an animal transport service or promise airline approval.
- **Owner:** open **International applications** from the story studio. Review a home and route, link a possible flight volunteer, then use private notes for costs, requirements and follow-up. A country match is only a starting point: dates, airports, capacity, transit and airline rules still need human review.

The stated model is no adoption fee, with travel costs agreed before commitment. Veterinary documents, import/export requirements, possible quarantine and who covers each cost must be confirmed for the specific route. No payment, automatic email, booking, import clearance or adoption agreement is created by this version.

`internationalApplications` and `flightVolunteers` are added to the existing lowdb JSON without replacing animal stories or earlier inquiries. All contact details are returned only through the owner API. On public hosting, owner authentication is required; the Railway volume keeps records across deployments.

API routes: `POST /api/international/applications`, `POST /api/international/volunteers`, `GET /api/admin/international`, and `PATCH /api/admin/international/{applications|volunteers}/:id`. On public hosting, owner authentication and the existing studio token are required for owner data routes.

## Final project materials

The December 2026 final is an individual project. See [final documentation](docs/FINAL_PROJECT.md), [current local verification](docs/FINAL_VERIFICATION.md), and [asset and AI credits](docs/ASSET_CREDITS.md). Earlier Week 8/Project 2 packs remain historical and should not be used as the final submission. The full project needs Node-compatible hosting for server APIs and Socket.io; a static-only copy is not a working demo.
