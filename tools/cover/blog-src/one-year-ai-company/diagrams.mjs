// แผนภาพประกอบบทความ one-year-ai-company (ไทย/อังกฤษ) → PNG ด้วย Playwright · แก้ข้อความที่ D แล้วรันใหม่
// ใช้: node tools/cover/blog-src/one-year-ai-company/diagrams.mjs <โฟลเดอร์ออก>
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const FONT = pathToFileURL(path.resolve(HERE, '../../fonts')).href
const out = process.argv[2] || HERE

const D = {
  th: {
    old: { title: 'การทำงานแบบเดิม · หนึ่งฟีเจอร์ต่อสัปดาห์', steps: [['PM', 'จัด priority และจ่ายงานให้ squad'], ['Grooming', 'PM · Dev · ดีไซเนอร์ คุยสโคป'], ['การ์ด Jira', 'งานเริ่มเมื่อมีการ์ด', ['jira']], ['ออกแบบ', 'ใน Figma ราว 1 สัปดาห์', ['figma']], ['Critique', 'ทุกวันพุธกับทีมดีไซน์'], ['Hand-off', 'แนบไฟล์ Figma ในการ์ด', ['figma', 'jira']]], loop: 'วนแบบนี้ทุก Sprint', note: 'ระหว่างทาง: ดูแล Design System ใน Figma + Confluence · ทำ User Research เมื่อไม่มั่นใจ', ni: ['figma', 'confluence'] },
    neu: { title: 'การทำงานแบบใหม่ · ดีไซเนอร์คือไม้แรก', steps: [['ไอเดีย', 'โจทย์จาก CEO ตรง ๆ'], ['ทีม ~10 คน', 'BA ร่างเอกสารด้วย BMAD', ['jira']], ['Tech', 'วางโครงหลังบ้าน'], ['ดีไซเนอร์', 'ทำ Front-end เอง ข้าม Figma', ['figma-x']], ['Design System', 'กฎใหม่ไหลกลับเข้าระบบกลาง']], hi: 3, loop: 'ทุกโพรดักต์ใช้ Design System ชุดเดียวกัน', note: 'Prototype ที่กดได้จริงแทน flowchart · AI ช่วยทำ · คนตรวจและตัดสินใจ' },
    chat: { title: 'AI ตอบแชตและคัดกรองลูกค้า', a: ['ลูกค้าทักแชต', 'ทุกช่องทางรวมไว้ที่เดียว', ['line', 'messenger']], b: ['AI คัดกรอง', 'จัดกลุ่ม · เข้าใจคำถาม'], kb: ['Knowledge Base', 'vault ของบริษัท · single source of truth'], q: 'ตอบเองได้ไหม?', yes: ['AI ตอบทันที', 'ถ้าไม่หนักเกินไป'], no: ['ส่งต่อทีม CS', 'คนที่มอนิเตอร์อยู่'], yl: 'ได้', nl: 'ไม่ได้', crm: 'ทุกบทสนทนาเข้า CRM · ดูแพ็กเกจ ต่ออายุ จุดที่ลูกค้าติด' },
    tl: { title: 'หนึ่งปีในหนึ่งหน้า', ph: [['ปลายปี–ม.ค.', 'เปลี่ยนผ่าน', 'ปิดงานเก่า ส่งมอบลูกค้าเดิม', 'ปิดงานให้จบ'], ['ก.พ.–เม.ย.', 'อุ่นเครื่อง', 'แอปดูดวง · Portal 8 แผนก · คีออสก์อวตาร', 'เอกลักษณ์บนความเร็วของ AI'], ['พ.ค.–ส.ค.', 'ไพ่หลายใบ', 'Takra Live · Insight · Clip · Rerun · ระบบสัมมนา', 'คิดเป็นโพรดักต์ · หลายงานพร้อมกัน'], ['ก.ย.–พ.ย.', 'ถึงตัวลูกค้า', 'LINE OA · Hub · Lip-Sync · CRM · Design System', 'มองเส้นทางลูกค้าทั้งเส้น']], skill: 'สกิลที่ได้' },
  },
  en: {
    old: { title: 'The old way · one feature a week', steps: [['PM', 'sets priorities, assigns squads'], ['Grooming', 'PM · devs · designer align scope'], ['Jira ticket', 'work starts with a ticket', ['jira']], ['Design', 'in Figma, about a week', ['figma']], ['Critique', 'every Wednesday with the team'], ['Hand-off', 'Figma link in the ticket', ['figma', 'jira']]], loop: 'repeat every sprint', note: 'Along the way: Design System in Figma + Confluence · user research when unsure', ni: ['figma', 'confluence'] },
    neu: { title: 'The new way · the designer runs the first leg', steps: [['Idea', 'brief straight from the CEO'], ['Team of ~10', 'BA drafts docs with BMAD', ['jira']], ['Tech', 'sets up the backend'], ['Designer', 'builds the front-end, skips Figma', ['figma-x']], ['Design System', 'new rules flow back to the core']], hi: 3, loop: 'every product shares one Design System', note: 'Clickable prototypes instead of flowcharts · AI builds · humans review and decide' },
    chat: { title: 'AI that answers chats and screens customers', a: ['Customer messages', 'every channel in one place', ['line', 'messenger']], b: ['AI screens', 'groups and understands'], kb: ['Knowledge Base', 'company vault · single source of truth'], q: 'Can it answer?', yes: ['AI replies now', 'if it’s not too complex'], no: ['Hand off to CS', 'people monitoring'], yl: 'yes', nl: 'no', crm: 'Every conversation lands in the CRM · package, renewal, where customers get stuck' },
    tl: { title: 'A year on one page', ph: [['Late last year–Jan', 'Transition', 'Closing out old projects for clients', 'Finishing properly'], ['Feb–Apr', 'Warm-up', 'Fortune app · 8-dept portal · avatar kiosk', 'Identity on top of AI speed'], ['May–Aug', 'Many cards', 'Takra Live · Insight · Clip · Rerun · seminar system', 'Products, not screens · multitasking'], ['Sep–Nov', 'Close to customers', 'LINE OA · Hub · Lip-Sync · CRM · Design System', 'The whole customer journey']], skill: 'Skill' },
  },
}

