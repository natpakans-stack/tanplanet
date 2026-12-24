// ร้านค้า: ชั้นสินค้าหน้าแรก · ตะกร้า (localStorage) · จ่ายเงิน · หน้าคำสั่งซื้อ — ข้อมูลและราคาจริงอยู่ที่หลังบ้านเสมอ
(() => {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  const API = (local ? '' : 'https://tanplanet-cms.vercel.app') + '/api/shop'
  const $ = (s, r = document) => r.querySelector(s)
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null && k !== '')); return n }
  const baht = (n) => (n ? '฿' + n.toLocaleString('en-US') : 'ฟรี')
  const fit = (p) => (p.kind === 'ebook' ? '' : 'fit') // ไม่ใช่หนังสือ = รูปสัดส่วนไหนก็ได้ เห็นทั้งรูป
  const KEY = 'tp-cart'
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

  // ปุ่มในหน้าสินค้า
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-buy],[data-add]'); if (!b) return
    write([...read(), b.dataset.buy || b.dataset.add])
    if (b.dataset.buy) location.href = '/cart'
    else { b.textContent = 'ดูตะกร้า'; delete b.dataset.add; b.onclick = () => { location.href = '/cart' } }
  })

  // หน้าสินค้าหลายรูป: กดรูปย่อ = เลื่อนไปรูปนั้น · ปัดเอง = รูปย่อตาม
  const shots = $('.shots')
  if (shots) {
    const th = [...document.querySelectorAll('.thumbs button')]
    th.forEach((b, i) => { b.onclick = () => shots.scrollTo({ left: i * shots.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) })
    shots.addEventListener('scroll', () => { const n = Math.round(shots.scrollLeft / shots.clientWidth); th.forEach((b, i) => (i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))) }, { passive: true })
  }

  // หน้าแรก: รายชื่อเล่มในแต่ละเรื่อง → การ์ดสินค้าจากหลังบ้าน (ดึงไม่ได้ = รายชื่อเดิมอยู่ครบ)
  if ($('#shelf')) call('/products').then(({ items }) => {
    // สินค้าที่ไม่เข้า 3 เรื่องหลัก → เพิ่มแถว "เรื่องอื่น" ท้ายชั้นเมื่อมีของ
    if (items.some((p) => p.topic === 'other')) $('.cols').append(el('article', { id: 'other' }, el('h3', {}, 'เรื่องอื่น'), el('ul'), el('p', {}, 'มีเรื่องอื่นที่อยากให้ช่วย เล่ามาได้')))
    for (const art of document.querySelectorAll('#shelf article')) {
      const mine = items.filter((p) => p.topic === art.id); if (!mine.length) continue
      $('ul', art).replaceWith(el('ul', { className: 'books' }, ...mine.map((p) => {
        const price = p.status === 'SALE' ? el('span', { className: 'price' }, baht(p.price), p.fullPrice ? ' ' : '', p.fullPrice ? el('s', {}, baht(p.fullPrice)) : null) : el('span', { className: 'price soon' }, 'เร็ว ๆ นี้')
        return el('li', {}, el('a', { className: 'book', href: `/p/${p.slug}` }, el('img', { src: p.cover, className: fit(p), alt: '', width: 375, height: 500, loading: 'lazy' }), p.title, price))
      })))
    }
    if (items.some((p) => p.status === 'SALE')) { $('.cols>div:nth-child(2)').textContent = 'อ่านแล้วทำเอง'; const h = $('.end h2'); if (h) h.textContent = 'ไม่อยากทำเอง ให้ผมทำให้ได้' }
  }).catch(() => {})

  // ตะกร้า + จ่ายเงิน
  const cart = $('#cart')
  if (cart) (async function draw() {
    const empty = () => cart.replaceChildren(el('p', { className: 'pd__lead' }, 'ยังไม่มีสินค้าในตะกร้า'), el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'ดูสินค้าทั้งหมด')))
    if (!read().length) return empty()
    let data
    try { data = await call('/products') } catch (e) { return cart.replaceChildren(el('p', { className: 'pd__lead' }, e.message), el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: draw }, 'ลองอีกครั้ง'))) }
    const items = data.items.filter((p) => p.status === 'SALE' && read().includes(p.slug))
    write(items.map((p) => p.slug)); if (!items.length) return empty()
    const total = items.reduce((s, p) => s + p.price, 0)
    const err = el('p', { className: 'err' }); err.setAttribute('role', 'alert')
    const go = el('button', { className: 'btn' }, total ? `ชำระเงิน ${baht(total)}` : 'รับลิงก์ทางอีเมล'), label = go.textContent
    const terms = el('a', { className: 'link', href: '/terms', target: '_blank' }, 'เงื่อนไขการซื้อ')
    const form = el('form', { className: 'pay f' }, el('p', { className: 'sum' }, el('span', {}, 'รวม'), el('span', {}, baht(total))),
      el('label', {}, 'อีเมลที่รับไฟล์', el('input', { type: 'email', name: 'email', required: true, autocomplete: 'email', maxLength: 200 })),
      el('label', { className: 'chk' }, el('input', { type: 'checkbox', name: 'terms', required: true }), el('span', {}, 'อ่านและยอมรับ', terms)), go, err,
      el('p', { className: 'note' }, total ? 'ชำระผ่าน Stripe ใส่โค้ดส่วนลดได้ในหน้าถัดไป' : 'ส่งลิงก์ดาวน์โหลดไปที่อีเมลนี้ ไม่ส่งข่าวการตลาด'))
    form.onsubmit = async (e) => {
      e.preventDefault(); err.textContent = ''; go.disabled = true; go.textContent = 'กำลังดำเนินการ'
      try {
        const email = form.email.value.trim(), r = await call('/checkout', { slugs: items.map((p) => p.slug), email, terms: data.terms })
        if (r.url) { location.href = r.url; return } // ตะกร้าล้างตอนกลับมาหน้าคำสั่งซื้อ — กดย้อนกลับแล้วของยังอยู่
        write([]); cart.replaceChildren(el('p', { className: 'pd__lead' }, `ส่งลิงก์ดาวน์โหลดไปที่ ${email} แล้ว ถ้าไม่เจอให้ดูในโฟลเดอร์สแปม`), el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/#shelf' }, 'กลับไปหน้าร้าน')))
      } catch (x) { err.textContent = x.message; go.disabled = false; go.textContent = label }
    }
    // กลับจากหน้า Stripe ด้วยปุ่มย้อน (bfcache) → ปุ่มต้องกดได้อีก
    addEventListener('pageshow', () => { go.disabled = false; go.textContent = label })
    cart.replaceChildren(el('div', { className: 'co' }, el('ul', { className: 'lines' }, ...items.map((p) => {
      const rm = el('button', { type: 'button', onclick: () => { write(read().filter((s) => s !== p.slug)); draw() } }, 'เอาออก'); rm.setAttribute('aria-label', `เอา ${p.title} ออก`)
      return el('li', {}, el('img', { src: p.cover, className: fit(p), alt: '', width: 72, height: 96 }), el('div', {}, el('a', { href: `/p/${p.slug}` }, p.title), rm), el('strong', {}, baht(p.price)))
    })), form))
  })()

  // คำสั่งซื้อ: /order?k=<ลิงก์จากอีเมลหรือหลังจ่าย> · ไม่มี k = ฟอร์มขอลิงก์ใหม่
  const box = $('#order'), k = new URLSearchParams(location.search).get('k')
  if (box && k) {
    const form = [...box.children], say = (h, p, ...more) => box.replaceChildren(el('h1', {}, h), el('p', { className: 'pd__lead' }, p), ...more)
    say('กำลังตรวจคำสั่งซื้อ', 'รอสักครู่')
    let n = 0
    const poll = async () => {
      let o
      try { o = await call('/orders/' + encodeURIComponent(k)) } catch (e) {
        if (e.status === 404) { box.replaceChildren(...form); $('h1', box).textContent = 'ลิงก์นี้ใช้ไม่ได้'; return }
        return say('โหลดคำสั่งซื้อไม่ได้', e.message, el('p', { className: 'acts' }, el('button', { type: 'button', className: 'btn', onclick: poll }, 'ลองอีกครั้ง')))
      }
      if (o.status === 'PAID') {
        write(read().filter((s) => !o.items.some((i) => i.slug === s)))
        const kind = (f) => (f.match(/\.([a-z0-9]{2,5})$/i) || [, 'ไฟล์'])[1].toUpperCase()
        // การ์ดต่อเล่ม: ปกบนพื้นม่วงอ่อน (ชุดเดียวกับอีเมล) + ไฟล์ทุกไฟล์ของเล่มนั้น
        const cards = o.items.map((i) => el('li', { className: 'dl' }, el('div', { className: 'dl__cover' }, i.cover && el('img', { src: i.cover, className: i.kind === 'ebook' ? '' : 'any', alt: '', width: 210, height: 280 })),
          el('div', { className: 'dl__body' }, el('h2', {}, i.title), el('ul', {}, ...i.files.map((f, x) => {
            const go = el('a', { className: 'btn', href: `${API}/orders/${encodeURIComponent(k)}/files/${i.slug}/${x}`, rel: 'nofollow' }, 'ดาวน์โหลด'); go.setAttribute('aria-label', `ดาวน์โหลด ${f}`)
            return el('li', {}, el('b', {}, kind(f)), el('span', {}, f), go)
          })))))
        box.classList.remove('narrow'); box.classList.add('done')
        return say('ไฟล์ของคุณพร้อมแล้ว', o.emailed ? `ส่งลิงก์นี้ไปที่ ${o.email} ด้วย เปิดมาดาวน์โหลดซ้ำได้` : `กำลังส่งลิงก์ไปที่ ${o.email} ระหว่างนี้ดาวน์โหลดจากหน้านี้ได้เลย`,
          el('ul', { className: 'dls' }, ...cards), el('dl', { className: 'facts' }, el('div', {}, el('dt', {}, 'คำสั่งซื้อ'), el('dd', {}, o.no)), el('div', {}, el('dt', {}, 'ยอดชำระ'), el('dd', {}, o.total))))
      }
      if (o.status === 'REFUNDED') return say('คำสั่งซื้อนี้คืนเงินแล้ว', `${o.no} ดาวน์โหลดไม่ได้แล้ว`)
      if (o.status === 'PENDING' && n++ < 20) { say('กำลังรอยืนยันการชำระเงิน', 'หน้านี้จะเปลี่ยนเองเมื่อเงินเข้า'); return setTimeout(poll, 3000) }
      say('ยังไม่ได้รับชำระเงิน', `ถ้าจ่ายแล้ว ลิงก์จะส่งไปที่ ${o.email} เมื่อเงินเข้า ถ้ายังไม่ได้จ่าย กลับไปที่ตะกร้าได้`, el('p', { className: 'acts' }, el('a', { className: 'btn', href: '/cart' }, 'กลับไปตะกร้า')))
    }
    poll()
  }
  const rs = $('#resend')
  if (rs) rs.onsubmit = async (e) => {
    e.preventDefault(); const b = $('button', rs), er = $('.err', rs); b.disabled = true; er.textContent = ''
    try { await call('/resend', { email: rs.email.value.trim() }); rs.replaceChildren(el('p', { style: 'margin:0' }, 'ถ้าอีเมลนี้เคยซื้อ ลิงก์จะไปถึงในไม่กี่นาที ดูในโฟลเดอร์สแปมด้วย')) } catch (x) { er.textContent = x.message; b.disabled = false }
  }
})()
