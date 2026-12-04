// แผนที่ทริปฮ่องกง → PNG 5 รูป: overview + วัน 1–4 (สไตล์เดียวกับ pin-map ไต้หวัน)
// รัน: วาง topojson ไม่ต้อง · land.json สร้างจาก land.mjs + coast.json (Overpass: way[natural=coastline](22.13,113.82,22.45,114.32);out geom;)
// แผ่นดินจาก land.json (เส้นชายฝั่ง OSM ต่อด้วย land.mjs) · ตำแหน่งหมุดเป็นพิกัดโดยประมาณระดับย่าน
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'
const LAND = JSON.parse(fs.readFileSync('land.json'))
const FONT = 'file:///Volumes/My%20Passport/Projects/tanplanet/tools/cover/fonts'
const C = Math.cos(1.45 * Math.PI / 180)
const INK = '#1d1d1f', DAY = ['#E2572B', '#2F5BD3', '#1E8E5A']
const P = {
  air: [103.6697, 1.6413], hotel: [103.648, 1.441], lego: [103.6297, 1.4268], kota: [103.6370, 1.4300],
  jbs: [103.7646, 1.4627], wdl: [103.7695, 1.4450], wmrt: [103.7865, 1.4370], outram: [103.8396, 1.2803],
  harbour: [103.8217, 1.2653], uss: [103.8238, 1.2540], china: [103.8443, 1.2833], merlion: [103.8545, 1.2868],
  glass: [103.7524, 1.4723], ancient: [103.7636, 1.4614], thn: [103.7612, 1.4628],
}
// วิวพอร์ต: พอดีกับจุดชุดหนึ่ง (หรือกรอบที่กำหนด) ในกรอบ w×h
function view(pts, w, h, pad, fixed) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  let [x0, x1, y0, y1] = fixed || [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const k = Math.min((w - 2 * pad) / ((x1 - x0) * C || 1e-9), (h - 2 * pad) / ((y1 - y0) || 1e-9))
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  return ([x, y]) => [w / 2 + (x - cx) * C * k, h / 2 - (y - cy) * k]
}
const land = (pr, fill = '#BFE3C4') => `<path d="${LAND.map(r => 'M' + r.map(p => pr(p).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('')}" fill="${fill}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
const pin = ([x, y], n, col, s = 1) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s})"><path d="M0,0 C-5,-12 -17,-20 -17,-33 A17,17 0 1 1 17,-33 C17,-20 5,-12 0,0Z" fill="${col}" stroke="${INK}" stroke-width="2.5"/><text y="-26" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text></g>`
const home = ([x, y]) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><rect x="-15" y="-15" width="30" height="30" rx="9" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M-8,1 L0,-7 L8,1 M-5,-1 V8 H5 V-1" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></g>`
const label = ([x, y], t, [dx, dy, a = 'start'], size = 19) => `<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${a}" font-size="${size}" font-weight="700" fill="${INK}" stroke="#fff" stroke-width="5" paint-order="stroke">${t}</text>`
// เส้นทางโค้งเล็กน้อย + ป้ายวิธีเดินทางกลางเส้น
function route(a, b, col, chip, bend = 0.18, chipOff = [0, 0]) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]
  const cx = mx - dy * bend, cy = my + dx * bend
  let s = `<path d="M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round"/>`
  if (chip) {
    const px = (a[0] + 2 * cx + b[0]) / 4 + chipOff[0], py = (a[1] + 2 * cy + b[1]) / 4 + chipOff[1], w = chip.length * 9.6 + 26
    s += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})"><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="17" fill="${col}" stroke="${INK}" stroke-width="2.2"/><text y="6" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${chip}</text></g>`
  }
  return s
}
const CSS = `@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-Bold.ttf);font-weight:700}
@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-SemiBold.ttf);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:760px;font-family:"Google Sans",Plex,sans-serif;background:#fff;color:${INK}}
.wrap{position:relative;width:760px;background:#FEF7EA;border-radius:28px;overflow:hidden;padding:30px 30px 34px}
h3{font-weight:700;font-size:34px;line-height:1.2}h3 em{font-style:normal;color:var(--c)}
.sub{font-weight:600;font-size:18px;color:#4a4a4a;margin-top:6px}
.map{position:relative;margin-top:22px;border:3px solid ${INK};border-radius:22px;overflow:hidden;background:#DDEFF7}
.map svg{display:block}svg text{font-family:"Google Sans",Plex,sans-serif}
.g{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;margin-top:22px}
.c{position:relative;background:#fff;border:3px solid ${INK};border-radius:18px;box-shadow:5px 5px 0 ${INK};padding:13px 14px 13px 62px;min-height:86px}
.c i{position:absolute;left:13px;top:14px;width:36px;height:36px;border-radius:50%;color:#fff;border:3px solid ${INK};display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;font-size:18px}
.c b{display:block;font-weight:700;font-size:22px;line-height:1.3}.c b em{font-style:normal;font-size:16px;margin-left:6px}
.c span{display:block;font-weight:600;font-size:17px;line-height:1.45;color:#4a4a4a;margin-top:3px}
.legend{display:flex;gap:16px;align-items:center;margin-top:14px;font-weight:600;font-size:16px;color:#4a4a4a}`
const page = (inner, c = DAY[0]) => `<html><head><style>${CSS}</style></head><body><div class="wrap" style="--c:${c}">${inner}</div></body></html>`
const card = (n, col, name, tag, what) => `<div class="c"><i style="background:${col}">${n}</i><b>${name}<em style="color:${col}">${tag}</em></b><span>${what}</span></div>`

