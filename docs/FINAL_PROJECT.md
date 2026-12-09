# Little Way Home
## Final project documentation
Tongye — Independent final project — December 9, 2026

**Public demo:** https://little-way-home-production.up.railway.app

The homepage and two-page live encouragement were verified in Safari on December 9, 2026. The health endpoint returned OK and the private review endpoints denied access. Saved encouragement counts and recent activity were also retained after a Railway restart and browser reload.

**Code repository:** https://github.com/tl4880-code/little-way-home (private; instructor access must be confirmed). The accompanying source archive contains the current local implementation.

## Concept and motivation
Little Way Home is an animal rescue website based on my own rescue experiences in China. It introduces minji, anan and Yuanbao through photographs taken at different stages of care. Visitors can send encouragement, express interest in international adoption, or register as flight volunteers. I want each animal to be seen as an individual, and I want people who care to find a practical next step.

For me, rescue continues after the first visit to a clinic or the first grooming appointment. If nobody adopts an animal, I am still responsible for its daily care. I wanted the website to explain that ongoing responsibility and help me find people willing to share it. My broader question is why people can make decisions about animals so easily, while the animals have so little control over what happens to them.

The intended audience includes people interested in adoption, people traveling from China who may be able to help, and visitors who simply want to encourage the rescue work. The site is a personal project by an independent rescuer. It is not an automated adoption or transport service.

## Design and prototype
The main journey is: meet the rescuer, explore an animal's story, compare its photographs, then choose a way to participate. Visitors can send a small public reaction without filling out a long form. Adoption and flight volunteering have separate forms because they involve different questions and responsibilities.

The visual design uses black text, warm white space and pale pink accents. The homepage illustration puts my cartoon character among animals to make the project feel personal. Real photographs remain the evidence in the animal stories; the illustration sets the tone. Larger introductory text helps explain who I am before visitors reach the forms.

| Part of the prototype | Current behavior |
|---|---|
| Homepage and stories | Shows three real dogs: minji, anan and Yuanbao. Story views pair photos and follow-up notes. |
| Before and after | minji and anan share an outdoor photo and each has a grooming portrait. Yuanbao has a before/after grooming pair. These photos are not evidence of a medical diagnosis or cure. |
| Send a little love | Three kinds of encouragement update counts and recent activity across connected pages. |
| Across borders | Separate forms save international adoption interest and flight volunteer routes for personal review. |
| Owner studio | Supports story editing, inquiries and review of international applications and possible route matches. |
| Support | Previews one-time amounts of USD 5, 10, 15, 20 or a custom amount. It says Coming soon and cannot collect money. |

The final version develops the earlier rescue-story site with a more personal introduction, an illustrated cover, clearer international participation, shared encouragement and a donation interface. I kept the public stories focused on three dogs instead of adding many incomplete profiles. The dogs' availability remains marked as pending; selecting a dog does not promise that it is ready for adoption.

## Technical implementation
The browser uses HTML for structure, CSS for layout and JavaScript for interactions. Node.js runs the server, Express handles pages and API requests, lowdb stores records in a JSON file, and Socket.io shares live encouragement between visitors.

| Layer | What it does in this project |
|---|---|
| HTML, CSS and browser JavaScript | Render stories, dialogs, photo comparisons, form feedback and the donation preview. |
| Node.js and Express | Serve the website, validate requests and respond to browser submissions. |
| lowdb | Save animal records, inquiries, international applications, volunteer records and encouragement counts. |
| Socket.io | Receive care:send events and broadcast care:state to connected pages. |

When a visitor presses Send love, the browser emits care:send with an animal ID and a reaction kind. The server checks both values, applies a short cooldown, saves the updated count, and emits care:state. Other connected pages update without refreshing. The server sends an acknowledgement so the original page can show whether the request succeeded.

The server is the shared source of the count. Changing a number only in one browser would not connect different visitors. The tested counts survived both local and Railway server restarts, while the number of connected pages is temporary. That number describes browser connections, not unique people.

Contact details follow a different path: a form sends an HTTP POST request, the server validates and saves it, and the browser receives a reference and confirmation. The contact information is not broadcast through Socket.io. Public hosting requires authentication for owner routes; without a configured owner password, those hosted routes stay disabled.

## Challenges and decisions
**Keeping several pages in sync.** The live board needs more than a visual reaction. The implementation validates events on the server, queues count updates and broadcasts the saved state. The browser also handles disconnection, acknowledgement errors and a cooldown between clicks.

**Turning a large idea into a manageable project.** Rescue, adoption, international travel and donations could each become a separate service. I chose three animals and a small number of clear actions. International forms record interest for follow-up; they do not book flights or confirm adoptions. Donations remain an interface until a receiving account is connected.

**Presenting change accurately.** A cleaner coat is visible in a photograph, but it does not establish medical recovery or behavior. The current records describe the supplied care and grooming photos and leave unknown details pending. Earlier simulated classroom cases are excluded from the visible homepage stories.

