// ร้านค้า: ชั้นสินค้าหน้าแรก · ตะกร้า (localStorage) · จ่ายเงิน · หน้าคำสั่งซื้อ — ข้อมูลและราคาจริงอยู่ที่หลังบ้านเสมอ
// ไอคอนทั้งร้านมาจาก Lucide (lucide.dev · ISC) ห้ามวาดเอง · เพิ่มตัวใหม่ = ก๊อปเส้นจาก lucide-static
const LU = { pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>', play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>', check: '<path d="M20 6 9 17l-5-5"/>', up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', chat: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>', link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', share: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>' }
const lu = (n, size = 20, w = 2) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LU[n]}</svg>`
;(() => {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  const API = (local ? '' : 'https://tanplanet-cms.vercel.app') + '/api/shop'
  const $ = (s, r = document) => r.querySelector(s)
  // รูปที่ยังมาไม่ถึง = กล่องเทามีแสงวิ่ง · โหลดเสร็จหรือพังก็เอาออก
  const wait = (i) => { if (i.complete && i.naturalWidth) return; i.classList.add('sk'); for (const t of ['load', 'error']) i.addEventListener(t, () => i.classList.remove('sk'), { once: true }) }
  document.querySelectorAll('main img:not(.pk__cover img)').forEach(wait) // ปกในฉากเปิดถูกก๊อปต่อโดย home.js ไม่ใส่
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); if (tag === 'img') wait(n); n.append(...kids.filter((k) => k != null && k !== '' && k !== false)); return n }
  const skel = (n, cls = 'sk-row') => Array.from({ length: n }, () => el('div', { className: cls, ariaHidden: 'true' }, el('i', { className: 'sk' }), el('div', {}, el('i', { className: 'sk' }), el('i', { className: 'sk' }))))
  const loading = (text = 'กำลังโหลด') => el('p', { className: 'sr', role: 'status' }, text)
  const baht = (n) => (n ? '฿' + n.toLocaleString('en-US') : 'ฟรี')
  const fit = (p) => (p.kind === 'ebook' ? '' : 'fit') // ไม่ใช่หนังสือ = รูปสัดส่วนไหนก็ได้ เห็นทั้งรูป
  const KEY = 'tp-cart'
  // แถบขออนุญาตเก็บสถิติ: ยังไม่กดยอม = ไม่โหลดตัวนับ · เปลี่ยนใจได้จากท้ายหน้า
  const STAT = 'tp-stat', stat = { get: () => { try { return localStorage.getItem(STAT) } catch { return null } }, set: (v) => { try { localStorage.setItem(STAT, v) } catch { /* จำไม่ได้ = ถามใหม่รอบหน้า */ } } }
  const count = () => document.head.append(el('script', { src: '/_vercel/insights/script.js', defer: true }))
  const ask = () => {
    if ($('.ask')) return $('.ask button').focus()
    const was = stat.get(), pick = (v) => { stat.set(v); bar.remove(); dispatchEvent(new Event('resize')); if (v === was) return; if (v === 'yes') count(); else if (was) location.reload() } // ถอนคำยินยอม = โหลดใหม่ให้ตัวนับหยุด
    const bar = el('section', { className: 'ask', ariaLabel: 'การเก็บสถิติ' }, el('p', {}, 'ขอเก็บสถิติการเข้าชมได้ไหม ', el('a', { href: 'https://myfolio.tanplanet.work/privacy' }, 'เก็บอะไรบ้าง')), el('div', {}, el('button', { type: 'button', className: 'btn btn--line', onclick: () => pick('no') }, 'ไม่ให้'), el('button', { type: 'button', className: 'btn', onclick: () => pick('yes') }, 'ได้')))
    document.body.append(bar); dispatchEvent(new Event('resize')); return bar
  }
  if (stat.get() === 'yes') count(); else if (!stat.get()) ask()
  $('[data-stat]')?.addEventListener('click', () => { ask()?.querySelector('button').focus() })
  const read = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [] } catch { return [] } }
  const badge = () => { const b = $('.bag span'), n = read().length; if (b) { b.textContent = n; b.hidden = !n; b.parentNode.setAttribute('aria-label', n ? `ตะกร้า ${n} รายการ` : 'ตะกร้า') } }
  const write = (a) => { try { localStorage.setItem(KEY, JSON.stringify([...new Set(a)])) } catch { /* โหมดส่วนตัวบางตัว */ } badge() }
  const call = async (path, body) => {
    const r = await fetch(API + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).catch(() => null)
    const j = await r?.json().catch(() => null)
    if (!r?.ok) throw Object.assign(new Error(r?.status === 422 ? 'ตรวจอีเมลอีกครั้ง' : /[ก-๙]/.test(j?.error) ? j.error : 'เชื่อมต่อร้านไม่ได้ ลองใหม่อีกครั้ง'), { status: r?.status })
    return j
  }
  badge()

  // ตะกร้า → ของที่จ่ายจริง: ตัดของที่ปิดขายและเล่มที่อยู่ในชุดรวมแล้ว · offer = ชุดรวมที่มีเล่มในตะกร้าอยู่
  const sort = (all) => {
    const want = read(), sale = all.filter((p) => p.status === 'SALE' && want.includes(p.slug)), dup = new Set(sale.flatMap((p) => p.parts || [])), mine = sale.filter((p) => !dup.has(p.slug)), gone = want.length - sale.length
    write(mine.map((p) => p.slug))
    const set = all.find((s) => s.kind === 'bundle' && s.status === 'SALE' && !want.includes(s.slug) && mine.some((p) => s.parts.includes(p.slug)))
    return { mine, note: [gone > 0 && `เอาสินค้าที่ปิดขายแล้วออก ${gone} รายการ`, sale.length > mine.length && 'เอาเล่มที่อยู่ในชุดแล้วออกให้ ไม่ต้องจ่ายซ้ำ'].filter(Boolean).join(' '),
      offer: (redraw) => set ? el('div', { className: 'swap' }, el('p', {}, el('b', {}, `${set.title} ${baht(set.price)}`), el('span', {}, `ได้ครบ ${set.parts.length} เล่ม รวมเล่มที่เลือกไว้`)), el('button', { type: 'button', className: 'btn btn--line', onclick: () => { write([...read(), set.slug]); redraw() } }, 'เปลี่ยนเป็นชุดนี้')) : '' }
  }

  // ข้อความเด้งบอกผล (ช่องเดียวทั้งหน้า โปรแกรมอ่านจออ่านให้) · act = ลิงก์หรือปุ่มทำต่อ
  const box0 = el('div', { className: 'toast off' }); box0.setAttribute('role', 'status'); document.body.append(box0)
  let tt
  const toast = (text, act) => { clearTimeout(tt); box0.replaceChildren(el('span', {}, text), act ?? ''); box0.classList.remove('off'); const hide = () => { tt = setTimeout(() => (box0.matches(':hover,:focus-within') ? hide() : box0.classList.add('off')), 6000) }; hide() }
  const busy = (b, on, text) => { b.disabled = on; b.setAttribute('aria-busy', on); b.textContent = text }
  // ตรวจช่องก่อนส่ง: บอกใต้ช่องที่ผิดเป็นภาษาไทย แล้วพาไปช่องแรก
  const valid = (form) => {
    const bad = [...form.elements].filter((i) => i.name && !i.validity.valid)
    for (const i of form.querySelectorAll('[aria-invalid]')) clear(i)
    for (const i of bad) {
      const m = el('span', { className: 'err', id: `e-${i.name}` }, i.type === 'checkbox' ? 'ติ๊กยอมรับเงื่อนไขก่อนไปต่อ' : i.value ? 'รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com' : 'กรอกอีเมลก่อน')
      i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', m.id); i.closest('label').after(m)
      i.addEventListener('input', () => clear(i), { once: true })
    }
    bad[0]?.focus()
    return !bad.length
  }
  const clear = (i) => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); document.getElementById(`e-${i.name}`)?.remove() }
  const mail = (text, subject) => el('a', { className: 'link', href: `mailto:natpakan.design@gmail.com?subject=${encodeURIComponent(subject)}` }, text)

  // แผงตะกร้า: จอกว้างเลื่อนจากขวา · มือถือขึ้นจากล่าง · <dialog> ดูแลโฟกัสกับ Esc ให้ · อีเมลและจ่ายเงินอยู่หน้า /cart ที่เดียว
  const side = el('dialog', { className: 'side-cart' }); side.setAttribute('aria-labelledby', 'sc-h'); document.body.append(side)
  side.addEventListener('click', (e) => { if (e.target === side) side.close() }) // กดพื้นมืด = ปิด
  const shut = (cls, text) => el('button', { type: 'button', className: cls, onclick: () => side.close() }, text)
  const books = (list) => list.map((i) => el('li', {}, el('a', { href: `/p/${i.slug}` }, el('img', { src: i.cover, className: fit(i), alt: '', width: 120, height: 160, loading: 'lazy' }), i.title)))
  const paint = async () => {
    const x = shut('sc__x', ''); x.setAttribute('aria-label', 'ปิดตะกร้า')
    const body = el('div', { className: 'sc__body' }), foot = el('div', { className: 'sc__foot' }), h = el('h2', { id: 'sc-h', tabIndex: -1 }, 'ตะกร้า')
    side.replaceChildren(el('div', { className: 'sc__head' }, h, x), body, foot)
    // ตะกร้าว่าง: บอกว่าทำอะไรต่อได้ + หนังสือให้เลือก + น้องแกะโผล่เหนือปุ่ม
    const empty = async () => {
      const pick = el('ul', { className: 'lk__more' }, ...[1, 2, 3].map(() => el('li', { className: 'ph sk' })))
      body.className = 'sc__body sc__none'
      body.replaceChildren(el('p', { className: 'sc__big' }, 'ยังไม่มีอะไรในตะกร้า'), el('p', { className: 'muted' }, 'หยิบเรื่องที่ติดอยู่ใส่ไว้ก่อนได้ จ่ายแล้วไฟล์ส่งเข้าอีเมล'), pick, el('img', { className: 'sc__baa', src: '/mail/sheep.png', alt: '', width: 220, height: 130 }))
      foot.replaceChildren(el('a', { className: 'btn', href: '/#shelf', onclick: () => side.close() }, 'ดูสินค้าทั้งหมด'))
      const { items } = await call('/products').catch(() => ({ items: [] }))
      pick.replaceChildren(...books(items.filter((i) => i.kind !== 'bundle')))
    }
    if (!read().length) return empty()
    body.replaceChildren(loading(), ...skel(Math.min(read().length, 3)))
    let items
    try { ({ items } = await call('/products')) } catch (e) { body.replaceChildren(el('p', {}, e.message)); foot.replaceChildren(el('button', { type: 'button', className: 'btn', onclick: paint }, 'ลองอีกครั้ง')); return }
    const { mine, note, offer } = sort(items)
    if (!mine.length) empty()
    else {
      body.replaceChildren(el('ul', { className: 'lines' }, ...mine.map((p) => {
        const rm = el('button', { type: 'button', onclick: async () => { write(read().filter((s) => s !== p.slug)); await paint(); $('#sc-h').focus() } }, 'เอาออก'); rm.setAttribute('aria-label', `เอา ${p.title} ออก`)
        return el('li', {}, el('img', { src: p.cover, className: fit(p), alt: '', width: 72, height: 96 }), el('div', {}, el('a', { href: `/p/${p.slug}` }, p.title), rm), el('strong', {}, baht(p.price), p.fullPrice ? el('s', {}, baht(p.fullPrice)) : null))
      })), offer(async () => { await paint(); $('#sc-h').focus() }))
      const total = mine.reduce((s, p) => s + p.price, 0)
      foot.replaceChildren(el('p', { className: 'sum' }, el('span', {}, 'รวม'), el('span', {}, baht(total))), el('a', { className: 'btn', href: '/cart' }, total ? 'ไปชำระเงิน' : 'ไปรับไฟล์'), shut('btn btn--line', 'เลือกดูต่อ'))
    }
    if (note) body.prepend(el('p', { className: 'msg' }, note))
  }
  const openCart = () => { paint(); if (!side.open) side.showModal(); $('#sc-h').focus() }
  // เอาออกในแผง → ปุ่มในหน้าสินค้ากลับเป็น "ใส่ตะกร้า"
  side.addEventListener('close', () => { for (const b of document.querySelectorAll('[data-in]:is(button)')) if (!read().includes(b.dataset.in)) { b.textContent = 'ใส่ตะกร้า'; b.dataset.add = b.dataset.in; delete b.dataset.in } })
  $('.bag')?.addEventListener('click', (e) => { if ($('#cart') || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); $('nav:popover-open')?.hidePopover(); openCart() })

  // ปุ่มในหน้าสินค้า
  const inCart = (b) => { b.textContent = 'ดูตะกร้า'; b.dataset.in = b.dataset.add; delete b.dataset.add }
  for (const b of document.querySelectorAll('[data-add]')) if (read().includes(b.dataset.add)) inCart(b)
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-buy],[data-add],button[data-in]'); if (!b) return
    if (b.dataset.in) return openCart()
    write([...read(), b.dataset.buy || b.dataset.add])
    if (b.dataset.buy) location.href = '/cart'
    else { inCart(b); openCart() }
  })

  // ฝากอีเมลรอเปิดขาย: แผงเดียวกับตะกร้า → ส่งอีเมลยืนยัน → ปุ่มในหน้าเปลี่ยนเป็นติ๊กถูก (จำในเครื่องว่าฝากเล่มไหนไว้)
  const TICK = lu('check', 22, 2.5)
  const waits = (set) => { try { if (set) localStorage.setItem('tp-wait', JSON.stringify(set)); return JSON.parse(localStorage.getItem('tp-wait')) || {} } catch { return {} } }
  const waited = (b) => { const on = !!waits()[b.dataset.wait]; b.classList.toggle('btn--ok', on); on ? b.innerHTML = `${TICK}<span>จะส่งอีเมลบอกคุณ</span>` : b.textContent = 'บอกฉันเมื่อเปิดขาย' }
  const waitBtns = () => document.querySelectorAll('[data-wait]').forEach(waited)
  waitBtns(); addEventListener('pageshow', waitBtns)
  const panel = (title, body, ...foot) => { const x = shut('sc__x', ''); x.setAttribute('aria-label', 'ปิด'); side.replaceChildren(el('div', { className: 'sc__head' }, el('h2', { id: 'sc-h', tabIndex: -1 }, title), x), el('div', { className: 'sc__body' }, ...body), el('div', { className: 'sc__foot' }, ...foot)); if (!side.open) side.showModal(); $('#sc-h').focus() }
  const done = (title, text) => [el('div', { className: 'sc__ok', innerHTML: TICK }), el('p', { className: 'sc__big' }, title), el('p', { className: 'muted' }, text)]
  const waitDone = (slug, mailed) => { const again = el('button', { type: 'button', className: 'btn btn--line', onclick: () => { const w = waits(); delete w[slug]; waits(w); waitBtns(); waitFor(slug) } }, 'ใช้อีเมลอื่น')
    panel('บอกฉันเมื่อเปิดขาย', done('รับเรื่องไว้แล้ว', mailed ? `ส่งอีเมลยืนยันไปที่ ${waits()[slug]} แล้ว ไม่เจอให้ดูในโฟลเดอร์สแปม` : `เปิดขายเมื่อไหร่ จะส่งอีเมลไปบอกที่ ${waits()[slug]}`), el('a', { className: 'btn', href: '/#shelf', onclick: () => side.close() }, 'ดูเล่มอื่น'), again) }
  // ติ๊กเอง ไม่ติ๊กไว้ให้ก่อน
  const news = () => el('label', { className: 'chk' }, el('input', { type: 'checkbox', name: 'promo' }), el('span', {}, 'รับข่าวเล่มใหม่และส่วนลดทางอีเมลด้วย เลิกรับได้ทุกเมื่อ'))
  const waitFor = (slug) => {
    if (waits()[slug]) return waitDone(slug)
    const mailBox = el('input', { type: 'email', name: 'email', required: true, maxLength: 200, autocomplete: 'email', inputMode: 'email', placeholder: 'name@example.com' }), er = el('p', { className: 'err' }), go = el('button', { type: 'submit', className: 'btn' }, 'ฝากอีเมลไว้'); er.setAttribute('role', 'alert'); go.setAttribute('form', 'wf')
    const f = el('form', { className: 'f', id: 'wf', noValidate: true, onsubmit: async (e) => { e.preventDefault(); er.textContent = ''; if (!valid(f)) return
      const email = mailBox.value.trim(); busy(go, true, 'กำลังส่ง…')
      try { const { mailed } = await call('/wait', { email, slug, promo: f.promo.checked }); waits({ ...waits(), [slug]: email }); waitBtns(); waitDone(slug, mailed) } catch (x) { er.textContent = x.message; busy(go, false, 'ฝากอีเมลไว้') } } }, el('label', {}, 'อีเมล', mailBox), er, news())
    const book = el('div', { className: 'lk' })
    panel('บอกฉันเมื่อเปิดขาย', [book, el('p', {}, 'เปิดขายเมื่อไหร่ เราส่งอีเมลบอกครั้งเดียว เลิกรับได้ทุกเมื่อ'), f, el('p', { className: 'muted sc__fine' }, 'ใช้อีเมลเท่าที่คุณเลือกไว้ ', el('a', { href: '/terms' }, 'อ่านวิธีเก็บข้อมูล'))], go, shut('btn btn--line', 'ไว้ทีหลัง'))
    mailBox.focus()
    call('/products').then(({ items }) => { const p = items.find((i) => i.slug === slug); if (p) book.append(el('img', { src: p.cover, className: fit(p), alt: '', width: 120, height: 160 }), el('div', {}, el('b', {}, p.title), el('p', { className: 'muted' }, p.desc), el('strong', {}, baht(p.price)))) }).catch(() => {})
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-wait]'); if (b) waitFor(b.dataset.wait) })
  // ลิงก์ "เลิกรับ" ในอีเมล: ต้องกดยืนยันเอง เพราะแอปเมลเปิดลิงก์ล่วงหน้า
  const stop = new URLSearchParams(location.search).get('stop')
  if (stop) {
    const slug = location.pathname.split('/').pop(), er = el('p', { className: 'err' }); er.setAttribute('role', 'alert'); history.replaceState(null, '', location.pathname)
    const go = el('button', { type: 'button', className: 'btn', onclick: async () => { busy(go, true, 'กำลังเลิก…')
      try { await call(`/wait/${encodeURIComponent(stop)}/stop`, {}); const w = waits(); delete w[slug]; waits(w); waitBtns(); panel('เลิกรับอีเมล', done('เลิกแล้ว', 'ลบอีเมลของคุณออกจากรายชื่อเรียบร้อย'), shut('btn', 'ปิด')) } catch (x) { er.textContent = x.message; busy(go, false, 'เลิกรับอีเมล') } } }, 'เลิกรับอีเมล')
    panel('เลิกรับอีเมล', [el('p', {}, 'เล่มนี้เปิดขายเมื่อไหร่ เราจะไม่ส่งอีเมลบอก และลบอีเมลของคุณทิ้ง'), er], go, shut('btn btn--line', 'รับต่อ'))
  }

  const unsub = new URLSearchParams(location.search).get('unsub')
  if (unsub) {
    const er = el('p', { className: 'err' }); er.setAttribute('role', 'alert'); history.replaceState(null, '', location.pathname)
    const go = el('button', { type: 'button', className: 'btn', onclick: async () => { busy(go, true, 'กำลังเลิก…')
      try { await call(`/news/${encodeURIComponent(unsub)}/stop`, {}); panel('เลิกรับข่าว', done('เลิกแล้ว', 'ลบอีเมลของคุณออกจากรายชื่อเรียบร้อย ลิงก์ของที่ซื้อยังใช้ได้ตามปกติ'), shut('btn', 'ปิด')) } catch (x) { er.textContent = x.message; busy(go, false, 'เลิกรับข่าว') } } }, 'เลิกรับข่าว')
    panel('เลิกรับข่าว', [el('p', {}, 'เราจะไม่ส่งข่าวและส่วนลดอีก และลบอีเมลของคุณออกจากรายชื่อ'), er], go, shut('btn btn--line', 'รับต่อ'))
  }

  // ทดลองอ่านแล้วกลับมาหน้าสินค้า = ถามครั้งเดียวว่าถูกใจไหม (read.js ฝากชื่อเล่มไว้ตอนเลื่อนเลยหน้าแรก) · ปุ่มย้อนกลับของเบราว์เซอร์ก็ใช้ได้
  const liked = async () => {
    const slug = location.pathname.match(/^\/p\/([a-z0-9-]+)$/)?.[1]
    try { if (!slug || sessionStorage.getItem('tp-liked') !== slug) return; sessionStorage.removeItem('tp-liked') } catch { return }
    if (read().includes(slug)) return
    const { items } = await call('/products').catch(() => ({ items: [] })), p = items.find((x) => x.slug === slug && x.status === 'SALE')
    if (!p || side.open) return
    const x = shut('sc__x', ''); x.setAttribute('aria-label', 'ปิด')
    const buy = el('button', { type: 'button', className: 'btn' }, p.price ? 'ซื้อเลย' : 'รับฟรีทางอีเมล'), add = el('button', { type: 'button', className: 'btn btn--line' }, 'ใส่ตะกร้า'); buy.dataset.buy = add.dataset.add = slug
    const more = items.filter((i) => i.slug !== slug && i.kind !== 'bundle').sort((m, n) => (n.topic === p.topic) - (m.topic === p.topic)).slice(0, 4)
    side.replaceChildren(el('div', { className: 'sc__head' }, el('h2', { id: 'sc-h', tabIndex: -1 }, 'ถูกใจเล่มนี้ไหม'), x),
      el('div', { className: 'sc__body' }, el('p', {}, 'ซื้อแล้วอ่านต่อได้เลย หรือใส่ตะกร้าไว้ก่อนก็ได้'),
        el('div', { className: 'lk' }, el('img', { src: p.cover, className: fit(p), alt: '', width: 120, height: 160 }), el('div', {}, el('b', {}, p.title), el('strong', {}, baht(p.price), p.fullPrice ? el('s', {}, baht(p.fullPrice)) : null))),
        more.length ? el('h3', {}, 'เล่มอื่นที่น่าจะชอบ') : '', el('ul', { className: 'lk__more' }, ...books(more))),
      el('div', { className: 'sc__foot' }, buy, add))
    side.showModal(); $('#sc-h').focus()
  }
  addEventListener('pageshow', liked)

  const mc = $('.mcp'); if (mc) new IntersectionObserver(([e]) => mc.classList.toggle('go', e.isIntersecting), { threshold: .3 }).observe(mc) // แถบ MCP ขยับเมื่อเห็นบนจอ
  // คลิปในหน้าสินค้า: เล่นเมื่อเห็นบนจอ · คนที่ตั้งลดการเคลื่อนไหวต้องกดเล่นเอง
  for (const v of document.querySelectorAll('[data-clip]')) {
    const b = v.nextElementSibling; let off = matchMedia('(prefers-reduced-motion:reduce)').matches
    const mark = () => { b.innerHTML = lu(v.paused ? 'play' : 'pause'); b.setAttribute('aria-label', v.paused ? 'เล่นคลิป' : 'หยุดคลิป') }
    v.onplay = v.onpause = mark; mark(); b.onclick = () => { off = !v.paused; off ? v.pause() : v.play() }
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!off) v.play().catch(() => {}) }, { threshold: .25 }).observe(v)
  }

  // ตัวอย่างอ่านของเล่มที่ยังไม่เปิดขาย: ปุ่มซื้อท้ายเล่ม → ทักเพจ (ไม่พาไปตะกร้าว่าง)
  const buys = $('.rdp') ? [...document.querySelectorAll('[data-buy]')] : []
  if (buys.length) call('/products').then(({ items }) => { for (const b of buys) { const p = items.find((x) => x.slug === b.dataset.buy); if (p && p.status !== 'SALE') { const w = el('button', { type: 'button', className: b.className }, 'บอกฉันเมื่อเปิดขาย'); w.dataset.wait = p.slug; b.replaceWith(w); waited(w) } } }).catch(() => {})

  // กลับขึ้นบนสุด: ขึ้นเมื่อเลื่อนลงเกิน 1 จอครึ่ง · มีปุ่มทักเพจอยู่ด้วยจะซ้อนเหนือกัน
  const up = el('button', { className: 'top', type: 'button', ariaLabel: 'กลับขึ้นบนสุด', title: 'กลับขึ้นบนสุด', hidden: true, onclick: () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) })
  up.innerHTML = lu('up', 22)
  const play = $('#shelf') && $('.st')?.closest('section'), playing = () => { const r = play?.getBoundingClientRect(); return !!r && r.top < innerHeight / 2 && r.bottom > innerHeight / 2 } // ฉากสาธิตหน้าแรกเต็มจอ ปุ่มลอยหลบ
  const far = () => { up.hidden = scrollY < innerHeight * 1.5 || playing() }
  addEventListener('scroll', far, { passive: true }); far()

  // ปุ่มแชตลอยมุมล่างขวาทุกหน้า (ยกเว้นตัวอ่าน) · หลบเฉพาะฉากสาธิตหน้าแรก และตอนจะบังปุ่มซื้อ/ปุ่มจ่าย
  if ($('footer') && !$('.rdp')) {
    const chat = el('button', { type: 'button', className: 'chat', ariaLabel: 'เปิดแชต', title: 'ถามร้าน' })
    chat.innerHTML = lu('chat', 28)
    const under = (b) => { const r = b.getBoundingClientRect(); return r.height && r.right > innerWidth - 80 && r.bottom > innerHeight - 80 && r.top < innerHeight - 8 }
    const see = () => { chat.hidden = playing() || [...document.querySelectorAll('.pd .acts .btn, .pay .btn')].some(under) }
    // หน้าต่างแชตในหน้า (popover ของเบราว์เซอร์: Esc/กดนอกกรอบ = ปิด) · คำถามที่ถามบ่อยตอบทันที · พิมพ์เองส่งถึงร้านจริง (Telegram → หลังบ้าน › แชต) คำตอบขึ้นตรงนี้
    const slug = location.pathname.match(/^\/p\/([a-z0-9-]+)$/)?.[1], name = slug && $('h1')?.textContent.trim(), log = el('div', { className: 'cw__log' }); log.setAttribute('role', 'log')
    // เลื่อนเฉพาะในหน้าต่างแชต หน้าร้านข้างหลังไม่ขยับ · อ่านข้อความเก่าอยู่ = ไม่ดึงลงมา ยกเว้นเพิ่งส่งเอง
    let stay = true
    const down = () => { log.scrollTop = log.scrollHeight }, put = (n, mine) => { log.append(n); if (stay || mine) down(); return n }
    log.addEventListener('scroll', () => { stay = log.scrollHeight - log.scrollTop - log.clientHeight < 60 }, { passive: true })
    new ResizeObserver(() => { if (stay) down() }).observe(log)
    const line = (who, ...kids) => put(el('p', { className: who }, ...kids), who.startsWith('me'))
    // จุดกำลังพิมพ์ก่อนตอบ: ถามรัว ๆ ก็ตอบเรียงตามที่ถาม
    let queue = Promise.resolve()
    const reply = (...kids) => { queue = queue.then(() => new Promise((ok) => { const n = el('p', { className: 'us cw__dots', ariaLabel: 'กำลังพิมพ์' }, el('i'), el('i'), el('i')); put(n); setTimeout(() => { n.remove(); line('us', ...kids); ok() }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 700) })) }
    // คำทักทาย ข้อความระหว่างรอ และคำถามให้กด ตั้งจากหลังบ้าน › แชต · โหลดครั้งเดียวตอนใช้ครั้งแรก โหลดไม่ได้ = ทักสั้น ๆ พิมพ์ถึงร้านได้ตามปกติ
    const asks = el('div', { className: 'cw__q' }), away = el('span')
    asks.addEventListener('wheel', (e) => { if (!e.deltaX && asks.scrollWidth > asks.clientWidth) { e.preventDefault(); asks.scrollLeft += e.deltaY } }, { passive: false }) // เมาส์ล้อธรรมดาก็เลื่อนแถวคำถามได้
    // เลือกพิมพ์เองแล้ว = ซ่อนคำถามให้กด: แตะช่องพิมพ์ในมือถือ หรือเริ่มพิมพ์ในคอม · กดส่งแล้วไม่กลับมาอีก (โผล่กลับมา = ดันปุ่ม "กดส่งใหม่" หนีนิ้ว)
    let sent = false
    const tidy = () => { asks.hidden = sent || asked || !!box.value.trim() || (document.activeElement === box && matchMedia('(pointer:coarse)').matches) }
    let setup
    const ready = () => (setup ??= call('/chat-setup').catch(() => ({ hello: 'สวัสดีครับ ถามได้เลย', quick: [] })).then((s) => {
      log.prepend(el('p', { className: 'us' }, name && s.helloBook ? s.helloBook.replaceAll('{สินค้า}', name) : s.hello)); away.textContent = s.away ?? ''
      const btn = ({ q, a }) => el('button', { type: 'button', onclick: (e) => { line('me', q); reply(a); e.currentTarget.remove() } }, q), soon = s.quick.filter((x) => x.soon)
      const fill = (list) => { asks.replaceChildren(...list.map(btn)); if (stay) down() }
      // เปิดขายแล้ว = ไม่ถามเรื่องวันเปิดขาย
      if (soon.length) call('/products').then(({ items }) => items.some((p) => p.status === 'SALE' && (!slug || p.slug === slug)), () => false).then((on) => fill(on ? s.quick.filter((x) => !x.soon) : s.quick)); else fill(s.quick)
      return s }))
    // คุยกับร้าน: กุญแจแชตเก็บในเครื่องนี้ กลับมาใหม่คุยต่อได้ · ถามหาคำตอบทุก 5 วิเฉพาะตอนเปิดหน้าต่างอยู่ เกิน 5 นาทีเหลือทุก 30 วิ
    const CK = 'tp-chat', key = (v) => { try { if (v) localStorage.setItem(CK, v); else if (v === null) localStorage.removeItem(CK); return localStorage.getItem(CK) } catch { return v } }
    const seen = (v) => { try { if (v) localStorage.setItem('tp-chat-seen', v); return +localStorage.getItem('tp-chat-seen') || 0 } catch { return 0 } }
    const mailed = location.hash.match(/^#chat=([\w.-]+)$/)?.[1] // มาจากปุ่ม "ตอบร้าน" ในอีเมล: เก็บกุญแจแล้วลบออกจากแถบที่อยู่
    if (mailed) { key(mailed); history.replaceState(null, '', location.pathname + location.search) }
    let token = mailed ?? key(), got = 0, since = 0, timer, asked = false
    const show = (d) => { token = d.token; key(token); for (const m of d.messages) if (m.id > got) { got = m.id; line(m.mine ? 'me' : 'us', m.text); if (!m.mine) { since = Date.now(); if (win.matches(':popover-open')) seen(m.id); else if (m.id > seen()) chat.classList.add('is-new') } } if (d.messages.length && !asked) { asked = true; tidy(); ready().then((s) => { if (s.got && d.messages.every((m) => m.mine)) line('us', s.got); if (d.verified) put(el('p', { className: 'cw__note' }, 'ถ้าคุณปิดหน้านี้ไปก่อน จะส่งคำตอบไปที่อีเมลที่ใช้ซื้อ')); else if (!(d.known ?? d.hasEmail) && !skipped()) mailAsk() }) } }
    const poll = async () => { clearTimeout(timer); if (!token) return
      try { show(await call('/chat/' + token)) } catch (x) { if (x.status === 404) { token = key(null) ?? ''; got = 0; return } }
      if (win.matches(':popover-open') && !document.hidden) timer = setTimeout(poll, Date.now() - since < 3e5 ? 5000 : 30000) }
    // ถามชื่อกับอีเมลหลังส่งข้อความแรกแล้วเท่านั้น ข้ามได้ · ทักตอนเปิดลิงก์ของที่ซื้อ = ร้านรู้อีเมลอยู่แล้ว ไม่ถาม
    const mailAsk = () => { const n = el('input', { name: 'name', maxLength: 60, autocomplete: 'name', placeholder: 'ให้เรียกว่าอะไร', ariaLabel: 'ชื่อ' }), i = el('input', { type: 'email', name: 'email', maxLength: 200, autocomplete: 'email', placeholder: 'อีเมลรับคำตอบ', ariaLabel: 'อีเมลรับคำตอบ' }), b = el('button', { className: 'btn btn--line' }, 'ฝากไว้'), er = el('span', { className: 'err' }); er.setAttribute('role', 'alert')
      const f = el('form', { className: 'cw__mail', noValidate: true, onsubmit: async (e) => { e.preventDefault(); const name = n.value.trim(), email = i.value.trim(); er.textContent = !name && !email ? 'ใส่ชื่อหรืออีเมลก่อน' : i.validity.valid ? '' : 'ตรวจอีเมลอีกครั้ง'; if (er.textContent) return (name ? i : n).focus(); busy(b, true, '…'); try { await call(`/chat/${token}/email`, { name, email }); f.replaceWith(el('p', { className: 'cw__note' }, email ? `ถ้าคุณปิดหน้านี้ไปก่อน จะส่งคำตอบไปที่ ${email}` : `ขอบคุณครับ คุณ${name} กลับมาหน้านี้เมื่อไหร่ก็เห็นคำตอบ`)); if (stay) down() } catch (x) { er.textContent = x.message; busy(b, false, 'ฝากไว้') } } }, el('p', {}, 'ให้เรียกว่าอะไร ตอบกลับทางไหนดี'), n, i, el('div', {}, b, el('button', { type: 'button', className: 'cw__skip', onclick: () => { try { sessionStorage.setItem('tp-chat-skip', 1) } catch { /* จำไม่ได้ก็แค่ถามใหม่รอบหน้า */ } f.remove() } }, 'ข้าม')), er)
      put(f) }
    const skipped = () => { try { return !!sessionStorage.getItem('tp-chat-skip') } catch { return false } }
    // ช่องลับดักบอท: คนมองไม่เห็นและ Tab ไม่ถึง
    const trap = el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', className: 'cw__trap' }); trap.setAttribute('aria-hidden', 'true')
    const mine = () => { const q = new URLSearchParams(location.search); try { return { order: q.get('k'), lib: localStorage.getItem('tp-me') } } catch { return { order: q.get('k') } } }
    let opened = 0
    const box = el('textarea', { name: 'm', rows: 1, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); form.requestSubmit() } }, autocomplete: 'off', maxLength: 1000, placeholder: 'พิมพ์ถึงร้าน', ariaLabel: 'ข้อความถึงร้าน' }), sendB = el('button', { className: 'btn', onmousedown: (e) => e.preventDefault() }, 'ส่ง') // กดส่งแล้วแป้นพิมพ์มือถือไม่หุบ
    const form = el('form', { onsubmit: async (e) => { e.preventDefault(); const text = box.value.trim(); if (!text || sendB.disabled) return box.focus()
      box.value = ''; sent = true; tidy(); const n = line('me is-wait', text); busy(sendB, true, 'ส่ง'); since = Date.now()
      try { const d = await call('/chat', { text, slug, token, website: trap.value, ms: Date.now() - opened, ...mine() }); n.remove(); show(d); poll() } catch (x) { n.classList.add('is-bad'); n.append(x.status === 403 ? el('small', {}, ` ${x.message}`) : el('button', { type: 'button', onclick: () => { n.remove(); box.value = text; form.requestSubmit() } }, `${x.message} กดส่งใหม่`)) }
      busy(sendB, false, 'ส่ง'); box.focus() } }, trap, box, sendB)
    for (const t of ['focus', 'blur', 'input']) box.addEventListener(t, tidy)
    const shut = el('button', { type: 'button', className: 'cw__x', ariaLabel: 'ปิดแชต', onclick: () => win.hidePopover() })
    const win = el('section', { className: 'cw', popover: 'auto', id: 'cw', ariaLabel: 'แชตกับร้าน' }, el('header', { className: 'cw__h' }, el('img', { src: '/mail/baa.webp', alt: '', width: 40, height: 40 }), el('p', {}, el('b', {}, 'แกะเรื่องเล่า'), away), shut), log, asks, form)
    document.body.append(win); chat.popoverTargetElement = win
    // แป้นพิมพ์มือถือเด้ง: หน้าต่างหดมาอยู่เหนือแป้นพิมพ์ ไม่ถูกบังหรือดันหลุดจอ
    const vv = window.visualViewport, fitKb = () => { // นับเฉพาะตอนพิมพ์อยู่ในแชต: ดึงหน้าลงจนเด้ง (iOS) ค่าก็ขยับเหมือนมีแป้นพิมพ์ หน้าต่างเคยลอยขึ้นกลางจอ
      const typing = win.contains(document.activeElement) && document.activeElement.matches('input, textarea')
      win.style.setProperty('--kb', typing ? `${Math.max(0, innerHeight - vv.height - Math.max(0, vv.offsetTop))}px` : '0px'); win.style.setProperty('--vh', typing ? `${vv.height}px` : '100dvh') }
    if (vv) { fitKb(); vv.addEventListener('resize', fitKb); vv.addEventListener('scroll', fitKb) }
    // มือถือ: เปิดแชตอยู่ หน้าร้านข้างหลังต้องนิ่ง · iOS ไม่สน overflow:hidden ตอนแป้นพิมพ์เปิด จึงกันที่นิ้วด้วย ปล่อยเฉพาะส่วนที่ยังเลื่อนไปทางนั้นได้จริง
    const phone = matchMedia('(max-width:720px)'); let y0 = 0, x0 = 0, pageY = 0
    document.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX }, { passive: true })
    document.addEventListener('touchmove', (e) => { if (!phone.matches || e.touches.length > 1 || !e.cancelable || !win.matches(':popover-open')) return
      const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0, t = e.target.closest?.('.cw__log, .cw__q, .cw textarea')
      const can = t && (t === asks ? Math.abs(dx) > Math.abs(dy) : dy > 0 ? t.scrollTop > 0 : t.scrollTop + t.clientHeight < t.scrollHeight - 1)
      if (!can) e.preventDefault() }, { passive: false })
    win.addEventListener('beforetoggle', (e) => { if (e.newState === 'open') pageY = scrollY })
    win.addEventListener('toggle', (e) => { if (e.newState !== 'open') { if (phone.matches && Math.abs(scrollY - pageY) > 1) scrollTo({ top: pageY, behavior: 'instant' }); return } opened ||= Date.now(); ready(); chat.classList.remove('is-new'); if (got) seen(got); since = Date.now(); poll(); if (matchMedia('(min-width:721px)').matches) box.focus() })
    document.addEventListener('visibilitychange', () => { if (!document.hidden && win.matches(':popover-open')) poll() })
    if (token && !mailed) call('/chat/' + token).then(show).catch((x) => { if (x.status === 404) token = key(null) ?? '' }) // กลับมาอีกครั้ง: มีคำตอบค้าง = จุดแดงที่ปุ่ม
    document.body.append(chat); if (mailed) win.showPopover(); see(); addEventListener('scroll', see, { passive: true }); addEventListener('resize', see)
  }
  document.body.append(up)

  // หน้าสินค้าหลายรูป: กดรูปย่อ = เลื่อนไปรูปนั้น · ปัดเอง = รูปย่อตาม
  const shots = $('.shots')
  if (shots) {
    const th = [...document.querySelectorAll('.thumbs button')]
    th.forEach((b, i) => { b.onclick = () => shots.scrollTo({ left: i * shots.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) })
    shots.addEventListener('scroll', () => { const n = Math.round(shots.scrollLeft / shots.clientWidth); th.forEach((b, i) => (i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))) }, { passive: true })
  }

  const card = (p) => {
    const price = el('span', { className: 'price' }, baht(p.price), p.fullPrice ? ' ' : '', p.fullPrice ? el('s', {}, baht(p.fullPrice)) : null) // การ์ดโชว์ราคาเสมอ "เร็ว ๆ นี้" อยู่ในหน้าสินค้า
    return el('li', {}, el('a', { className: 'book', href: `/p/${p.slug}` }, el('img', { src: p.cover, className: fit(p), alt: '', width: 375, height: 500, loading: 'lazy' }), p.title, p.desc && el('span', { className: 'gain' }, p.desc), price))
  }
  // หน้าว่าง (ตะกร้าว่าง · ไม่พบหน้า): สินค้า 4 ชิ้นให้ไปต่อ ของที่ซื้อได้ขึ้นก่อน · กล่องเทาจองที่ไว้ หน้าไม่กระโดดตอนโหลดเสร็จ
  const picks = () => {
    const ul = el('ul', { className: 'books' }, ...[1, 2, 3, 4].map(() => el('li', { className: 'ph sk' }))), h = el('h2', {}, 'สินค้าในร้าน'), sec = el('section', { className: 'sec' }, h, ul)
    call('/products').then(({ items }) => {
      if (!items.length) return sec.remove()
      const sale = items.filter((p) => p.status === 'SALE')
      if (!sale.length) h.textContent = 'กำลังจะออกเร็ว ๆ นี้'
      ul.replaceChildren(...[...sale, ...items.filter((p) => p.status !== 'SALE')].slice(0, 4).map(card))
    }).catch(() => sec.remove())
    return sec
  }
  $('[data-picks]')?.replaceWith(picks())

  // หน้าแรก: รายชื่อเล่มในแต่ละเรื่อง → การ์ดสินค้าจากหลังบ้าน (ดึงไม่ได้ = การ์ดที่ฝังใน index.html อยู่ครบ)
  if ($('#shelf')) call('/products').then(({ items: all }) => {
    const items = all.filter((p) => p.kind !== 'bundle')
    // ชุดรวม: แถบใต้ชั้นหนังสือ
    $('#set').replaceChildren(...all.filter((p) => p.kind === 'bundle').map((s) => {
      const inn = all.filter((p) => s.parts.includes(p.slug)), out = inn.filter((p) => p.status === 'SALE').length, sale = s.status === 'SALE'
      const mid = (inn.length - 1) / 2, act = el('div', {}, sale ? el('p', { className: 'pd__price' }, baht(s.price), s.fullPrice ? el('s', {}, baht(s.fullPrice)) : null) : '', el('p', { className: 'acts' }, sale ? el('button', { type: 'button', className: 'btn' }, 'ซื้อทั้งชุด') : '', el('a', { className: sale ? 'btn btn--line' : 'btn', href: `/p/${s.slug}` }, sale ? 'ดูรายละเอียด' : 'ดูว่าได้อะไรบ้าง')))
      return el('article', { className: 'set' }, el('div', {}, el('h2', {}, s.title), el('p', { className: 'pd__lead' }, s.desc),
        sale && out < inn.length && el('p', { className: 'note' }, `อ่านได้ทันที ${out} เล่ม อีก ${inn.length - out} เล่มได้เองเมื่อออก ไม่ต้องจ่ายเพิ่ม`)), act,
        el('div', { className: 'fan' }, ...inn.map((p, i) => { const a = el('a', { href: `/p/${p.slug}` }, el('img', { src: p.cover, alt: '', width: 375, height: 500, loading: 'lazy' }), el('span', {}, p.title)); a.style.cssText = `--i:${i - mid};--y:${(i - mid) ** 2}`; a.setAttribute('aria-label', p.title); return a })))
    }))
    for (const b of document.querySelectorAll('#set button')) b.dataset.buy = b.closest('.set').querySelector('.acts a').pathname.slice(3)
    // สินค้าที่ไม่เข้า 3 เรื่องหลัก → เพิ่มแถว "เรื่องอื่น" ท้ายชั้นเมื่อมีของ
    if (items.some((p) => p.topic === 'other')) { const a = $('#web').cloneNode(true); a.id = 'other'; $('h3', a).textContent = 'เรื่องอื่น'; $('.svc span', a).textContent = 'มีเรื่องอื่นที่อยากให้ช่วย เล่ามาได้'; $('.more', a).remove(); $('.cols').append(a) }
    for (const art of document.querySelectorAll('#shelf article')) {
      const mine = items.filter((p) => p.topic === art.id), svc = $('.svc', art), n = mine.length
      svc.style.cssText = `--s:${4 - n % 4};--m:${2 - n % 2}`
      svc.classList.toggle('wide', n % 4 < 3); svc.classList.toggle('row', n % 2 === 0)
      $('.books', art).replaceChildren(...mine.map(card), svc)
    }
  }).catch(() => $('#set').replaceChildren())

  // ตะกร้า + จ่ายเงิน
  const cart = $('#cart')
  if (cart) (async function draw() {
    const h1 = $('main h1'), empty = () => { h1.textContent = 'ตะกร้ายังว่าง'; cart.replaceChildren(el('p', { className: 'pd__lead' }, 'เลือกเรื่องที่ติดอยู่ก่อน จ่ายแล้วไฟล์ส่งเข้าอีเมลทันที'), el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'ดูสินค้าทั้งหมด'), el('a', { className: 'btn btn--line', href: '/order' }, 'เคยซื้อแล้ว ขอลิงก์ใหม่')), picks()) }
    if (!read().length) return empty()
    h1.textContent = 'ตะกร้า'
    let data
    cart.replaceChildren(loading(), ...skel(Math.min(read().length, 3)))
    try { data = await call('/products') } catch (e) { return cart.replaceChildren(el('p', { className: 'pd__lead' }, e.message), el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: draw }, 'ลองอีกครั้ง'))) }
    const { mine: items, note: said, offer } = sort(data.items), note = said && el('p', { className: 'msg' }, said)
    if (!items.length) { empty(); if (note) cart.prepend(note); return }
    const total = items.reduce((s, p) => s + p.price, 0)
    const err = el('p', { className: 'err' }); err.setAttribute('role', 'alert')
    const go = el('button', { className: 'btn' }, total ? `ชำระเงิน ${baht(total)}` : 'รับลิงก์ทางอีเมล'), label = go.textContent
    const terms = el('a', { className: 'link', href: '/terms', target: '_blank' }, 'เงื่อนไขการซื้อ')
    const form = el('form', { className: 'pay f', noValidate: true }, el('p', { className: 'sum' }, el('span', {}, 'รวม'), el('span', {}, baht(total))),
      el('label', {}, 'อีเมลที่รับไฟล์', el('input', { type: 'email', name: 'email', required: true, autocomplete: 'email', maxLength: 200 })),
      el('label', { className: 'chk' }, el('input', { type: 'checkbox', name: 'terms', required: true }), el('span', {}, 'อ่านและยอมรับ', terms)), news(), go, err,
      el('p', { className: 'note' }, total ? 'ชำระผ่าน Stripe ใส่โค้ดส่วนลดได้ในหน้าถัดไป' : 'ส่งลิงก์ดาวน์โหลดไปที่อีเมลนี้'))
    form.onsubmit = async (e) => {
      e.preventDefault(); err.textContent = ''; if (go.disabled || !valid(form)) return
      busy(go, true, total ? 'กำลังพาไปหน้าชำระเงิน' : 'กำลังส่งลิงก์')
      try {
        const email = form.email.value.trim(), r = await call('/checkout', { slugs: items.map((p) => p.slug), email, terms: data.terms, promo: form.promo.checked })
        if (r.url) { location.href = r.url; return } // ตะกร้าล้างตอนกลับมาหน้าคำสั่งซื้อ — กดย้อนกลับแล้วของยังอยู่
        write([]); $('main h1').textContent = 'ส่งลิงก์ให้แล้ว'; cart.replaceChildren(el('p', { className: 'pd__lead' }, `เปิดอีเมล ${email} แล้วกดดาวน์โหลดได้เลย ถ้าไม่เห็นในกล่องหลัก ให้ดูแท็บโปรโมชันหรือจดหมายขยะ ผู้ส่งชื่อ “แกะเรื่องเล่า”`), el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'กลับไปหน้าร้าน'), el('a', { className: 'btn btn--line', href: '/order' }, 'ขอลิงก์อีกครั้ง')), picks()); cart.focus()
      } catch (x) { err.textContent = x.message; busy(go, false, label) }
    }
    // กลับจากหน้า Stripe ด้วยปุ่มย้อน (bfcache) → ปุ่มต้องกดได้อีก
    addEventListener('pageshow', () => busy(go, false, label))
    const back = new URLSearchParams(location.search).has('cancelled') && el('p', { className: 'msg' }, 'ยังไม่ได้ชำระเงิน สินค้ายังอยู่ในตะกร้า กดชำระเงินใหม่ได้เลย')
    cart.replaceChildren(back || '', note || '', el('div', { className: 'co' }, el('div', {}, el('ul', { className: 'lines' }, ...items.map((p) => {
      const rm = el('button', { type: 'button', onclick: () => { const was = read(); write(was.filter((s) => s !== p.slug)); draw(); cart.focus(); toast(`เอา “${p.title}” ออกแล้ว`, el('button', { type: 'button', onclick: () => { write(was); draw(); box0.classList.add('off') } }, 'เลิกทำ')) } }, 'เอาออก'); rm.setAttribute('aria-label', `เอา ${p.title} ออก`)
      return el('li', {}, el('img', { src: p.cover, className: fit(p), alt: '', width: 72, height: 96 }), el('div', {}, el('a', { href: `/p/${p.slug}` }, p.title), rm), el('strong', {}, baht(p.price)))
    })), offer(() => { draw(); cart.focus() })), form))
  })()

  // คำสั่งซื้อ: /order?k=<ลิงก์จากอีเมลหรือหลังจ่าย> · ไม่มี k = ของที่ซื้อ หรือฟอร์มขอลิงก์เข้าดู
  const rs = $('#resend') // จับไว้ก่อนหน้าถูกเปลี่ยนเนื้อหา ไม่งั้นฟอร์มที่คืนกลับมากดไม่ทำงาน
  const box = $('#order'), k = new URLSearchParams(location.search).get('k')
  const kind = (f) => (f.match(/\.([a-z0-9]{2,5})$/i) || [, 'ไฟล์'])[1].toUpperCase()
  // การ์ดต่อเล่ม: ปกบนพื้นม่วงอ่อน (ชุดเดียวกับอีเมล) + ไฟล์ทุกไฟล์ของเล่มนั้น · token = ลิงก์คำสั่งซื้อของเล่มนั้น
  const owned = (i, token) => el('li', { className: 'dl' }, el('div', { className: 'dl__cover' }, i.cover && el('img', { src: i.cover, className: i.kind === 'ebook' ? '' : 'any', alt: '', width: 210, height: 280 })),
    el('div', { className: 'dl__body' }, el('h2', {}, i.title), i.no && el('p', { className: 'muted' }, `ซื้อเมื่อ ${new Date(i.paidAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })} · ${i.no}`), i.soon && el('p', { className: 'muted' }, 'ยังไม่ออก ออกเมื่อไรจะขึ้นที่นี่เอง'), el('ul', {}, ...i.files.map((f, x) => {
      const go = el('a', { className: 'btn', href: `${API}/orders/${encodeURIComponent(token)}/files/${i.slug}/${x}`, rel: 'nofollow', onclick: () => { go.textContent = 'กำลังเริ่มดาวน์โหลด'; setTimeout(() => { go.textContent = 'ดาวน์โหลดอีกครั้ง' }, 5000) } }, 'ดาวน์โหลด'); go.setAttribute('aria-label', `ดาวน์โหลด ${f}`)
      return el('li', {}, el('b', {}, kind(f)), el('span', {}, f), go)
    }))))
  const say = (h, p, ...more) => box.replaceChildren(el('h1', {}, h), el('p', { className: 'pd__lead' }, p), ...more.filter(Boolean))

  // ของที่ซื้อ: /order?m=<ลิงก์จากอีเมล> · จำไว้ในเครื่องจนหมดอายุหรือกดออก แล้วเอาลิงก์ออกจากแถบที่อยู่
  const ME = 'tp-me', keep = (v) => { try { v ? localStorage.setItem(ME, v) : localStorage.removeItem(ME) } catch { /* โหมดส่วนตัวบางตัว */ } }
  let me = new URLSearchParams(location.search).get('m')
  if (box && me) { keep(me); history.replaceState(null, '', '/order') }
  else if (box && !k) try { me = localStorage.getItem(ME) } catch { /* เปิดฟอร์มตามปกติ */ }
  if (box && me && !k) {
    const form = [...box.children], back = (h) => { keep(''); box.classList.remove('done'); box.replaceChildren(...form); if (h) $('h1', box).textContent = h }
    const open = async () => {
      say('ของที่ซื้อ', 'กำลังเปิดรายการ', ...skel(3))
      let o
      try { o = await call('/library/' + encodeURIComponent(me)) } catch (e) {
        if (e.status === 404) return back('ลิงก์หมดอายุแล้ว ขอใหม่ได้เลย')
        return say('เปิดรายการไม่ได้', e.message, el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: open }, 'ลองอีกครั้ง')))
      }
      box.classList.add('done')
      const out = el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn btn--line', onclick: () => back() }, 'ออกจากเครื่องนี้'))
      if (!o.items.length) return say('ยังไม่มีของที่ซื้อ', `ไม่พบรายการของ ${o.email}`, el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'ดูสินค้าทั้งหมด')), out)
      say('ของที่ซื้อ', `${o.items.length} รายการของ ${o.email}`, el('ul', { className: 'dls' }, ...o.items.map((i) => owned(i, i.k))), out)
    }
    open()
  }
  if (box && k) {
    const form = [...box.children]
    say('กำลังตรวจคำสั่งซื้อ', 'รอสักครู่', ...skel(2))
    let n = 0
    // ชื่อในใบเสร็จ: ไม่กรอก = ใช้อีเมล · แก้ได้เรื่อย ๆ
    const nameForm = (o) => {
      const b = o.buyer || {}, er = el('p', { className: 'err' }), go = el('button', { className: 'btn' }, 'บันทึก'), field = (label, node) => el('label', {}, label, node)
      er.setAttribute('role', 'alert')
      const name = el('input', { name: 'name', type: 'text', value: b.name || '', maxLength: 150, autocomplete: 'name' }), address = el('textarea', { name: 'address', rows: 2, value: b.address || '', maxLength: 400, autocomplete: 'street-address' }), tax = el('input', { name: 'tax', type: 'text', inputMode: 'numeric', value: b.taxId || '', maxLength: 20 })
      const f = el('form', { className: 'f f--name', noValidate: true, onsubmit: async (e) => {
        e.preventDefault(); er.textContent = ''; const id = tax.value.replace(/[\s-]/g, '')
        if (!name.value.trim()) { er.textContent = 'ใส่ชื่อก่อน'; return name.focus() }
        if (id && !/^\d{13}$/.test(id)) { er.textContent = 'เลขผู้เสียภาษีมี 13 หลัก'; return tax.focus() }
        busy(go, true, 'กำลังบันทึก')
        try { await call(`/orders/${encodeURIComponent(k)}/buyer`, { name: name.value, address: address.value, taxId: id }); busy(go, false, 'บันทึกแล้ว'); setTimeout(() => { go.textContent = 'บันทึก' }, 2500) } catch (x) { er.textContent = x.message; busy(go, false, 'บันทึก') }
      } }, field('ชื่อหรือบริษัท', name), field('ที่อยู่ (ไม่ใส่ก็ได้)', address), field('เลขผู้เสียภาษี (ไม่ใส่ก็ได้)', tax), er, go)
      return el('details', { className: 'nm' }, el('summary', {}, o.buyer ? 'แก้ชื่อในใบเสร็จ' : 'ใส่ชื่อในใบเสร็จ'), f)
    }
    // ดาวน์โหลดไม่ได้ → หลังบ้านพากลับมาหน้านี้พร้อม err (ไม่ทิ้งลูกค้าไว้กับหน้าข้อความดิบ)
    const why = { limit: 'ดาวน์โหลดครบจำนวนครั้งแล้ว', file: 'ไฟล์นี้ดาวน์โหลดไม่ได้ชั่วคราว ลองอีกครั้งในอีกสักครู่' }[new URLSearchParams(location.search).get('err')]
    const poll = async () => {
      let o
      try { o = await call('/orders/' + encodeURIComponent(k)) } catch (e) {
        if (e.status === 404) { box.replaceChildren(...form); $('h1', box).textContent = 'ลิงก์นี้ใช้ไม่ได้'; return }
        return say('โหลดคำสั่งซื้อไม่ได้', e.message, el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: poll }, 'ลองอีกครั้ง')))
      }
      if (o.status === 'PAID') {
        write(read().filter((s) => !o.items.some((i) => i.slug === s)))
        const cards = o.items.map((i) => owned(i, k))
        box.classList.add('done')
        return say('ไฟล์ของคุณพร้อมแล้ว', o.emailed ? `ส่งลิงก์นี้ไปที่ ${o.email} ด้วย เปิดมาดาวน์โหลดซ้ำได้` : `กำลังส่งลิงก์ไปที่ ${o.email} ระหว่างนี้ดาวน์โหลดจากหน้านี้ได้เลย`,
          why && el('p', { className: 'msg', style: 'margin:24px 0 0' }, why + ' ', mail('ติดต่อร้าน', `ดาวน์โหลดไม่ได้ ${o.no}`)), el('ul', { className: 'dls' }, ...cards), el('dl', { className: 'facts' }, el('div', {}, el('dt', {}, 'คำสั่งซื้อ'), el('dd', {}, o.no)), o.discount && el('div', {}, el('dt', {}, 'ส่วนลด'), el('dd', {}, o.discount)), el('div', {}, el('dt', {}, 'ยอดชำระ'), el('dd', {}, o.total)), o.receipt && el('div', {}, el('dt', {}, 'ใบเสร็จ'), el('dd', {}, el('a', { className: 'link', href: o.receipt, target: '_blank', rel: 'noopener' }, 'เปิดใบเสร็จ'))), el('div', {}, el('dt', {}, 'เปิดไฟล์ไม่ได้หรือไฟล์ไม่ตรง'), el('dd', {}, mail('แจ้งร้าน', `ปัญหาไฟล์ ${o.no}`)))), o.receipt && nameForm(o))
      }
      if (o.status === 'REFUNDED') return say('คำสั่งซื้อนี้คืนเงินแล้ว', `${o.no} ดาวน์โหลดไม่ได้แล้ว เงินเข้าช้าหรือเร็วขึ้นกับธนาคาร`, el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'กลับไปหน้าร้าน'), mail('สอบถามเรื่องเงินคืน', `เงินคืน ${o.no}`)))
      if (o.status === 'PENDING' && n++ < 20) { if (n === 1) say('กำลังรอยืนยันการชำระเงิน', 'หน้านี้จะเปลี่ยนเองเมื่อเงินเข้า ปิดหน้านี้ก็ได้ ลิงก์จะส่งไปทางอีเมลด้วย'); return setTimeout(poll, 3000) }
      say('ยังไม่ได้รับชำระเงิน', `ถ้าจ่ายแล้ว ลิงก์จะส่งไปที่ ${o.email} เมื่อเงินเข้า ถ้ายังไม่ได้จ่าย กลับไปที่ตะกร้าได้`, el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: () => { n = 0; poll() } }, 'ตรวจอีกครั้ง'), el('a', { className: 'btn btn--line', href: '/cart' }, 'กลับไปตะกร้า')))
    }
    poll()
  }
  if (rs) { rs.noValidate = true; rs.onsubmit = async (e) => {
    e.preventDefault(); const b = $('button', rs), er = $('[role=alert]', rs), label = b.textContent, email = rs.email.value.trim()
    er.textContent = ''; if (b.disabled || !valid(rs)) return
    busy(b, true, 'กำลังส่ง')
    try {
      await call('/resend', { email })
      const ok = el('div', {}, el('p', { className: 'msg ok' }, `ถ้า ${email} เคยซื้อกับร้าน ลิงก์เข้าดูจะไปถึงในไม่กี่นาที`), el('button', { type: 'button', className: 'btn btn--line', onclick: () => { ok.replaceWith(rs); rs.email.focus() } }, 'ลองอีเมลอื่น'))
      ok.tabIndex = -1; ok.style.outline = '0'; rs.replaceWith(ok); ok.focus()
    } catch (x) { er.textContent = x.message }
    busy(b, false, label)
  } }
})()

// แชร์: ไอคอนชุดเดียวกับบล็อก + คัดลอกลิงก์ + แผ่นแชร์ของเครื่อง (Messenger, IG, แอปอื่น) ถ้าเบราว์เซอร์มี
document.querySelectorAll('[data-share]').forEach((box) => {
  const url = document.querySelector('link[rel=canonical]').href, title = document.title.replace(' · tanplanet Shop', ''), svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${d}</svg>`
  const to = [['LINE', 'https://social-plugins.line.me/lineit/share?url=', '<rect x="1.5" y="3" width="21" height="18" rx="5.5" fill="currentColor"/><text x="12" y="15.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="7.2" font-weight="900" fill="#fff">LINE</text>'],
    ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=', '<path fill="currentColor" d="M14 8h3V4h-3c-2.9 0-4.5 1.9-4.5 4.6V11H7v4h2.5v9h4v-9h3.1l.6-4h-3.7V8.9c0-.5.3-.9.9-.9Z"/>'],
    ['Threads', 'https://www.threads.net/intent/post?text=', '<path fill="currentColor" d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z"/>'],
    ['X', 'https://twitter.com/intent/tweet?url=', '<path fill="currentColor" d="M18.9 1.2h3.7l-8 9.1L24 22.8h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L0 1.2h7.6l5.2 6.9 6.1-6.9Zm-1.3 19.4h2L6.5 3.2H4.3l13.3 17.4Z"/>'],
    ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=', '<path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45Z"/>']]
  box.innerHTML = to.map(([n, u, d]) => `<a href="${u}${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="แชร์ไป ${n}" title="${n}">${svg(d)}</a>`).join('') + `<button type="button" class="share__copy">${lu('link')}<span aria-live="polite">คัดลอกลิงก์</span></button>` + (navigator.share ? `<button type="button" aria-label="แชร์ไปแอปอื่น" title="แอปอื่น">${lu('share')}</button>` : '')
  const [copy, more] = box.querySelectorAll('button'), t = copy.querySelector('span')
  const link = copy.querySelector('svg').outerHTML, tick = lu('check'); let back
  const say = (cls, icon, text) => { copy.classList.remove('is-ok', 'is-bad'); if (cls) copy.classList.add(cls); copy.querySelector('svg').outerHTML = icon; t.textContent = text }
  copy.onclick = async () => { clearTimeout(back); try { await navigator.clipboard.writeText(url); say('is-ok', tick, 'คัดลอกแล้ว') } catch { say('is-bad', link, 'คัดลอกไม่ได้') } back = setTimeout(() => say('', link, 'คัดลอกลิงก์'), 2400) }
  if (more) more.onclick = () => navigator.share({ title, url }).catch(() => {})
})

// หัวเว็บ: เลื่อนพ้นบนสุดแล้วเปลี่ยนเป็นแคปซูล · เปิดเมนูอยู่ = แถบเต็มให้ต่อกับแผ่นเมนู
const menu = document.getElementById('menu')
let lastY = scrollY
const pill = () => { const c = document.documentElement.classList; c.toggle('scrolled', scrollY > 8 && !menu.matches(':popover-open')); if (Math.abs(scrollY - lastY) > 6 || scrollY < 90) { c.toggle('down', scrollY > lastY && scrollY > 90); lastY = scrollY } } // มือถือ: เลื่อนลงซ่อนเมนู เลื่อนขึ้นโผล่กลับ
menu.addEventListener('toggle', pill)
addEventListener('scroll', pill, { passive: true }); pill()
