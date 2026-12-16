# Feature In, Clip Out: A Review of the takra-media Video Skill

“The new feature is done… so who’s making the tutorial video for customers?”

That question came back every time the team shipped something new.

This isn’t my project. The whole skill set was built by **P'Berm, our team’s tech lead**. I’m one of its users: I’ve used it for demo videos and tutorials, and to pull logos and mascots. So I wanted to write a review of what it can do, how it was thought through, and how other teams can pick it up.

## What was the team struggling with before?

The usual picture: a feature shipped, and nothing went out with it.

- **Nobody to make videos.** A small team, everyone with their own main job, so customers never heard about new things.
- **Long waits for design or marketing.** One video could take days.
- **Files all over the place.** Logos, icons and mascots lived in chats and Drive. Grab the wrong version and you break the brand guidelines.
- **CS explaining the same thing every time.** No tutorial clip to send, so the same questions got answered again and again.

So the goal was simple: **every new feature ships with a tutorial video.** Something to send to customers, one more way to promote it, and something CS and Marketing can use on their own.

## What is takra-media?

takra-media is a Claude Code plugin that bundles the skills for making promo media. Open Claude Code in the product’s repo and ask in plain Thai.

It has a skill for each job:

- `promote-feature`: the main one. A feature is done and you want the full kit
- `promo-video`: promo video only
- `tutorial-video`: a step-by-step tutorial
- `social-image`: posters, banners and post images in every size
- `ai-video` / `ai-image`: people and mood scenes, and background art, made with AI
- `setup` · `media-upload` · `info`: set up, upload, and see what commands exist

My favourite part: **one line can ask for several things at once.** Name the feature, ticket or PR, say what you want, and Claude finds the code itself.

