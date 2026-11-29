// แผนภาพประกอบบทความ one-year-ai-company (ไทย/อังกฤษ) → PNG ด้วย Playwright · แก้ข้อความที่ D แล้วรันใหม่
// ใช้: node tools/cover/blog-src/one-year-ai-company/diagrams.mjs <โฟลเดอร์ออก>
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const FONT = pathToFileURL(path.resolve(HERE, '../../fonts')).href
const out = process.argv[2] || HERE

const D = {
  th: {
    old: { title: 'การทำงานแบบเดิม · หนึ่งฟีเจอร์ต่อสัปดาห์', steps: [['PM', 'จัด priority และจ่ายงานให้ squad'], ['Grooming', 'PM · Dev · ดีไซเนอร์ คุยสโคป'], ['การ์ด Jira', 'งานเริ่มเมื่อมีการ์ด'], ['ออกแบบ', 'ใน Figma ราว 1 สัปดาห์'], ['Critique', 'ทุกวันพุธกับทีมดีไซน์'], ['Hand-off', 'แนบไฟล์ Figma ในการ์ด']], loop: 'วนแบบนี้ทุก Sprint', note: 'ระหว่างทาง: ดูแล Design System ใน Figma + Confluence · ทำ User Research เมื่อไม่มั่นใจ' },
    neu: { title: 'การทำงานแบบใหม่ · ดีไซเนอร์คือไม้แรก', steps: [['ไอเดีย', 'โจทย์จาก CEO ตรง ๆ'], ['ทีม ~10 คน', 'BA ร่างเอกสารด้วย BMAD'], ['Tech', 'วางโครงหลังบ้าน'], ['ดีไซเนอร์', 'ทำ Front-end เอง ข้าม Figma'], ['Design System', 'กฎใหม่ไหลกลับเข้าระบบกลาง']], hi: 3, loop: 'ทุกโพรดักต์ใช้ Design System ชุดเดียวกัน', note: 'Prototype ที่กดได้จริงแทน flowchart · AI ช่วยทำ · คนตรวจและตัดสินใจ' },
    chat: { title: 'AI ตอบแชตและคัดกรองลูกค้า', a: ['ลูกค้าทักเข้ามา', 'ทุกช่องทางรวมไว้ที่เดียว'], b: ['AI คัดกรอง', 'จัดกลุ่ม · เข้าใจคำถาม'], kb: ['Knowledge Base', 'vault ของบริษัท · single source of truth'], q: 'ตอบเองได้ไหม?', yes: ['AI ตอบทันที', 'ถ้าไม่หนักเกินไป'], no: ['ส่งต่อทีม CS', 'คนที่มอนิเตอร์อยู่'], yl: 'ได้', nl: 'ไม่ได้', crm: 'ทุกบทสนทนาเข้า CRM · ดูแพ็กเกจ ต่ออายุ จุดที่ลูกค้าติด' },
    tl: { title: 'หนึ่งปีในหนึ่งหน้า', ph: [['ปลายปี–ม.ค.', 'เปลี่ยนผ่าน', 'ปิดงานเก่า ส่งมอบลูกค้าเดิม', 'ปิดงานให้จบ'], ['ก.พ.–เม.ย.', 'อุ่นเครื่อง', 'แอปดูดวง · Portal 8 แผนก · คีออสก์อวตาร', 'เอกลักษณ์บนความเร็วของ AI'], ['พ.ค.–ส.ค.', 'ไพ่หลายใบ', 'Takra Live · Insight · Clip · Rerun · ระบบสัมมนา', 'คิดเป็นโพรดักต์ · หลายงานพร้อมกัน'], ['ก.ย.–พ.ย.', 'ถึงตัวลูกค้า', 'LINE OA · Hub · Lip-Sync · CRM · Design System', 'มองเส้นทางลูกค้าทั้งเส้น']], skill: 'สกิลที่ได้' },
  },
  en: {
    old: { title: 'The old way · one feature a week', steps: [['PM', 'sets priorities, assigns squads'], ['Grooming', 'PM · devs · designer align scope'], ['Jira ticket', 'work starts with a ticket'], ['Design', 'in Figma, about a week'], ['Critique', 'every Wednesday with the team'], ['Hand-off', 'Figma link in the ticket']], loop: 'repeat every sprint', note: 'Along the way: Design System in Figma + Confluence · user research when unsure' },
    neu: { title: 'The new way · the designer runs the first leg', steps: [['Idea', 'brief straight from the CEO'], ['Team of ~10', 'BA drafts docs with BMAD'], ['Tech', 'sets up the backend'], ['Designer', 'builds the front-end, skips Figma'], ['Design System', 'new rules flow back to the core']], hi: 3, loop: 'every product shares one Design System', note: 'Clickable prototypes instead of flowcharts · AI builds · humans review and decide' },
    chat: { title: 'AI that answers chats and screens customers', a: ['Customer messages', 'every channel in one place'], b: ['AI screens', 'groups and understands'], kb: ['Knowledge Base', 'company vault · single source of truth'], q: 'Can it answer?', yes: ['AI replies now', 'if it’s not too complex'], no: ['Hand off to CS', 'people monitoring'], yl: 'yes', nl: 'no', crm: 'Every conversation lands in the CRM · package, renewal, where customers get stuck' },
    tl: { title: 'A year on one page', ph: [['Late last year–Jan', 'Transition', 'Closing out old projects for clients', 'Finishing properly'], ['Feb–Apr', 'Warm-up', 'Fortune app · 8-dept portal · avatar kiosk', 'Identity on top of AI speed'], ['May–Aug', 'Many cards', 'Takra Live · Insight · Clip · Rerun · seminar system', 'Products, not screens · multitasking'], ['Sep–Nov', 'Close to customers', 'LINE OA · Hub · Lip-Sync · CRM · Design System', 'The whole customer journey']], skill: 'Skill' },
  },
}

