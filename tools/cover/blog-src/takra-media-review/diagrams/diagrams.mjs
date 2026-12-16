// แผนภาพบทความ takra-media-review → PNG 3 รูป × TH/EN · สไตล์เดียวกับ legoland/jb-map.mjs (Google Sans + Plex · หมึก #1d1d1f · การ์ดเงาทึบ · พื้นครีม)
// รัน: cd ไดเรกทอรีนี้ && node diagrams.mjs
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import fs from 'fs'
const FONT = 'file:///Volumes/My%20Passport/Projects/tanplanet/tools/cover/fonts'
const INK = '#1d1d1f', OR = '#E2572B', BL = '#2F5BD3', GR = '#1E8E5A'
const CSS = `@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-Bold.ttf);font-weight:700}
@font-face{font-family:Plex;src:url(${FONT}/IBMPlexSansThai-SemiBold.ttf);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:760px;font-family:"Google Sans",Plex,sans-serif;background:#fff;color:${INK}}
.wrap{position:relative;width:760px;background:#FEF7EA;border-radius:28px;overflow:hidden;padding:30px 30px 34px}
h3{font-weight:700;font-size:34px;line-height:1.2}h3 em{font-style:normal;color:${OR}}
.sub{font-weight:600;font-size:18px;color:#4a4a4a;margin-top:6px}
.g{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;margin-top:22px}
.c{position:relative;background:#fff;border:3px solid ${INK};border-radius:18px;box-shadow:5px 5px 0 ${INK};padding:13px 14px 13px 62px;min-height:86px}
.c i{position:absolute;left:13px;top:14px;width:36px;height:36px;border-radius:50%;color:#fff;border:3px solid ${INK};display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;font-size:18px}
.c b{display:block;font-weight:700;font-size:22px;line-height:1.3}
.c span{display:block;font-weight:600;font-size:17px;line-height:1.45;color:#4a4a4a;margin-top:3px}
.cmd{margin-top:22px;background:${INK};color:#fff;border-radius:18px;padding:16px 20px;font:600 19px/1.4 ui-monospace,Menlo,monospace;box-shadow:5px 5px 0 ${OR}}
.cmd s{text-decoration:none;color:#9aa0a6}.cmd u{text-decoration:none;font-family:"Google Sans",Plex,sans-serif}
.down{text-align:center;font-size:26px;font-weight:700;line-height:1;margin:10px 0 -8px;color:${INK}}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.chip{border:2.5px solid ${INK};border-radius:99px;padding:4px 12px;font-weight:700;font-size:16px;background:#fff}
.out{background:#FFE9DF}
.legend{margin-top:16px;font-weight:600;font-size:16px;color:#4a4a4a}`
const page = (inner) => `<html><head><style>${CSS}</style></head><body><div class="wrap">${inner}</div></body></html>`
const card = (n, col, name, what, cls = '') => `<div class="c ${cls}"><i style="background:${col}">${n}</i><b>${name}</b>${what}</div>`

