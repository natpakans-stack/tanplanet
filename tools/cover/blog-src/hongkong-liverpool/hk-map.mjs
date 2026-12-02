// แผนที่ทริปฮ่องกง → PNG 5 รูป: overview + วัน 1–4 (สไตล์เดียวกับ pin-map ไต้หวัน)
// รัน: วาง topojson ไม่ต้อง · land.json สร้างจาก land.mjs + coast.json (Overpass: way[natural=coastline](22.13,113.82,22.45,114.32);out geom;)
// แผ่นดินจาก land.json (เส้นชายฝั่ง OSM ต่อด้วย land.mjs) · ตำแหน่งหมุดเป็นพิกัดโดยประมาณระดับย่าน
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'
const LAND = JSON.parse(fs.readFileSync('land.json'))
const FONT = 'file:///Volumes/My%20Passport/Projects/tanplanet/tools/cover/fonts'
const C = Math.cos(22.3 * Math.PI / 180)
const INK = '#1d1d1f', DAY = ['#E2572B', '#2F5BD3', '#8E44C9', '#1E8E5A']
const P = {
  air: [113.915, 22.308], kow: [114.161, 22.304], hotel: [114.176, 22.301], kaitak: [114.199, 22.326],
  central: [114.158, 22.282], peak: [114.150, 22.271], taikwun: [114.152, 22.283], sfTst: [114.168, 22.294],
  temple: [114.170, 22.310], symph: [114.173, 22.293], tungchung: [113.942, 22.289], buddha: [113.905, 22.254],
  wts: [114.193, 22.342], chekung: [114.180, 22.373], tck: [114.155, 22.282], k11: [114.174, 22.295], mplus: [114.158, 22.301],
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
  const W = 694, H = 470
  const M = view([], W, H, 0, [113.885, 114.245, 22.232, 22.392])
  const thin = (pts, col, bend) => pts.slice(1).map((p, k) => route(M(pts[k]), M(p), col, '', bend).replace('stroke-width="4"', 'stroke-width="3.5"')).join('')
  const routes = thin([P.air, P.hotel, P.kaitak], DAY[0], -0.12) + thin([P.hotel, P.peak, P.hotel, P.temple], DAY[1], 0.3)
    + thin([P.hotel, P.tungchung, P.buddha], DAY[2], 0.14) + thin([P.buddha, P.wts, P.chekung, P.tck, P.hotel], DAY[2], -0.1)
    + thin([P.hotel, P.k11, P.mplus, P.air], DAY[3], 0.1)
  const S = [
    [P.air, '✈', INK, 'สนามบิน', [0, 26, 'middle']], [P.buddha, 3, DAY[2], 'พระใหญ่เทียนถาน', [-8, 28, 'start']],
    [P.kaitak, 1, DAY[0], 'ไคตั๊ก', [0, 26, 'middle']], [P.peak, 2, DAY[1], 'ยอดเขาวิกตอเรีย', [-6, 30, 'middle']],
    [P.wts, 3, DAY[2], 'หวังต้าเซียน', [-20, -14, 'end']], [P.chekung, 3, DAY[2], 'แชกงหมิว', [20, -14]], [P.mplus, 4, DAY[3], 'M+ · K11', [-20, -16, 'end']],
  ]
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${land(M)}${routes}
${label(M([113.99, 22.262]), 'เกาะลันเตา', [0, 0, 'middle'], 17)}${label(M([114.10, 22.385]), 'นิวเทร์ริทอรีส์', [0, 0, 'middle'], 17)}${label(M([114.205, 22.262]), 'เกาะฮ่องกง', [0, 0, 'middle'], 17)}
${S.map(([ll, n, c, t, l]) => pin(M(ll), n, c, 0.85) + label(M(ll), t, l, 18)).join('')}
${home(M(P.hotel))}${label(M(P.hotel), 'ที่พัก', [0, 36, 'middle'], 18)}</svg>`
  const cards = [
    card(1, DAY[0], 'วันที่ 1', 'ดูบอล', 'สนามบิน → ที่พัก → ไคตั๊ก'),
    card(2, DAY[1], 'วันที่ 2', 'ฝั่งเกาะ', 'Peak · Star Ferry · Temple St'),
    card(3, DAY[2], 'วันที่ 3', 'มูเต็มสูบ', 'นองปิง · หวังต้าเซียน · แชกงหมิว'),
    card(4, DAY[3], 'วันที่ 4', 'กลับบ้าน', 'K11 MUSEA · M+ · รถบัส A21'),
  ].join('')
  return page(`<h3>4 วันในฮ่องกง <em>เราไปไหนบ้าง</em></h3><div class="sub">นอนจิมซาจุ่ยทั้ง 3 คืน · สีเส้น = วัน</div>
<div class="map">${svg}</div><div class="g">${cards}</div><div class="legend">ตำแหน่งโดยประมาณ · แผนที่ © OpenStreetMap contributors</div>`)
}

// ---------- รายวัน ----------
// z = กรอบซูมย่านในเมือง: จุดที่อยู่ในกรอบไปโผล่ในช่องซูม (rect บนแผนที่ใหญ่)
const TST = [114.145, 114.21, 22.275, 22.335]
const DAYS = [
  { t: 'วันที่ 1', h: 'ลงเครื่องปุ๊บ เข้าสนามปั๊บ', H: 470, pad: 56, fit: [P.air, P.kaitak, [114.0, 22.20]],
    z: { box: TST, rect: [380, 214, 300, 242] },
    stops: [[P.air, 'สนามบิน · FD518', [-6, 30, 'start']], [P.kow, 'สถานี Kowloon', [-20, -12, 'end']], [P.hotel, 'ที่พัก', [22, 10]], [P.kaitak, 'AIRSIDE · ไคตั๊ก', [-6, 30, 'middle']]],
    legs: [['Airport Express', -0.1, [0, -2]], ['รถฟรี K4', 0.5, [-40, 40]], ['', -0.25]] },
  { t: 'วันที่ 2', h: 'ยอดเขา ท่าเรือ แสงไฟ', H: 560, pad: 64, fit: [P.peak, P.temple, P.hotel, P.taikwun],
    stops: [[P.hotel, 'วิ่งริมอ่าว จิมซาจุ่ย', [20, -14]], [P.peak, 'ยอดเขาวิกตอเรีย', [0, 30, 'middle']], [P.taikwun, 'Tai Kwun · วัดหมั่นโหม่', [-22, -18, 'end']], [P.sfTst, 'ท่าเรือจิมซาจุ่ย', [-22, 10, 'end']], [P.temple, 'วัดกวนไท · Temple St', [20, -18]], [P.symph, 'Symphony of Lights', [20, 26]]],
    legs: [['MTR + Peak Tram', 0.12, [60, 50]], ['เดิน', -0.12, [-30, 0]], ['Star Ferry', 0.1, [-30, -26]], ['', 0.18], ['', 0.18]] },
  { t: 'วันที่ 3', h: 'มูเต็มสูบ', H: 500, pad: 50, fit: [P.buddha, P.chekung, [114.2, 22.25]],
    z: { box: [114.145, 114.205, 22.272, 22.382], rect: [470, 232, 210, 252], name: 'ซูมเกาลูน · เซ็นทรัล' },
    stops: [[P.tungchung, 'ตุงชุง', [20, -16]], [P.buddha, 'พระใหญ่ · โป๋หลิน', [-6, 30, 'start']], [P.wts, 'หวังต้าเซียน', [-20, -14, 'end']], [P.chekung, 'แชกงหมิว', [20, -16]], [P.tck, 'Tsim Chai Kee', [-20, -16, 'end']], [P.hotel, 'บัสรอบดึก', [20, 22]]],
    legs: [['กระเช้า 360', 0.3, [70, 34]], ['MTR', -0.12, [0, -4]], ['', 0.3], ['', 0.2], ['', -0.35]], start: P.hotel },
  { t: 'วันที่ 4', h: 'ห้างที่มีพิพิธภัณฑ์ แล้วกลับบ้าน', H: 470, pad: 56, fit: [P.air, P.kaitak, [114.0, 22.20]],
    z: { box: TST, rect: [380, 214, 300, 242] },
    stops: [[P.k11, 'K11 MUSEA', [20, 24]], [P.mplus, 'M+ · Palace Museum', [-12, -26, 'end']], [P.air, 'สนามบิน · FD519', [-6, 30, 'start']]],
    legs: [['', 0.4], ['รถบัส A21', 0.1]], start: P.hotel },
]
const inBox = (b, [x, y]) => b && x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3]
function dayMap(d, i) {
  const W = 694, col = DAY[i], V = view(d.fit, W, d.H, d.pad)
  const box = d.z?.box, [rx, ry, rw, rh] = d.z?.rect || []
  const Z = d.z && ((pr) => ([x, y]) => { const [u, v] = pr([x, y]); return [rx + u, ry + v] })(view([], rw, rh, 0, box))
  const where = ll => inBox(box, ll) ? Z(ll) : V(ll)               // ตำแหน่งที่วาดจริง
  const onMain = ll => inBox(box, ll) ? V([(box[0] + box[1]) / 2, (box[2] + box[3]) / 2]) : V(ll) // บนแผนที่ใหญ่ ชี้เข้ากรอบ
  const lls = (d.start ? [d.start] : []).concat(d.stops.map(s => s[0]))
  const legs = (d.start ? [['', 0.25]] : []).concat(d.legs)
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
<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="18" fill="#DDEFF7"/><g clip-path="url(#zc)">${land(Z)}${zoomR}${home(Z(P.hotel))}</g>
<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="18" fill="none" stroke="${INK}" stroke-width="3"/>
<text x="${rx + rw - 14}" y="${ry + rh - 14}" text-anchor="end" font-size="16" font-weight="700" fill="${col}">${d.z.name || 'ซูมจิมซาจุ่ย'}</text>`
  }
  const svg = `<svg width="${W}" height="${d.H}" viewBox="0 0 ${W} ${d.H}">${land(V)}${mainR}${d.z ? '' : home(V(P.hotel))}${zoom}${d.z ? '' : zoomR}${pins}</svg>`
  return page(`<h3>${d.t} · <em>${d.h}</em></h3><div class="map">${svg}</div>
<div class="legend"><span style="display:inline-flex;gap:6px;align-items:center">${'<svg width="30" height="30" viewBox="-15 -15 30 30">' + home([0, 0]) + '</svg>'} ที่พัก Ramada Hong Kong Grand</span><span>· ตำแหน่งโดยประมาณ · แผนที่ © OpenStreetMap</span></div>`, col)
}

const out = [['hk-overview', overview()], ...DAYS.map((d, i) => [`hk-day${i + 1}`, dayMap(d, i)])]
const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage({ deviceScaleFactor: 2 })
for (const [name, html] of out) {
  fs.writeFileSync(name + '.html', html); await pg.goto('file://' + process.cwd() + '/' + name + '.html'); await pg.waitForTimeout(250)
  await pg.locator('.wrap').screenshot({ path: name + '.png', omitBackground: true })
}
await b.close(); console.log('ok', out.map(o => o[0]).join(' '))