// กว้าง 760 ≈ ความกว้างคอลัมน์เนื้อหาจริง (ย่อน้อย ตัวหนังสือยังอ่านได้บนมือถือ) · การ์ดเรียง 2 คอลัมน์ + เลขลำดับ แทนลูกศรแถวยาว
const CSS = `@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-Bold.ttf);font-weight:700}
@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-SemiBold.ttf);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:760px;font-family:"Google Sans",Plex,sans-serif;background:#fff;color:#1d1d1f}
.wrap{padding:36px 34px 38px;background:#FEF7EA;border-radius:28px}h3{font-weight:700;font-size:34px;line-height:1.3;margin-bottom:24px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}.full{grid-column:1/-1}
.card{position:relative;background:#fff;border:3px solid #1d1d1f;border-radius:18px;padding:20px 20px 20px 74px;box-shadow:5px 5px 0 #1d1d1f;min-height:118px}
.card .n{position:absolute;left:18px;top:20px;width:40px;height:40px;border-radius:50%;background:#FFE58A;border:3px solid #1d1d1f;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px}
.card b{display:block;font-weight:700;font-size:26px;line-height:1.25;margin-bottom:6px}.card span{display:block;font-weight:600;font-size:19px;line-height:1.45;color:#4a4a4a}
.card.hi{background:#2F5BD3;color:#fff}.card.hi span{color:#e6ecff}.card.hi .n{background:#fff;color:#1d1d1f}
.pill{display:inline-block;font-weight:700;font-size:19px;background:#FFE58A;border:2.5px solid #1d1d1f;border-radius:999px;padding:8px 18px}
.foot{margin-top:22px;display:flex;flex-direction:column;align-items:flex-start;gap:12px}.note{font-weight:600;font-size:19px;line-height:1.5;color:#4a4a4a}
.ph{background:#fff;border:3px solid #1d1d1f;border-radius:18px;padding:22px;box-shadow:5px 5px 0 #1d1d1f;display:flex;flex-direction:column}
.ph .m{font-weight:700;font-size:18px;color:#2F5BD3}.ph b{font-size:28px;line-height:1.25;margin:4px 0 10px}.ph p{font-weight:600;font-size:19px;line-height:1.5;color:#4a4a4a;flex:1}
.ph .sk{margin-top:16px;font-weight:700;font-size:17px;line-height:1.4;background:#FFE58A;border-radius:12px;padding:10px 12px}.ph .sk i{font-style:normal;display:block;font-size:14px;color:#7a5b00}
.ics{position:absolute;right:16px;top:21px;display:flex;gap:6px}.card .ic,.ic{width:38px;height:38px;border-radius:10px;background:#fff;border:2px solid #1d1d1f;display:inline-flex;align-items:center;justify-content:center;position:relative;flex:none}
.ic.x::after{content:'';position:absolute;left:4px;right:4px;top:calc(50% - 2px);height:4px;background:#E2572B;transform:rotate(-40deg);border-radius:2px}
.ic svg{display:block;width:22px;height:22px}.note .ic{width:30px;height:30px;border-radius:8px;vertical-align:-8px;margin-right:6px}.note .ic svg{width:18px;height:18px}
.card b,.card span{padding-right:var(--icpad,0)}
.dn{display:flex;justify-content:center;font-size:30px;font-weight:700;line-height:1;margin:8px 0}`