const T = {
  th: {
    p: ['สั่ง<em>บรรทัดเดียว</em> ได้ของทั้งชุด', 'สิ่งที่ promote-feature ทำต่อเองจนจบ', 'ฟีเจอร์จัดฉาก ทำ reels แนว social',
      [['อ่านโค้ดและ commit', 'เข้าใจว่าฟีเจอร์ทำอะไร เหมาะกับใคร'], ['ถามเราครั้งเดียว', 'โหมด · แนวภาพ · ขนาด · ซีน AI · คำปิดท้าย'], ['อัดหน้าจอแอปจริง', 'เคอร์เซอร์คลิก ซูมจุดสำคัญ ป้ายภาษาไทย'], ['พากย์ไทย + ซับ + เพลง', 'เสียงตามโหมด อ่าน TAKRA ว่า "ตะกร้า"'], ['ตรวจงานเอง แล้วอัปโหลด', 'ฟอนต์ไทย · safe zone · ภาพกระตุก']],
      'ได้กลับมา', ['brief แคมเปญ', 'คลิป 9:16', 'คลิป 16:9', 'รูปทุกขนาด', 'แคปชัน FB/IG · X · LINE'], 'ที่มา: คู่มือ takra-media · ตัวอย่างคำสั่งจากหน้าคู่มือ'],
    s: ['<em>ขนาด</em>ที่สกิลรู้เอง', 'ทำดีไซน์เดียว เรนเดอร์ครบทุกช่องทาง · กรอบวาดตามสัดส่วนจริง', 'Story · Reels · TikTok', 'ห้ามข้อความสำคัญ<br>บน 250px', 'ห้ามข้อความสำคัญ<br>ล่าง 350px', 'พื้นที่ปลอดภัย', 'ชื่อบัญชีของแอปบัง', 'ปุ่มและแคปชันของแอปบัง', 'แบนเนอร์เว็บ', 'ที่มา: ตารางขนาดใน social-image ของ takra-media'],
    b: ['<em>Second Brain</em> ช่วย CS ตอบลูกค้า', 'บอทตอบสิ่งที่รู้ · คำถามยากส่งต่อคน', 'ลูกค้าถามในแชต', 'บอท Second Brain', 'รู้ความคืบหน้าโปรเจกต์ · ฟีเจอร์ · ราคา · คลิปสอนจากคลังกลาง', 'วิเคราะห์จากที่รู้ได้', 'ตอบเลย', 'ส่งคลิปสอนแนบไปได้ทันที', 'ยากจริง / ไม่ตรงที่เข้าใจ', 'ส่งต่อ CS', 'CS มอนิเตอร์อยู่แล้ว ตอบได้ไว', ['ตอบไวขึ้น', 'ลูกค้าไม่หลุดมือ', 'คนยังคุมทุกอย่าง'], 'ผลลัพธ์'],
  },
  en: {
    p: ['<em>One line</em>, the whole kit', 'What promote-feature does on its own, start to finish', 'scene feature, make social-style reels',
      [['Reads the code and commits', 'What the feature does, who it’s for'], ['Asks you once', 'Mode · style · size · AI scenes · closing line'], ['Records the real app', 'Clicking cursor, zoom on key spots, Thai labels'], ['Thai voiceover + captions + music', 'Voice per mode, reads TAKRA as “ตะกร้า”'], ['Checks its work, then uploads', 'Thai fonts · safe zones · stutter']],
      'You get back', ['campaign brief', '9:16 clip', '16:9 clip', 'images in every size', 'captions FB/IG · X · LINE'], 'Source: the takra-media guide · example command from the guide page'],
    s: ['The <em>sizes</em> it already knows', 'One design, rendered for every channel · frames drawn to scale', 'Story · Reels · TikTok', 'No key text<br>in top 250px', 'No key text<br>in bottom 350px', 'Safe area', 'Covered by the account name', 'Covered by app buttons & caption', 'Web hero', 'Source: the size table in takra-media’s social-image skill'],
    b: ['A <em>Second Brain</em> helps CS answer', 'The bot answers what it knows · hard questions go to people', 'A customer asks in chat', 'Second Brain bot', 'Knows project progress · features · prices · tutorial clips from the shared library', 'Can work it out', 'Answers right away', 'Can attach a tutorial clip on the spot', 'Truly hard / unclear', 'Hands off to CS', 'CS are already watching, so replies are fast', ['Faster answers', 'No customer slips away', 'People stay in control'], 'The result'],
  },
}

function pipeline(L) {
  const [h, sub, cmd, steps, outT, chips, src] = T[L].p
  const cols = [OR, BL, GR, OR, BL]
  return page(`<h3>${h}</h3><div class="sub">${sub}</div>
<div class="cmd"><s>&gt;</s> /takra-media:promote-feature <u>${cmd}</u></div><div class="down">↓</div>
<div class="g">${steps.map((s, i) => card(i + 1, cols[i], s[0], `<span>${s[1]}</span>`)).join('')}
${card('✓', GR, outT, `<div class="chips">${chips.map(c => `<span class="chip">${c}</span>`).join('')}</div>`, 'out')}</div>
<div class="legend">${src}</div>`)
}

