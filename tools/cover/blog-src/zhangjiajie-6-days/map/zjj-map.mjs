// จางเจียเจี้ย → PNG: แผนที่เส้นทาง + อินโฟลิฟต์ยกเรือเขื่อนสามผา (TH/EN) · สไตล์เดียวกับ legoland jb-map.mjs
// rivers.json / provinces.json ตัดจาก Natural Earth 10m (rivers_lake_centerlines, admin_1_states_provinces_lines) · หมุด = พิกัดโดยประมาณ
// รัน: cd ในโฟลเดอร์นี้ แล้ว node zjj-map.mjs
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'
const RIV = JSON.parse(fs.readFileSync('rivers.json')), PROV = JSON.parse(fs.readFileSync('provinces.json'))
const FONT = 'file:///Volumes/My%20Passport/Projects/tanplanet/tools/cover/fonts'
const INK = '#1d1d1f', WATER = '#5FA8D3', DAY = ['#E2572B', '#2F5BD3', '#1E8E5A', '#B5418C']
const C = Math.cos(30 * Math.PI / 180)
const P = {
  air: [111.479, 30.556], yc: [111.29, 30.70], dam: [111.003, 30.823], zjj: [110.479, 29.117],
  tianmen: [110.42, 28.97], wly: [110.55, 29.35], furong: [109.86, 28.84],
}
function view(w, h, [x0, x1, y0, y1]) {
  const k = Math.min(w / ((x1 - x0) * C), h / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  return ([x, y]) => [w / 2 + (x - cx) * C * k, h / 2 - (y - cy) * k]
}
const poly = (pr, pts) => 'M' + pts.map(p => pr(p).map(v => v.toFixed(1)).join(',')).join('L')
const pin = ([x, y], n, col, s = 0.85) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s})"><path d="M0,0 C-5,-12 -17,-20 -17,-33 A17,17 0 1 1 17,-33 C17,-20 5,-12 0,0Z" fill="${col}" stroke="${INK}" stroke-width="2.5"/><text y="-26" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text></g>`
const label = ([x, y], t, [dx, dy, a = 'start'], size = 18, fill = INK) => `<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${a}" font-size="${size}" font-weight="700" fill="${fill}" stroke="#fff" stroke-width="5" paint-order="stroke">${t}</text>`
function route(a, b, col, chip, bend = 0.18, off = [0, 0]) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], cx = mx - dy * bend, cy = my + dx * bend
  let s = `<path d="M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round"/>`
  if (chip) {
    const px = (a[0] + 2 * cx + b[0]) / 4 + off[0], py = (a[1] + 2 * cy + b[1]) / 4 + off[1], w = chip.length * 9.2 + 26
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
.map{position:relative;margin-top:22px;border:3px solid ${INK};border-radius:22px;overflow:hidden;background:#EEF3DF}
.map svg{display:block}svg text{font-family:"Google Sans",Plex,sans-serif}
.g{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;margin-top:22px}.g3{grid-template-columns:1fr 1fr 1fr}
.c{position:relative;background:#fff;border:3px solid ${INK};border-radius:18px;box-shadow:5px 5px 0 ${INK};padding:13px 14px 13px 62px;min-height:86px}
.c i{position:absolute;left:13px;top:14px;width:36px;height:36px;border-radius:50%;color:#fff;border:3px solid ${INK};display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;font-size:18px}
.c b{display:block;font-weight:700;font-size:22px;line-height:1.3}.c b em{font-style:normal;font-size:16px;margin-left:6px}
.c span{display:block;font-weight:600;font-size:17px;line-height:1.45;color:#4a4a4a;margin-top:3px}
.g3 .c{padding:56px 14px 14px}.g3 .c i{top:12px}
.stat{display:flex;gap:12px;margin-top:18px}.stat div{flex:1;background:#fff;border:3px solid ${INK};border-radius:16px;padding:10px 12px;text-align:center}
.stat b{display:block;font-size:30px;font-weight:700;color:var(--c);line-height:1.1}.stat span{font-weight:600;font-size:16px;color:#4a4a4a}
.legend{display:flex;gap:16px;align-items:center;margin-top:14px;font-weight:600;font-size:16px;color:#4a4a4a}`
const page = (inner, c = DAY[0]) => `<html><head><style>${CSS}</style></head><body><div class="wrap" style="--c:${c}">${inner}</div></body></html>`
const card = (n, col, name, tag, what) => `<div class="c"><i style="background:${col}">${n}</i><b>${name}${tag ? `<em style="color:${col}">${tag}</em>` : ''}</b><span>${what}</span></div>`

const T = {
  th: {
    h: '6 วัน <em>เราไปไหนบ้าง</em>', sub: 'ทัวร์ครอบครัว · บินเข้า-ออกหยีชาง · สีหมุด = วัน',
    hubei: 'มณฑลหูเป่ย์', hunan: 'มณฑลหูหนาน', yangtze: 'แม่น้ำแยงซี', fly: '✈ บินจากดอนเมือง', bus: 'รถบัส',
    air: 'สนามบินหยีชาง', yc: 'หยีชาง', dam: 'เขื่อนสามผา', zjj: 'เมืองจางเจียเจี้ย', tianmen: 'เขาเทียนเหมิน', wly: 'อู่หลิงหยวน', furong: 'เมืองโบราณฝูหรง',
    cards: [['วันที่ 1–2', 'หยีชาง', 'ลงหยีชาง → นั่งเรือข้ามเขื่อนสามผา · ศาลชวีหยวน'], ['วันที่ 3', 'ถึงจางเจียเจี้ย', 'รถบัสลงใต้ → ภาพหินทราย → ฝูหรงยามค่ำ'],
      ['วันที่ 4', 'เทียนเหมิน', 'กระเช้า · ระเบียงกระจก · ประตูสวรรค์'], ['วันที่ 5–6', 'อู่หลิงหยวน', 'ทะเลสาบเป่าเฟิง · ขุนเขาอวตาร → บินกลับ']],
    note: 'ตำแหน่งโดยประมาณ · แผนที่ © Natural Earth',
    lh: 'ลิฟต์ยกเรือ <em>ทำงานยังไง</em>', lsub: 'เขื่อนสามผา · เรือลอยอยู่ในอ่างน้ำ แล้วยกขึ้นไปทั้งอ่าง',
    down: 'ฝั่งท้ายน้ำ · น้ำต่ำ', up: 'อ่างเก็บน้ำ · น้ำสูง', rack: 'รางฟันเฟือง', cw: 'ตุ้มถ่วง', tank: 'อ่างน้ำ + เรือ',
    steps: [['เข้าอ่าง', 'เรือแล่นเข้าอ่างน้ำด้านล่าง แล้วปิดประตูหัว-ท้าย'], ['ยกทั้งอ่าง', 'เฟืองไต่ราง ตุ้มถ่วงช่วยรับน้ำหนัก น้ำกับเรือขึ้นไปด้วยกัน'], ['แล่นต่อ', 'ถึงระดับอ่างเก็บน้ำ เปิดประตู เรือแล่นออกไปได้เลย']],
    stats: [['113 ม.', 'สูงราวตึก 30 ชั้น'], ['3,000 ตัน', 'น้ำหนักเรือสูงสุด'], ['~40 นาที', 'ประตูน้ำ 5 ขั้นใช้หลายชั่วโมง']],
    lnote: 'แผนภาพอย่างง่าย ไม่ตรงสัดส่วนจริง',
  },
  en: {
    h: '6 days: <em>where we went</em>', sub: 'Family tour · in and out of Yichang · pin colour = day',
    hubei: 'Hubei', hunan: 'Hunan', yangtze: 'Yangtze River', fly: '✈ from Bangkok', bus: 'Coach',
    air: 'Yichang airport', yc: 'Yichang', dam: 'Three Gorges Dam', zjj: 'Zhangjiajie city', tianmen: 'Tianmen Mountain', wly: 'Wulingyuan', furong: 'Furong old town',
    cards: [['Days 1–2', 'Yichang', 'Land in Yichang → boat over the Three Gorges Dam · Qu Yuan shrine'], ['Day 3', 'To Zhangjiajie', 'Coach south → sandstone art → Furong at night'],
      ['Day 4', 'Tianmen', 'Cable car · glass skywalk · Heaven’s Gate'], ['Days 5–6', 'Wulingyuan', 'Baofeng Lake · Avatar peaks → fly home']],
    note: 'Approximate locations · map © Natural Earth',
    lh: 'How the ship lift <em>works</em>', lsub: 'Three Gorges Dam · the boat floats in a water tank that rises as one piece',
    down: 'Downstream · low water', up: 'Reservoir · high water', rack: 'Toothed rack', cw: 'Counterweights', tank: 'Tank + boat',
    steps: [['Sail in', 'The boat enters the tank at the bottom and the gates close'], ['Lift the tank', 'Gears climb the rack, counterweights take the load, water and boat rise together'], ['Sail on', 'At reservoir level the gate opens and the boat sails out']],
    stats: [['113 m', 'about a 30-storey building'], ['3,000 t', 'max ship weight'], ['~40 min', 'the 5-step locks take hours']],
    lnote: 'Simplified diagram, not to scale',
  },
}

function overview(L) {
  const W = 694, H = 620, M = view(W, H, [109.7, 111.7, 28.7, 31.06])
  const rivers = RIV.map(r => `<path d="${poly(M, r.pts)}" fill="none" stroke="${WATER}" stroke-width="${r.name === 'Chang Jiang' ? 7 : 4}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const prov = PROV.map(r => `<path d="${poly(M, r.pts)}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".55"/>`).join('')
  const m = k => M(P[k])
  const routes = route(m('air'), m('yc'), DAY[0], '', 0.3) + route(m('yc'), m('dam'), DAY[0], '', -0.3)
    + route(m('yc'), m('zjj'), DAY[1], L.bus, 0.12, [0, 0]) + route(m('zjj'), m('furong'), DAY[1], '', -0.3)
    + route(m('zjj'), m('tianmen'), DAY[2], '', 0.6) + route(m('zjj'), m('wly'), DAY[3], '', -0.4) + route(m('wly'), m('air'), DAY[3], '', 0.18)
  const S = [['dam', 1, DAY[0], L.dam, [-20, -12, 'end']], ['yc', 1, DAY[0], L.yc, [-14, 28, 'end']], ['furong', 3, DAY[1], L.furong, [0, 28, 'middle']],
    ['zjj', 3, DAY[1], L.zjj, [20, 6]], ['tianmen', 4, DAY[2], L.tianmen, [22, 14]], ['wly', 5, DAY[3], L.wly, [20, 8]]]
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${prov}${rivers}
${label(M([110.25, 30.55]), L.hubei, [0, 0, 'middle'], 20, '#6b6b6b')}${label(M([111.3, 29.05]), L.hunan, [0, 0, 'middle'], 20, '#6b6b6b')}${label(M([110.55, 30.98]), L.yangtze, [0, 0, 'middle'], 17, '#2b78a8')}
${routes}${S.map(([k, n, c, t, l]) => pin(m(k), n, c) + label(m(k), t, l)).join('')}
${pin(m('air'), '✈', INK)}${label(m('air'), L.air, [16, 22])}${label(m('air'), L.fly, [16, 46], 16, '#4a4a4a')}</svg>`
  return page(`<h3>${L.h}</h3><div class="sub">${L.sub}</div><div class="map">${svg}</div>
<div class="g">${L.cards.map((c, i) => card(i === 0 ? 1 : i === 1 ? 3 : i === 2 ? 4 : 5, DAY[i], c[0], c[1], c[2])).join('')}</div><div class="legend">${L.note}</div>`)
}

function lift(L) {
  const W = 694, H = 430, col = DAY[1], lo = 345, hi = 150 // ระดับน้ำต่ำ/สูง (y)
  const tx = 255, tw = 190 // หอยก
  const boat = (x, y) => `<g transform="translate(${x},${y})"><path d="M-62,-6 L62,-6 L50,14 L-50,14Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><rect x="-38" y="-24" width="70" height="18" rx="3" fill="${DAY[0]}" stroke="${INK}" stroke-width="2.5"/><rect x="-22" y="-38" width="38" height="14" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.5"/></g>`
  const tank = (y, ghost) => `<g opacity="${ghost ? 0.35 : 1}"><rect x="${tx + 18}" y="${y - 30}" width="${tw - 36}" height="56" rx="6" fill="${WATER}" fill-opacity=".55" stroke="${INK}" stroke-width="3" ${ghost ? 'stroke-dasharray="7 6"' : ''}/>${boat(tx + tw / 2, y - 16)}</g>`
  const teeth = x => Array.from({ length: 26 }, (_, i) => `<path d="M${x},${70 + i * 12} l7,6 l-7,6" fill="none" stroke="${INK}" stroke-width="2"/>`).join('')
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#E6F3FA"/>
<rect x="0" y="${lo}" width="${tx}" height="${H - lo}" fill="${WATER}"/><rect x="${tx + tw}" y="${hi}" width="${W - tx - tw}" height="${H - hi}" fill="${WATER}"/>
<path d="M${tx + tw},${hi} L${tx + tw + 30},${H} L${tx + tw},${H}Z" fill="#C9C2B2"/>
<rect x="${tx}" y="60" width="16" height="${H - 60}" fill="#C9C2B2" stroke="${INK}" stroke-width="3"/><rect x="${tx + tw - 16}" y="60" width="16" height="${H - 60}" fill="#C9C2B2" stroke="${INK}" stroke-width="3"/>
${teeth(tx + 16)}${teeth(tx + tw - 23).replace(/l7,6 l-7,6/g, 'l-7,6 l7,6').replace(/M(\d+)/g, (_, x) => 'M' + (+x + 7))}
<rect x="${tx - 8}" y="48" width="${tw + 16}" height="16" rx="4" fill="${INK}"/>
${[tx + 8, tx + tw - 8].map(x => `<path d="M${x},64 V${hi - 60}" stroke="${INK}" stroke-width="2"/><rect x="${x - 14}" y="${hi - 60}" width="28" height="40" rx="4" fill="#8a8a8a" stroke="${INK}" stroke-width="2.5"/>`).join('')}
${tank(lo, true)}${tank(hi, false)}
<path d="M${tx + tw / 2 - 90},${lo - 40} V${hi + 34}" stroke="${col}" stroke-width="5" stroke-linecap="round"/><path d="M${tx + tw / 2 - 101},${hi + 50} l11,-18 l11,18Z" fill="${col}"/>
${label([tx + tw / 2 - 104, (lo + hi) / 2], L.stats[0][0], [0, 0, 'end'], 24, col)}
${label([tx + tw + 12, hi - 72], L.cw, [0, 0], 16)}<path d="M${tx + tw + 8},${hi - 78} L${tx + tw - 4},${hi - 50}" stroke="${INK}" stroke-width="2"/>
${label([tx - 12, 110], L.rack, [0, 0, 'end'], 16)}<path d="M${tx - 8},106 L${tx + 16},120" stroke="${INK}" stroke-width="2"/>
${label([tx + tw / 2, hi + 50], L.tank, [0, 0, 'middle'], 16)}
${label([20, lo + 40], L.down, [0, 0], 18)}${label([W - 20, hi + 40], L.up, [0, 0, 'end'], 18)}
${boat(110, lo - 8)}<path d="M178,${lo - 20} h50" stroke="${INK}" stroke-width="3" marker-end="url(#a)"/>
${boat(W - 110, hi - 8)}<path d="M${tx + tw + 12},${hi - 20} h50" stroke="${INK}" stroke-width="3" marker-end="url(#a)"/>
<defs><marker id="a" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill="${INK}"/></marker></defs></svg>`
  return page(`<h3>${L.lh}</h3><div class="sub">${L.lsub}</div><div class="map" style="background:#E6F3FA">${svg}</div>
<div class="g g3">${L.steps.map((s, i) => card(i + 1, col, s[0], '', s[1])).join('')}</div>
<div class="stat">${L.stats.map(s => `<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div><div class="legend">${L.lnote}</div>`, col)
}

const out = Object.entries(T).flatMap(([k, L]) => [[`map-route-${k}`, overview(L)], [`ship-lift-${k}`, lift(L)]])
const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage({ deviceScaleFactor: 2 })
for (const [name, html] of out) {
  fs.writeFileSync(name + '.html', html); await pg.goto('file://' + process.cwd() + '/' + name + '.html'); await pg.waitForTimeout(250)
  await pg.locator('.wrap').screenshot({ path: name + '.png', omitBackground: true })
}
await b.close(); console.log('ok', out.map(o => o[0]).join(' '))