// ---------- overview ----------
function overview() {
  const W = 694, H = 640
  const M = view([], W, H, 0, [103.57, 103.93, 1.215, 1.675])
  const thin = (pts, col, bend) => pts.slice(1).map((p, k) => route(M(pts[k]), M(p), col, '', bend).replace('stroke-width="4"', 'stroke-width="3.5"')).join('')
  const routes = thin([P.air, P.hotel, P.lego], DAY[0], -0.15) + thin([P.hotel, P.jbs, P.wdl, P.wmrt, P.outram, P.uss], DAY[1], -0.1) + thin([P.uss, P.merlion, P.china], DAY[1], 0.4)
    + thin([P.hotel, P.thn, P.air], DAY[2], 0.12)
  const S = [
    [P.air, '✈', INK, 'สนามบินเซไน', [22, 6]], [P.lego, 1, DAY[0], 'LEGOLAND', [0, 30, 'middle']],
    [P.jbs, 3, DAY[2], 'ย่านเก่า JB', [22, -6]], [P.wdl, 2, DAY[1], 'ด่าน Woodlands', [22, 22]],
    [P.uss, 2, DAY[1], 'Universal Studios', [-22, 8, 'end']], [P.china, 2, DAY[1], 'ไชน่าทาวน์', [-22, -14, 'end']], [P.merlion, 2, DAY[1], 'Merlion', [22, 6]],
  ]
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${land(M)}${routes}
${label(M([103.70, 1.56]), 'ยะโฮร์ · มาเลเซีย', [0, 0, 'middle'], 19)}${label(M([103.80, 1.36]), 'สิงคโปร์', [0, 0, 'middle'], 19)}${label(M([103.71, 1.30]), 'ช่องแคบยะโฮร์', [0, 0, 'middle'], 15)}
${S.map(([ll, n, c, t, l]) => pin(M(ll), n, c, 0.85) + label(M(ll), t, l, 18)).join('')}
${home(M(P.hotel))}${label(M(P.hotel), 'ที่พัก', [-20, -14, 'end'], 18)}</svg>`
  const cards = [
    card(1, DAY[0], 'วันที่ 1', 'LEGOLAND', 'เซไน → ที่พัก → LEGOLAND → Kota Iskandar'),
    card(2, DAY[1], 'วันที่ 2', 'สิงคโปร์', 'ETS ข้ามด่าน → Universal → Merlion → ไชน่าทาวน์'),
    card(3, DAY[2], 'วันที่ 3', 'ย่านเก่า JB', 'วัดกระจก · วัดเต๋า · Tan Hiok Nee → บินกลับ'),
  ].join('')
  return page(`<h3>3 วัน 2 ประเทศ <em>เราไปไหนบ้าง</em></h3><div class="sub">นอนนูซาจายา ฝั่งมาเลเซียทั้ง 2 คืน · สีเส้น = วัน</div>
<div class="map">${svg}</div><div class="g">${cards}</div><div class="legend">ตำแหน่งโดยประมาณ · แผนที่ © OpenStreetMap contributors</div>`)
}

// ---------- รายวัน ----------
const DAYS = [
  { t: 'วันที่ 1', h: 'LEGOLAND แล้วไปมัสยิดตอนเย็น', H: 520, pad: 60, fit: [P.air, P.lego, [103.72, 1.42]],
    z: { box: [103.618, 103.66, 1.417, 1.452], rect: [330, 150, 340, 300], name: 'ซูมนูซาจายา' },
    stops: [[P.air, 'สนามบินเซไน · FD512', [22, 6]], [P.hotel, 'ฝากกระเป๋าที่พัก', [-22, -18, 'end']], [P.lego, 'LEGOLAND · Sea Life', [-8, 30, 'middle']], [P.kota, 'Kota Iskandar', [22, -18]]],
    legs: [['Grab', 0.15, [-10, 0]], ['', -0.3], ['', -0.4]] },
  { t: 'วันที่ 2', h: 'ข้ามด่านไป Universal', H: 700, pad: 60, fit: [P.hotel, P.jbs, P.uss, [103.92, 1.28]],
    z: { box: [103.812, 103.862, 1.247, 1.297], rect: [24, 380, 320, 300], name: 'ซูมเซนโตซ่า · Marina Bay', bottom: 1 },
    stops: [[P.jbs, 'JB Sentral', [-22, -16, 'end']], [P.wdl, 'Woodlands CIQ', [-22, 22, 'end']], [P.wmrt, 'Woodlands MRT', [22, 4]], [P.outram, 'Outram Park', [-20, 8, 'end']], [P.harbour, 'HarbourFront', [22, 6]], [P.uss, 'Universal Studios', [22, 4]], [P.merlion, 'Merlion', [-22, -34, 'end']], [P.china, 'ไชน่าทาวน์', [0, 32, 'middle']]],
    legs: [['Grab', -0.15, [-40, 16]], ['ETS', 0.5, [-44, 0]], ['บัส 905', -0.3, [96, -34]], ['MRT', -0.15, [40, 0]], ['', -0.5], ['', 0.6], ['', 0.4], ['', 0.4]], start: P.hotel },
  { t: 'วันที่ 3', h: 'วัด ของกิน แล้วบินกลับ', H: 520, pad: 60, fit: [P.air, P.hotel, [103.80, 1.45]],
    z: { box: [103.746, 103.770, 1.457, 1.477], rect: [370, 200, 300, 260], name: 'ซูมย่านเก่า JB' },
    stops: [[P.glass, 'วัดกระจก', [0, 28, 'middle']], [P.ancient, 'วัดเต๋า · เซียมซี', [-4, 30, 'end']], [P.thn, 'Tan Hiok Nee', [-20, -24, 'end']], [P.air, 'สนามบินเซไน · FD511', [22, 6]]],
    legs: [['Grab', 0.15, [0, -20]], ['', 0.4], ['', 0.6], ['Grab', -0.2, [-10, 0]]], start: P.hotel },
]
const inBox = (b, [x, y]) => b && x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3]
function dayMap(d, i) {
  const W = 694, col = DAY[i], V = view(d.fit, W, d.H, d.pad)
  const box = d.z?.box, [rx, ry, rw, rh] = d.z?.rect || []
  const Z = d.z && ((pr) => ([x, y]) => { const [u, v] = pr([x, y]); return [rx + u, ry + v] })(view([], rw, rh, 0, box))
  const where = ll => inBox(box, ll) ? Z(ll) : V(ll)               // ตำแหน่งที่วาดจริง
  const onMain = ll => inBox(box, ll) ? V([(box[0] + box[1]) / 2, (box[2] + box[3]) / 2]) : V(ll) // บนแผนที่ใหญ่ ชี้เข้ากรอบ
  const lls = (d.start ? [d.start] : []).concat(d.stops.map(s => s[0]))
  const legs = d.legs // ponytail: นับรวมขาแรกจากที่พักเอง
  let mainR = '', zoomR = '', pins = ''
  legs.forEach(([chip, bend, off], k) => {
    const a = lls[k], b = lls[k + 1]
    if (inBox(box, a) && inBox(box, b)) zoomR += route(Z(a), Z(b), col, chip, bend, off)
    else mainR += route(onMain(a), onMain(b), col, chip, bend, off)
  })
  d.stops.forEach(([ll, t, l], k) => { pins += pin(where(ll), k + 1, col) + label(where(ll), t, l) })
  let zoom = ''
  if (d.z) {
    const [bx0, by0] = V([box[0], box[3]]), [bx1, by1] = V([box[1], box[2]])
    zoom = `<rect x="${bx0}" y="${by0}" width="${bx1 - bx0}" height="${by1 - by0}" rx="5" fill="#fff" fill-opacity=".35" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 4"/>
<path d="M${bx0},${by1} L${rx},${ry} M${bx1},${by1} L${rx + rw},${ry}" stroke="${INK}" stroke-width="2" opacity=".4"/>
<defs><clipPath id="zc"><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="18"/></clipPath></defs>
<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="18" fill="#DDEFF7"/><g clip-path="url(#zc)">${land(Z)}${zoomR}${inBox(box, P.hotel) ? home(Z(P.hotel)) : ''}</g>
<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="18" fill="none" stroke="${INK}" stroke-width="3"/>
<text x="${rx + rw - 14}" y="${ry + (d.z.bottom ? rh - 14 : 28)}" text-anchor="end" font-size="16" font-weight="700" fill="${col}">${d.z.name || 'ซูมจิมซาจุ่ย'}</text>`
  }
  const svg = `<svg width="${W}" height="${d.H}" viewBox="0 0 ${W} ${d.H}">${land(V)}${mainR}${d.z ? '' : home(V(P.hotel))}${zoom}${d.z ? '' : zoomR}${pins}</svg>`
  return page(`<h3>${d.t} · <em>${d.h}</em></h3><div class="map">${svg}</div>
<div class="legend"><span style="display:inline-flex;gap:6px;align-items:center">${'<svg width="30" height="30" viewBox="-15 -15 30 30">' + home([0, 0]) + '</svg>'} ที่พัก Amansari Hotel Nusajaya</span><span>· ตำแหน่งโดยประมาณ · แผนที่ © OpenStreetMap</span></div>`, col)
}

const out = [['map-overview', overview()], ...DAYS.map((d, i) => [`map-day${i + 1}`, dayMap(d, i)])]
const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage({ deviceScaleFactor: 2 })
for (const [name, html] of out) {
  fs.writeFileSync(name + '.html', html); await pg.goto('file://' + process.cwd() + '/' + name + '.html'); await pg.waitForTimeout(250)
  await pg.locator('.wrap').screenshot({ path: name + '.png', omitBackground: true })
}
await b.close(); console.log('ok', out.map(o => o[0]).join(' '))
