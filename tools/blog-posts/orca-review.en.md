# From Designer to AI Team Lead: An Honest Review of Orca

“If you can tell one AI to write code… why not tell five at once?”

That’s the question Orca sets out to answer.

My work has changed a lot lately. I used to chat with Claude Code one window at a time. Now I have several AIs working at once, while I review, compare and choose.

The tool that lets me do that without losing my mind is Orca.

## What is Orca?

Orca calls itself an **agent development environment**. If VS Code is the desk of someone who writes code, Orca is the desk of the “AI team” writing code for you.

The idea is simple: run several AIs at once, each in its own copy of the project so they don’t step on each other, while you watch, compare and pick the best work.

![Orca running several AI agents at once](https://myfolio.tanplanet.work/blog/img/orca-review/orchestrate.webp "One task, split between a Codex worker and a Grok worker (image from orca.dev)")

- Free and open source (MIT)
- Runs on macOS, Windows and Linux
- Comes with an iOS / Android companion app

## What can it do?

I went through the features listed on the official site and picked the ones I actually use.

### 1. One room per task (Workspaces)

Every task gets its own git worktree — basically a separate copy of the project. One AI fixes the checkout page, another writes tests, and no files collide.

The sidebar shows which room uses which AI, how long it has been working, and who is waiting on you.

![The Orca Workspaces sidebar splitting work into rooms](https://myfolio.tanplanet.work/blog/img/orca-review/workspaces.webp "Each task has its own room (image from orca.dev)")

### 2. Bring any AI you like

It isn’t tied to one vendor. It supports Claude Code, Codex, Gemini, Cursor, GitHub Copilot, OpenCode, Grok and dozens more CLI agents, using the subscriptions you already pay for.

![The list of AI agents Orca supports](https://myfolio.tanplanet.work/blog/img/orca-review/agents.webp "Plug in the subscriptions you already have (image from orca.dev)")

### 3. Chat, or go straight to the terminal

Not comfortable in a terminal? Use the chat view. Love the terminal? Run Claude Code full-screen right next to it.

![Chat view and the Claude Code terminal in Orca](https://myfolio.tanplanet.work/blog/img/orca-review/chat-terminal.webp "Chat on the left, terminal on the right, same room (image from orca.dev)")

### 4. A built-in browser + point at what to fix

Designers should care about this one most. Open the page the AI is building right inside the app, then click any element to write feedback for the AI.

No more screenshots, no more “the button under the address field.”

![Orca’s built-in browser with click-to-comment mode](https://myfolio.tanplanet.work/blog/img/orca-review/review-browser.webp "Click any element and tell the AI what to change (image from orca.dev)")

### 5. Review diffs and commit in one place

See exactly what the AI changed in green and red, pick files to commit and open a Pull Request from the side panel.

![Orca’s diff view and Git panel](https://myfolio.tanplanet.work/blog/img/orca-review/git.webp "Review AI work before merging it (image from orca.dev)")

### 6. Follow work from your phone, run it on any machine

When an AI finishes or needs an answer, your phone pings you and you reply in a tap. You can keep a machine at home (or a Mac mini left running) working while you’re out.

![Orca on desktop next to the mobile app](https://myfolio.tanplanet.work/blog/img/orca-review/remote-phone.webp "The AI keeps working at home; you answer from your phone (image from orca.dev)")

### 7. Plugins

Themes, icons, languages and extra panels, installed in a click — like drawing Excalidraw diagrams right in the app.

![Orca’s plugin page](https://myfolio.tanplanet.work/blog/img/orca-review/plugins.webp "A built-in plugin store (image from orca.dev)")

## Is the UI any good?

As a designer, I’d give it a pass.

A clean dark theme, readable type, dense but not messy: tasks on the left, conversation in the middle, results on the right — the order you actually think in.

What I like most are the small status cues that tell you everything without opening anything: a spinner means working, a green tick means done, a “needs you” badge means it’s waiting on you.

What I don’t love yet: it’s dense for beginners. The first time you open it there are a lot of panels and small buttons, and it takes a while to learn.

![Orca’s Notion-style notes editor](https://myfolio.tanplanet.work/blog/img/orca-review/editor.webp "Even notes live in the same app (image from orca.dev)")

## What do real users say?

Orca’s site quotes a number of users. Here are three angles I liked.

- **Jason Zhou** (founder of SuperDesign) says he has tried almost every tool like this and likes Orca most — the mobile app, usage tracking and the built-in design mode.
- **Eddie Jaoude** (Developer Advocate) had a new project idea, started Orca and Claude building it, then went shopping and waited for the notification on his phone.
- **Trevin Chow** (Product leader) likes opening a parent folder with several repos and talking to one AI, instead of jumping between three sessions.

## So how has it been for me?

I use Orca on real work every day — the tanplanet sites (portfolio · blog · projects) and the admin I’m writing this post in. (How a designer like me ended up coding with AI is in [My First Year at an AI Company](https://blog.tanplanet.work/en/one-year-ai-company).)

The biggest change: I stopped waiting.

I used to ask an AI to fix a page and watch it type. Now I split the work into rooms — one fixes the homepage, another drafts an article, another checks SEO — and I walk from room to room reviewing, like a team lead.

It’s not always pretty, though. (slaps own hand)

Open too many rooms and you’re the one who can’t keep up. Finished rooms also eat disk space. So I made myself a rule: whenever I start something new, I clean up the finished rooms first.

### Is Orca a good fit for designers who are starting to code?

I think so — once you’re comfortable coding with AI.

Because what Orca changes isn’t typing speed. It changes your role: from doing the work yourself to briefing, reviewing and choosing.

That’s what designers already do every day. This time, the team is AI.

If you’ve never used Claude Code or Codex, I’d start by getting comfortable with one first, then come back to build a team.

## Wrapping up: who is Orca for?

- **Good for** people who code with AI regularly and have started losing track of which window is doing what
- **Great for** Design Engineers, because the built-in browser and click-to-comment match how we work
- **Not needed yet** if you’re just starting with your first AI

The future of coding with AI may not be about which AI is smartest, but about who can get a team of them working together best.

Thanks for reading this far. See you next time! 😊

---

*Feature details and screenshots from [orca.dev](https://orca.dev/) · Source code at [github.com/stablyai/orca](https://github.com/stablyai/orca)*
