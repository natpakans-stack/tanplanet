// ร้านค้า: ชั้นสินค้าหน้าแรก · ตะกร้า (localStorage) · จ่ายเงิน · หน้าคำสั่งซื้อ — ข้อมูลและราคาจริงอยู่ที่หลังบ้านเสมอ
(() => {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  const API = (local ? '' : 'https://tanplanet-cms.vercel.app') + '/api/shop'
  const $ = (s, r = document) => r.querySelector(s)
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null && k !== '')); return n }
  const baht = (n) => (n ? '฿' + n.toLocaleString('en-US') : 'ฟรี')
  const fit = (p) => (p.kind === 'ebook' ? '' : 'fit') // ไม่ใช่หนังสือ = รูปสัดส่วนไหนก็ได้ เห็นทั้งรูป
  const KEY = 'tp-cart'
  // แถบขออนุญาตเก็บสถิติ: ยังไม่กดยอม = ไม่โหลดตัวนับ · เปลี่ยนใจได้จากท้ายหน้า
  const STAT = 'tp-stat', stat = { get: () => { try { return localStorage.getItem(STAT) } catch { return null } }, set: (v) => { try { localStorage.setItem(STAT, v) } catch { /* จำไม่ได้ = ถามใหม่รอบหน้า */ } } }
  const count = () => document.head.append(el('script', { src: '/_vercel/insights/script.js', defer: true }))
  const ask = () => {
    if ($('.ask')) return $('.ask button').focus()
    const was = stat.get(), pick = (v) => { stat.set(v); bar.remove(); dispatchEvent(new Event('resize')); if (v === was) return; if (v === 'yes') count(); else if (was) location.reload() } // ถอนคำยินยอม = โหลดใหม่ให้ตัวนับหยุด
    const bar = el('section', { className: 'ask', ariaLabel: 'การเก็บสถิติ' }, el('p', {}, 'ขอเก็บสถิติการเข้าชมได้ไหม ', el('a', { href: 'https://myfolio.tanplanet.work/privacy' }, 'เก็บอะไรบ้าง')), el('div', {}, el('button', { type: 'button', className: 'btn', onclick: () => pick('no') }, 'ไม่ให้'), el('button', { type: 'button', className: 'btn', onclick: () => pick('yes') }, 'ได้')))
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
      const m = el('span', { className: 'err', id: `e-${i.name}` }, i.type === 'checkbox' ? 'ติ๊กยอมรับเงื่อนไขก่อนไปต่อ' : i.value ? 'รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com' : 'กรอกอีเมลที่ใช้รับไฟล์')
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
  const paint = async () => {
    const x = shut('sc__x', ''); x.setAttribute('aria-label', 'ปิดตะกร้า')
    const body = el('div', { className: 'sc__body' }), foot = el('div', { className: 'sc__foot' }), h = el('h2', { id: 'sc-h', tabIndex: -1 }, 'ตะกร้า')
    side.replaceChildren(el('div', { className: 'sc__head' }, h, x), body, foot)
    const empty = () => { body.replaceChildren(el('p', {}, 'ตะกร้ายังว่าง'), el('p', { className: 'muted' }, 'เลือกเรื่องที่ติดอยู่ก่อน จ่ายแล้วไฟล์ส่งเข้าอีเมล')); foot.replaceChildren(el('a', { className: 'btn', href: '/#shelf', onclick: () => side.close() }, 'ดูสินค้าทั้งหมด')) }
    if (!read().length) return empty()
    body.replaceChildren(el('p', { className: 'muted' }, 'กำลังโหลด'))
    let items
    try { ({ items } = await call('/products')) } catch (e) { body.replaceChildren(el('p', {}, e.message)); foot.replaceChildren(el('button', { type: 'button', className: 'btn', onclick: paint }, 'ลองอีกครั้ง')); return }
    const mine = items.filter((p) => p.status === 'SALE' && read().includes(p.slug)), gone = read().length - mine.length
    if (gone > 0) write(mine.map((p) => p.slug))
    if (!mine.length) empty()
    else {
      body.replaceChildren(el('ul', { className: 'lines' }, ...mine.map((p) => {
        const rm = el('button', { type: 'button', onclick: async () => { write(read().filter((s) => s !== p.slug)); await paint(); $('#sc-h').focus() } }, 'เอาออก'); rm.setAttribute('aria-label', `เอา ${p.title} ออก`)
        return el('li', {}, el('img', { src: p.cover, className: fit(p), alt: '', width: 72, height: 96 }), el('div', {}, el('a', { href: `/p/${p.slug}` }, p.title), rm), el('strong', {}, baht(p.price), p.fullPrice ? el('s', {}, baht(p.fullPrice)) : null))
      })))
      const total = mine.reduce((s, p) => s + p.price, 0)
      foot.replaceChildren(el('p', { className: 'sum' }, el('span', {}, 'รวม'), el('span', {}, baht(total))), el('a', { className: 'btn', href: '/cart' }, total ? 'ไปชำระเงิน' : 'ไปรับไฟล์'), shut('btn btn--line', 'เลือกดูต่อ'))
    }
    if (gone > 0) body.prepend(el('p', { className: 'msg' }, `เอาสินค้าที่ปิดขายแล้วออก ${gone} รายการ`))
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

  // หน้าสินค้าหลายรูป: กดรูปย่อ = เลื่อนไปรูปนั้น · ปัดเอง = รูปย่อตาม
  const shots = $('.shots')
  if (shots) {
    const th = [...document.querySelectorAll('.thumbs button')]
    th.forEach((b, i) => { b.onclick = () => shots.scrollTo({ left: i * shots.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) })
    shots.addEventListener('scroll', () => { const n = Math.round(shots.scrollLeft / shots.clientWidth); th.forEach((b, i) => (i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))) }, { passive: true })
  }

  const card = (p) => {
    const price = p.status === 'SALE' ? el('span', { className: 'price' }, baht(p.price), p.fullPrice ? ' ' : '', p.fullPrice ? el('s', {}, baht(p.fullPrice)) : null) : el('span', { className: 'price soon' }, 'เร็ว ๆ นี้')
    return el('li', {}, el('a', { className: 'book', href: `/p/${p.slug}` }, el('img', { src: p.cover, className: fit(p), alt: '', width: 375, height: 500, loading: 'lazy' }), p.title, p.desc && el('span', { className: 'gain' }, p.desc), price))
  }
  // หน้าว่าง (ตะกร้าว่าง · ไม่พบหน้า): สินค้า 4 ชิ้นให้ไปต่อ ของที่ซื้อได้ขึ้นก่อน · กล่องเทาจองที่ไว้ หน้าไม่กระโดดตอนโหลดเสร็จ
  const picks = () => {
    const ul = el('ul', { className: 'books' }, ...[1, 2, 3, 4].map(() => el('li', { className: 'ph' }))), h = el('h2', {}, 'สินค้าในร้าน'), sec = el('section', { className: 'sec' }, h, ul)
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
  if ($('#shelf')) call('/products').then(({ items }) => {
    // สินค้าที่ไม่เข้า 3 เรื่องหลัก → เพิ่มแถว "เรื่องอื่น" ท้ายชั้นเมื่อมีของ
    if (items.some((p) => p.topic === 'other')) { const a = $('#web').cloneNode(true); a.id = 'other'; $('h3', a).textContent = 'เรื่องอื่น'; $('.svc span', a).textContent = 'มีเรื่องอื่นที่อยากให้ช่วย เล่ามาได้'; $('.more', a).remove(); $('.cols').append(a) }
    for (const art of document.querySelectorAll('#shelf article')) {
      const mine = items.filter((p) => p.topic === art.id), svc = $('.svc', art), n = mine.length
      svc.style.cssText = `--s:${4 - n % 4};--m:${2 - n % 2}`
      svc.classList.toggle('wide', n % 4 < 3); svc.classList.toggle('row', n % 2 === 0)
      $('.books', art).replaceChildren(...mine.map(card), svc)
    }
  }).catch(() => {})

  // ตะกร้า + จ่ายเงิน
  const cart = $('#cart')
  if (cart) (async function draw() {
    const h1 = $('main h1'), empty = () => { h1.textContent = 'ตะกร้ายังว่าง'; cart.replaceChildren(el('p', { className: 'pd__lead' }, 'เลือกเรื่องที่ติดอยู่ก่อน จ่ายแล้วไฟล์ส่งเข้าอีเมลทันที'), el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'ดูสินค้าทั้งหมด'), el('a', { className: 'btn btn--line', href: '/order' }, 'เคยซื้อแล้ว ขอลิงก์ใหม่')), picks()) }
    if (!read().length) return empty()
    h1.textContent = 'ตะกร้า'
    let data
    try { data = await call('/products') } catch (e) { return cart.replaceChildren(el('p', { className: 'pd__lead' }, e.message), el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: draw }, 'ลองอีกครั้ง'))) }
    const items = data.items.filter((p) => p.status === 'SALE' && read().includes(p.slug))
    const gone = read().length - items.length
    write(items.map((p) => p.slug)); const note = gone > 0 && el('p', { className: 'msg' }, `เอาสินค้าที่ปิดขายแล้วออก ${gone} รายการ`)
    if (!items.length) { empty(); if (note) cart.prepend(note); return }
    const total = items.reduce((s, p) => s + p.price, 0)
    const err = el('p', { className: 'err' }); err.setAttribute('role', 'alert')
    const go = el('button', { className: 'btn' }, total ? `ชำระเงิน ${baht(total)}` : 'รับลิงก์ทางอีเมล'), label = go.textContent
    const terms = el('a', { className: 'link', href: '/terms', target: '_blank' }, 'เงื่อนไขการซื้อ')
    const form = el('form', { className: 'pay f', noValidate: true }, el('p', { className: 'sum' }, el('span', {}, 'รวม'), el('span', {}, baht(total))),
      el('label', {}, 'อีเมลที่รับไฟล์', el('input', { type: 'email', name: 'email', required: true, autocomplete: 'email', maxLength: 200 })),
      el('label', { className: 'chk' }, el('input', { type: 'checkbox', name: 'terms', required: true }), el('span', {}, 'อ่านและยอมรับ', terms)), go, err,
      el('p', { className: 'note' }, total ? 'ชำระผ่าน Stripe ใส่โค้ดส่วนลดได้ในหน้าถัดไป' : 'ส่งลิงก์ดาวน์โหลดไปที่อีเมลนี้ ไม่ส่งข่าวการตลาด'))
    form.onsubmit = async (e) => {
      e.preventDefault(); err.textContent = ''; if (go.disabled || !valid(form)) return
      busy(go, true, total ? 'กำลังพาไปหน้าชำระเงิน' : 'กำลังส่งลิงก์')
      try {
        const email = form.email.value.trim(), r = await call('/checkout', { slugs: items.map((p) => p.slug), email, terms: data.terms })
        if (r.url) { location.href = r.url; return } // ตะกร้าล้างตอนกลับมาหน้าคำสั่งซื้อ — กดย้อนกลับแล้วของยังอยู่
        write([]); $('main h1').textContent = 'ส่งลิงก์ให้แล้ว'; cart.replaceChildren(el('p', { className: 'pd__lead' }, `เปิดอีเมล ${email} แล้วกดดาวน์โหลดได้เลย ถ้าไม่เจอให้ดูในโฟลเดอร์สแปม`), el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'กลับไปหน้าร้าน'), el('a', { className: 'btn btn--line', href: '/order' }, 'ขอลิงก์อีกครั้ง')), picks()); cart.focus()
      } catch (x) { err.textContent = x.message; busy(go, false, label) }
    }
    // กลับจากหน้า Stripe ด้วยปุ่มย้อน (bfcache) → ปุ่มต้องกดได้อีก
    addEventListener('pageshow', () => busy(go, false, label))
    const back = new URLSearchParams(location.search).has('cancelled') && el('p', { className: 'msg' }, 'ยังไม่ได้ชำระเงิน สินค้ายังอยู่ในตะกร้า กดชำระเงินใหม่ได้เลย')
    cart.replaceChildren(back || '', note || '', el('div', { className: 'co' }, el('ul', { className: 'lines' }, ...items.map((p) => {
      const rm = el('button', { type: 'button', onclick: () => { const was = read(); write(was.filter((s) => s !== p.slug)); draw(); cart.focus(); toast(`เอา “${p.title}” ออกแล้ว`, el('button', { type: 'button', onclick: () => { write(was); draw(); box0.classList.add('off') } }, 'เลิกทำ')) } }, 'เอาออก'); rm.setAttribute('aria-label', `เอา ${p.title} ออก`)
      return el('li', {}, el('img', { src: p.cover, className: fit(p), alt: '', width: 72, height: 96 }), el('div', {}, el('a', { href: `/p/${p.slug}` }, p.title), rm), el('strong', {}, baht(p.price)))
    })), form))
  })()

  // คำสั่งซื้อ: /order?k=<ลิงก์จากอีเมลหรือหลังจ่าย> · ไม่มี k = ของที่ซื้อ หรือฟอร์มขอลิงก์เข้าดู
  const rs = $('#resend') // จับไว้ก่อนหน้าถูกเปลี่ยนเนื้อหา ไม่งั้นฟอร์มที่คืนกลับมากดไม่ทำงาน
  const box = $('#order'), k = new URLSearchParams(location.search).get('k')
  const kind = (f) => (f.match(/\.([a-z0-9]{2,5})$/i) || [, 'ไฟล์'])[1].toUpperCase()
  // การ์ดต่อเล่ม: ปกบนพื้นม่วงอ่อน (ชุดเดียวกับอีเมล) + ไฟล์ทุกไฟล์ของเล่มนั้น · token = ลิงก์คำสั่งซื้อของเล่มนั้น
  const owned = (i, token) => el('li', { className: 'dl' }, el('div', { className: 'dl__cover' }, i.cover && el('img', { src: i.cover, className: i.kind === 'ebook' ? '' : 'any', alt: '', width: 210, height: 280 })),
    el('div', { className: 'dl__body' }, el('h2', {}, i.title), i.no && el('p', { className: 'muted' }, `ซื้อเมื่อ ${new Date(i.paidAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })} · ${i.no}`), el('ul', {}, ...i.files.map((f, x) => {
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
      say('ของที่ซื้อ', 'กำลังเปิดรายการ')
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
    say('กำลังตรวจคำสั่งซื้อ', 'รอสักครู่')
    let n = 0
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
          why && el('p', { className: 'msg', style: 'margin:24px 0 0' }, why + ' ', mail('ติดต่อร้าน', `ดาวน์โหลดไม่ได้ ${o.no}`)), el('ul', { className: 'dls' }, ...cards), el('dl', { className: 'facts' }, el('div', {}, el('dt', {}, 'คำสั่งซื้อ'), el('dd', {}, o.no)), el('div', {}, el('dt', {}, 'ยอดชำระ'), el('dd', {}, o.total)), el('div', {}, el('dt', {}, 'เปิดไฟล์ไม่ได้หรือไฟล์ไม่ตรง'), el('dd', {}, mail('แจ้งร้าน', `ปัญหาไฟล์ ${o.no}`)))))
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

// หัวเว็บ: เลื่อนพ้นบนสุดแล้วเปลี่ยนเป็นแคปซูล · เปิดเมนูอยู่ = แถบเต็มให้ต่อกับแผ่นเมนู
const menu = document.getElementById('menu')
let lastY = scrollY
const pill = () => { const c = document.documentElement.classList; c.toggle('scrolled', scrollY > 8 && !menu.matches(':popover-open')); if (Math.abs(scrollY - lastY) > 6 || scrollY < 90) { c.toggle('down', scrollY > lastY && scrollY > 90); lastY = scrollY } } // มือถือ: เลื่อนลงซ่อนเมนู เลื่อนขึ้นโผล่กลับ
menu.addEventListener('toggle', pill)
addEventListener('scroll', pill, { passive: true }); pill()
