# Why Do AI-Made Websites All Look the Same?

“Have you opened a website lately and felt like… you’ve seen it somewhere before?”

A little pill above the headline. A headline fading from purple to blue. Blurry blobs of color floating behind it. And a line at the end: “No hidden fees. No hassle.”

If so, you’re not imagining it.

Recently **Ahmad Shadeed** — a Design Engineer whose CSS articles many web folks have probably read — wrote [The web is losing its personality](https://ishadeed.com/article/web-personality/). It stuck with me, so here is my recap in my own words, followed by my own take.

## What’s happening to the web?

Ahmad opens with a row of cartoon faces and asks: “Can you spot the unique one?”

![Nine identical cartoon faces](https://myfolio.tanplanet.work/blog/img/web-personality/a-faces.webp "“Can you spot the unique face?” (image from ishadeed.com)")

The answer is… none. They’re all the same.

That’s the web of 2026 as he sees it. People prompt AI to build a page and believe they got something original, when it’s really a copy of what the AI has already seen a million times.

My favorite line from the piece:

> “A website design should reflect its brand and values, not the LLM that produced it.”

He compares it to coffee. We all drink it differently. Someone starts with Turkish coffee and ends up a home barista. Taste changes with life, and that’s what makes human work feel human.

![Four characters, each with their own coffee order](https://myfolio.tanplanet.work/blog/img/web-personality/a-coffee.webp "Everyone likes their coffee differently (image from ishadeed.com)")

AI doesn’t have a life like that, so it always picks what “most people use.”

![A unique human background next to an LLM background made of scraped data](https://myfolio.tanplanet.work/blog/img/web-personality/a-background.webp "Left: a human background is unique · Right: an LLM’s background is what it scraped (image from ishadeed.com)")

## What do you get from a one-shot?

Ahmad asked Claude to one-shot the homepage of a business bank. Looked at on its own, the result looks fine.

Then he kept the same layout, swapped the content for a coffee roaster, changed the colors and blurred the screen… and you can’t tell what the site is selling.

![The Kahwa coffee roaster homepage one-shot by AI](https://myfolio.tanplanet.work/blog/img/web-personality/a-kahwa-ai.webp "The Kahwa coffee site one-shot by AI — eyebrow, gradient headline, three stats, the full recipe (image from ishadeed.com)")

I made a similar picture: one layout, three businesses.

![Three websites — a bank, a coffee shop, a designer portfolio — using the same layout, blurred](https://myfolio.tanplanet.work/blog/img/web-personality/same.webp "Same layout, new words and colors — blurred, you can’t tell them apart (mock-up by me)")

There’s no personality in there at all.

And most people who don’t work in design won’t even notice their page is a copy of everyone else’s.

## 7 signs of a one-shot AI website

He’s careful to say every one of these is a valid choice somewhere. The problem is overuse when the work doesn’t need it.

I rebuilt an example for each one (not his images). The yellow/red outline marks the sign.

**1. Eyebrows** — a small pill above the headline, often with a 🚀

![Example of an eyebrow pill above a headline](https://myfolio.tanplanet.work/blog/img/web-personality/sym-1.webp)

**2. Gradient headlines** — left to right, everywhere

![Example of a purple-to-blue gradient headline](https://myfolio.tanplanet.work/blog/img/web-personality/sym-2.webp)

**3. Gradient blobs** — worse when they move. Ahmad says this is the one he dislikes most.

![Example of blurry color blobs behind a headline](https://myfolio.tanplanet.work/blog/img/web-personality/sym-3.webp)

**4. Blur-in headlines** — on load, or on scroll

![Example of a headline sharpening from blur](https://myfolio.tanplanet.work/blog/img/web-personality/sym-4.webp)

**5. “No… No…” copy** — “No fluff. No hidden fees.” As if more NOs make it more convincing.

![Example of stacked “No” sentences under a headline](https://myfolio.tanplanet.work/blog/img/web-personality/sym-5.webp)

**6. Cut-off shadows** — cards have shadows, but the parent has overflow: hidden, so they get clipped

![Example of cards with their shadows clipped at the bottom](https://myfolio.tanplanet.work/blog/img/web-personality/sym-6.webp)

**7. Select arrow stuck to the edge** — a sign nobody fine-tuned the details

![Example of a select menu arrow pinned to the right edge](https://myfolio.tanplanet.work/blog/img/web-personality/sym-7.webp)

## Same-looking websites aren’t new. Why does it happen?

To me this is the heart of the article: how we got here.

![Timeline of same-looking websites: the link era, Bootstrap, Tailwind and AI](https://myfolio.tanplanet.work/blog/img/web-personality/timeline.webp)

**The early web (late 90s – early 2000s)** was a list of links, because of slow internet and small screens. Then Apple put a big image at the top and everyone followed. But each site had a *reason* for what to show first, and no two looked alike.

![Amazon 1999, Apple 2000 and LEGO 2003 homepages](https://myfolio.tanplanet.work/blog/img/web-personality/a-early-web.webp "Amazon 1999 · Apple 2000 · LEGO 2003 — same era, yet none of them look alike (images from ishadeed.com)")

**The Bootstrap era (2010 – 2020)** gave everyone the same building blocks. Don’t change the theme, and you look like everyone else. Add templates under $50 where you just swap the logo and colors. By 2015 people were already complaining that web design had become a formula: big hero + button → three feature blocks → another button.

![The Bootstrap Hello, world! template on a laptop](https://myfolio.tanplanet.work/blog/img/web-personality/a-bootstrap.webp "Bootstrap’s “Hello, world!” page, seen all over the web back then (image from ishadeed.com)")

**Tailwind and shadcn (2021 – now)** made building much faster, but everyone starts from the same defaults, and you can copy whole sections.

![Image search results of Linear-style landing pages that all look alike](https://myfolio.tanplanet.work/blog/img/web-personality/a-linear-like.webp "Search “Linear landing page” and everything looks the same (image from ishadeed.com)")

And what did AI learn from? Templates, UI kits, component libraries, SaaS sites that copy Linear, and every “boost conversions” recipe out there.

So what comes out is the average of all of that.

## How do we bring personality back?

His reasoning is blunt: code is cheap now, anyone can build a site. If he sees your product wearing that AI look, he won’t even read on. He wants to feel the effort that went into it.

His approach comes down to four steps.

**Don’t start from a page that looks finished** — it locks your thinking. He always starts from a plain wireframe.

**Content first** — write it yourself, as a sketch or a list. AI can write it, but then you won’t really understand it.

![The Kahwa homepage as plain content, no design yet](https://myfolio.tanplanet.work/blog/img/web-personality/a-kahwa-content.webp "Start with plain content, no styling yet (image from ishadeed.com)")

**Ask brand questions** — If the brand were a person, what would they look like? How does it feel to walk into the shop? Is the coffee bag paper or foil? He used the café’s real walls as a paper texture, then sketched until he found the idea of a coffee-bag-shaped header — in under an hour in Figma.

![A café with bare concrete walls and a bicycle by the counter, next to paper coffee bags on a shelf](https://myfolio.tanplanet.work/blog/img/web-personality/a-cafe.webp)

![A notebook sketch of a coffee-bag-shaped header](https://myfolio.tanplanet.work/blog/img/web-personality/a-sketch.webp "The real café and coffee bag → a sketch of a coffee-bag header (images from ishadeed.com)")

![The final Kahwa homepage with café-wall texture and a coffee-bag header](https://myfolio.tanplanet.work/blog/img/web-personality/a-kahwa-final.webp "The result: a site that is unmistakably this coffee shop (image from ishadeed.com)")

**Don’t make everything unusual** — navigation, buttons and familiar patterns shouldn’t change just to look different. What should change is typography, imagery and illustration that show the brand’s character.

He uses AI for repetitive work — project setup, packages, content data, a starting layout — but not for CSS, because he wants control over every detail.

## So what do I think?

I agree with almost all of it.

With one small push-back: the problem isn’t AI. The problem is accepting the first round and calling it done.

To be fair, I asked an AI to one-shot a Product Designer portfolio homepage — a one-line prompt, no edits — and put it next to my own homepage.

![Left: AI one-shot (one-line prompt, no edits) · Right: my homepage](https://myfolio.tanplanet.work/blog/img/web-personality/compare.webp "Left: AI one-shot (one-line prompt, no edits) · Right: my homepage")

The result was more interesting than I expected. This generation of AI has dropped the blobs, and even picked a tasteful serif.

But look closer and there’s still an “Available for projects…” eyebrow above the headline, a strip of client logos the AI made up, and a designer named “Maya” who doesn’t exist… It’s a beautiful site that belongs to no one.

AI is like an intern who has read every template in the world. Ask it to “make me a homepage” and it answers with the average of everything it has seen. That’s not wrong — it did what we asked.

So personality isn’t lost because of the tool. It’s lost when we stop asking Ahmad’s questions: who is this brand, what should people feel, what do only we have?

I went back and looked at my own site… huh! My case study pages on projects are full of eyebrows. (laughs)

But those labels mark the stage of the work — Empathize · Define · Ideate · Prototype — so readers know exactly where they are in the story. That’s the difference from a 🚀 pill stuck on for decoration: there’s a reason for it to be there.

If I had to boil it down to my own method, it’s three things.

- **Let AI do the heavy lifting, you do the thinking** — structure, data, repetitive code: let it go. Content, brand and the “why” are yours to answer.
- **Tell it what makes you *you*, not just what you want** — “make a nice website” gets you the average. Real photos, your handwriting, brand colors or your mascot are things AI can never guess.
- **Don’t stop at round one** — use the seven signs above as a checklist. For each one you find, ask “why is this here?” If you can’t answer, delete it.

If you want to read more, I wrote about designers and AI in [Why Devs Embrace AI but Product Designers Hesitate](https://blog.tanplanet.work/en/designer-vs-dev-ai), and how I run several AIs on real work in [my Orca review](https://blog.tanplanet.work/en/orca-review).

## Wrapping up

Same-looking websites aren’t new. They’ve been around since Bootstrap; AI just made it a hundred times faster.

The good news is the fix hasn’t changed: start with content, know the brand, then add your personality one detail at a time.

AI can get us to the finish line faster. But the face crossing that line should still be ours.

Thanks to Ahmad Shadeed for a great article, and thank you for reading this far. See you next time! 😊

---

*Original: Ahmad Shadeed, “The web is losing its personality” — [ishadeed.com/article/web-personality](https://ishadeed.com/article/web-personality/) · Images marked “image from ishadeed.com” belong to Ahmad Shadeed · all other illustrations are my own.*
