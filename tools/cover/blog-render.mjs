import { execFileSync } from 'child_process'
// engine ปกบล็อก: ภาพวาด (AI · ไม่มีตัวหนังสือ) + หัวข้อไทยวางทับ → blog/covers/<slug>.png
// 1) node tools/cover/blog-render.mjs --next          → ชุดสีถัดไป (ไม่ซ้ำ 3 ปกล่าสุด) + ประโยคสีสำหรับใส่ใน prompt วาดภาพ
// 2) วาดภาพด้วย AI ตาม prompt นั้น (ดู docs/voice-tan.md › ปกบทความ)
// 3) node tools/cover/blog-render.mjs <spec.json> [โฟลเดอร์ออก] → วางตัวหนังสือ + จดชุดสีลง blog-palettes.json
// spec: { slug, art, palette, title: "บรรทัด1\n*คำเน้น*", sub, size, subSize }  · *…* = คำเน้นสี · bg/accent ใส่ทับชุดสีได้
// ponytail: ทำเฉพาะภาษาไทย — ปกอังกฤษค่อยเพิ่ม field title_en เมื่อมีบทความอังกฤษ
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..')

// ชุดสีปก — พื้นอ่อน (ฝั่งตัวหนังสือ) + ก้อนสีหลังตัวละคร + สีคำเน้น · ผู้ใช้ไม่อยากให้ทุกปกเหลือง (29 พ.ย. 2026)
const PALETTES = {
  mustard: { bg: '#FEF0D6', blob: 'warm mustard yellow', accent: '#2F5BD3' },
  mint: { bg: '#E6F5EE', blob: 'soft mint green', accent: '#E2572B' },
  sky: { bg: '#E8F1FC', blob: 'soft sky blue', accent: '#E2572B' },
  peach: { bg: '#FDEAE2', blob: 'peach coral', accent: '#2F5BD3' },
  lilac: { bg: '#F0EAFB', blob: 'lilac purple', accent: '#D9480F' },
  sage: { bg: '#EDF1E4', blob: 'sage olive green', accent: '#C2410C' },
  rose: { bg: '#FBE9EF', blob: 'dusty rose pink', accent: '#1F6F5C' },
}
const LOG = path.join(HERE, 'blog-palettes.json') // [{ slug, palette }] ตามลำดับที่ทำปก
const used = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : []

if (process.argv[2] === '--next') {
  const recent = used.slice(-3).map((u) => u.palette)
  const name = Object.keys(PALETTES).find((k) => !used.some((u) => u.palette === k)) // ชุดที่ยังไม่เคยใช้ก่อน
    ?? Object.keys(PALETTES).find((k) => !recent.includes(k))
  const p = PALETTES[name]
  console.log(JSON.stringify({ palette: name, ...p, prompt: `background color ${p.bg} everywhere; keep roughly the LEFT 45% free of objects for the title, but do NOT paint a flat panel, box or container there and never cut the scene with a straight vertical edge — the ${p.blob} hand-painted blob and the scene end in an organic, irregular gouache silhouette that fades into the background, small bits (clouds, splashes, a pillar, a pet) may spill a little past it; do not post-process or fill any rectangle` }, null, 1))
  process.exit(0)
}

const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const LANG = process.argv.includes('--en') ? 'en' : 'th'
if (LANG === 'en') { spec.title = spec.title_en; spec.sub = spec.sub_en; spec.size = spec.size_en || spec.size }
const pal = PALETTES[spec.palette] || PALETTES.mustard
const out = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : path.join(ROOT, 'tanplanet-sites/myfolio/blog/covers')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const title = esc(spec.title).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>')
const html = fs.readFileSync(path.join(HERE, 'blog-template.html'), 'utf8')
  .replaceAll('{{LANG}}', LANG).replaceAll('{{BG}}', artBg() || spec.bg || pal.bg).replaceAll('{{INK}}', spec.ink || '#1d1d1f')
  .replaceAll('{{ACCENT}}', spec.accent || pal.accent).replace('{{SIZE}}', spec.size || 64).replace('{{SUBSIZE}}', spec.subSize || 31)
  .replace('{{ART}}', pathToFileURL(path.resolve(path.dirname(process.argv[2]), spec.art)).href)
  .replace('{{LOGO}}', pathToFileURL(path.join(ROOT, 'tanplanet-sites/myfolio/logo-header.png')).href)
  .replace('{{TEAR}}', tear()).replace('{{ARTSIZE}}', spec.artSize || 'cover')
  .replace('{{TITLE}}', title).replace('{{SUB}}', esc(spec.sub || ''))
// พื้นหลัง = สีมุมซ้ายบนของภาพวาดจริง → ไม่มีรอยต่อสีระหว่างพื้นกับภาพ (ผู้ใช้ 4 ธ.ค. 2026: ห้ามมีกรอบ/ขอบตรง)
function artBg() {
  try {
    const f = path.resolve(path.dirname(process.argv[2]), spec.art)
    return execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;print("#%02x%02x%02x"%Image.open(sys.argv[1]).convert("RGB").getpixel((8,8)))', f]).toString().trim()
  } catch { return null } // ponytail: ไม่มี PIL → ใช้ spec.bg
}
// ขอบกระดาษฉีก: ซ้าย/ขวาหยักถี่ บน/ล่างหยักห่าง · สุ่มจาก slug ให้ปกเดิม render ซ้ำได้หน้าตาเดิม
function tear() {
  let s = [...spec.slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
  const pts = []
  for (let x = 0; x <= 100; x += 4) pts.push(`${x}% ${(r() * 7).toFixed(1)}%`)
  for (let y = 8; y <= 92; y += 7) pts.push(`${(100 - r() * 2.2).toFixed(1)}% ${y}%`)
  for (let x = 100; x >= 0; x -= 4) pts.push(`${x}% ${(100 - r() * 7).toFixed(1)}%`)
  for (let y = 92; y >= 8; y -= 7) pts.push(`${(r() * 2.2).toFixed(1)}% ${y}%`)
  return `polygon(${pts.join(',')})`
}
const tmp = path.join(HERE, `.tmp-blog-${spec.slug}.html`); fs.writeFileSync(tmp, html)
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
await p.goto(pathToFileURL(tmp).href, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
fs.mkdirSync(out, { recursive: true })
const png = path.join(out, `${spec.slug}${LANG === 'en' ? '-en' : ''}.png`); await p.screenshot({ path: png })
await b.close(); fs.unlinkSync(tmp); console.log('ok', png)
if (LANG === 'th' && spec.palette && !used.some((u) => u.slug === spec.slug)) fs.writeFileSync(LOG, JSON.stringify([...used, { slug: spec.slug, palette: spec.palette }], null, 1) + '\n')