**Making the site feel personal and usable.** My design directions were to keep the site minimal, make the new areas friendlier, preserve the real photographs, and make the introduction larger. The resulting layout separates quick encouragement from the more detailed forms and gives users clear feedback about what each action does.

## Testing and limitations
The local project contains automated integration tests for API validation, saved records, owner access, international forms and real-time behavior. On December 8, 2026, all 28 tests passed with zero failures. The suite uses temporary test data rather than private live records. These are agent-run technical checks, not observations from classmates.

On December 8, the donation interface was checked in a browser: all four presets updated the amount, a custom USD 25.50 displayed correctly, zero produced a validation message, and Enter did not submit a payment. Arrow keys worked with the radio choices. At a 390-pixel viewport, the page fit without horizontal overflow. The payment button stayed disabled throughout.

On December 9, the public Railway homepage was checked in Safari: the cover illustration and photographs for minji, anan and Yuanbao loaded. Two connected tabs exchanged encouragement in both directions without refreshing: Love for minji appeared on the other tab, followed by Cheer for anan in the reverse direction. Both displayed a count of 1 for the tested dog. The donation control remained disabled and labeled Coming soon. The public health endpoint returned {"ok":true,"app":"Little Way Home"}. The private international and inquiry endpoints returned only an owner-studio-not-configured message, with no private records. No adoption or flight-volunteer records were submitted during this check.

Actual participant feedback has not been supplied. The separate play-testing sheet contains ten questions and a place to record real observations. I have not presented invented interviews, quotes or successful adoptions as evidence.

The public demo, live encouragement, health endpoint and private-route protection are verified. After a Railway restart and browser reload on December 9, the care board retained minji: 1, anan: 1 and Yuanbao: 0, together with the two recent reactions. Instructor access to the private code repository also needs confirmation before final delivery. The current version uses one server and a JSON database. It does not send automatic email, book transport, confirm adoption or process payments.

## Reflection and next steps
Working on this project has made the gap between an appealing page and a dependable service much clearer to me. A reaction should be shared with other people; a submitted form needs to be saved; a button should not suggest that an action has happened when it has not. These distinctions are the main technical ideas I want to be able to explain and build on.

My own contribution has been the rescue context, photographs, the animals I chose to feature, the project direction and repeated decisions about the design and scope. I used substantial AI implementation help, so I still need practice reading and modifying the server and real-time code myself. I want to get better at tracing one user action from the screen to storage and back.

My next steps are to collect feedback from real visitors, keep each animal's care and availability up to date, and improve the review process for adopters and volunteers. Later, I would connect a payment provider and add clear records of how support is used. I would only enable that feature once real payment confirmation can be verified.

## Independent work and AI acknowledgment
This final project is individual. There is no partner contribution to report for this final submission.

I used OpenAI Codex/ChatGPT throughout the process for brainstorming, English wording, interface and server code, debugging, technical checks, documentation and presentation drafts. The homepage cover was created with an AI image-generation tool using my portrait, animal photographs and a supplied drawing reference. The real rescue photographs were supplied by me and are credited separately from the illustration.

My prompts asked for a minimal English rescue website, before-and-after stories, international adoption interest, flight volunteer registration and real-time interaction for the course. Later prompts requested only three named dogs, a new identity, my cartoon portrait at the center of the cover, a larger introduction and USD 5/10/15/20 plus a custom support amount. These are paraphrases of the project conversation.

I refined the output by directing the animal selection, names, layout, visual tone and feature scope. I asked to build on the existing site rather than replace it. When I had no receiving account, I explicitly chose an interface-only donation feature. Codex implemented those requested revisions and performed the recorded checks. I am not claiming that I independently wrote every line of code or manually drew the generated cover.

AI helped me turn ideas into a working prototype and compare design options quickly. It did not replace my rescue experience, provide real user feedback, or complete the practical work of adoption. A limitation is that polished output can make a feature look more finished than it is; documenting its actual behavior helps me recognize what still needs work.

## Materials and resources
- Rescue photographs and project direction: Tongye. The paired photographs are personal rescue records.
- Cover illustration: AI-generated with OpenAI image tools, directed by Tongye; prompt history is included in the source credits. The supplied cat drawing informed its loose pencil style; the drawing's creator has not been identified, so I do not claim that reference as my own drawing.
- Software: Node.js, Express, lowdb and Socket.io. Official technical references checked for this documentation are linked below. Their inclusion is not a claim that I completed every related course tutorial.
- Node.js: https://nodejs.org/en/learn/getting-started/introduction-to-nodejs
- Express: https://expressjs.com/
- lowdb: https://github.com/typicode/lowdb
- Socket.io events: https://socket.io/docs/v4/emitting-events/
- Coursework source: the instructor's supplied General Information, Grading Rubric and Final Project brief.
