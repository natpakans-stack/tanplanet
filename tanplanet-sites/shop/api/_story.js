// เนื้อหน้าหนังสือ: markdown จากหลังบ้าน → ส่วนต่าง ๆ ของหน้า · ฟังก์ชันล้วน ไม่ดึงข้อมูล (เทสต์ใน tools/shop-check.mjs)
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// รายละเอียดจากหลังบ้าน (markdown) → หน้าเล่าเรื่อง · รูปแบบดูจากของในหัวข้อ ไม่ต้องมีช่องพิเศษในหลังบ้าน
// ## + รูป = แถวภาพคู่ข้อความ (อันแรก = แผงสีของเล่ม) · ## + 1. 2. = แถบขั้นตอน · ## + ### = สารบัญกดเปิด · ## + ลิงก์งานเรา = การ์ดอ่านต่อ · นอกนั้น = หัวข้อซ้าย เนื้อหาขวา
// ภาพใน /story/ ทุกภาพมีคลิป .mp4 ชื่อเดียวกัน (ภาพนิ่ง = ปกคลิป เผื่อคลิปโหลดไม่ได้)
const pic = (t, top) => { const k = t.match(/\/story\/([\w-]+)\.webp/)?.[1]
  return k ? `<video src="/story/${k}.mp4" poster="/story/${k}.webp" width="${k === 'trip-web-1' ? 960 : 1200}" height="${k === 'trip-web-1' ? 860 : 900}" muted loop playsinline preload="none" data-clip aria-label="${t.match(/alt="([^"]*)"/)?.[1] ?? ''}"></video><button type="button" class="clip" aria-label="หยุดคลิป"></button>`
    : t.replace('<img', `<img width="1200" height="900" ${top ? '' : 'loading="lazy" '}decoding="async"`) }
// ยังไม่เปิดขายก็ต้องมีทางไปต่อ: อ่านตัวอย่างก่อน (ถ้ามี) แล้วฝากอีเมลให้บอกวันเปิดขาย (shop.js เปิดแผงกรอก)
export const soon = (p) => { const ask = (line) => `<button type="button" class="btn${line ? ' btn--line' : ''}" data-wait="${esc(p.slug)}">บอกฉันเมื่อเปิดขาย</button>`
  return p.sampleUrl ? `<a class="btn" href="${esc(p.sampleUrl)}">อ่านตัวอย่างฟรี</a>${ask(1)}` : `${ask()}<a class="btn btn--line" href="/#shelf">ดูเล่มอื่น</a>` }
