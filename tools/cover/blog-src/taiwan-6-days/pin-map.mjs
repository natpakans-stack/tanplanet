// แผนที่ปักหมุดทริปไต้หวัน 6 วัน → PNG · เกาะทั้งเกาะ + กรอบซูมภาคเหนือ + การ์ด 6 จุด (สไตล์แผนภาพ one-year-ai-company)
// ข้อมูล: curl -o tw.json https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-10m.json · curl -o topojson.js https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js (วางไว้โฟลเดอร์ที่รัน)
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'; import vm from 'vm'
const ctx = {}; vm.runInNewContext(fs.readFileSync('topojson.js', 'utf8'), ctx)
const topo = JSON.parse(fs.readFileSync('tw.json', 'utf8'))
const tw = ctx.topojson.feature(topo, { type: 'GeometryCollection', geometries: topo.objects.countries.geometries.filter(g => g.properties.name === 'Taiwan') }).features[0]
const FONT = 'file:///Volumes/My%20Passport/Projects/tanplanet/tools/cover/fonts'
const C = Math.cos(23.6 * Math.PI / 180)
const polys = (tw.geometry.type === 'MultiPolygon' ? tw.geometry.coordinates : [tw.geometry.coordinates])
  .filter(pg => pg[0].some(([lon, lat]) => lon > 120.6 && lat > 23 && lat < 24.5)) // เกาะหลักเท่านั้น