function sizes(L) {
  const [h, sub, story, top, bot, safe, topWhy, botWhy, hero, src] = T[L].s
  const k = 0.26, PH = 1920 * k, PW = 1080 * k
  const phone = `<svg width="${PW + 150}" height="${PH + 8}" viewBox="-4 -4 ${PW + 150} ${PH + 8}" style="display:block">
<defs><pattern id="h" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#FFD9CB"/><line x1="0" y1="0" x2="0" y2="10" stroke="${OR}" stroke-width="3"/></pattern></defs>
<rect x="0" y="0" width="${PW}" height="${PH}" rx="22" fill="#fff" stroke="${INK}" stroke-width="3"/>
<path d="M3,${250 * k} V22 Q3,3 22,3 H${PW - 22} Q${PW - 3},3 ${PW - 3},22 V${250 * k} Z" fill="url(#h)"/>
<path d="M3,${PH - 350 * k} V${PH - 22} Q3,${PH - 3} 22,${PH - 3} H${PW - 22} Q${PW - 3},${PH - 3} ${PW - 3},${PH - 22} V${PH - 350 * k} Z" fill="url(#h)"/>
<line x1="0" y1="${250 * k}" x2="${PW}" y2="${250 * k}" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 6"/>
<line x1="0" y1="${PH - 350 * k}" x2="${PW}" y2="${PH - 350 * k}" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 6"/>
<text x="${PW / 2}" y="${PH / 2 - 8}" text-anchor="middle" font-size="22" font-weight="700" fill="${GR}">${safe}</text>
<text x="${PW / 2}" y="${PH / 2 + 20}" text-anchor="middle" font-size="16" font-weight="600" fill="#4a4a4a">1080×1920</text>
<g font-size="15" font-weight="700" fill="${INK}"><foreignObject x="${PW + 12}" y="${250 * k / 2 - 26}" width="140" height="110"><div style="font:700 15px/1.3 'Google Sans',Plex,sans-serif">${top}<div style="font-weight:600;color:#4a4a4a">${topWhy}</div></div></foreignObject>
<foreignObject x="${PW + 12}" y="${PH - 350 * k / 2 - 30}" width="140" height="120"><div style="font:700 15px/1.3 'Google Sans',Plex,sans-serif">${bot}<div style="font-weight:600;color:#4a4a4a">${botWhy}</div></div></foreignObject></g></svg>`
  const S = [['Facebook feed', 1200, 630], ['Instagram', 1080, 1080], ['IG portrait', 1080, 1350], ['X', 1600, 900], ['LINE OA', 1040, 1040], ['YouTube thumb', 1280, 720], ['LinkedIn', 1200, 627], [hero, 1920, 600]]
  const boxes = S.map(([n, w, hh]) => { const r = Math.min(112 / w, 84 / hh); return `<div style="display:flex;flex-direction:column;justify-content:flex-end;gap:6px;height:136px;min-width:0"><div style="width:${w * r}px;height:${hh * r}px;background:#fff;border:3px solid ${INK};border-radius:8px;box-shadow:3px 3px 0 ${INK}"></div><div style="font-weight:700;font-size:14px;line-height:1.2">${n}<br><span style="font-weight:600;color:#4a4a4a">${w}×${hh}</span></div></div>` }).join('')
  return page(`<h3>${h}</h3><div class="sub">${sub}</div>
<div style="display:flex;gap:18px;margin-top:22px;align-items:flex-start">
<div><div style="font-weight:700;font-size:17px;margin-bottom:8px">${story}</div>${phone}</div>
<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 12px;flex:1;min-width:0;margin-top:20px">${boxes}</div></div>
<div class="legend">${src}</div>`)
}

function brain(L) {
  const [h, sub, ask, bot, knows, yesQ, yes, yesWhat, noQ, no, noWhat, wins, res] = T[L].b
  const box = (t, s, bg, col) => `<div class="c" style="padding:14px 16px;min-height:0;background:${bg}"><b style="color:${col || INK}">${t}</b>${s ? `<span>${s}</span>` : ''}</div>`
  const tag = (t, col) => `<div style="text-align:center;margin:10px 0 8px"><span class="chip" style="background:${col};color:#fff;border-color:${INK}">${t}</span></div>`
  return page(`<h3>${h}</h3><div class="sub">${sub}</div>
<div style="margin-top:22px;display:flex;justify-content:center"><div style="display:flex;align-items:center;gap:10px;background:#fff;border:3px solid ${INK};border-radius:22px 22px 22px 6px;padding:10px 18px;font-weight:700;font-size:20px;box-shadow:4px 4px 0 ${INK}">💬 ${ask}</div></div>
<div class="down">↓</div>
<div style="margin-top:14px">${box('🧠 ' + bot, knows, '#E8F1FC')}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:6px">
<div>${tag(yesQ, GR)}${box(yes, yesWhat, '#E3F4EA', GR)}</div>
<div>${tag(noQ, OR)}${box(no, noWhat, '#FFE9DF', OR)}</div></div>
<div class="down" style="margin-top:12px">↓</div>
<div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;align-items:center"><b style="font-size:18px">${res}:</b>${wins.map(w => `<span class="chip" style="font-size:17px">${w}</span>`).join('')}</div>`)
}

const b = await chromium.launch({ channel: 'chrome' }); const pg = await b.newPage({ deviceScaleFactor: 2 })
for (const L of ['th', 'en']) for (const [name, fn] of [['pipeline', pipeline], ['sizes', sizes], ['second-brain', brain]]) {
  const f = `${name}${L === 'en' ? '-en' : ''}`
  fs.writeFileSync(f + '.html', fn(L)); await pg.goto('file://' + process.cwd() + '/' + f + '.html'); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(250)
  await pg.locator('.wrap').screenshot({ path: f + '.png', omitBackground: true })
}
await b.close(); console.log('ok')