// ไอคอนแบรนด์ของสิ่งที่พูดถึง (Simple Icons · tools/cover/icons) — คนอ่านจำได้ทันที · figma-x = ข้าม Figma
const BRAND = { jira: '#0052CC', confluence: '#172B4D', figma: '#F24E1E', line: '#00C300', messenger: '#0084FF' }
const ICONS = path.resolve(HERE, '../../icons')
const ic = (k) => { const x = k.endsWith('-x'), n = k.replace('-x', ''); const svg = fs.readFileSync(path.join(ICONS, n + '.svg'), 'utf8').replace('<svg', `<svg fill="${BRAND[n]}" width="24" height="24"`); return `<span class="ic${x ? ' x' : ''}">${svg}</span>` }
const card = ([b, s, icons = []], n, hi) => `<div class="card ${hi ? 'hi' : ''}"><div class="n">${n}</div>${icons.length ? `<div class="ics">${icons.map(ic).join('')}</div>` : ''}<b style="padding-right:${icons.length * 44}px">${b}</b><span>${s}</span></div>`
const flow = (d) => `<div class="wrap"><h3>${d.title}</h3><div class="grid">${d.steps.map((s, i) => card(s, i + 1, i === d.hi).replace('class="card', d.steps.length % 2 && i === d.steps.length - 1 ? 'class="full card' : 'class="card')).join('')}</div><div class="foot"><div class="pill">${d.loop}</div><p class="note">${(d.ni || []).map(ic).join('')}${d.note}</p></div></div>`
const chat = (d) => `<div class="wrap"><h3>${d.title}</h3><div class="grid">${card(d.a, 1)}${card(d.b, 2)}<div class="full">${card(d.kb, 3, true)}</div></div>
<div class="dn">↓</div><div style="text-align:center;margin-bottom:14px"><span class="pill">${d.q}</span></div>
<div class="grid">${card(d.yes, '✓')}${card(d.no, '→')}</div><div class="foot"><p class="note">${d.crm}</p></div></div>`
const tl = (d) => `<div class="wrap"><h3>${d.title}</h3><div class="grid">${d.ph.map(([m, b, p, sk]) => `<div class="ph"><div class="m">${m}</div><b>${b}</b><p>${p}</p><div class="sk"><i>${d.skill}</i>${sk}</div></div>`).join('')}</div></div>`

const b = await chromium.launch({ channel: 'chrome' })
const pg = await b.newPage({ viewport: { width: 760, height: 800 }, deviceScaleFactor: 2 })
for (const lang of ['th', 'en']) {
  for (const [name, fn] of [['d-old', () => flow(D[lang].old)], ['d-new', () => flow(D[lang].neu)], ['d-chat', () => chat(D[lang].chat)], ['d-timeline', () => tl(D[lang].tl)]]) {
    await pg.setContent(`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@500;700&display=block"><style>${CSS}</style>${fn()}`, { waitUntil: 'networkidle' })
    await pg.evaluate(() => document.fonts.ready)
    await (await pg.$('.wrap')).screenshot({ path: path.join(out, `${name}-${lang}.png`), omitBackground: true })
  }
}
await b.close(); console.log('ok', out)
