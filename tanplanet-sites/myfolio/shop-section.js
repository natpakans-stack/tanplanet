// ส่วน Shop หน้าแรก — HTML มีแถว "เร็ว ๆ นี้" รอไว้แล้ว · หลังบ้าน › ร้านค้า มีสินค้าเปิดขายเมื่อไร = สลับเป็นสินค้าจริง 3 ชิ้นแรกเอง
(async () => {
  const grid = document.querySelector('#shop-section .blog-posts-grid'), SHOP = 'https://shop.tanplanet.work'
  if (!grid) return
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  const CMS = local ? 'http://localhost:4100' : 'https://tanplanet-cms.vercel.app'
  const TAG = { clip: { th: 'คลิป', en: 'Clips' }, ai: { th: 'ระบบ AI', en: 'AI systems' }, web: { th: 'เว็บและแอป', en: 'Web & apps' }, other: { th: 'เรื่องอื่น', en: 'More' } }
  const L = document.documentElement.lang.startsWith('en') ? 'en' : 'th'
  try {
    const r = await fetch(CMS + '/api/shop/products')
    const items = r.ok ? (await r.json()).items.filter((p) => p.status === 'SALE').slice(0, 3) : []
    if (!items.length) return
    const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n }
    grid.replaceChildren(...items.map((p) => {
      const li = el('div', 'w-dyn-item'); li.setAttribute('role', 'listitem')
      const a = el('a', 'blog-post-link w-inline-block'); a.href = `${SHOP}/p/${p.slug}`
      const img = el('img', 'bp-cover'); Object.assign(img, { src: new URL(p.cover, SHOP).href, alt: '', loading: 'lazy', width: 1200, height: 630 })
      a.append(img, el('h3', 'title blog-post', (L === 'en' && p.titleEn) || p.title), el('p', 'paragraph blog-post', (L === 'en' && p.descEn) || p.desc))
      const left = el('div', 'split-content blog-post-about-left')
      left.append(el('div', 'blog-post-date', p.price ? '฿' + p.price.toLocaleString() : L === 'en' ? 'Free' : 'ฟรี'), el('div', 'blog-post-about-left-divider'), el('div', 'blog-post-category', TAG[p.topic][L]))
      const about = el('div', 'blog-post-about-wrapper'), wrap = el('div', 'blog-post-wrapper')
      about.append(left); wrap.append(a, about); li.append(wrap); return li
    }))
  } catch { /* ร้านล่ม = คงแถวเร็ว ๆ นี้ */ }
})()