const proj = (lon0, lat0, k, ox, oy) => ([lon, lat]) => [ox + (lon - lon0) * C * k, oy + (lat0 - lat) * k]
const dPath = P => polys.map(pg => pg.map(r => 'M' + r.map(pt => P(pt).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('')).join('')
const pin = ([x, y], n, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 C-5,-12 -17,-20 -17,-33 A17,17 0 1 1 17,-33 C17,-20 5,-12 0,0Z" fill="#E2572B" stroke="#1d1d1f" stroke-width="2.5"/><text y="-26" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text></g>`
const PINS = [
  { n: 1, ll: [121.53, 25.04], name: 'ไทเป', day: 'วัน 1–2', what: 'วัดหลงซาน · MOCA · Taipei 101', lab: [-14, 26, 'end'] },
  { n: 2, ll: [121.742, 25.128], name: 'จีหลง', day: 'วัน 2', what: 'บ้านสีรุ้ง · เกาะเหอผิง', lab: [-24, -26, 'end'] },
  { n: 3, ll: [121.822, 25.059], name: 'ซานเตียวหลิ่ง', day: 'วัน 3', what: 'เทรลน้ำตก 3 แห่ง', lab: [0, 30, 'middle'] },
  { n: 4, ll: [121.775, 25.043], name: 'สือเฟิ่น', day: 'วัน 3', what: 'โคมลอย · น้ำตกสือเฟิ่น', lab: [-22, 2, 'end'] },
  { n: 5, ll: [121.845, 25.109], name: 'จิ่วเฟิ่น', day: 'วัน 3', what: 'หมู่บ้านเหมืองทอง', lab: [0, -56, 'middle'] },
  { n: 6, ll: [120.30, 22.63], name: 'เกาสง', day: 'วัน 4–6', what: 'ฉีจิน · Pier-2 · Weiwuying', lab: [22, -18, 'start'] },
]
// แผนที่ใหญ่ (ซ้าย)
const M = proj(119.95, 25.40, 168, 30, 100)
const box = { lon: [121.45, 121.91], lat: [24.985, 25.235] }
const [bx0, by0] = M([box.lon[0], box.lat[1]]), [bx1, by1] = M([box.lon[1], box.lat[0]])
// กรอบซูม (ขวาบน)
const Z = { x: 372, y: 104, w: 358, h: 300 }
const zk = Math.min(Z.w / ((box.lon[1] - box.lon[0]) * C), Z.h / (box.lat[1] - box.lat[0]))
const ZP = proj(box.lon[0], box.lat[1], zk, Z.x, Z.y)
const [tx, ty] = M(PINS[0].ll), [kx, ky] = M(PINS[5].ll)
const svg = `<svg width="760" height="1060" viewBox="0 0 760 1060" xmlns="http://www.w3.org/2000/svg">
<defs><clipPath id="z"><rect x="${Z.x}" y="${Z.y}" width="${Z.w}" height="${Z.h}" rx="20"/></clipPath></defs>
<path d="${dPath(M)}" fill="#BFE3C4" stroke="#1d1d1f" stroke-width="3" stroke-linejoin="round"/>
<path d="M${tx},${ty} C ${tx - 120},${ty + 180} ${kx + 30},${ky - 220} ${kx},${ky}" fill="none" stroke="#2F5BD3" stroke-width="4" stroke-dasharray="10 8"/>
<g transform="translate(${(tx + kx) / 2 - 128},${(ty + ky) / 2 + 10})"><rect x="0" y="-21" width="146" height="42" rx="21" fill="#2F5BD3" stroke="#1d1d1f" stroke-width="2.5"/><text x="73" y="7" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">HSR ~1.5 ชม.</text></g>
<rect x="${bx0}" y="${by0}" width="${bx1 - bx0}" height="${by1 - by0}" rx="6" fill="none" stroke="#1d1d1f" stroke-width="2.5" stroke-dasharray="5 4"/>
<path d="M${bx1},${by0} L${Z.x},${Z.y + 24} M${bx1},${by1} L${Z.x},${Z.y + Z.h - 24}" stroke="#1d1d1f" stroke-width="2" opacity=".45"/>
<rect x="${Z.x}" y="${Z.y}" width="${Z.w}" height="${Z.h}" rx="20" fill="#DDEFF7"/>
<g clip-path="url(#z)"><path d="${dPath(ZP)}" fill="#BFE3C4" stroke="#1d1d1f" stroke-width="3" stroke-linejoin="round"/></g>
<rect x="${Z.x}" y="${Z.y}" width="${Z.w}" height="${Z.h}" rx="20" fill="none" stroke="#1d1d1f" stroke-width="3"/>
<text x="${Z.x + 16}" y="${Z.y + Z.h - 16}" font-size="17" font-weight="700" fill="#2F5BD3">ซูมภาคเหนือ</text>
${PINS.slice(0, 5).map(p => { const [x, y] = ZP(p.ll); return pin([x, y], p.n) + `<text x="${x + p.lab[0]}" y="${y + p.lab[1]}" text-anchor="${p.lab[2]}" font-size="19" font-weight="700" fill="#1d1d1f" stroke="#fff" stroke-width="5" paint-order="stroke">${p.name}</text>` }).join('')}
${pin([kx, ky], 6)}<text x="${kx + 22}" y="${ky - 18}" font-size="21" font-weight="700" fill="#1d1d1f" stroke="#FEF7EA" stroke-width="5" paint-order="stroke">เกาสง</text>
</svg>`
const cards = PINS.map(p => `<div class="c"><i>${p.n}</i><b>${p.name}<em>${p.day}</em></b><span>${p.what}</span></div>`).join('')
const html = `<html><head><style>@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-Bold.ttf);font-weight:700}
@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-SemiBold.ttf);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:760px;font-family:"Google Sans",Plex,sans-serif;background:#fff;color:#1d1d1f}
.wrap{position:relative;width:760px;height:1060px;background:#FEF7EA;border-radius:28px;overflow:hidden}
h3{position:absolute;left:34px;top:30px;font-weight:700;font-size:34px}svg{position:absolute;left:0;top:0}svg text{font-family:"Google Sans",Plex,sans-serif}
.g{position:absolute;left:30px;right:30px;top:700px;display:grid;grid-template-columns:1fr 1fr;gap:16px 18px}
.c{position:relative;background:#fff;border:3px solid #1d1d1f;border-radius:18px;box-shadow:5px 5px 0 #1d1d1f;padding:14px 14px 14px 64px;min-height:96px}
.c i{position:absolute;left:14px;top:16px;width:38px;height:38px;border-radius:50%;background:#E2572B;color:#fff;border:3px solid #1d1d1f;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;font-size:19px}
.c b{display:block;font-weight:700;font-size:25px;line-height:1.25}.c b em{font-style:normal;font-size:17px;color:#2F5BD3;margin-left:8px}
.c span{display:block;font-weight:600;font-size:18px;line-height:1.45;color:#4a4a4a;margin-top:4px}</style></head>
<body><div class="wrap"><h3>6 วัน เราไปที่ไหนบ้าง</h3>${svg}<div class="g">${cards}</div></div></body></html>`
fs.writeFileSync('map.html', html)
const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage({ deviceScaleFactor: 2 })
await pg.goto('file://' + process.cwd() + '/map.html'); await pg.waitForTimeout(300)
await pg.locator('.wrap').screenshot({ path: 'pin-map.png', omitBackground: true }); await b.close()
console.log('ok')
