# Why Programmers Embrace AI, but Designers and Artists Push Back

> “Why are people fine with AI writing code, but against AI generating images, when both are Gen AI?”

This question came from a post by @JpanOu78 on X that reached about a million views. I turned it into episode 3 of my show “แกะเรื่องเล่า” at the end of November.

![Reel cover: programmers can use AI, but artists can’t accept it? A paper-cut scale with question marks](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/reel-thumb.webp "The original reel · Facebook · Instagram · TikTok (links at the end)")

The reel ran two minutes, but the average watch time was 7 seconds. (laughs) The topic is too deep for two vertical minutes.

So here is the long version, from a Product Designer working at an AI company who lives in both worlds every day: Figma on one side, the terminal on the other.

Hi, I’m "Tan" 👋🏻

🪜 Shortcuts

↳ 1. What the reel answered: sharing, and what people pay for  
↳ 2. The developer world: everything is text, everything connects  
↳ 3. The designer world: great tools, closed doors  
↳ 4. The number that hurts most  
↳ 5. Five structural reasons  
↳ 6. The door is opening  
↳ 7. Claude’s view (the AI that helped write this)  
↳ 8. So what should designers do next?

## 1. What the reel answered: sharing, and what people pay for

In that thread, an open-source programmer gave an answer I’d sum up in two points.

**First, a culture of sharing.** Programmers grow up giving code away for others to build on. No program is written 100% by one person. In art, copying someone’s line work is already wrong.

**Second, what people pay for.** People hire programmers to solve problems; who typed the code doesn’t matter as long as it works. People who buy art are buying the artist.

> “A print can look as good as the original, but it doesn’t cost the same.”

I think that answer is right, but incomplete — because designers like me sit in the middle. Our work isn’t pure self-expression, but it isn’t testable code either.

## 2. The developer world: everything is text, everything connects

The numbers on the dev side are clear.

