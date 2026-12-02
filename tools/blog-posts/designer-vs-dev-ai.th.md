# ทำไมโปรแกรมเมอร์ใช้ AI ได้ แต่ดีไซเนอร์กับศิลปินรับไม่ได้

> “ทำไมโอเค AI เขียนโค้ด แต่ต้าน AI เจนรูป ทั้งที่ก็ Gen AI”

คำถามนี้มาจากโพสต์ของ @JpanOu78 บน X ที่คนดูไปเป็นล้าน และถูกหยิบไปถกกันต่ออีกหลายวง

บทความนี้ขอขยายให้สุด ในฐานะ Product Designer ที่ทำงานในบริษัท AI และใช้ทั้งสองโลกทุกวัน ฝั่งหนึ่งคือ Figma อีกฝั่งคือ terminal

สวัสดีครับ ผม "แทน" ครับ 👋🏻

🪜 ทางลัด

↳ 1. คำตอบแรก: แบ่งปัน กับ สิ่งที่คนจ่ายเงินซื้อ  
↳ 2. คนในวงการมองเรื่องนี้ยังไง  
↳ 3. โลกของ dev: ทุกอย่างเป็น text และต่อกันได้หมด  
↳ 4. โลกของดีไซเนอร์: เครื่องมือเก่ง แต่ประตูปิด  
↳ 5. ตัวเลขที่เจ็บที่สุด  
↳ 6. ห้าเหตุผลเชิงโครงสร้าง  
↳ 7. ประตูเริ่มแง้ม  
↳ 8. แล้วดีไซเนอร์ควรทำยังไงต่อ

## 1. คำตอบแรก: แบ่งปัน กับ สิ่งที่คนจ่ายเงินซื้อ

ในเธรดนั้นมีโปรแกรมเมอร์สาย open source คนหนึ่งมาตอบไว้ ผมสรุปเป็นสองข้อ

**ข้อแรก วัฒนธรรมการแบ่งปัน** โปรแกรมเมอร์โตมากับการแจกโค้ดให้คนอื่นเอาไปต่อ ไม่มีโปรแกรมไหนที่เขียนเองหมดร้อยเปอร์เซ็นต์ แต่ในโลกศิลปะ แค่ลอกลายเส้นคนอื่นก็ผิดแล้ว

**ข้อสอง สิ่งที่คนจ่ายเงินซื้อ** คนจ้างโปรแกรมเมอร์เพื่อให้แก้ปัญหา ใครพิมพ์โค้ดไม่สำคัญ ขอแค่ใช้ได้ แต่คนซื้องานศิลปะ ซื้อตัวตนของคนวาด

> “ภาพพิมพ์สวยเท่าต้นฉบับ แต่ราคาไม่เท่ากัน”

ผมว่าคำตอบนี้ถูก แต่ยังไม่ครบ เพราะดีไซเนอร์อย่างผมอยู่ตรงกลาง งานของเราไม่ใช่ศิลปะเพื่อแสดงตัวตนล้วน ๆ แต่ก็ไม่ใช่โค้ดที่ test ได้

## 2. คนในวงการมองเรื่องนี้ยังไง

ก่อนไปดูโครงสร้าง ลองฟังคนที่อยู่ในโลกนี้มานานก่อน เพราะคำถามนี้ไม่ได้เถียงกันแค่ในไทย

