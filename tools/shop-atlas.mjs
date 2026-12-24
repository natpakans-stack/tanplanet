// ปก e-book 7 เล่ม + ผลงาน 14 ชิ้น → tanplanet-sites/shop/atlas.webp (8×3 ช่อง ช่องละ 384×512) · รัน: node tools/shop-atlas.mjs <path playwright-core>
import { createRequire } from 'module'; import { readFileSync, writeFileSync } from 'fs'
const root = new URL('../', import.meta.url).pathname
const { chromium } = createRequire(import.meta.url)(process.argv[2] || 'playwright-core')
const T = (x, y, lines, c, s = 50) => lines.map((t, i) => `<text x="${x}" y="${y + i * s * 1.28}" fill="${c}" font-size="${s}" font-weight="600" letter-spacing="-1">${t}</text>`).join('')
// ลำดับ = รังสีซ้าย→ขวา
const books = [
  ['#ffd21f', `<path d="M48 210h288a24 24 0 0 1 24 24v150a24 24 0 0 1-24 24H170l-70 66v-66H48a24 24 0 0 1-24-24V234a24 24 0 0 1 24-24z" fill="#1f1f1f"/><circle cx="120" cy="309" r="17" fill="#ffd21f"/><circle cx="192" cy="309" r="17" fill="#ffd21f"/><circle cx="264" cy="309" r="17" fill="#ffd21f"/>` + T(28, 78, ['หน้าเว็บ', 'ที่ลูกค้าทัก'], '#1f1f1f')],
  ['#bfe3f7', `<path d="M352 208 40 318l92 42 18 100 56-66 76 42z" fill="#fff"/><path d="M352 208 132 360l18 100 26-78z" fill="#1f1f1f"/>` + T(28, 78, ['ให้ AI สรุปงาน', 'เข้า Telegram'], '#1f1f1f', 46)],
  ['#1f47ff', `<g fill="none" stroke="#fff" stroke-width="7"><rect x="150" y="196" width="206" height="288" rx="12" opacity=".35"/><rect x="104" y="196" width="206" height="288" rx="12" opacity=".6"/></g><rect x="54" y="193" width="212" height="294" rx="14" fill="#fff"/><path d="m178 330 92 92-40 4 24 48-26 13-24-49-28 28z" fill="#1f1f1f" stroke="#fff" stroke-width="7"/>` + T(28, 78, ['ปกคลิป', 'ที่คนกดดู'], '#fff')],
  ['#161616', `<text x="70" y="545" fill="#ff4b1f" font-size="520" font-weight="700" letter-spacing="-20">3</text>` + T(28, 78, ['3 วิแรก', 'ให้คนหยุดดู'], '#fff')],
  ['#e5261f', `<path d="M192 196c60 0 96 44 96 104 0 66-42 116-96 116S96 366 96 300c0-60 36-104 96-104z" fill="#f7eee6"/><path d="M20 512c10-78 78-104 172-104s162 26 172 104z" fill="#1f1f1f"/>` + T(28, 78, ['ทำคลิป', 'ไม่ออกหน้า'], '#fff')],
  ['#0f7a52', [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => `<circle cx="${56 + c * 68}" cy="${212 + r * 64}" r="${r * 5 + c < 17 ? 25 : 22}" fill="${r * 5 + c < 17 ? '#c9f7d9' : 'none'}" stroke="#c9f7d9" stroke-width="6"/>`).join('')).join('') + T(28, 78, ['ระบบ', 'ลงโพสต์เอง'], '#fff')],
  ['#cdbcff', [0, 1, 2].map((i) => `<rect x="28" y="${200 + i * 98}" width="74" height="74" rx="14" fill="${i < 2 ? '#1f1f1f' : 'none'}" stroke="#1f1f1f" stroke-width="7"/>${i < 2 ? `<path d="m46 ${238 + i * 98} 14 15 26-30" fill="none" stroke="#fff" stroke-width="9"/>` : ''}<rect x="126" y="${224 + i * 98}" width="${[220, 160, 196][i]}" height="26" rx="13" fill="#1f1f1f"/>`).join('') + T(28, 78, ['ก่อนจ้าง', 'ทำเว็บ'], '#1f1f1f')],
]
const works = ['content-engine-portfolio', 'saju-kaaju-portfolio', 'linen-lookbook-portfolio', 'android-box-portfolio', 'motion-reel-portfolio', 'hospital-site-portfolio', 'live-arduino-portfolio', 'megacoach-portfolio', 'flower-shop-portfolio', 'avatar-commerce-portfolio', 'jump-ui-travel-app-v2', 'pukao-budget-spending', 'foodlab', 'kollab-webapp-uxui']
const cell = (i, h) => `<div style="position:absolute;left:${(i % 8) * 384}px;top:${(i >> 3) * 512}px;width:384px;height:512px;overflow:hidden">${h}</div>`
const html = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@600;700&display=block"><style>body{margin:0;background:#888}text{font-family:"Google Sans","IBM Plex Sans Thai"}</style>` +
  books.map(([bg, g], i) => cell(i, `<svg width="384" height="512" viewBox="0 0 384 512"><rect width="384" height="512" fill="${bg}"/>${g}</svg>`)).join('') +
  works.map((w, i) => cell(i + 8, `<img src="data:image/webp;base64,${readFileSync(`${root}pj/covers/${w}-th.webp`).toString('base64')}" style="height:512px;position:absolute;right:0">`)).join('')
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 3072, height: 1536 } }); await p.setContent(html, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
  const png = (await p.screenshot()).toString('base64')
  const webp = await p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 3072; c.height = 1536; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .82) }, png)
  writeFileSync(root + 'tanplanet-sites/shop/atlas.webp', Buffer.from(webp.split(',')[1], 'base64'))
} finally { await b.close() }
