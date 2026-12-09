# Little Way Home — Week 8 and Project 2

This submission pack connects the existing rescue website to the Node.js, Express and Socket.io assignment. Local verification is recorded below. Replace the two pending links and add online verification and actual classmate feedback before submitting. Do not describe unchecked tasks as completed.

**Railway website:** PENDING — add the working public URL.
**GitHub repository:** PENDING — add the repository URL.
**Real-time demonstration:** open the Railway URL followed by `/#care` in two browser tabs.

**Course destinations, not submission confirmations:** [Weekly Homework](https://app.notion.com/p/imalowres/Weekly-Homework-13e36181e84b8224b7848116f02db8ea) · [Mid-Term Project 2](https://app.notion.com/p/imalowres/Mid-Term-Project-2-1e736181e84b8281afa101b434531c6b). Neither post has been submitted as part of this work.

**Which technical requirements apply?** Week 8 requires Node.js, Express and Socket.io, including a client `.emit()`, a server `.emit()` and real-time exchange between two tabs. Project 2 requires Node.js and Express with **lowdb or a similar database library, Socket.io, or both**. This project uses both lowdb and Socket.io, so the shared encouragement board connects the two assignments. See the official [Project Briefs & Grading Rubric](https://app.notion.com/p/imalowres/Project-Briefs-Grading-Rubric-bfb36181e84b8200a4f081aa02890ecc).

The brief also requires a partner from the same section. Each student must document their own contribution and write an individual reflection; a shared post is allowed only if those individual parts remain clear.

## Week 8 post — ready to paste after adding the links

**Little Way Home: Send a Little Love**

I added a small real-time interaction to my animal rescue website. Visitors can send encouragement to minji, anan or 元宝 using three buttons: “Send love,” “Cheering you on” and “Hope you find home.” Everyone with the page open sees the updated count and recent activity without refreshing.

The app uses Node.js, Express and Socket.io. The browser emits `care:send`, and the server shares the updated data through `care:state`. Counts and the latest 12 activity records are saved with lowdb; the page shows the latest five. Open the live link in two tabs, send encouragement in one tab, and watch it appear in the other.

Website: **[PENDING: Railway URL]**
Code: **[PENDING: GitHub URL]**

## Project 2 idea — ready to paste

I am developing Little Way Home, a website based on animals I have personally rescued. It shows before-and-after photos and individual stories, then gives visitors a way to express interest in adoption or register as an international flight volunteer. A shared encouragement area lets visitors interact in real time, even if they are not ready to adopt. I want to explore how a website can help people move from noticing an animal to learning about its needs and choosing a practical way to help.

For this project, I am keeping the scope to three animals, one reliable real-time interaction, and clear interest forms. Adoption, volunteer matching and transport arrangements still need personal follow-up; clicking a reaction does not submit an adoption application.

## Presentation signup / tester request — ready to paste

I need **two testers**, each opening the deployed website in their own browser. One person will send encouragement while the other checks whether the count and activity update without refreshing, then they will switch roles. I would also like both testers to find an animal’s story and locate the adoption and flight volunteer forms. This should take about five minutes. Please do not submit personal contact details for the classroom walkthrough.

## Project documentation draft

### What I made and why

Little Way Home combines animal rescue stories, adoption interest and a small shared interaction. My starting point was my own experience of caring for rescued animals. Rescue does not end after treatment: food, daily care and finding a suitable home can take much longer. I wanted a place where people could get to know individual animals and understand that ongoing responsibility.

### Prototype and user journey

`Homepage → Animal cards → Before/after photos and story → Send encouragement or explore adoption → Complete the relevant interest form → Personal follow-up`

The homepage introduces the project with photographs. Three animal cards keep the choice simple. Each detail view brings the photos and story together. The “Send a little love” section offers a small shared action, while “Across borders” contains separate forms for prospective adopters and flight volunteers. The design uses black text, white space, soft pink areas and small illustrations, with the real animal photographs as the focus.

### How the real-time feature works

1. A visitor clicks one of the three encouragement buttons.
2. The browser emits `care:send` with the animal ID and reaction kind.
3. The server checks the request and saves the updated count and recent activity with lowdb.
4. The server emits `care:state` to connected pages and acknowledges success to the sender.
5. Each page updates its counters and activity list without a refresh.

| Direction | Event | Data / purpose |
|---|---|---|
| Browser → server | `care:send` | `{ animalId, kind }`; send an encouragement |
| Server → browsers | `care:state` | `{ animals, visitors, recent }`; share the current public state |

`kind` is `love`, `cheering` or `home`. The page count represents active browser connections, not unique people. Counts and the last 12 activity records are persisted; connection count is live. Contact details and private adoption or volunteer submissions are not part of the Socket.io broadcast.

### What is implemented, and what still needs evidence

The implementation adds the real-time area to the existing Node.js and Express site and uses lowdb for persistence. The rescue photos, stories, international adoption interest and flight volunteer forms remain part of the project. An expression of interest is not a confirmed adoption or transport booking. The three dogs’ current adoption availability still needs confirmation.

**Verified locally on December 2, 2026:**

- `npm test` passed all 28 tests.
- After the `ws` dependency override, `npm audit` reported zero vulnerabilities at the time of the check.
- In two in-app browser tabs, tab A sent love to minji and tab B immediately showed a count of 1. Tab B sent encouragement to anan and tab A showed a count of 1. Reloading retained the counts.
- The inspected desktop page had no browser errors, broken images or horizontal overflow.

These are agent-run technical and browser checks, not classmate user testing. They establish local behavior; the same real-time flow still needs verification at the final public URL.

**Evidence still to add:**

- Working Railway and GitHub links.
- A short screen recording of two tabs exchanging encouragement on Railway in both directions without refreshing.
- Confirmation that the deployed counts survive a reload and, with durable hosting storage, a server restart.
- Actual tester feedback: what each person tried, what confused them, and what changed afterwards.
- Screenshots of the homepage, animal detail, live section and interest forms.

### Learning and next steps

This project gives me a practical reason to learn client/server events and shared state. I also want to get better at keeping a personal story clear while giving users a simple task to complete. My next priorities are reliable online access, a clear two-person demonstration, and feedback on whether visitors understand the difference between encouragement and an adoption inquiry.

**Suggested collaboration plan, not a record of completed work:** one partner can focus on layout, copy and the form experience; the other can focus on Socket.io, storage and deployment. Both partners should review the full flow and practise the demonstration together.

### Credits and individual contributions

- **Project idea and rescue photographs:** provided by the project owner, based on their animal rescue work.
- **Implementation and debugging assistance:** Codex assisted with writing and modifying code, debugging, technical checks and documentation preparation. This draft does not claim that all code was written independently by the students.
- **Actual partner contributions:** PENDING — add each partner’s name and the specific work they personally completed. The suggested division above is not evidence of completed work.
- **Individual reflection:** PENDING for each student — describe what you personally learned, decisions you made, difficulties you worked through and what you would change. Do not submit the shared project description as a substitute for two individual reflections.
- **Other sources:** credit any significant research or production material actually used, including tutorials, code examples, images or other assets. Add specific sources rather than claiming to have consulted materials that were not used.

## Approximately 90-second demonstration script

Use this script after the public Railway URL has been deployed and checked. The current local test does not make the deployment statement below true yet.

Hi, my project is called Little Way Home. It started with animals I have personally rescued. I wanted people to see their before-and-after photos, but also understand that rescue involves ongoing care. If an animal is not adopted, that responsibility stays with me.

The site currently focuses on three dogs: minji, anan and Yuanbao. You can open a story, compare the photos and learn more about each dog. There are also separate forms for international adoption interest and flight volunteers. Those submissions need personal follow-up.

For this class, I added “Send a little love,” a small shared interaction built with Socket.io. I have the deployed website open in two tabs. I will click “Send love” for minji here. Watch the other tab: the count and recent activity update without a refresh. Now I can send encouragement from the second tab and see the first one update too.

Behind the scenes, the browser emits `care:send`. The server checks and saves the reaction, then emits `care:state` to the connected pages. The counts are stored with lowdb, while private form details stay out of the shared activity.

I wanted to give visitors a small way to participate, with adoption and volunteering as possible next steps. My next task is to test whether that journey feels clear and easy to use.

## Completion checklist

- [ ] Watch required Week 8 videos 8.1 and 8.2; 8.3 is optional.
- [ ] Read the Project 2 brief and meet with the project partner.
- [ ] Confirm both partners are in the same section; record each person’s real contribution, individual reflection and relevant credits.
- [x] Verify the client and server `.emit()` events in the finished code.
- [x] Verify two-way real-time exchange and reload persistence in two local browser tabs.
- [ ] Verify real-time exchange in two browser tabs on the deployed Railway site.
- [ ] Upload the code to GitHub without private inquiry data or secrets.
- [ ] Confirm Railway listens on `process.env.PORT` and uses durable storage for saved data.
- [ ] Paste the Railway URL on the Notion Weekly Homework page.
- [ ] Post at least one idea on the Notion Mid-Term Project 2 page.
- [ ] Give specific feedback on at least two classmates’ ideas after reading them.
- [ ] Sign up for a presentation slot and request two testers.
- [ ] Present from the public Railway URL, not localhost.
- [ ] Add real testing evidence and submit the final project documentation through the course submission page.

**Deadline check:** the supplied instructions mention November 4 and November 6, which are earlier than the current working date of December 2, 2026. Confirm the applicable deadline with the instructor. The Week 8 Tuesday times also need the relevant calendar date; this pack does not assume a new deadline.