ภาพที่ตัดกันชัดที่สุดเกิดในช่วงเดียวกัน มีนาคม 2025 คนทั้งโลกแห่ทำรูปตัวเองเป็นสไตล์ Ghibli ด้วย ChatGPT จน Sam Altman โพสต์ว่า GPU แทบละลาย แล้วคลิปเก่าปี 2016 ของ Hayao Miyazaki ก็ถูก[ขุดขึ้นมาแชร์ต่อ](https://www.euronews.com/2025/03/28/chatgpts-viral-studio-ghibli-style-images-an-insult-to-life-itself)

> “I strongly feel that this is an insult to life itself.”

ส่วนอีกฝั่ง Sundar Pichai CEO ของ Google [บอกนักลงทุน](https://blog.google/inside-google/message-ceo/alphabet-earnings-q3-2024/)ตั้งแต่ปลายปี 2024 ว่าโค้ดใหม่มากกว่าหนึ่งในสี่ของ Google เขียนโดย AI แล้ววิศวกรตรวจ ไม่มีใครออกมาบอกว่านั่นคือการดูถูกชีวิต

![ฮายาโอะ มิยาซากิ ถือไมค์บนเวที](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/miyazaki.webp)
![ซุนดาร์ พิชัย CEO ของ Google](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/pichai.webp)

*ภาพ: [Natasha Baucas](https://commons.wikimedia.org/wiki/File:HayaoMiyazakiCCJuly09.jpg) (CC BY 2.0) · [Lukasz Kobus / European Commission](https://commons.wikimedia.org/wiki/File:Sundar_Pichai_-_2023_%28cropped%29.jpg) (CC BY 4.0) ผ่าน Wikimedia Commons*

Gen AI เหมือนกัน แต่เสียงตอบรับตรงข้ามกัน ลองแยกดูทีละกลุ่ม

**ผู้นำบริษัทเทค: โค้ดคือผลผลิต**

- Jensen Huang CEO ของ NVIDIA [พูดบนเวที World Governments Summit](https://blogs.nvidia.com/blog/world-governments-summit/) ปี 2024 ว่า “everybody in the world is now a programmer” เพราะภาษาคนกลายเป็น interface ตัวใหม่ โค้ดเป็นแค่ทางผ่าน
- Dario Amodei CEO ของ Anthropic [คาดไว้เมื่อมีนาคม 2025](https://www.cfr.org/event/ceo-speaker-series-dario-amodei-anthropic) ว่า AI จะเขียนโค้ดราว 90% แต่ “the programmer still needs to specify” งานถูกแยกเป็นคนกำหนด กับเครื่องลงมือ

![เจนเซน หวง CEO ของ NVIDIA](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/huang.webp)
![ดาริโอ อโมเดอี CEO ของ Anthropic บนเวที TechCrunch Disrupt](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/amodei.webp)

*ภาพ: [Anders Eidesvik](https://commons.wikimedia.org/wiki/File:Jensen_huang_stanford_2026-04-30_010_%28cropped%29.jpg) (CC BY 4.0) · [TechCrunch](https://commons.wikimedia.org/wiki/File:Dario_Amodei_at_TechCrunch_Disrupt_2023_02.jpg) (CC BY 2.0) ผ่าน Wikimedia Commons*

เหตุผลเบื้องหลังเหมือนกันหมด คนจ่ายเงินเพื่อให้ซอฟต์แวร์ทำงาน ใครพิมพ์ไม่สำคัญ ขอแค่มีคนตรวจ

**ศิลปินและนักเขียน: งานคือตัวตน**

- Ted Chiang นักเขียนไซไฟที่ได้รางวัลมาแทบทุกเวที เขียนไว้ใน [The New Yorker](https://www.newyorker.com/culture/the-weekend-essay/why-ai-isnt-going-to-make-art) ว่า “art is something that results from making a lot of choices.” และยอมรับเองว่าอีเมลหรือรายงานไม่ได้ถูกคาดหวังแบบนั้น ผมว่านี่คือประโยคที่อธิบายความต่างได้ตรงที่สุด
- Nick Cave ตอบแฟนที่ส่งเพลงซึ่ง ChatGPT แต่ง “ในสไตล์ Nick Cave” มาให้ ใน [The Red Hand Files](https://www.theredhandfiles.com/chat-gpt-what-do-you-think/) ว่ามันคือ “a grotesque mockery of what it is to be human” เพราะเพลงเกิดจากความทุกข์ของคนที่ผ่านมันมาจริง
- Kazuo Ishiguro วง Radiohead และศิลปินอีกนับหมื่นคน[ร่วมลงชื่อ](https://www.theartnewspaper.com/2024/10/24/artists-statement-opposing-artificial-intelligence-content-scraping)ว่าการเอางานไปเทรนโดยไม่ขออนุญาตคือภัยต่อปากท้องคนทำงานสร้างสรรค์

![นิก เคฟ บนเวทีคอนเสิร์ต](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/cave.webp)
![เท็ด เชียง นักเขียนไซไฟ หน้าชั้นหนังสือ](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/chiang.webp)
![คาซูโอะ อิชิงุโระ ที่สตอกโฮล์ม](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/ishiguro.webp)

*ภาพ: [Raph_PH](https://commons.wikimedia.org/wiki/File:Nick_Cave_%282021%29.jpg) (CC BY 2.0) · [Arturo Villarrubia](https://commons.wikimedia.org/wiki/File:Chiang%2C_Ted_%28Villarrubia%29_%28cropped%29.jpg) (CC BY-SA 2.0) · [Frankie Fouganthin](https://commons.wikimedia.org/wiki/File:Kazuo_Ishiguro_in_Stockholm_2017_02.jpg) (CC BY-SA 4.0) ผ่าน Wikimedia Commons*

> “ศิลปินไม่ได้กลัวเครื่องมือ เขากลัวถูกเอาตัวตนไปใช้โดยไม่มีใครถาม”

**โปรแกรมเมอร์รุ่นเก๋า: ใช้ได้ แต่คนต้องรับผิดชอบ**

ฝั่ง dev ก็ไม่ได้รับ AI แบบหลับหูหลับตา

- Andrej Karpathy ผู้ร่วมก่อตั้ง OpenAI ตั้งคำว่า “vibe coding” ไว้ต้นปี 2025 คือการเขียนแบบ “forget that the code even exists” แต่เขาเองก็บอกว่าเหมาะกับโปรเจกต์ทิ้งได้ช่วงสุดสัปดาห์
- Simon Willison [ขีดเส้นไว้ชัด](https://simonwillison.net/2025/Mar/19/vibe-coding/) ถ้าคุณตรวจและอธิบายโค้ดที่ AI เขียนได้ นั่นไม่ใช่ vibe coding มันคือการพัฒนาซอฟต์แวร์ธรรมดา
- Daniel Stenberg ผู้ดูแล curl เจอรายงานบั๊กปลอมที่ AI เขียนจน[บ่นว่า](https://www.theregister.com/2025/05/07/curl_ai_bug_reports/) “We are effectively being DDoSed.”
- ศาสตราจารย์ Tim Davis [พบว่า Copilot พ่นโค้ดของเขาออกมา](https://devclass.com/2022/10/17/github-copilot-under-fire-as-dev-claims-it-emits-large-chunks-of-my-copyrighted-code/)เป็นก้อน โดยไม่มีเครดิตและไม่มี license ติดมาด้วย

![อังเดรย์ คาร์พาที บนเวที](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/karpathy.webp)
![ไซมอน วิลลิสัน](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/willison.webp)
![แดเนียล สเตนเบิร์ก ผู้ดูแล curl](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/stenberg.webp)

*ภาพ: [Gladwin Analytics](https://commons.wikimedia.org/wiki/File:Andrej_Karpathy%2C_OpenAI.png) (CC BY 3.0) · [Paul Downey](https://commons.wikimedia.org/wiki/File:Simon_Willison_%282929211382%29_%28cropped%29.jpg) (CC BY 2.0) · [Daniel Stenberg](https://commons.wikimedia.org/wiki/File:Daniel_Stenberg_%28cropped%29.jpg) (CC BY 4.0) ผ่าน Wikimedia Commons*

แปลว่าเรื่องเครดิตกับความยินยอมไม่ได้เป็นปัญหาของศิลปินฝ่ายเดียว แค่ฝั่ง dev มีวัฒนธรรม open source เป็นกันชนไว้

**ฝั่งดีไซน์: ยืนอยู่ตรงกลาง**

- Dylan Field CEO ของ Figma [มองว่า](https://www.latent.space/p/figma) เมื่อโค้ดถูกลงเรื่อยๆ สิ่งที่ทำให้ซอฟต์แวร์ต่างกันจะเหลือแค่ “brand, it's point of view, it's taste, it's craft, it's design.”
- John Maeda [ชวนดีไซเนอร์](https://thelettertwo.com/2024/03/14/design-against-ai-design-in-tech-report-2024/)ให้ “speak machine” คือเข้าใจเครื่องพอจะกำหนดทิศของมัน ไม่ใช่ยอมให้มันมาแทน

**แล้วคนทั่วไปล่ะ**

[Pew Research](https://www.pewresearch.org/short-reads/2025/09/17/from-political-speeches-to-songs-how-would-americans-react-if-they-found-out-ai-was-involved/) ถามคนอเมริกันกว่า 5,000 คนเมื่อกันยายน 2025 พบว่า 49% จะชอบภาพวาดน้อยลงถ้ารู้ว่าทำด้วย AI และที่น่าแปลกใจคือคนอายุต่ำกว่า 30 ตอบแบบนี้ถึง 66% ขณะที่คุณตาคุณยายวัย 65 ขึ้นไปตอบแค่ 36% คนรุ่นใหม่ที่โตมากับ AI กลับหวงงานศิลป์มากกว่า ขณะที่[คนส่วนใหญ่อยากให้ AI ช่วย](https://www.pewresearch.org/science/2025/09/17/how-americans-view-ai-and-its-impact-on-people-and-society/)พยากรณ์อากาศหรือพัฒนายา

คนรับ AI ในงานที่ต้องการผลลัพธ์ แต่ไม่รับในงานที่ต้องการความเป็นมนุษย์

**ในไทยก็เถียงเรื่องเดียวกัน**

ทวีตหนึ่งของ @_kaewmung ถามไว้ว่า

> “แล้วอาจารย์จะรู้ได้ไงว่าผมแก้ชื่อตัวแปรมา แก้ indent นิดหน่อย ตบๆ ตีๆ ให้เหมือนกัน กับผมเสกขึ้นมาเอง โค้ดมันไม่มีลายเส้นนะผมว่า”

นายอาร์ม (@castby9arm) ยูทูบเบอร์สายโปรแกรมมิ่งเลยรีทวีตตอบสั้นๆ ว่า “…รอดเพราะเรื่องเดียว อจ ขี้เกียจ” คนดูเกือบห้าแสน กดไลก์หลักพัน

![ทวีตของนายอาร์ม @castby9arm ที่รีทวีตตอบ @_kaewmung เรื่องโค้ดไม่มีลายเส้น](https://myfolio.tanplanet.work/blog/img/designer-vs-dev-ai/tweet-castby9arm.webp "ภาพหน้าจอจาก X วันที่ 9 พฤศจิกายน: 5.4K รีโพสต์ 6.2K ไลก์ 476K วิว")

ซึ่งงานวิจัยก็เข้าข้างนายอาร์ม ด้าน [code stylometry](https://arxiv.org/abs/1512.08546) ระบุตัวคนเขียนจากโค้ดได้แม่นถึง 96% จาก 100 คน โค้ดก็มีลายมือ แค่คนทั่วไปมองไม่เห็นเท่านั้น

หลังจากนั้นนายอาร์มทำคลิปยาว 20 นาที [“สาย Art ทะเลาะกับ AI Bros”](https://youtu.be/ffMCro3DJ2A) หยิบโพสต์ต้นเรื่องเดียวกันนี้มาแยกทีละประเด็น เขาบอกเองว่าใช้ AI เขียนโค้ดทุกวัน แต่ก็ต้านการเจนงานอาร์ตเหมือนกัน ผมสรุปไว้ห้าข้อ

- **ถามตัวเองก่อนว่าโกรธเรื่องอะไร** ถ้าเอางาน public domain อย่าง Mickey Mouse ต้นฉบับไปเทรน แล้วยังรู้สึกไม่โอเค แปลว่าไม่ใช่เรื่องลิขสิทธิ์ แต่เป็นเรื่อง expression ของคน
- **การเทรนไม่ต่างจากคนเรียน** เราดูครู อ่านหนังสือ จำลายเส้นที่ชอบ แล้วผสมเป็นของตัวเอง AI ทำแบบเดียวกัน “แค่มันโกง เพราะมันไม่นอน” ส่วนสไตล์ที่เป็นเอกลักษณ์ชัดอย่าง Ghibli หรือ Naruto เขาเห็นว่าผิด และควรมีกฎหมายให้ศิลปิน opt out ได้
- **ดราม่าเกิดจากการไม่เคารพกัน** คนที่เอารูปเจนไปบอกน้องที่กำลังฝึกวาดว่า “AI ทำ 2 วินาทีสวยกว่ามึงอีก” ทำให้ฝั่งอาร์ตเหมารวมทุกคนที่ใช้ AI กลับไป
- **สลอปเหมือนกันทั้งสองฝั่ง** คนสายอาร์ตเห็นมือที่มีนิ้วเกินหรือลายที่บิดเบี้ยวในพริบตา dev ก็เห็นโค้ดที่ดูเพลิน ๆ แต่แกะแล้วพัง ถ้าคนใช้พอใจคุณภาพระดับนั้นสำหรับงานของตัวเองก็เรื่องของเขา แต่ถ้าพังแล้ว “อย่าโทรหากู”
- **สู้เรื่องที่ถูก ไปพร้อมกับหาทางหนีทีไล่** ฝั่ง dev ถอยออกมาดีไซน์ระบบแล้วให้ AI implement ส่วนฝั่งอาร์ต เขายอมรับว่าไม่รู้ว่าทางนั้นคืออะไร รู้แค่ว่ามืออาชีพที่ใช้ AI เป็นเครื่องมือแล้ว verify ตลอด จะได้งานที่คนดูไม่ออกว่าใช้ AI

*ที่มา: คลิป [สาย Art ทะเลาะกับ AI Bros](https://youtu.be/ffMCro3DJ2A) ช่อง 9arm บน YouTube · https://youtu.be/ffMCro3DJ2A*

> “คนใช้ AI มั่ว ๆ ก็ได้สลอป ถ้าอยากได้งานดีจริง ๆ ก็มาจ้างคนเก่ง”

ข้อสุดท้ายตรงกับที่ผมเจอในงานดีไซน์ทุกวัน คนที่มองออกว่างานไหนสลอป คือคนที่ AI ยังแทนไม่ได้

> “เส้นแบ่งไม่ใช่โค้ดกับรูป แต่คืองานนั้นถูกจ่ายเพื่อผลลัพธ์ หรือเพื่อคนทำ”

## 3. โลกของ dev: ทุกอย่างเป็น text และต่อกันได้หมด

ตัวเลขฝั่ง dev ชัดมากครับ

- [Stack Overflow Developer Survey 2025](https://survey.stackoverflow.co/2025/ai) ผู้ตอบ 84% ใช้หรือกำลังจะใช้ AI และราวครึ่งหนึ่งของ dev มืออาชีพใช้ทุกวัน
- [GitHub Octoverse 2025](https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/) บอกว่า 80% ของ dev หน้าใหม่บน GitHub ใช้ Copilot ตั้งแต่สัปดาห์แรก และมี repo สาธารณะที่ใช้ LLM SDK เกิน 1.1 ล้าน repo
- [Hugging Face](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) มีโมเดลสาธารณะเกิน 2 ล้านตัว แค่ตระกูล Qwen ก็ถูกเอาไปต่อยอดเป็นโมเดลลูกหลานเกิน 113,000 ตัว

ที่สำคัญกว่าตัวเลขคือ **รูปร่างของระบบ**

Coding agent อย่าง Claude Code หรือ Codex CLI (ซึ่ง OpenAI ปล่อยเป็น open source) ทำงานอยู่ใน terminal รับ text ส่ง text ออก แก้ไฟล์ ทำ diff แล้วส่งเข้า git

ปลายปี 2024 Anthropic ปล่อย [MCP (Model Context Protocol)](https://www.anthropic.com/news/model-context-protocol) เป็นมาตรฐานเปิดให้ AI ต่อกับเครื่องมืออะไรก็ได้ พอปลายปี 2025 ก็ [บริจาคให้ Linux Foundation](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation) ตอนนั้นมี MCP server สาธารณะเกิน 10,000 ตัว ส่วน [Agent Skills](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation) ซึ่งเป็นแค่โฟลเดอร์ที่มีไฟล์ markdown ก็กลายเป็นมาตรฐานที่แพลตฟอร์มกว่า 70 เจ้ารับไปใช้

> “ใครทำอะไรดี ๆ ไว้ คนอื่น git clone ไปใช้ต่อได้ภายในห้านาที”

ผมเห็นแบบนี้กับตาตัวเองที่บริษัท เพื่อน dev ข้างโต๊ะเจอ skill ดี ๆ บน GitHub ก็ดึงมาใช้ต่อได้เลย นี่คือวัฒนธรรมการแบ่งปัน ที่กลายเป็นโครงสร้างพื้นฐานจริง ๆ

## 4. โลกของดีไซเนอร์: เครื่องมือเก่ง แต่ประตูปิด

กลับมาฝั่งผมบ้าง

ไฟล์ที่ดีไซเนอร์ทั่วโลกใช้ทุกวันคือ `.fig` ซึ่ง [เป็นฟอร์แมตปิด ไม่มีสเปกสาธารณะ](https://grida.co/docs/wg/feat-fig/) เจ้าของจะเปลี่ยนเมื่อไหร่ก็ได้ AI จะเข้าถึงงานเราได้ ต้องผ่านประตูที่ platform เปิดให้เท่านั้น

เรื่องความไว้ใจก็สะดุดมาหลายครั้ง

- กลางปี 2024 Figma ต้อง [ปิดฟีเจอร์ Make Designs ชั่วคราว](https://techcrunch.com/2024/07/02/figma-disables-its-ai-design-feature-that-appeared-to-be-ripping-off-apples-weather-app/) หลังมีคนพบว่า AI เจนหน้าจอออกมาเหมือนแอป Weather ของ Apple แทบทุกจุด CEO ออกมายอมรับว่าเป็นความผิดของตัวเองที่ไม่ QA ให้ดีกว่านี้
- เดือนเดียวกันนั้น Adobe เปลี่ยนเงื่อนไขการใช้งาน จนผู้ใช้กลัวว่างานตัวเองจะถูกเอาไปเทรน AI สุดท้ายต้อง [ออกมาชี้แจง](https://blog.adobe.com/en/publish/2024/06/10/updating-adobes-terms-of-use) ว่าไม่เคยเทรนจากงานลูกค้า พร้อมประโยคที่ผมจำได้ดี

> “We recognize that trust must be earned.”

ฝั่ง dev ปล่อยโค้ดเป็น open source โดยตั้งใจ ส่วนฝั่งงานภาพ งานคือตัวตน คือรายได้ และคือสิ่งที่ไม่อยากให้ใครหยิบไปโดยไม่ถาม

## 5. ตัวเลขที่เจ็บที่สุด

[รายงาน AI ของ Figma ปี 2025](https://www.figma.com/blog/figma-2025-ai-report-perspectives/) สำรวจคน 2,500 คน แล้วแยกตอบระหว่าง dev กับ designer

| | Dev | Designer |
|---|---|---|
| พอใจเครื่องมือ AI | 82% | 69% |
| บอกว่า AI ทำให้งานดีขึ้น | 68% | 54% |

ใช้เครื่องมือเดียวกัน ทำงานบริษัทเดียวกัน แต่ดีไซเนอร์พอใจน้อยกว่าชัดเจน

ที่น่าสนใจคือ dev ก็ไม่ได้เชื่อ AI ไปหมด [Stack Overflow 2025](https://survey.stackoverflow.co/2025/ai) บอกว่า dev ที่ไม่เชื่อความแม่นยำของ AI (46%) มีมากกว่าคนที่เชื่อ (33%) และปัญหาอันดับหนึ่งคือคำตอบที่ “เกือบถูก แต่ไม่ถูก”

> “dev ก็ไม่เชื่อ AI แต่เขามีเครื่องจับผิด”

ตรงนี้แหละที่โยงไปหัวข้อถัดไป

## 6. ห้าเหตุผลเชิงโครงสร้าง

**1) Text กับภาพ** AI รุ่นนี้เกิดมากับตัวหนังสือ โค้ดก็คือตัวหนังสือ แต่งานดีไซน์คือพื้นที่ ระยะ ลำดับสายตา ที่ถูกขังอยู่ในไฟล์ปิด

**2) Test กับ taste** โค้ดผิดก็รันไม่ผ่าน มี compiler มี test มี CI เป็นกรรมการ แต่ดีไซน์ “ผิด” ไม่มีใครเด้ง error ให้ [รายงาน AI in Design 2026](https://foundationcapital.com/ideas/how-ai-is-reshaping-design-in-tech) ถามดีไซเนอร์ 900 คน พบว่า 62% บอกว่าอุปสรรคใหญ่สุดคือผลลัพธ์ที่ไม่สม่ำเสมอ

**3) Git กับไฟล์** dev ทั้งโลกใช้ระบบ version เดียวกัน แตก branch แล้ว merge กลับได้ ส่วนประวัติงานดีไซน์อยู่ในแอปของใครของมัน

**4) ลิขสิทธิ์และข้อมูลเทรน** โลกงานภาพมีคดีจริงเกิดขึ้นแล้ว อย่าง [Getty Images ฟ้อง Stability AI](https://www.judiciary.uk/judgments/getty-images-v-stability-ai/) ในอังกฤษ ศาลตัดสินเมื่อพฤศจิกายน 2025 ให้ Getty แพ้ประเด็นลิขสิทธิ์ ชนะแค่เรื่องเครื่องหมายการค้า แต่ตัวคดีก็สะท้อนว่าความกังวลนี้หนักจริง

**5) แชร์ “ของที่รันได้” กับ แชร์ “ภาพของงาน”** บน GitHub เราแชร์สิ่งที่คนเอาไปรันต่อได้ ส่วนบน Dribbble หรือ Behance เราแชร์ภาพสวย ๆ ของผลงาน เครื่องเอาไปต่อยอดไม่ได้

> “งานดีไซน์คือสเปก แต่เป็นสเปกที่เครื่องอ่านไม่ออก”

Figma เองก็เขียนไว้ใน [โพสต์เปิดตัว Dev Mode MCP](https://www.figma.com/blog/introducing-figmas-dev-mode-mcp-server/) ว่า design context สำคัญมากในการเปลี่ยนดีไซน์เป็นโค้ด ถ้าไม่มี โค้ดที่ AI เขียนจะไม่เข้ากับระบบที่เรามีอยู่

## 7. ประตูเริ่มแง้ม

ข่าวดีคือช่วงปีที่ผ่านมา ประตูฝั่งดีไซน์เริ่มเปิดจริง ๆ

- **มิถุนายน 2025** Figma เปิด [Dev Mode MCP server](https://www.figma.com/blog/introducing-figmas-dev-mode-mcp-server/) ให้ AI ใน Cursor, VS Code หรือ Claude Code อ่านตัวแปร token และโครงสร้างงานได้
- **พฤษภาคม 2025** [Figma Make](https://figma.com/blog/introducing-figma-make/) เปิดตัวเป็นเครื่องมือ prompt-to-app ที่ตอนเปิดตัวใช้ Claude 3.7 Sonnet ข้างใน แปลว่าเครื่องมือของดีไซเนอร์ก็วิ่งบนโมเดลเดียวกับที่ dev ใช้
- **มีนาคม 2026** Figma ประกาศว่า [agent เขียนลง canvas ได้แล้ว](https://www.figma.com/blog/the-figma-canvas-is-now-open-to-agents/) ผ่าน MCP กับ skill ที่เป็นไฟล์ markdown แบบเดียวกับฝั่ง dev
- **ตุลาคม 2025** [สเปก Design Tokens](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/) ออกเวอร์ชันเสถียรแรก สี ระยะ ตัวอักษร กลายเป็นไฟล์ text ที่ทั้ง Figma, Penpot และโค้ดอ่านตรงกันได้
- [Penpot](https://github.com/penpot/penpot) เครื่องมือดีไซน์ open source ที่เก็บงานด้วย SVG, CSS และ JSON มีคนกดดาวบน GitHub ราว 63,000 ดวง

ตัวเลขที่ผมชอบที่สุดมาจากรายงาน AI in Design 2026 อีกเหมือนกัน

> “ดีไซเนอร์ครึ่งหนึ่งเคย push code แล้ว และ 20% เรียกตัวเองว่า design engineer”

ผมก็เป็นหนึ่งในนั้นครับ ปีที่ผ่านมาผมทำ front-end เองด้วย AI ทำ Design System ที่เป็นโค้ด และเขียน skill ไว้ใช้เองหลายตัว (เล่าละเอียดไว้ใน [ขวบปีแรกในบริษัท AI](https://myfolio.tanplanet.work/blog/one-year-ai-company))

## 8. แล้วดีไซเนอร์ควรทำยังไงต่อ

จากที่ผมลองมาทั้งปี ขอสรุปเป็นสิ่งที่ทำได้เลยครับ

- **ย้ายของที่เป็น “กฎ” ไปเป็น text** เช่น สี ระยะ ตัวอักษร และกฎการใช้ component ทำเป็น token และเอกสาร AI จะอ่านงานเราออก
- **ลองเปิด terminal สักครั้ง** ไม่ต้องเป็น dev แค่ให้รู้ว่าฝั่งนั้นต่อของกันยังไง
- **ใช้ AI กับงานที่ “ทำมาให้ใช้” ก่อน** เช่น prototype, state ต่าง ๆ และ edge case ส่วนงานที่เป็นตัวตน ค่อย ๆ ตัดสินใจเองว่าจะให้ AI แตะแค่ไหน
- **ให้เครดิตเสมอ** ถ้าใช้งานหรือแนวคิดของใคร บอกที่มา เหมือนที่บทความนี้ให้เครดิต @JpanOu78 และโปรแกรมเมอร์ในเธรดนั้น

> “ดีไซเนอร์ไม่ต้องเป็น dev แต่ต้องพูดภาษา text ให้เป็น”

แล้วคุณล่ะครับ งานแบบไหนที่ยังอยากให้คนทำเองกับมือ ทักมาคุยกันได้เสมอ

ขอบคุณที่อ่านมาถึงตรงนี้ครับ แล้วพบกันใหม่ในโอกาสหน้า สวัสดีครับ! 😊
