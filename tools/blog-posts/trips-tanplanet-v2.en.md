# Behind trips.tanplanet.work 2.0 — From One Trip Page to a Home for Every Family Trip

“Can you make the next trip like the Chiang Mai one?”

That one question is why I tore down something I had only just finished.

Hi, I'm Tan 👋🏻 This post is the story behind the trip-planning site I built for my family. It started as a single page for our Taiwan trip and became one site that holds every trip, with cover pages, maps, two layers of passcodes and a link preview for each trip. It ends with a back office (CMS) where I can see who opened what, give each person their own link, switch features on or off per trip, and let family members edit the plan from their phones, each according to their role.

![trips.tanplanet.work demo on a laptop and a phone](/blog/img/trips-tanplanet-v2/demo.mp4 "The same clip I posted on LinkedIn: the landing page, the passcode, then a walk through the trip tabs")

The original post is on [my LinkedIn](https://www.linkedin.com/posts/natpakan_sideproject-productdesign-uxdesign-ugcPost-7537523642847379456-u5sa/).

🪜 Shortcuts

↳ 1. Version one: one page per trip  
↳ 2. Why rebuild it?  
↳ 3. A trip is data, not a page  
↳ 4. The map is the floor, the plan sits on top  
↳ 5. Tabs for what you actually use on a trip  
↳ 6. A front door worth playing with  
↳ 7. Two passcodes: open the link, but not everything  
↳ 8. Why should a link in the family chat look good?  
↳ 9. The back office: who opened what, and family edits  
↳ 10. What I learned

## 1. Version one: one page per trip

The first version came from our Taiwan trip, 1–6 May 2026. Everything was scattered: tickets in email, hotels in booking apps, the budget in a notes app. So I pulled it all into a one-page guide that opens on a phone, with nothing to install.

![The first version of the Taiwan travel guide](/blog/img/trips-tanplanet-v2/v1-taiwan.webp?v=2)

*Version one: a single-page Taiwan guide we used for the whole trip*

Then came the Chiang Mai road trip with my parents, built as another page. That brief was different: the readers are in their sixties, so text had to be large and buttons within thumb reach.

Both pages are still in my portfolio. I didn't delete them, because they are where this story starts.

## 2. Why rebuild it?

After using it for two real trips, I could see that every trip needs exactly the same set of things.

- A day-by-day plan
- A route map
- Bookings and documents
- A packing checklist
- A budget

Yet every new trip meant a new page from scratch, copying old code and editing it, and a fix in one trip never reached the others.

Ugh. Before I knew it, I was looking after several sites that looked almost the same.

So the question changed from "which page should this trip get?" to "when there's a new trip, how little work can I get away with?"

## 3. A trip is data, not a page

The answer was to separate how it looks from what it says.

Each trip is now one data file with its days, stays, bookings, checklist and budget. The design is shared by every trip, so adding a trip just means adding data.

A bonus I hadn't planned for: older trips could all move into the same place. Hong Kong, Vietnam, Zhangjiajie, Johor–Singapore, Loei, Chiang Mai and Taiwan, seven trips in all.

![The Taiwan trip cover on a wide screen](/blog/img/trips-tanplanet-v2/splash-taiwan.webp?v=2)
![The Zhangjiajie trip cover on a phone](/blog/img/trips-tanplanet-v2/splash-zhangjiajie.webp?v=2)

*Every trip has a cover: a full-screen photo, the trip name in handwriting and three key numbers, before you open the plan*

The cover is meant to feel like opening a trip journal, not a spreadsheet. The three numbers change per trip; for Zhangjiajie they are 6 days, 999 steps and a 113-metre lift.

## 4. The map is the floor, the plan sits on top

Version one was a long page you kept scrolling: the map in one part, the plan in another.

This version flips that. You see the whole route first, and the daily plan is a panel lying on the map. Pick a day and the map flies to that day's route.

![The trip plan on a wide screen: full-screen map with the daily plan panel on the left](/blog/img/trips-tanplanet-v2/plan-desktop.webp?v=2)

*Wide screen: the plan panel sits on the left, the calendar marks driving days, sightseeing days and the way home, and the panel folds away*

On a phone the panel becomes a sheet you drag up and down, like the map apps everyone already uses, so my parents didn't have to learn anything new.

![The trip plan on a phone](/blog/img/trips-tanplanet-v2/plan-mobile.webp?v=2)
![The shortcut button in the bottom-right corner](/blog/img/trips-tanplanet-v2/fab.webp?v=2)

*Phone: the plan sheet slides up and down · the plus button in the corner opens translate, notes, the checklist and the budget in one tap*

## 5. Tabs for what you actually use on a trip

There are six tabs, in the order you reach for them.

- **Day plan**: where to go, where to eat, where to sleep
- **Bookings**: tickets, stays and booking files
- **Good to know**: tips for that country, plus a checklist the phone remembers
- **Budget**: what's spent and what's left, by category
- **Translate**: speak or type Thai, get a card in the local language, tap the speaker so the other person can hear it
- **Notes**: shops to visit, things to buy, saved on the device automatically

If a trip has no data for a section, that tab simply doesn't appear, so there are no empty screens.

![The packing checklist](/blog/img/trips-tanplanet-v2/checklist.webp?v=2)
![The translate tab](/blog/img/trips-tanplanet-v2/translate.webp?v=2)
![The notes editor](/blog/img/trips-tanplanet-v2/note.webp?v=2)

*Good to know and the checklist · Thai to Taiwanese Mandarin · notes with headings, lists and tables*

The tab my family opens most is the day plan. The question I hear every morning is "where are we going next?", followed by bookings at hotel check-in. The translate tab is switched off for now while I finish it. I plan to turn it on for our next trip abroad, and I'll come back and tell you how much it really helps.

## 6. A front door worth playing with

The whole site sits behind a passcode, so the landing page is the only thing an outsider ever sees.

I didn't want it to be a passcode box on a white page. So it's a spinning globe with family members walking past one by one, and then my cartoon self climbs onto the top of the world before the passcode button appears.

<iframe src="https://trips.tanplanet.work/" title="The real landing page of trips.tanplanet.work"></iframe>

*Go ahead and play — this is the real landing page (you need the passcode to open a trip) · on a computer the cartoon's eyes follow your mouse and blink when it stops*

My favourite small detail: move the mouse out of the window and the globe, which tilts with the mouse, slowly drifts back to the centre on its own (ha ha). And if your device is set to reduce motion, the whole page stays still.

## 7. Two passcodes: open the link, but not everything

“Can you send the plan to auntie?”

A trip plan has parts you can share and parts that shouldn't travel. Relatives can see where we're going, but booking numbers, prices and booking files with names and passport numbers shouldn't be forwarded around.

So access has two layers.

**Layer one, the site passcode.** Enter it once and the device remembers. What's stored is a hash of the passcode, not the passcode itself, and when it changes, every device has to enter it again.

**Layer two, the bookings passcode.** Booking numbers, prices, deposits, the budget and booking files need a second passcode that only the family has.

![The bookings tab before unlocking](/blog/img/trips-tanplanet-v2/bookings-locked.webp?v=2)

*Before unlocking, the blur behind the box is fake data, not the real data hidden underneath*

This is the part I thought about longest. Putting a blur over real data looks safe but isn't, because anyone who opens DevTools can read the numbers.

So this version never sends the real data out of the server until you unlock. What you see blurred is made-up numbers shaped like the real thing, just enough to show that something is there.

**Per-trip share links** let a relative open one trip without knowing the site passcode. Bookings still need the second passcode, and the link is tied to the site passcode: change it and old links stop working at once.

## 8. Why should a link in the family chat look good?

Our trip plans usually get passed around in the family LINE group.

The problem with version one was that every trip's link showed the same card, or no picture at all. People had to tap in before they knew which trip it was.

In this version every trip generates its own link preview (OG image), 1200×630.

![Links to the Taiwan and Chiang Mai trips sent in the family LINE group, each with its own preview card](/blog/img/trips-tanplanet-v2/og-chat.webp?v=1)

*What a trip link looks like in the family LINE group — the previews are generated from the trip data, not designed one by one*

Each image has five things.

- The trip's cover photo on the left, with a torn-paper edge
- The trip's pastel colour on the right
- A white card with the trip name in handwriting and a route label
- The same three numbers as the cover
- A black button with the site name

It's designed to match the cover on a wide screen, so whoever taps the card lands on the same picture and carries straight on.

The surprise was fonts. The image generator couldn't read the site's font, and Thai vowels floated in the wrong places, so I switched to Anuphan, with Sriracha for the handwriting.

Besides the preview, each trip has its own home-screen icon. Tap "Add to Home Screen" and it opens like an app, so my parents don't have to remember the link.

## 9. The back office: who opened what, and family edits

Everything used to live in code. To change a passcode, hide a tab or find out whether anyone had opened the link I sent, I had to edit files myself. So this version moves the trip plans into a back office (CMS), the same one that runs this blog. I didn't build a new one, because it already had an activity log, a key store and user accounts.

Once the back office looked after several sites, the menu got confusing about what belonged where. So I grouped the menu by site, each group with a colour dot and its domain: shared (all sites) · portfolio · trips · name card.

![The back-office menu grouped by site, with four menus for trips](/blog/img/trips-tanplanet-v2/cms-trips.webp?v=3 "The trips group: all trips · family and links · access log · site passcodes")

**1. Personal links: down to the person**

With a shared passcode everyone uses the same code, so the log can only say "someone came in". So I made each person their own link.

- Tap it and you're in, no passcode, and the trip page greets you by name, like "Hi Dad"
- Choose which trips each person can open, and whether they see bookings without the passcode
- Their trip list shows only the trips they have access to
- The link is shown once when it's created and the system keeps only a hash. Lost or leaked? Issue a new one and the old link stops working at once

Designing the screen that issues links, I spent a long time on making it obvious whose link this is and which site it's for. Before you confirm there's a summary box: whose link · what it looks like · which trips it opens · whether it shows bookings. Afterwards you can copy it or send it via LINE, with a warning that the link is a key: whoever receives it gets in as its owner.

![The family and links page in the back office, with personal links and the roles table](/blog/img/trips-tanplanet-v2/cms-people.webp?v=3 "Each person's link, plus the roles table showing what each role can edit")

**2. The access log**

Every visit is logged as a line: who (personal link, shared passcode or share link), did what, on which trip, from which device, and whether it worked.

- Opened a personal link, a trip page or the trip list
- Entered a passcode right or wrong, unlocked bookings
- Opened which trip's share link

![The access log, filterable by person](/blog/img/trips-tanplanet-v2/cms-log.webp?v=3 "Tap a name to see only that person's activity")

**3. Trip plans in a database, with features per trip**

All seven trips moved from code files into the database. Edit one and the site updates within a minute. Each trip has its own switches.

- Bookings · packing checklist · budget · translate · notes
- Share button · Add to Home Screen button

A domestic trip doesn't need translate; a finished trip can have bookings switched off.

At first, editing a plan in the back office meant editing raw JSON. I figured every trip's plan is shaped differently, so forms wouldn't be worth it. A few real edits proved me wrong: one missing comma and the whole trip wouldn't save. Now it's all forms.

- Sub-menus per part of the trip: general · day plan · bookings · good to know · budget · phrases, each saved on its own
- Fixed values are dropdowns, dates use a calendar, and you can drag to reorder
- Drag a pin on the map to move a stop, and the route is recalculated for you
- On the right, a live preview of the trip page in a phone frame shows every change before you save

![The day-plan form in the back office, with map stops and a preview on the right](/blog/img/trips-tanplanet-v2/cms-trip-edit.webp?v=3 "The Chiang Mai day-plan form: name stops, show or hide labels on the map, and preview on the right")

**4. Family edits from the phone, but not everyone gets the same rights**

Once the plans lived in a database, the next request came right away: "Can I add things to the checklist myself?" I didn't want everyone in the back office, so I put an edit button on the trip page itself. Tap it, a sheet slides up from the bottom, edit, save, and the page updates immediately.

The catch is that not everyone in the family should be able to change the same things. Whoever handles the money should be able to edit bookings, but a regular member should only add their own expenses, not delete someone else's. So the back office has five roles.

- Top admin · trip organiser · money keeper · trip member · view only
- Each role is set per section, day plan · bookings · budget · checklist, as view only, edit, or add only (budget only)
- Each role is attached to a person's link

The site only uses the role to decide whether to show an edit button. The real decision happens in the back office: on every save it checks the link, checks that this person has access to this trip, and checks the role again. If two people edit the same section at once, the one who saves second is asked to load the latest version first, so nobody overwrites anybody.

**5. Passcodes and keys in one place**

- Change the site passcode and bookings passcode from the screen
- Rotate the key the trip site uses to talk to the back office; the new key is shown once
- Passcodes are never shown on screen, not even partly

That last rule came from my own mistake. At first the passcode screen showed the last two characters, like the key screen does. But a passcode is only four characters, so showing two gives half of it away. I caught it in testing and fixed it before it went live.

But with nothing shown, I forgot my own passcode 😅 So I added a reveal button that asks for your back-office password again every time. Every reveal is logged with who and when, and five wrong passwords lock it for a while.

**6. AI settings, and a switch for features that aren't ready**

The translate tab uses AI to translate and to turn speech into text. The key and model names used to live in code; now they're all set in the back office. Pick the translation model, choose whether the mic uses the browser's speech recognition or Whisper, and switch translation on or off for the whole site.

That switch is off by default, because translation isn't ready for real use yet. While it's off, the translate tab shows a "In development · temporarily unavailable" bar instead of letting people tap into an error. And if the site can't reach the back office, translation stays off too. It doesn't turn itself on just because a key exists.

**7. Empty screens, errors and dropped connections**

While building, I noticed that many spots on the site were just a circle icon and a short line, like a tab with no data yet or a page that failed to load. So I drew my cartoon head in six moods to match each state: empty · locked · under maintenance · success · error · offline.

My favourite is the offline badge. Abroad, the connection drops a lot, so the site shows a small badge at the bottom saying you can still view pages you've opened, but you can't save or translate yet. The picture in that badge has to be loaded ahead of time while you're still online, because the first time I tried it, the image broke: it was only fetched after the connection had already dropped.

**If the back office goes down, the trip site must not go down with it**

If the trip site can't reach the back office, it falls back to the plans in its code and the old passcode, and cookies and share links sent earlier keep working. The family doesn't even need to know anything changed behind the scenes.

## 10. What I learned

**Two real users teach you more than you expect.** This version didn't come from planning ahead. It came from seeing what my family actually used, and what they kept asking for.

**The security you can't see takes the most time.** The blur looked finished on day one, but never sending the real data out at all is what actually makes it safe.

**The link in the group chat is the real front page.** Most people meet the card in LINE before they ever see the site, so the card deserves as much design as the page.

**Let people edit, but let the back office decide.** Buttons on the page can hide or show by role, but the real permission has to be checked in the back office every time, or anyone could send an edit request directly.

**A link is a key.** Once a link gets you in without a passcode, the screen that issues it has to say clearly whose it is, what it opens, and what to do if it leaks.

If I could tell one thing to anyone building something for their own household, it would be: don't wait until it's finished. My first version was a single page, but it showed me what my family really used, what they asked for again and again, and where they got stuck. Everything in this post grew out of simple questions from the people at home.

Thanks for reading this far. If you've built a site or an app for your own family too, I'd love to compare notes. See you in the next post! 😊