// ผู้ช่วยใน AI ของแต่ละเล่ม: ตัวอย่างบทสนทนา (คำถาม, คำตอบ) · คำตอบเป็นตัวอย่างสิ่งที่ผู้ช่วยทำ ไม่ใช่เนื้อหาในเล่ม
const MCP = {
  'youtube-channel': ['ทำคลิปสอนชงกาแฟที่บ้าน เปิดยังไงดี', 'ลองเปิดแบบนี้\n"กาแฟที่บ้านขม เพราะน้ำร้อนเกินไป"\nภาพแรก: เทน้ำเดือดลงผงกาแฟ'],
  'clip-covers': ['คลิปนี้เทียบห้องก่อนกับหลังจัด ใช้ปกแบบไหน', 'ใช้แบบ "ก่อนกับหลัง"\nถ่ายมุมเดิม 2 รูป แล้วใส่คำไม่เกิน 4 คำ'],
  'faceless-clips': ['มีเรื่องอยู่ 5 เรื่อง ทำเรื่องไหนก่อน', 'ให้คะแนนแล้ว ผ่าน 2 เรื่อง\nเริ่มจากเรื่องที่ได้ 21 เต็ม 25 เดี๋ยวแตกเป็นฉากให้'],
  'ai-routine': ['ทุกเช้าต้องลอกงานลงปฏิทินเอง', 'งานนี้ทำบ่อยและแก้ง่าย เริ่มจากอันนี้เลย\nใช้ปฏิทินของอะไรอยู่'],
  'money-coach': ['ดูรายการเดือนนี้ให้หน่อย มีอะไรซ้ำไหม', 'เจอค่าสมาชิกตัดซ้ำ 2 ครั้ง\nส่วนค่ากินเกินงบที่ตั้งไว้ 640 บาท'],
  'usable-web': ['เว็บจองคิวร้านตัดผม คนชอบทักมาถามราคา', 'แปลว่าเขาหาราคาไม่เจอก่อนกดจอง\nย้ายราคาไปไว้หน้าแรก ใกล้ปุ่มจอง'],
  'trip-web': ['ขอเว็บทริปน่าน 3 วัน ไปกัน 4 คน สีเขียว', 'ได้เลย ขอวันเดินทางกับที่พักก่อน\nจะใส่หน้าหารเงินด้วยไหม'],
}
const mcp = (slug) => MCP[slug] ? `<section class="mcp" id="mcp"><div><h2><span>แถม MCP</span> <span>ผู้ช่วยใน AI ของคุณ</span></h2><p>MCP คือตัวต่อที่ทำให้ AI ที่คุณใช้อยู่ทำตามวิธีในเล่มนี้เป็น ไม่ต้องอธิบายใหม่ทุกครั้ง</p><ol><li>โหลดไฟล์จากชุดที่ซื้อ</li><li>เปิดใน AI ของคุณ</li><li>พิมพ์คุยได้เลย</li></ol><p class="mcp__ai">Claude ใช้ไฟล์ MCP · ChatGPT กับ Gemini ใช้ไฟล์ผู้ช่วยที่แถมมา</p></div><div class="mcp__chat"><p class="by">ตัวอย่างการคุย</p><p class="q">${esc(MCP[slug][0])}</p><p>${esc(MCP[slug][1])}</p></div></section>` : ''
const TINT = { 'youtube-channel': ['#dc2616', '#fff'], 'clip-covers': ['#0a30b4', '#fff'], 'faceless-clips': ['#1b1218', '#fff'], 'ai-routine': ['#0a3828', '#fff'], 'money-coach': ['#f9e4c9', '#1f2f63'], 'usable-web': ['#1d1026', '#fff'], 'trip-web': ['#0b5f4d', '#fff'] }
const thumb = (u) => { const m = u.match(/^https:\/\/(projects|blog)\.tanplanet\.work\/([a-z0-9-]+)\/?$/); return m && (m[1] === 'blog' ? `https://myfolio.tanplanet.work/blog/covers/${m[2]}.webp` : `https://projects.tanplanet.work/pj/covers/${m[2]}-th.webp`) }
export function sell(h, slug) {
  if (!h) return ''
  let n = 0
  const one = (s) => {
    // ภาษาไทยเว้นวรรค = จบวลี ให้ขึ้นบรรทัดใหม่ตรงนั้นก่อน
    const m = s.match(/^(<h2.*?<\/h2>)(.*)$/s), head = (m?.[1] ?? '').replace(/>([^<]+)</, (_, t) => `>${t.split(' ').map((w) => `<span>${w}</span>`).join(' ')}<`), rest = m?.[2] ?? s, img = rest.match(/<p>(<img [^>]*>)<\/p>/)
    if (img) {
      const top = !n++, [c, on] = TINT[slug] ?? ['#ececef', '#1f1f1f']
      return `<section class="st${top ? ' st--top' : n % 2 ? ' st--r' : ''}"${top ? ` style="--c:${c};--on:${on}"` : ''}><div class="st__pic">${pic(img[1], top)}</div><div class="prose">${head}${rest.replace(img[0], '')}</div></section>`
    }
    if (rest.includes('<h3')) return `<section class="toc" id="toc">${head}<div>${rest.split(/(?=<h3)/).filter((x) => x.trim()).map((x, i) => { const k = x.match(/^<h3[^>]*>(.*?)<\/h3>(.*)$/s); return k ? `<details${i ? '' : ' open'}><summary><i>${i + 1}</i><span>${k[1]}</span></summary>${k[2]}</details>` : x }).join('')}</div></section>`
    const links = [...rest.matchAll(/<li><a href="([^"]+)">(.*?)<\/a>(.*?)<\/li>/gs)]
    if (links.length && links.every((l) => thumb(l[1]))) return `<section class="reads">${head}<ul>${links.map(([, u, t, d]) => `<li><a href="${u}"><img src="${thumb(u)}" alt="" width="640" height="336" loading="lazy" decoding="async"><b>${t}</b><span>${d.trim()}</span></a></li>`).join('')}</ul></section>`
    if (/^\s*<ol>/.test(rest)) return `<section class="steps">${head}${rest}</section>`
    return `<section class="row">${head}<div class="prose">${rest}</div></section>` + (head.includes('ในชุดได้อะไร') ? mcp(slug) : '')
  }
  return `<div class="sell">${h.split(/(?=<h2)/).filter((s) => s.trim()).map(one).join('')}</div>`
}