const CSS = `@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-Bold.ttf);font-weight:700}
@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-SemiBold.ttf);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:1200px;font-family:Plex,sans-serif;background:#fff;color:#1d1d1f}
.wrap{padding:40px 44px 44px;background:#FEF7EA;border-radius:28px}h3{font-weight:700;font-size:30px;margin-bottom:28px}
.row{display:flex;align-items:stretch;gap:0}.box{flex:1;background:#fff;border:2.5px solid #1d1d1f;border-radius:16px;padding:16px 14px;box-shadow:4px 4px 0 #1d1d1f}
.box b{display:block;font-weight:700;font-size:21px;margin-bottom:6px}.box span{font-weight:600;font-size:16px;color:#555;line-height:1.35}
.hi{background:#2F5BD3;color:#fff}.hi span{color:#e6ecff}.arrow{width:30px;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:700;flex:none}
.loop{margin-top:22px;display:inline-block;font-weight:700;font-size:17px;background:#FFE58A;border:2px solid #1d1d1f;border-radius:999px;padding:6px 16px}
.note{margin-top:14px;font-weight:600;font-size:18px;color:#555}.tag{position:absolute;top:-14px;left:14px;background:#E2572B;color:#fff;font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.ph{position:relative;background:#fff;border:2.5px solid #1d1d1f;border-radius:16px;padding:18px 16px;box-shadow:4px 4px 0 #1d1d1f}
.ph .m{font-weight:700;font-size:15px;color:#2F5BD3}.ph b{display:block;font-size:22px;margin:4px 0 8px}.ph p{font-weight:600;font-size:15px;color:#444;line-height:1.4;min-height:64px}
.ph .sk{margin-top:12px;font-weight:700;font-size:14px;background:#FFE58A;border-radius:10px;padding:8px 10px}.bar{height:10px;border-radius:99px;background:linear-gradient(90deg,#f4d98a,#E2572B);margin:0 0 20px}`

const box = ([b, s], cls = '') => `<div class="box ${cls}"><b>${b}</b><span>${s}</span></div>`
const flow = (d) => `<div class="wrap"><h3>${d.title}</h3><div class="row">${d.steps.map((s, i) => (i ? '<div class="arrow">→</div>' : '') + box(s, i === d.hi ? 'hi' : '')).join('')}</div><div class="loop">${d.loop}</div><p class="note">${d.note}</p></div>`
const chat = (d) => `<div class="wrap"><h3>${d.title}</h3><div class="row" style="align-items:center">${box(d.a)}<div class="arrow">→</div>${box(d.b)}<div class="arrow">↔</div>${box(d.kb, 'hi')}<div class="arrow">→</div>
<div style="flex:1.25;display:flex;flex-direction:column;gap:12px"><div class="loop" style="margin:0;text-align:center">${d.q}</div>
<div style="display:flex;gap:10px;align-items:center"><b style="width:54px;font-size:15px">✓ ${d.yl}</b>${box(d.yes)}</div><div style="display:flex;gap:10px;align-items:center"><b style="width:54px;font-size:15px">✗ ${d.nl}</b>${box(d.no)}</div></div></div><p class="note">${d.crm}</p></div>`
const tl = (d) => `<div class="wrap"><h3>${d.title}</h3><div class="bar"></div><div class="grid">${d.ph.map(([m, b, p, sk]) => `<div class="ph"><div class="m">${m}</div><b>${b}</b><p>${p}</p><div class="sk">${d.skill}: ${sk}</div></div>`).join('')}</div></div>`

const b = await chromium.launch({ channel: 'chrome' })
const pg = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 })
for (const lang of ['th', 'en']) {
  for (const [name, fn] of [['d-old', () => flow(D[lang].old)], ['d-new', () => flow(D[lang].neu)], ['d-chat', () => chat(D[lang].chat)], ['d-timeline', () => tl(D[lang].tl)]]) {
    await pg.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS}</style>${fn()}`, { waitUntil: 'load' })
    await pg.evaluate(() => document.fonts.ready)
    await (await pg.$('.wrap')).screenshot({ path: path.join(out, `${name}-${lang}.png`), omitBackground: true })
  }
}
await b.close(); console.log('ok', out)
