// หน้าทดลองอ่าน: แสดงเป็นหน้าหนังสือ (จาก PDF) หรือตัวหนังสือ · จำขนาด ระยะบรรทัด โหมดมืด · เลขหน้าและเส้นบอกว่าอ่านถึงไหน
(() => {
  const root = document.documentElement, KEY = 'tp-read', SIZE = [16, 18, 20, 22, 25], ZOOM = [.75, 1, 1.25, 1.5, 2]
  let s = { fs: 1, z: 1, lh: '1.85', txt: false, dark: matchMedia('(prefers-color-scheme:dark)').matches }
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY)) } } catch { /* ใช้ค่าเริ่ม */ }
  if (!SIZE[s.fs]) s.fs = 1
  if (!ZOOM[s.z]) s.z = 1
  const apply = () => { root.style.setProperty('--fs', `${SIZE[s.fs]}px`); root.style.setProperty('--z', ZOOM[s.z]); root.style.setProperty('--lh', s.lh); root.classList.toggle('dark', !!s.dark); root.classList.toggle('txt', !!s.txt) }
  apply() // ก่อนวาดหน้า กันจอกะพริบ
  addEventListener('DOMContentLoaded', () => {
    const $ = (q) => document.querySelector(q), all = (q) => document.querySelectorAll(q), line = $('.rb i'), end = $('#end'), pages = [...all('.pgs img')], box = $('.pgs'), no = $('.rb__n')
    const at = () => Math.max(0, pages.findLastIndex((p) => p.getBoundingClientRect().top < innerHeight / 2))
    const step = () => (s.txt ? [SIZE, 'fs'] : [ZOOM, 'z'])
    const draw = () => {
      apply(); const [list, k] = step(), on = (q, f) => all(q).forEach((b) => b.setAttribute('aria-pressed', f(b)))
      $('#aa output').textContent = s.txt ? SIZE[s.fs] : `${ZOOM[s.z] * 100}%`; $('[data-dark]').setAttribute('aria-pressed', !!s.dark)
      on('[data-lh]', (b) => b.dataset.lh === s.lh); on('[data-txt]', (b) => !!b.dataset.txt === !!s.txt); all('[data-fs]').forEach((b) => { b.disabled = !list[s[k] + +b.dataset.fs] })
    }
    const prog = () => { const to = end.getBoundingClientRect().top + scrollY - innerHeight * .8; line.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / to))})`; if (!s.txt) no.textContent = `${at() + 1} / ${pages.length}` }
    // ซูมแล้วยังอยู่หน้าเดิม จุดเดิม
    const save = (o) => {
      const p = pages[at()], r = p.getBoundingClientRect(), f = (innerHeight / 2 - r.top) / r.height, zoom = 'z' in o; Object.assign(s, o); draw()
      if (zoom) { const n = p.getBoundingClientRect(); scrollBy({ top: n.top + f * n.height - innerHeight / 2, behavior: 'instant' }); box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2 }
      if ('txt' in o) scrollTo({ top: 0, behavior: 'instant' })
      prog(); try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* โหมดส่วนตัว */ }
    }
    all('[data-fs]').forEach((b) => { b.onclick = () => { const [, k] = step(); save({ [k]: s[k] + +b.dataset.fs }) } }); all('[data-lh]').forEach((b) => { b.onclick = () => save({ lh: b.dataset.lh }) }); all('[data-txt]').forEach((b) => { b.onclick = () => save({ txt: !!b.dataset.txt }) }); $('[data-dark]').onclick = () => save({ dark: !s.dark })
    // นับทดลองอ่านจริง: เลื่อนเลยหน้าแรกแล้วเท่านั้น ครั้งเดียวต่อเบราว์เซอร์
    const slug = location.pathname.split('/').pop().replace('.html', ''), once = () => {
      if (scrollY < innerHeight) return
      removeEventListener('scroll', once)
      try { sessionStorage.setItem('tp-liked', slug) } catch { /* โหมดส่วนตัว */ } // หน้าสินค้าใช้ถามว่าถูกใจไหม
      try { if (localStorage.getItem('tp-read-' + slug)) return; localStorage.setItem('tp-read-' + slug, '1') } catch { return }
      fetch((['localhost', '127.0.0.1'].includes(location.hostname) ? '' : 'https://tanplanet-cms.vercel.app') + `/api/shop/products/${slug}/read`, { method: 'POST', keepalive: true }).catch(() => {})
    }
    addEventListener('scroll', once, { passive: true })
    addEventListener('scroll', prog, { passive: true }); addEventListener('resize', prog); draw(); box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; prog()
  })
})()
