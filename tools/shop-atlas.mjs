// ปก e-book 7 เล่ม + ผลงาน 14 ชิ้น → tanplanet-sites/shop/atlas.webp (8×3 ช่อง ช่องละ 384×512) · รัน: node tools/shop-atlas.mjs <path playwright-core>
import { createRequire } from 'module'; import { readFileSync, writeFileSync } from 'fs'
const root = new URL('../', import.meta.url).pathname
const { chromium } = createRequire(import.meta.url)(process.argv[2] || 'playwright-core')
// ลำดับ = รังสีซ้าย→ขวา
const books = ['web-that-gets-messages', 'ai-summary-telegram', 'thumbnails-people-tap', 'first-3-seconds', 'faceless-clips', 'auto-posting', 'before-hiring-a-web-designer']
const works = ['content-engine-portfolio', 'saju-kaaju-portfolio', 'linen-lookbook-portfolio', 'android-box-portfolio', 'motion-reel-portfolio', 'hospital-site-portfolio', 'live-arduino-portfolio', 'megacoach-portfolio', 'flower-shop-portfolio', 'avatar-commerce-portfolio', 'jump-ui-travel-app-v2', 'pukao-budget-spending', 'foodlab', 'kollab-webapp-uxui']
const cell = (i, h) => `<div style="position:absolute;left:${(i % 8) * 384}px;top:${(i >> 3) * 512}px;width:384px;height:512px;overflow:hidden">${h}</div>`
const html = `<style>body{margin:0;background:#888}</style>` +
  books.map((slug, i) => cell(i, `<img src="data:image/webp;base64,${readFileSync(`${root}tanplanet-sites/shop/covers/${slug}.webp`).toString('base64')}" style="width:384px;height:512px">`)).join('') +
  works.map((w, i) => cell(i + 8, `<img src="data:image/webp;base64,${readFileSync(`${root}pj/covers/${w}-th.webp`).toString('base64')}" style="height:512px;position:absolute;right:0">`)).join('')
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 3072, height: 1536 } }); await p.setContent(html, { waitUntil: 'networkidle' })
  const png = (await p.screenshot()).toString('base64')
  const webp = await p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 3072; c.height = 1536; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .82) }, png)
  writeFileSync(root + 'tanplanet-sites/shop/atlas.webp', Buffer.from(webp.split(',')[1], 'base64'))
} finally { await b.close() }