![Example takra-media commands from the guide](https://myfolio.tanplanet.work/blog/img/takra-media-review/commands.webp "One line = one job, and one job brings back a whole kit")

## Ask once: what comes back?

Run `promote-feature` once and you don’t just get a clip back. It writes a **campaign brief** first, then produces everything from that brief.

The brief has a headline in Thai and English (Thai up to 28 characters), a subline, up to 3 bullets, the audience, the one benefit that matters most, the brand colours and font, and **the closing line** you picked.

The default kit that comes back:

- A Reels/TikTok video at 9:16 and a landscape video at 16:9
- Instagram square + portrait · story cover · Facebook feed · X · LINE OA · website hero
- **Draft captions, ready to post:** Facebook/Instagram (2–3 Thai lines + hashtags) · X · LINE OA

The closing line matters more than you’d think. It’s the last thing the voiceover says, the end card of every clip and the call to action on every image, so the skill always asks you and never picks it itself (“Update now available” / “Live today” / your own).

![Diagram: one promote-feature line, five steps, a whole kit back](https://myfolio.tanplanet.work/blog/img/takra-media-review/pipeline-en.webp "From one command: read the code → ask once → record → voice → check and upload")

## From a merged feature to a clip: how does it work?

Once you ask, Claude carries on by itself:

- **Reads the code and commits** to understand what the feature does and who it’s for
- **Asks you once**: mode, style, size, whether to add AI scenes, and the closing line. Anything already in your request isn’t asked again
- **Records the real app**, with a clicking cursor and zoom on the key spots
- **Adds a Thai voiceover, captions and music**
- **Checks its own work**, fixes it, and uploads it with a file list

You pick the mode by what the video is for, not by length, and **there’s no length cap**: a clip is as long as its content needs. No padding, no cutting content to hit a number.

![The modes and styles table in takra-media](https://myfolio.tanplanet.work/blog/img/takra-media-review/modes.webp "Feature promos get an upbeat voice at 9:16 · tutorials a calm one at 16:9")

Each mode has its own rhythm too. Feature mode holds each shot just 0.3 seconds after its line, to keep it snappy. Tutorial mode holds 0.8 seconds and product mode 1.2 seconds, so key shots land.

Want something different? Just say it: “make both 9:16 and 16:9” or “use a female voice” (one voice per clip, so it never sounds like two narrators).

There are 5 styles: `demo` real screens with a cursor · `motion` animated type · `social` big captions and fast cuts, TikTok-style · `minimal` clean black and white · `story` AI people scenes cut with real screens. Ask and it shows 13 more presets.

## Real screens, even when the app won’t fully run

This is the rule the skill holds tightest: **app screens are always real.** No drawn or AI-made fake UI.

Claude writes a “flow” of the feature (where to click, what to type), each step with a short Thai label that becomes an on-screen callout, then opens the real app and records it screen by screen.

What I find clever is how it handles the things that usually stop a recording:

- **The app needs a login:** it uses a test account stored in environment variables. You give the variable name, never the password
- **The front end needs a back end you can’t run locally:** the skill fakes the API responses so the screens fill with data (data that looks like real use, but never real customer data)
- **A vertical clip from a desktop app:** it records at a narrower width and zooms just enough, never so far that you lose what the voiceover is talking about

## A tutorial is a different film

`tutorial-video` isn’t a slowed-down promo. It thinks differently:

- **One clip, one task.** “How to upload files”, “How to set up your team”. Ask for “a manual for the whole product” and it proposes a series, agreeing the episode list with you first
- **4–8 steps viewers can remember.** Every screen carries a “Step 1/3” badge, and the voiceover says “Step two…” as each step starts
- **Two extras.** YouTube chapters per step, and a written guide with screenshots, so CS can send a link or a clip

What I love: **it can teach Claude Code itself.** When a tutorial needs to show someone typing a command in the chat, it runs the real command in a throwaway project and turns the real output into the screen. It never makes up Claude’s replies, marks any trimmed output, and never lets a key, email or local path into a frame.

## AI scenes: the same character every time, edited by talking

The `story` style tells it like an ad: someone wakes up to a problem → opens the app (real screens) → smiles.

The classic problem with AI video is the face changing every scene. The skill fixes it by **making one character image first** (clear clothes and hair), then using it as the reference for every scene, with one lighting and colour look for the whole story.

Each scene comes in 2 versions to pick from. Want a change? Say it, like “make the background brighter”, and it changes just that, keeping the same performance.

The rules are clear: **AI scenes are never app screens, logos or text**, never look like a real person, celebrity or brand, and it always says which scenes are AI, at what time, and from which model.

## Post images in every size, from one design

This one surprised me. Normally whoever makes the images has to remember each platform’s sizes and safe areas, or look them up every time.

`social-image` has the size table built in. Design once, render the lot:

- Facebook feed / link share: 1200×630
- Instagram square 1080×1080 · portrait 1080×1350
- Story / Reels / TikTok / Shorts: 1080×1920
- X: 1600×900 · LinkedIn: 1200×627
- LINE OA: 1040×1040
- YouTube thumbnail: 1280×720 · website hero: 1920×600

It knows the **safe zones** too. On a 9:16 image, keep important text out of the top 250px and the bottom 350px, where the app’s account name and buttons cover it. On vertical video, captions stay out of the top 11% and the bottom 17%.

Landscape versions aren’t just letterboxed either. Each size gets its own layout: in landscape the UI is bigger with the text beside it, in portrait the text sits above or below.

It also carries lessons from real launches, like: white text on orange or yellow is usually hard to read, so use a darker shade · never letter-space Thai · crop screenshots to just the feature.

![Diagram: the image sizes the skill knows and the Story/Reels safe zone](https://myfolio.tanplanet.work/blog/img/takra-media-review/sizes-en.webp "Every frame drawn to scale · hatched areas are where apps cover text")

## The engine inside: making video out of web pages

Every video is built with **HyperFrames**: each scene is written as a web page and rendered to video. Brand colours, fonts and logos come out exactly right, just like on a website, and a text change is one re-render away.

The rest works like an assembly line:

- **Thai voiceover:** Gemini voice models, reading TAKRA aloud as “ตะกร้า” (basket) while the screen keeps the TAKRA logo
- **Background music:** AI-generated, and always labelled as AI music
- **People scenes:** Gemini Omni or Veo
- **Quality check:** frames from the whole clip laid out on one sheet to check the Thai font, captions not breaking mid-word, captions inside the safe areas, plus a measurement for any freeze-then-jump stutter

If the day’s voice or video quota runs out midway, finished parts are kept, and the next run only does what’s left.

## Where does a finished clip go?

It doesn’t stay on the maker’s laptop. Clips, images and captions are uploaded automatically to **the company’s shared media library**, sorted by product and campaign, and every team can open it with their company account (SSO).

The library has a shared zone for logos, banners, fonts and mascots, and the skill pulls logos from there into the clips, so everything matches the brand guidelines.

![A demo video’s detail panel in the shared media library](https://myfolio.tanplanet.work/blog/img/takra-media-review/video-detail.webp "The 4:48 all-features demo: the description spells out which parts are AI images and which data is sample data")

CS can send the tutorial clip straight to customers who ask about that feature, and Marketing can post it, or use it as a starting point for social commerce content.

## How do other teams start using it?

P'Berm wrote a three-step guide:

- **Install the plugin**, once per machine
- **Set up the product repo** with `/takra-media:setup`. Claude walks you through it, and asks before installing anything missing: “install it for me”, “I’ll do it myself” or “skip for now”
- **Ask for what you need**, any time you want media

Keys are handled well too: **you never type a key into the chat.** Claude opens the file for you to paste it in, and the scripts read only their own values, nothing else on your machine. The skill itself **never touches the product code**: it works in its own folder and never commits or pushes.

Forgot the commands? `/takra-media:info` shows them all, and new versions install with a one-line update.

## The other half: a Second Brain that helps CS answer customers

Clips help customers understand a feature, but questions keep coming. So the team has CS answer customers with a bot helping out.

The bot works as the team’s **second brain**. It knows how far each project has got, what’s been done, what the features are and what they cost.

- Questions it can work out from what it knows → it answers right away
- Questions that are truly hard, or don’t match what it understands → it hands them to CS, who are already watching

The result: faster answers, no customers slipping through the cracks, and people still in control of everything. The tutorial clips from this skill become something both the bot and CS can send on the spot.

I wrote more about that knowledge base in [A year at an AI company](https://blog.tanplanet.work/en/one-year-ai-company).

![Diagram: the Second Brain answers what it knows and hands hard questions to CS](https://myfolio.tanplanet.work/blog/img/takra-media-review/second-brain-en.webp "Fast bot answers, people stay in control, no customer slips away")

## What I like, and what still needs care

**What I like**

- **A feature done today gets a clip within a few hours**, where before it took days, or never happened
- **It asks once, then finishes the job**: clips, images in every size, and captions
- **Honest with facts**: real screens, no made-up links, prices or dates, and it always says what’s AI
- **CS and Marketing use it on their own**, and everything matches the brand

**What still needs care**

- **Listen to the voiceover yourself before posting.** AI can check the picture and the timing, but it can’t listen for you (the guide says so too)
- **Use AI-made people carefully.** Tell viewers clearly which scenes are AI, and if you have real footage or photos, real always wins

## Wrapping up

What P'Berm built isn’t just “a video skill”. It’s the whole team’s know-how (platform sizes, Thai rules, how to say the brand, how to teach step by step, lessons from past mistakes) written down as a skill anyone on the team can call with one sentence.

Feature in, clip out. And the people on the team get their time back for the work that really needs people.

Thanks to P'Berm for building something the whole team can use. See you next time! 😊
