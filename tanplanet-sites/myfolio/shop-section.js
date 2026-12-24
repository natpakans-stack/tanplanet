// ส่วน Shop หน้าแรก — ดึงจาก shop.tanplanet.work/products.json (แหล่งเดียว) · ร้านยังไม่เปิด/ไม่มีสินค้า = ซ่อนทั้งส่วน
// products.json: [{ url, cover, price, tag:{th,en}, title:{th,en}, desc:{th,en} }] · ร้านต้องส่ง header Access-Control-Allow-Origin
(async () => {
  const sec = document.getElementById('shop-section'), SHOP = 'https://shop.tanplanet.work'
  if (!sec) return
  const L = document.documentElement.lang.startsWith('en') ? 'en' : 'th'
  try {
    const r = await fetch(SHOP + '/products.json')
    const items = r.ok ? (await r.json()).slice(0, 3) : []
    if (!items.length) return
    const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n }
    const link = (p) => { const u = new URL(p, SHOP); if (u.origin !== SHOP) throw new Error('ลิงก์นอกร้าน'); return u.href }
    const cards = items.map((p) => {
      const li = el('div', 'w-dyn-item'); li.setAttribute('role', 'listitem')
      const a = el('a', 'card portfolio-project w-inline-block'); a.href = link(p.url)
      const img = el('img', 'pp-thumb'); Object.assign(img, { src: link(p.cover), alt: '', loading: 'lazy', width: 1600, height: 900 })
      const price = p.price ? '฿' + p.price.toLocaleString() : L === 'en' ? 'Free' : 'ฟรี'
      a.append(img, el('div', 'card-portfolio-project-client', p.tag[L] + ' · ' + price), el('h3', 'title card-portfolio-project', p.title[L]), el('p', 'paragraph-14', p.desc[L]))
      li.append(a); return li
    })
    sec.querySelector('.portfolio-grid').append(...cards)
    sec.hidden = false
  } catch { /* ร้านล่ม = ไม่แสดง */ }
})()
