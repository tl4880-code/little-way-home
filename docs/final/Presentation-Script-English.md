# Little Way Home — speaking script
Approximately four to five minutes including the demonstration. Practise once with the three-slide deck. Use https://little-way-home-production.up.railway.app for the class demonstration. The homepage and two-tab interaction were verified online on December 9, 2026.

## Slide 1 — concept, motivation and context
Hi, my project is called Little Way Home. It is based on animals I have personally rescued in China.

I started with a simple idea: I wanted people to see the animals before and after they received care. But I also wanted to show what comes after the rescue. If an animal doesn't find a home, I am still responsible for feeding it, looking after it and following its progress.

The website currently focuses on three dogs: minji, anan and Yuanbao. My hope is that visitors see them as individuals and find a way to help, whether through adoption interest, volunteering or a small message of encouragement.

## Slide 2 — demo and how it works
Let me show you the main experience. Here is the homepage, with my introduction and the illustration. I can open Yuanbao's story and compare the photos before and after grooming. I want to be careful about what those photos show: a visible change in care is not the same as a medical claim.

Now I'll open Send a little love in two browser tabs. When I send love to minji here, the other page updates without refreshing. I can send encouragement back from the second tab too.

Behind this, the browser sends an event called care:send. The Node and Express server checks it, saves the count with lowdb, and uses Socket.io to send care:state to the connected pages. That is how different visitors share the same activity.

Across borders has two separate forms. One is for people interested in adoption, and the other is for travelers who might help as flight volunteers. These save interest for personal follow-up. They don't confirm an adoption or book a flight.

Support lets people preview five, ten, fifteen or twenty US dollars, or enter another amount. I haven't connected a receiving account, so it clearly says Coming soon and cannot charge anyone.

## Slide 3 — challenges and next steps
The hardest design decision was keeping a large idea small enough to finish. I kept three animal stories and separated the different ways to participate. Technically, the key challenge was making the shared activity consistent while keeping contact information out of the public updates.

I worked independently on the project direction and provided the rescue photographs. I used substantial Codex and ChatGPT help for code, debugging, writing and the generated illustration, and I have described that process in my documentation.

Next I want to make the public version reliable, test it with real visitors and keep the animal records current. After that, I would improve the volunteer review process and connect a real donation service. My goal is for the website to help an animal move toward a lasting home, while staying honest about what it can do today.

## If a feature fails during the demo
If the live room disconnects: “The connection is reconnecting. The counter is saved on the server; I won't claim this new click succeeded until the server confirms it.”

If asked about deployment: “The site now runs on Railway. We checked the public homepage, live updates, health endpoint and private-route protection. The tested care counts and recent activity also survived a Railway restart and page reload.”

If asked whether the site has produced adoptions or donations: “I don't have verified outcomes from this website to report yet.”