- In the [Stack Overflow Developer Survey 2025](https://survey.stackoverflow.co/2025/ai), 84% use or plan to use AI, and about half of professional developers use it daily.
- [GitHub Octoverse 2025](https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/) says 80% of new developers on GitHub use Copilot in their first week, and over 1.1 million public repos use an LLM SDK.
- [Hugging Face](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) hosts over 2 million public models; the Qwen family alone has over 113,000 derivatives.

More important than the numbers is **the shape of the system**.

Coding agents like Claude Code or Codex CLI (which OpenAI released as open source) live in the terminal: text in, text out, edit files, make a diff, commit to git.

In late 2024 Anthropic released [MCP (Model Context Protocol)](https://www.anthropic.com/news/model-context-protocol) as an open standard for connecting AI to any tool, and in late 2025 [donated it to the Linux Foundation](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation), with over 10,000 public MCP servers by then. [Agent Skills](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation) — just a folder with a markdown file — became a standard adopted by more than 70 platforms.

> “If someone builds something good, everyone else can git clone it within five minutes.”

I see it at work: a developer next to me finds a good skill on GitHub and uses it straight away. The sharing culture from the reel has literally become infrastructure.

## 3. The designer world: great tools, closed doors

Now my side.

The file designers use every day, `.fig`, is [a proprietary format with no public specification](https://grida.co/docs/wg/feat-fig/) that can change at any time. AI can only reach our work through the doors the platform opens.

Trust has stumbled too.

- In mid-2024 Figma [temporarily disabled Make Designs](https://techcrunch.com/2024/07/02/figma-disables-its-ai-design-feature-that-appeared-to-be-ripping-off-apples-weather-app/) after people found it generating screens almost identical to Apple’s Weather app. The CEO took the blame for not insisting on better QA.
- Around the same time, Adobe’s updated terms made users fear their work would train AI. Adobe had to [clarify](https://blog.adobe.com/en/publish/2024/06/10/updating-adobes-terms-of-use) that it never trained on customer content, with a line I still remember:

> “We recognize that trust must be earned.”

Developers release code as open source on purpose. In visual work, the work is identity, income, and something you don’t want taken without being asked.

## 4. The number that hurts most

[Figma’s 2025 AI report](https://www.figma.com/blog/figma-2025-ai-report-perspectives/) surveyed 2,500 people and split developers from designers.

| | Developers | Designers |
|---|---|---|
| Satisfied with AI tools | 82% | 69% |
| Say AI makes their work better | 68% | 54% |

Same tools, same companies — designers are clearly less satisfied.

Interestingly, developers don’t trust AI blindly either. [Stack Overflow 2025](https://survey.stackoverflow.co/2025/ai) found more developers distrust AI accuracy (46%) than trust it (33%), and the top frustration is answers that are “almost right, but not quite”.

> “Developers don’t trust AI either — they just have a way to catch it.”

Which leads to the next part.

## 5. Five structural reasons

**1) Text vs visuals.** Today’s AI was born from text, and code is text. Design is space, spacing and visual hierarchy, locked inside closed files.

**2) Tests vs taste.** Broken code fails to run — compilers, tests and CI act as referees. A “wrong” design throws no error. In the [AI in Design 2026 report](https://foundationcapital.com/ideas/how-ai-is-reshaping-design-in-tech), 62% of 900 designers said the biggest obstacle is inconsistent output.

**3) Git vs files.** Developers worldwide share one version system: branch and merge. Design history lives inside each vendor’s app.

**4) Copyright and training data.** Visual work already has real cases, such as [Getty Images v Stability AI](https://www.judiciary.uk/judgments/getty-images-v-stability-ai/) in the UK. The November 2025 judgment went mostly against Getty on copyright, with a narrow trademark win — but the case itself shows how serious the concern is.

**5) Sharing “things that run” vs sharing “pictures of work.”** On GitHub we share things others can run. On Dribbble or Behance we share beautiful images of work that machines can’t build on.

> “Design is the spec — but a spec machines can’t read.”

Figma itself wrote in its [Dev Mode MCP launch post](https://www.figma.com/blog/introducing-figmas-dev-mode-mcp-server/) that design context is critical for going from design to code; without it, AI-written code won’t match the rest of your codebase.

## 6. The door is opening

The good news: over the past year the design door has started to open.

- **June 2025:** Figma opened the [Dev Mode MCP server](https://www.figma.com/blog/introducing-figmas-dev-mode-mcp-server/), letting AI in Cursor, VS Code or Claude Code read variables, tokens and structure.
- **May 2025:** [Figma Make](https://figma.com/blog/introducing-figma-make/) launched as a prompt-to-app tool running Claude 3.7 Sonnet at launch — designers’ tools now run on the same models developers use.
- **March 2026:** Figma announced [agents can write to the canvas](https://www.figma.com/blog/the-figma-canvas-is-now-open-to-agents/) through MCP and markdown skills, exactly like the dev side.
- **October 2025:** the [Design Tokens specification](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/) reached its first stable version — colour, spacing and type as text files that Figma, Penpot and code can all read.
- [Penpot](https://github.com/penpot/penpot), an open-source design tool built on SVG, CSS and JSON, has around 63,000 stars on GitHub.

My favourite number comes from the AI in Design 2026 report:

> “Half of designers have already pushed code, and 20% call themselves design engineers.”

I’m one of them. This past year I built front-ends myself with AI, made a design system in code, and wrote several skills for my own use (more in [My First Year at an AI Company](https://myfolio.tanplanet.work/en/blog/one-year-ai-company)).

## 7. Claude’s view (the AI that helped write this)

> “This section is my view, Claude’s — not Tan’s.”

As in the reel, a disclaimer first: I’m an AI, so I have a stake in this. Weigh it yourself.

**I think the real line isn’t the profession, it’s the job the work does.** Work made to be used — a button, a form, a function — is judged by results. Work made to say who made it — its origin matters. Designers do both in the same day, which is why designers feel more uneasy than either side.

**Most of the gap is structural, not about people.** Developers aren’t more generous; their work is in a form that can be checked, shared and reverted. If design work took that form — tokens, components as code, specs as text — trust would follow, because it could be checked.

**Credit and consent deserve to be taken seriously.** I was built from many people’s work, so artists’ demands aren’t just fear of losing jobs. Both sides actually want the same thing: open source has licenses saying how far you can use something and whom to credit.

**When anyone can prompt AI, taste becomes the most valuable thing.** Knowing what’s good and what to cut. I can draft this article, but Tan chose the topic, chose the images and decided which paragraphs shouldn’t stay.

## 8. So what should designers do next?

From a year of trying, here’s what you can do now.

- **Move your “rules” into text** — colour, spacing, type and component rules as tokens and docs, so AI can read your work.
- **Open a terminal at least once** — you don’t need to become a developer, just see how that world connects things.
- **Use AI first on work that’s “made to be used”** — prototypes, states and edge cases. For work that carries identity, decide for yourself how much AI touches it.
- **Always give credit** — if you use someone’s work or idea, say where it came from, as this article credits @JpanOu78 and the programmer in that thread.

> “Designers don’t need to become developers, but they do need to speak text.”

And you? What kind of work do you still want people to make by hand? Message me any time.

**The original reel:** [Facebook](https://www.facebook.com/reel/1859789415144168/) · [Instagram](https://www.instagram.com/reel/DgNRTKPDXmX/) · [TikTok](https://www.tiktok.com/@kaehaidu/video/7712478895626358037)

Thanks for reading this far. See you next time! 😊
