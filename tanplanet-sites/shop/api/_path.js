// เส้นทางอ่าน: เล่มนี้อยู่ขั้นไหน อ่านอะไรก่อน ทำอะไรให้เสร็จแล้วค่อยไปต่อ · ต้นฉบับอยู่ shop-books/MAP.md (แก้ที่นั่นแล้วตามมาแก้ที่นี่)
const N = { kaekham: 'แกะคำ', 'clip-covers': 'ออกแบบปกคลิป', 'youtube-channel': 'ปั้นช่อง', 'faceless-clips': 'ไม่ออกหน้า', 'true-story': 'เรื่องจริงเหลือเชื่อ', 'diff-3d': 'ต่างกันยังไง?', cards: 'การ์ดภาพนิ่ง', unbox: 'แกะกล่อง', longform: 'คลิปยาว', 'ai-routine': 'ให้ AI ทำงานซ้ำแทน', 'money-coach': 'รู้ทุกบาท', 'usable-web': 'เว็บที่คนใช้เป็น', 'trip-web': 'เว็บทริปให้ทั้งบ้านใช้' }
// [ชื่อขั้น, [[slug, บท]], ทำอะไรให้เสร็จ]
const S = {
  clip: [
    ['ลองฟรี', [['kaekham'], ['clip-covers']], 'คลิปแรก รู้ว่าชอบทำไหม'],
    ['ตั้งช่อง', [['youtube-channel', 'บท 1–3']], 'แม่แบบช่อง รายการแรก และโลโก้'],
    ['คลิปที่คนดูจนจบ', [['youtube-channel', 'บท 4–5'], ['clip-covers', 'บท 1–3']], 'ประโยคเปิดที่ทดสอบแล้ว บทพอดีเวลา ปกผ่านเช็กลิสต์'],
    ['ผลิตโดยไม่ออกหน้า', [['faceless-clips', 'บท 4–7']], 'เสียงพากย์อ่านถูก คลิปแรก คิว 30 วัน'],
    ['เลือกแบบคลิป', [['true-story'], ['diff-3d'], ['cards']], 'ลงรายการเดียวตามรอบ 10 คลิป'],
    ['อ่านผล แก้ทีละอย่าง', [['youtube-channel', 'บท 6–9']], 'สมุดสถิติ 10 แถว ตัดสินใจทำต่อหรือเปลี่ยน'],
    ['หาเงินจากช่อง', [['unbox'], ['faceless-clips', 'บท 2–3, 8, 11–12']], 'หน้ารวมลิงก์ ลิงก์ติดแท็ก แคมเปญแรก'],
    ['ขยายเป็นคลิปยาว', [['longform']], 'ตอนยาวตอนแรก ผ่านด่านข้อเท็จจริง'],
  ],
  ai: [
    ['เริ่มระบบ', [['ai-routine', 'บท 1–2, 5, 9']], 'token แยกสิทธิ์ บอท Telegram แจ้งเตือนไม่สแปม'],
    ['งานแรกวิ่งเอง', [['ai-routine', 'บท 3–8']], 'งานซ้ำงานแรกวิ่งเองทุกเช้า'],
    ['เรื่องเงิน', [['money-coach']], 'ใช้ท่อเดิมกับเงินเข้าออกทุกบาท'],
  ],
  web: [
    ['หลักที่คนใช้เป็น', [['usable-web', 'บท 1–5']], 'คำถามของคนใช้ 10 ข้อ Flow งานหลัก'],
    ['เว็บจริงชิ้นแรก', [['trip-web']], 'ใช้หลักเดียวกันทำเว็บที่ทั้งบ้านใช้'],
    ['พร้อมปล่อยและจ้าง', [['usable-web', 'บท 6–10']], 'token ของแบรนด์ เช็กก่อนปล่อย บรีฟจ้างได้'],
  ],
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
export function path(slug) {
  const pack = slug === 'studio' || slug === 'clip-pack'
  const key = pack ? 'clip' : Object.keys(S).find((k) => S[k].some(([, b]) => b.some(([s]) => s === slug)))
  if (!key) return ''
  const steps = S[key], here = (b) => !pack && b.some(([s]) => s === slug)
  // หน้าตาเดียวกับ "ตอนนี้คุณติดอะไร" (แทน 29 ธ.ค.: ลำดับสายตาต้องชัด) · หัวการ์ด = ชื่อขั้น · รอง = ได้อะไร · ล่าง = เล่มไหน
  const book = ([s, ch]) => `<a class="path2__b" href="/p/${s}"><img src="/covers/${s}.webp" alt="" width="36" height="48" loading="lazy"><span>${s === slug ? `<b>${esc(N[s])}</b>` : esc(N[s])}${ch ? ` <small>${ch}</small>` : ''}</span></a>`
  return `<section class="stuck path2"><h2>${pack ? 'ซื้อแล้ว เริ่มเล่มไหนก่อน' : 'เล่มนี้อยู่ตรงไหนในเส้นทาง'}</h2><p>อ่านตามลำดับ ทำขั้นหนึ่งให้เสร็จ แล้วค่อยไปขั้นถัดไป</p><ul>${steps.map(([name, books, done], i) => `<li class="stuck__c${here(books) ? ' is-me' : ''}"><p class="path2__n">ขั้น ${i + (key === 'clip' ? 0 : 1)}${here(books) ? ' <span class="stuck__me">เล่มนี้</span>' : ''}</p><p class="stuck__q">${esc(name)}</p><p class="stuck__a">ได้ ${esc(done)}</p><div class="stuck__n">${books.map(book).join('')}</div></li>`).join('')}</ul></section>`
}

// ตอนนี้คุณติดอะไร (แทน 29 ธ.ค.: ห้ามตาราง ทำเป็นภาพ · ตั้งคนอ่านก่อน) · ต้นฉบับ = shop-books/MAP.md "ใครอ่านเล่มไหน"
// [slugs, ติดอะไร (คำของคนซื้อ), อ่านจบได้]
const STUCK = [
  [['kaekham'], 'ยังไม่เคยทำคลิป ไม่รู้ว่าจะชอบไหม', 'ลองทำคลิปแรก ฟรี'],
  [['youtube-channel'], 'คนดูไม่จบ ช่องไม่โต ไม่รู้ว่าทำไม', 'แม่แบบช่อง ประโยคเปิด และอ่านกราฟเป็น'],
  [['faceless-clips'], 'อยากขาย Affiliate แต่ไม่ออกหน้า และทำทุกวันไม่ไหว', 'ระบบที่เครื่องผลิตและโพสต์เองทั้งคืน'],
  [['true-story'], 'อยากเล่าเรื่องจริงให้คนดูจนจบ แต่ไม่มีภาพของตัวเอง', 'สูตรเล่าเรื่องบนฟุตเทจ ตัวหนังสือบินตามเสียง'],
  [['diff-3d'], 'อยากให้เห็นความต่างของ 2 อย่างในภาพเดียว', 'สูตรฉาก 3 มิติวางของเทียบกัน'],
  [['cards'], 'อยากลงทุกวัน แต่ไม่อยากทำวิดีโอ', 'สูตรการ์ด 3:4 และชุดเลื่อนจากรูปฟรีลิขสิทธิ์'],
  [['unbox'], 'อยากรีวิวของแบบเล่าเรื่อง ไม่ขายแรง', 'สูตรรายการแกะกล่อง กระดาษตัด "รู้ได้ไงว่า…"'],
  [['longform'], 'ตอนยาวข้อมูลพลาด ภาพเป็นสไลด์', 'ตอนยาวที่ข้อมูลถูก ภาพไม่เป็นสไลด์'],
  [['clip-covers'], 'คลิปดีแต่ปกไม่มีคนกด', 'ปกและแบนเนอร์ 132 สูตร'],
]
export function pick(slug) {
  const pack = slug === 'studio' || slug === 'clip-pack'
  if (!pack && !STUCK.some(([s]) => s.includes(slug))) return ''
  const card = ([slugs, stuck, get]) => {
    const me = slugs.includes(slug), main = me ? slug : slugs[0]
    const pics = slugs.map((s, i) => `<img src="/covers/${s}.webp" alt="" loading="lazy" style="--i:${i - (slugs.length - 1) / 2}">`).join('')
    const names = slugs.map((s) => s === slug ? `<b>${esc(N[s])}</b>` : `<a href="/p/${s}">${esc(N[s])}</a>`).join(' · ')
    return `<li class="stuck__c${me ? ' is-me' : ''}"><div class="stuck__pics${slugs.length > 1 ? ' is-fan' : ''}">${pics}</div><p class="stuck__q">“${esc(stuck)}”</p><p class="stuck__a">${esc(get)}</p><p class="stuck__n">${names}${me ? ' <span class="stuck__me">เล่มนี้</span>' : ''}</p>${me || slugs.length > 1 ? '' : `<a class="stuck__go" href="/p/${main}" aria-label="ดูเล่ม ${esc(N[main])}"></a>`}</li>`
  }
  return `<section class="stuck"><h2>ตอนนี้คุณติดอะไร</h2><p>แต่ละเล่มตอบเรื่องเดียว เลือกจากสิ่งที่ติดอยู่ แล้วจะรู้เองว่าเล่มไหน</p><ul>${STUCK.map(card).join('')}</ul></section>`
}
