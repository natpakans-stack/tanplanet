// เนื้อหน้าหนังสือ: markdown จากหลังบ้าน → ส่วนต่าง ๆ ของหน้า · ฟังก์ชันล้วน ไม่ดึงข้อมูล (เทสต์ใน tools/shop-check.mjs)
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// รายละเอียดจากหลังบ้าน (markdown) → หน้าเล่าเรื่อง · รูปแบบดูจากของในหัวข้อ ไม่ต้องมีช่องพิเศษในหลังบ้าน
// ## + รูป = แถวภาพคู่ข้อความ (อันแรก = แผงสีของเล่ม) · ## + 1. 2. = แถบขั้นตอน · ## + ### = สารบัญกดเปิด · ## + ลิงก์งานเรา = การ์ดอ่านต่อ · นอกนั้น = หัวข้อซ้าย เนื้อหาขวา
const pic = (t, top) => { const k = t.match(/\/story\/([\w-]+)\.webp/)?.[1]
  return CLIP.has(k) ? `<video src="/story/${k}.mp4" poster="/story/${k}.webp" width="${k === 'trip-web-1' ? 960 : 1200}" height="${k === 'trip-web-1' ? 860 : 900}" muted loop playsinline preload="none" data-clip aria-label="${t.match(/alt="([^"]*)"/)?.[1] ?? ''}"></video><button type="button" class="clip" aria-label="หยุดคลิป"></button>`
    : t.replace('<img', `<img width="1200" height="900" ${top ? '' : 'loading="lazy" '}decoding="async"`) }
// ยังไม่เปิดขายก็ต้องมีทางไปต่อ: อ่านตัวอย่างก่อน (ถ้ามี) แล้วทักเพจให้บอกวันเปิดขาย
export const soon = (p) => { const ask = (line) => `<a class="btn${line ? ' btn--line' : ''}" href="https://m.me/61593379727249?ref=${encodeURIComponent(p.slug)}&amp;text=${encodeURIComponent(`สนใจ "${p.title}" เปิดขายแล้วบอกด้วยนะ`)}" target="_blank" rel="noopener">บอกฉันเมื่อเปิดขาย</a>`
  return p.sampleUrl ? `<a class="btn" href="${esc(p.sampleUrl)}">อ่านตัวอย่างฟรี</a>${ask(1)}` : `${ask()}<a class="btn btn--line" href="/#shelf">ดูเล่มอื่น</a>` }
const CLIP = new Set(['trip-web-1', 'youtube-channel-2', 'youtube-channel-4']) // ภาพที่มีคลิปคู่กัน: /story/<ชื่อ>.mp4 (ภาพเดิมเป็นปกคลิป)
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
    return `<section class="row">${head}<div class="prose">${rest}</div></section>`
  }
  return `<div class="sell">${h.split(/(?=<h2)/).filter((s) => s.trim()).map(one).join('')}</div>`
}
