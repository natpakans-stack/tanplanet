// แผนที่ทริปเวียดนามใต้ → img/<slug>/trip-map(-en).webp · node pin-map.mjs (รันในโฟลเดอร์นี้)
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'; import vm from 'vm'; import { execFileSync } from 'child_process'
const ctx = {}; vm.runInNewContext(fs.readFileSync('topojson.js', 'utf8'), ctx)
const topo = JSON.parse(fs.readFileSync('c50.json', 'utf8'))
const feats = ctx.topojson.feature(topo, topo.objects.countries).features
const OUT = '../../../../tanplanet-sites/myfolio/blog/img/south-vietnam-saigon-mui-ne-dalat'
const FONT = 'file:///Volumes/My%20Passport/Projects/tanplanet/tools/cover/fonts'
const C = Math.cos(11 * Math.PI / 180), k = 150, lon0 = 104.35, lat0 = 13.35
const P = ([lon, lat]) => [(lon - lon0) * C * k, (lat0 - lat) * k]
const rings = f => (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates])
const d = f => rings(f).map(pg => pg.map(r => 'M' + r.map(pt => P(pt).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('')).join('')
const VN = feats.find(f => f.properties.name === 'Vietnam'), OTHER = feats.filter(f => ['Cambodia', 'Laos', 'Thailand'].includes(f.properties.name))
const pin = ([x, y], n) => `<g transform="translate(${x},${y})"><path d="M0,0 C-5,-12 -17,-20 -17,-33 A17,17 0 1 1 17,-33 C17,-20 5,-12 0,0Z" fill="#E2572B" stroke="#1d1d1f" stroke-width="2.5"/><text y="-26" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text></g>`
const T = {
  th: { h: '5 วัน เราไปที่ไหนบ้าง', fly: '✈ บินจากกรุงเทพฯ', drive: 'นั่งรถ', sea: 'ทะเลจีนใต้', vn: 'เวียดนาม', kh: 'กัมพูชา',
    pins: [['ไซง่อน', 'วัน 1', 'ไปรษณีย์กลาง · โบสถ์นอเทรอดาม · Highlands'], ['มุยเน่', 'วัน 2', 'ลำธารนางฟ้า · ทะเลทรายแดง · ทะเลทรายขาว'], ['ดาลัด', 'วัน 3–4', 'ทุ่งไฮเดรนเยีย · วัดลิงเฟื้อก · จั๊กเลิม · รถรางดาตันลา']] },
  en: { h: 'Where we went in 5 days', fly: '✈ Flight from Bangkok', drive: 'by road', sea: 'South China Sea', vn: 'VIETNAM', kh: 'CAMBODIA',
    pins: [['Saigon', 'Day 1', 'Central Post Office · Notre-Dame · Highlands'], ['Mui Ne', 'Day 2', 'Fairy Stream · red dunes · white dunes'], ['Da Lat', 'Days 3–4', 'Hydrangea field · Linh Phước · Trúc Lâm · Datanla coaster']] } }
const LL = [[106.70, 10.78], [108.29, 10.94], [108.44, 11.94]]
const LAB = [[-24, 8, 'end'], [24, 26, 'start'], [24, -22, 'start']]
const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage({ deviceScaleFactor: 2 })
for (const lang of ['th', 'en']) {
  const t = T[lang], [s, m, l] = LL.map(P)
  const svg = `<svg width="760" height="700" viewBox="0 0 760 700" xmlns="http://www.w3.org/2000/svg">
<rect width="760" height="700" fill="#DDEFF7"/>
${OTHER.map(f => `<path d="${d(f)}" fill="#F3E6CC" stroke="#1d1d1f" stroke-width="2" stroke-linejoin="round" opacity=".9"/>`).join('')}
<path d="${d(VN)}" fill="#BFE3C4" stroke="#1d1d1f" stroke-width="3" stroke-linejoin="round"/>
<text x="150" y="250" font-size="22" font-weight="700" fill="#8a7a5c" letter-spacing="2">${t.kh}</text>
<text x="560" y="150" font-size="24" font-weight="700" fill="#3c7a48" letter-spacing="2">${t.vn}</text>
<text x="470" y="560" font-size="22" font-weight="700" fill="#5d8ca6" font-style="italic">${t.sea}</text>
<path d="M30,560 C 150,560 ${s[0] - 120},${s[1] + 60} ${s[0] - 8},${s[1] + 4}" fill="none" stroke="#2F5BD3" stroke-width="4" stroke-dasharray="10 8"/>
<g transform="translate(40,600)"><rect y="-22" width="${lang === 'th' ? 214 : 242}" height="44" rx="22" fill="#2F5BD3" stroke="#1d1d1f" stroke-width="2.5"/><text x="${lang === 'th' ? 107 : 121}" y="7" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${t.fly}</text></g>
<path d="M${s[0]},${s[1]} Q ${(s[0] + m[0]) / 2},${s[1] + 70} ${m[0]},${m[1]}" fill="none" stroke="#1d1d1f" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>
<path d="M${m[0]},${m[1]} Q ${m[0] - 70},${(m[1] + l[1]) / 2} ${l[0]},${l[1]}" fill="none" stroke="#1d1d1f" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>
<text x="${(s[0] + m[0]) / 2}" y="${s[1] + 70}" text-anchor="middle" font-size="17" font-weight="700" fill="#1d1d1f" stroke="#BFE3C4" stroke-width="5" paint-order="stroke">${t.drive}</text>
${LL.map((p, i) => { const [x, y] = P(p), [dx, dy, a] = LAB[i]; return pin([x, y], i + 1) + `<text x="${x + dx}" y="${y + dy}" text-anchor="${a}" font-size="24" font-weight="700" fill="#1d1d1f" stroke="#fff" stroke-width="6" paint-order="stroke">${t.pins[i][0]}</text>` }).join('')}
</svg>`
  const cards = t.pins.map((p, i) => `<div class="c"><i>${i + 1}</i><b>${p[0]}<em>${p[1]}</em></b><span>${p[2]}</span></div>`).join('')
  fs.writeFileSync('map.html', `<html><head><style>@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-Bold.ttf);font-weight:700}
@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-SemiBold.ttf);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:760px;font-family:"Google Sans",Plex,sans-serif;background:#fff;color:#1d1d1f}
.wrap{position:relative;width:760px;height:1120px;background:#FEF7EA;border-radius:28px;overflow:hidden}
h3{position:absolute;left:30px;top:26px;font-weight:700;font-size:34px;background:#FEF7EA;border:3px solid #1d1d1f;border-radius:16px;padding:4px 16px}svg{position:absolute;left:0;top:0}svg text{font-family:"Google Sans",Plex,sans-serif}
.g{position:absolute;left:30px;right:30px;top:728px;display:flex;flex-direction:column;gap:14px}
.c{position:relative;background:#fff;border:3px solid #1d1d1f;border-radius:18px;box-shadow:5px 5px 0 #1d1d1f;padding:12px 16px 12px 66px}
.c i{position:absolute;left:14px;top:50%;margin-top:-20px;width:38px;height:38px;border-radius:50%;background:#E2572B;color:#fff;border:3px solid #1d1d1f;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;font-size:19px}
.c b{display:block;font-weight:700;font-size:25px;line-height:1.3}.c b em{font-style:normal;font-size:17px;color:#2F5BD3;margin-left:10px}
.c span{display:block;font-weight:600;font-size:18px;line-height:1.45;color:#4a4a4a}</style></head>
<body><div class="wrap">${svg}<h3>${t.h}</h3><div class="g">${cards}</div></div></body></html>`)
  await pg.goto('file://' + process.cwd() + '/map.html'); await pg.evaluate(() => document.fonts.ready)
  const png = `trip-map-${lang}.png`; await pg.locator('.wrap').screenshot({ path: png, omitBackground: true })
  execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]);im=im.resize((900,round(im.height*900/im.width)),Image.LANCZOS);im.save(sys.argv[2],"WEBP",quality=85,method=6)', png, `${OUT}/trip-map${lang === 'en' ? '-en' : ''}.webp`])
}
await b.close(); fs.unlinkSync('map.html')
