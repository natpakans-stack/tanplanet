// ตรวจร้านก่อน push: ไวยากรณ์ → ตัวสร้างหน้าหนังสือ → เดินทางลูกค้าจริงในเบราว์เซอร์ (คอม + มือถือ) · พังข้อเดียว = exit 1
// เปิดร้านในเครื่องก่อน (tools/shop-dev.mjs) แล้ว: node tools/shop-check.mjs [http://localhost:4601] · ใช้กับเว็บจริงได้: ใส่ https://shop.tanplanet.work
import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { readdirSync } from 'node:fs'; import path from 'node:path'
const { chromium } = createRequire(import.meta.url)(process.env.HOME + '/node_modules/playwright-core')
const root = path.resolve(import.meta.dirname, '../tanplanet-sites/shop'), G = process.argv[2] ?? 'http://localhost:4601'
const bad = [], ok = async (name, f) => { try { await f(); console.log('ผ่าน', name) } catch (e) { bad.push(name); console.log('พัง ', name, '\n     ', e.message.split('\n').slice(0, 6).join('\n      ')) } }

for (const f of [...readdirSync(root).filter((x) => x.endsWith('.js')), 'api/p.js', 'api/_shell.js', 'api/_story.js', 'api/sitemap.js']) await ok(`ไวยากรณ์ ${f}`, () => execFileSync('node', ['--check', path.join(root, f)], { stdio: 'pipe' }))
const { film, sell, soon } = await import(path.join(root, 'api/_story.js'))
await ok('sell: แต่ละแบบของหัวข้อ', () => {
  const h = sell('<h2>หนึ่ง สอง</h2><p><img src="/story/a-1.webp" alt="x"></p><p>ก</p><h2>ขั้น</h2><ol><li>ก</li></ol><h2>สารบัญ</h2><h3>บท 1</h3><ul><li>ก</li></ul><h3>บท 2</h3><h2>อื่น</h2><p>ข</p>', 'trip-web')
  assert.match(h, /class="st st--top"[^>]*--c:/); assert.match(h, /<span>หนึ่ง<\/span> <span>สอง<\/span>/); assert.match(h, /class="steps"/); assert.equal(h.match(/<details/g).length, 2); assert.equal(h.match(/<details open/g).length, 1); assert.match(h, /class="row"/)
  for (const s of ['youtube-channel', 'clip-covers', 'faceless-clips', 'ai-routine', 'money-coach', 'usable-web', 'trip-web']) for (const [, f] of film(s, 'x').matchAll(/(?:src|poster)="([^"]+)"/g)) assert.ok(readdirSync(path.join(root, 'story')).includes(path.basename(f)), f)
  assert.equal(film('ไม่มี', 'x'), '')
  assert.match(sell('<h2>ก</h2><p><img src="/story/trip-web-1.webp" alt="x"></p>', 'trip-web'), /<video [^>]*trip-web-1\.mp4/); assert.doesNotThrow(() => sell(undefined ?? '', 'x'))
})
await ok('soon: ไม่มีทางตัน + ชื่อที่มีอักขระพิเศษไม่หลุดออกจากแท็ก', () => {
  assert.match(soon({ slug: 'a', title: 'ก', sampleUrl: null }), /data-wait="a"/); assert.doesNotMatch(soon({ slug: '"><script>', title: 'ก' }), /<script>/); assert.match(soon({ slug: 'a', title: 'ก', sampleUrl: '/read/a' }), /href="\/read\/a"/)
})

await ok('Google: robots ชี้ sitemap และทุกหน้าใน sitemap เปิดได้', async () => {
  assert.match(await (await fetch(G + '/robots.txt')).text(), /^Sitemap: https:\/\/shop\.tanplanet\.work\/sitemap\.xml$/m)
  const r = await fetch(G + '/sitemap.xml'); assert.equal(r.status, 200); const u = [...(await r.text()).matchAll(/<loc>https:\/\/shop\.tanplanet\.work([^<]*)<\/loc>/g)].map((m) => m[1]); assert.ok(u.length >= 10, 'มีแค่ ' + u.length); assert.equal(new Set(u).size, u.length)
  for (const x of await Promise.all(u.map(async (x) => { const h = await fetch(G + x); return [x, h.status, /name="robots"[^>]*noindex/.test(await h.text())] }))) assert.deepEqual(x.slice(1), [200, false], x[0])
})

const b = await chromium.launch({ channel: 'chrome' }), BOOKS = ['youtube-channel', 'clip-covers', 'faceless-clips', 'ai-routine', 'money-coach', 'usable-web', 'trip-web', 'all']
const open = async (w, { cart, sale, slow } = {}) => {
  const c = await b.newContext({ viewport: { width: w, height: 844 } }), p = await c.newPage(), log = []
  await p.addInitScript((a) => { localStorage.setItem('tp-stat', 'no'); if (a && !sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('tp-cart', JSON.stringify(a)) } }, cart)
  p.on('pageerror', (e) => log.push(e.message)); p.on('response', (r) => r.status() >= 400 && log.push(`${r.status()} ${r.url()}`))
  if (sale || slow) await p.route('**/api/shop/products', async (r) => { const res = await r.fetch(), j = await res.json(); if (slow) await new Promise((o) => setTimeout(o, 1500)); if (sale) for (const x of j.items) if (x.slug === sale) x.status = 'SALE'; await r.fulfill({ response: res, json: j }) })
  await p.route('**/api/shop/chat-setup', (r) => r.fulfill({ json: { hello: 'สวัสดี', helloBook: 'สนใจ {สินค้า} ไหม', away: 'ทิ้งไว้ได้', got: 'ได้รับแล้ว', quick: [{ q: 'เปิดขายเมื่อไหร่', a: 'ยังไม่กำหนด', soon: true }, { q: 'ได้ไฟล์ทางไหน', a: 'ทางอีเมล' }, { q: 'ก', a: 'ข' }, { q: 'ค', a: 'ง' }] } }))
  return { p, log, done: () => c.close() }
}
try {
  for (const w of [1280, 390]) {
    await Promise.all(['/', ...BOOKS.map((s) => '/p/' + s), '/cart', '/order', '/terms', '/read/trip-web', '/make'].map((u) => ok(`${w} ${u} ไม่ล้น ไม่มีรูปเสีย ไม่มี error`, async () => {
      const { p, log, done } = await open(w), r = await p.goto(G + u, { waitUntil: 'load' }); assert.ok(r.status() < 400, 'สถานะ ' + r.status())
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((o) => setTimeout(o, 50)) } }); await p.waitForFunction(() => [...document.querySelectorAll('main img')].every((i) => i.complete || !i.getClientRects().length), null, { timeout: 15000 })
      const x = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), sk: [...document.querySelectorAll('.sk')].filter((i) => i.getClientRects().length).length }))
      assert.deepEqual({ ...x, log }, { over: 0, broken: [], sk: 0, log: [] }); await done()
    })))
    await ok(`${w} แถบหัวตรงกับ myfolio ทุกจุด`, async () => {
      const at = async (u) => { const { p, done } = await open(w); await p.goto(u, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800)
        const r = await p.evaluate(() => { const h = document.querySelector('.header') ?? document.querySelector('header'), box = (e) => { const r = document.createRange(); r.selectNodeContents(e); const b = e.tagName === 'IMG' || e.tagName === 'I' || !e.textContent ? e.getBoundingClientRect() : r.getBoundingClientRect(); return b.width ? [b.x, b.y + b.height / 2] : null }
          const seen = (l) => l.map(box).filter(Boolean), btn = h.querySelector('.link-primary') ?? h.querySelector('.btn'), b = btn.getBoundingClientRect(), line = h.querySelector('.divider')?.getBoundingClientRect().top ?? h.getBoundingClientRect().bottom - parseFloat(getComputedStyle(h, '::after').bottom) - 1
          return [...seen([h.querySelector('img')]), ...seen([...h.querySelectorAll('nav a')].filter((a) => a.textContent)), ...seen([...h.querySelectorAll('.menu-line-top,.menu-line-middle,.menu-line-bottom,.burger i')]), b.width ? [b.right, b.y + b.height / 2] : [0, 0], [line, 0]] }); await done(); return r }
      const [a, s] = [await at(process.env.MYFOLIO ?? 'https://myfolio.tanplanet.work/'), await at(G + '/cart')]; assert.equal(s.length, a.length, `จำนวนจุดไม่เท่ากัน ${a.length}/${s.length}`)
      a.forEach((v, i) => v.forEach((n, k) => assert.ok(Math.abs(n - s[i][k]) <= .6, `จุดที่ ${i + 1}: myfolio ${v} · ร้าน ${s[i]}`)))
    })
    await Promise.all([
      ok(`${w} ทางเดิน: หน้าแรก → เล่ม → ตัวอย่าง → ฝากอีเมล`, async () => {
        const { p, log, done } = await open(w); await p.goto(G); await p.locator('.book[href="/p/trip-web"]').first().click(); await p.waitForURL('**/p/trip-web')
        assert.equal(await p.locator('.pd .acts .btn[disabled]').count(), 0, 'มีปุ่มกดไม่ได้'); await p.locator('.pd .acts a', { hasText: 'อ่านตัวอย่างฟรี' }).click(); await p.waitForURL('**/read/trip-web')
        await p.locator('.acts [data-wait="trip-web"]').first().waitFor({ state: 'attached' }); assert.equal(await p.locator('[data-buy]').count(), 0); assert.deepEqual(log, []); await done()
      }),
      ok(`${w} ฉากหน้าแรก: สไตล์หน้าหนังสือไม่รั่ว ปุ่มลอยหลบ`, async () => {
        const { p, done } = await open(w); await p.goto(G, { waitUntil: 'load' }); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.st li'), '::before').content), 'none')
        await p.evaluate(() => { const r = document.querySelector('.st').closest('section').getBoundingClientRect(); scrollTo({ top: r.top + scrollY + r.height / 2, behavior: 'instant' }) }); await p.waitForTimeout(500)
        assert.equal(await p.locator('.top').isVisible(), false); assert.equal(await p.locator('.chat').isVisible(), false)
        await p.evaluate(() => document.querySelector('#shelf').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(500); assert.ok(await p.locator('.top').isVisible(), 'ปุ่มกลับขึ้นบนไม่ขึ้น'); await p.locator('.top').click(); await p.waitForFunction(() => scrollY === 0, null, { timeout: 6000 }); await done()
      }),
      ok(`${w} ไอคอน Messenger: ลอยทุกหน้า ไม่ทับแถบสถิติ ไม่บังปุ่มซื้อ`, async () => {
        const { p, done } = await open(w), clash = () => p.evaluate(() => { const c = document.querySelector('.chat')?.getBoundingClientRect(); return !!c?.width && [...document.querySelectorAll('.ask, .pd .acts .btn, .pay .btn')].some((e) => { const r = e.getBoundingClientRect(); return r.width && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top }) })
        for (const u of ['/p/usable-web', '/cart', '/order', '/terms']) { await p.goto(G + u); assert.ok(await p.locator('.chat').isVisible(), u) }
        await p.goto(G + '/p/usable-web'); await p.evaluate(() => { const s = document.querySelector('[data-stat]'); s?.click() }); await p.waitForTimeout(700); assert.ok(await p.locator('.chat').isVisible(), 'หายตอนมีแถบสถิติ'); assert.equal(await clash(), false, 'ทับแถบสถิติ'); await p.locator('.ask .btn').first().click()
        for (const y of [1400, 2200, 3000]) { await p.evaluate((n) => scrollTo({ top: n, behavior: 'instant' }), y); await p.waitForTimeout(80); assert.ok(await p.locator('.chat').isVisible(), `ไอคอนหายที่ ${y}`) }
        for (let y = 0; y < 900; y += 40) { await p.evaluate((n) => scrollTo({ top: n, behavior: 'instant' }), y); await p.waitForTimeout(40); assert.equal(await clash(), false, `บังปุ่มที่ ${y}`) } await done()
      }),
      ok(`${w} ฝากอีเมลรอเปิดขาย: ตรวจช่อง → ร้านล่มบอกได้ → สำเร็จ → ปุ่มจำได้ · ลิงก์เลิกรับต้องกดเอง`, async () => { // ดัก /wait ไว้ ไม่ส่งอีเมลจริง
        const { p, done } = await open(w), sent = []; let down = true
        await p.route('**/api/shop/wait**', (r) => { sent.push([r.request().url().split('/api/shop')[1], r.request().postDataJSON()]); return r.fulfill(down ? { status: 502, json: { error: 'ส่งอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง' } } : { json: { ok: true } }) })
        await p.goto(G + '/p/trip-web'); const b = p.locator('.pd [data-wait]'), d = p.locator('.side-cart'), go = d.locator('.sc__foot button').first(); await b.click(); await go.click(); await d.locator('[aria-invalid]').waitFor(); assert.equal(sent.length, 0)
        await d.locator('[name=email]').fill('nobody@example.com'); await go.click(); await d.locator('.err', { hasText: 'ไม่สำเร็จ' }).waitFor(); assert.ok(await go.isEnabled()); down = false; await go.click(); await d.locator('.sc__ok').waitFor()
        assert.deepEqual(sent.at(-1), ['/wait', { email: 'nobody@example.com', slug: 'trip-web', promo: false }]); await d.locator('.sc__x').click(); await p.reload(); await p.locator('.pd .btn--ok').waitFor()
        await p.goto(G + '/p/trip-web?stop=x.y'); await d.waitFor(); assert.equal(sent.length, 2, 'เปิดลิงก์เฉย ๆ ต้องไม่เลิก'); assert.doesNotMatch(p.url(), /stop/); await go.click(); await d.locator('.sc__ok').waitFor(); assert.equal(sent.at(-1)[0], '/wait/x.y/stop'); assert.equal(await p.locator('.pd .btn--ok').count(), 0); await done()
      }),
      ok(`${w} คัดลอกลิงก์เห็นผลชัด · โลโก้ LINE ไม่หายตอนชี้ · ทุกภาพมีคลิป · แบนเนอร์ MCP`, async () => {
        const { p, done } = await open(w); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await p.goto(G + '/p/trip-web'); const c = p.locator('.share__copy'), bg = (l) => l.evaluate((e) => getComputedStyle(e).backgroundColor); await c.scrollIntoViewIfNeeded(); await c.click(); await p.locator('.share__copy.is-ok').waitFor(); await p.waitForTimeout(300); assert.equal(await bg(c), 'rgb(23, 121, 63)'); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /\/p\/trip-web$/)
        const l = p.locator('.share a').first(); await l.hover(); await p.waitForTimeout(350); assert.equal(await l.locator('text').evaluate((e) => getComputedStyle(e).fill), await bg(l)); assert.equal(await p.locator('.sell .st__pic img').count(), 0); assert.equal(await p.locator('.mcp').count(), 1); await done()
      }),
      ok(`${w} แชตในหน้า: คำถามพร้อมคำตอบ · พิมพ์ถึงร้าน พลาดแล้วส่งใหม่ได้ · ฝากอีเมล · คำตอบขึ้นเอง · กลับมาคุยต่อได้`, async () => { // จำลองหลังบ้าน ไม่ส่ง Telegram จริง
        const { p, done } = await open(w), msgs = []; let down = true, mail = null; const add = (mine, text) => msgs.push({ id: msgs.length + 1, mine, text })
        await p.route('**/api/shop/chat**', (r) => { if (r.request().url().endsWith('/chat-setup')) return r.fallback(); const b = r.request().postDataJSON(), u = r.request().url(); if (down) return r.fulfill({ status: 500, json: {} }); if (u.endsWith('/email')) { mail = b.email; return r.fulfill({ json: { ok: true } }) } if (b) { assert.equal(b.slug, 'usable-web'); assert.equal(b.website, ''); assert.ok(b.ms > 0); add(true, b.text) } return r.fulfill({ json: { token: 'a.b', known: !!mail, messages: msgs } }) })
        await p.goto(G + '/p/usable-web'); await p.evaluate(() => scrollTo({ top: 1400, behavior: 'instant' })); await p.waitForTimeout(400); await p.locator('.chat').click(); const c = p.locator('.cw'); await c.waitFor(); await p.waitForTimeout(300); const hd = await c.locator('.cw__h').boundingBox(), cb = await c.boundingBox(); assert.ok(Math.abs(hd.y - cb.y) < 2, `หัวหน้าต่างแชตหลุดกรอบ ${hd.y} ${cb.y}`)
        await c.locator('.cw__q button', { hasText: 'ได้ไฟล์ทางไหน' }).click(); await c.locator('.cw__dots').waitFor(); await c.locator('.us', { hasText: 'อีเมล' }).waitFor({ timeout: 3000 }); assert.equal(await c.locator('.cw__dots').count(), 0)
        await c.locator('[name=m]').fill('ราคา <b>&?'); await c.locator('form .btn', { hasText: 'ส่ง' }).click(); await c.locator('.is-bad button').waitFor(); down = false; await c.locator('.is-bad button').click(); await c.locator('.me:not(.is-wait)', { hasText: 'ราคา <b>&?' }).waitFor(); assert.equal(await c.locator('.me', { hasText: 'ราคา' }).count(), 1); assert.equal(msgs.length, 1)
        assert.equal(await c.locator('.us', { hasText: 'สนใจ เว็บ' }).count(), 1); await c.locator('.us', { hasText: 'ได้รับแล้ว' }).waitFor(); await c.locator('[name=email]').fill('nobody@example.com'); await c.locator('.cw__mail .btn').click(); await c.locator('.cw__note').waitFor(); assert.equal(mail, 'nobody@example.com'); add(false, 'ตอบจากร้าน'); await c.locator('.us', { hasText: 'ตอบจากร้าน' }).waitFor({ timeout: 8000 })
        assert.ok(await c.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && e.querySelector(':scope > form').getBoundingClientRect().bottom <= innerHeight + 1 }), 'หลุดจอ'); await p.keyboard.press('Escape'); assert.equal(await c.isVisible(), false)
        add(false, 'ตอบเพิ่ม'); await p.reload(); await p.locator('.chat.is-new').waitFor(); await p.locator('.chat').click(); await c.locator('.us', { hasText: 'ตอบเพิ่ม' }).waitFor(); assert.equal(await c.locator('.us', { hasText: 'ได้รับแล้ว' }).count(), 0); await p.locator('.chat:not(.is-new)').waitFor(); assert.equal(await p.locator('a[href*="m.me"]:not(footer a)').count(), 0); await done()
      }),
      ok(`${w} คลิป: เล่นเอง หยุดได้`, async () => {
        const { p, done } = await open(w); await p.goto(G + '/p/trip-web'); await p.locator('[data-clip]').first().scrollIntoViewIfNeeded(); await p.waitForFunction(() => document.querySelector('[data-clip]').currentTime > .3, null, { timeout: 15000 }); await p.locator('.clip').first().click(); assert.ok(await p.evaluate(() => document.querySelector('[data-clip]').paused)); await done()
      }),
      ok(`${w} skeleton: ขึ้นตอนรอ หายเมื่อข้อมูลมา ช่องไม่กระโดด`, async () => {
        const { p, done } = await open(w, { cart: ['trip-web'], sale: 'trip-web', slow: 1 }); await p.goto(G + '/cart', { waitUntil: 'domcontentloaded' }); const top = (s) => p.locator(s).first().evaluate((e) => e.getBoundingClientRect().top); await p.locator('#cart .sk-row').first().waitFor({ timeout: 1400 }); const y = await top('#cart .sk-row'); await p.locator('#cart .lines li').first().waitFor(); assert.ok(Math.abs((await top('#cart .lines li')) - y) < 8, 'รายการในตะกร้ากระโดด'); assert.equal(await p.locator('#cart .sk-row').count(), 0)
        await p.goto(G, { waitUntil: 'domcontentloaded' }); await p.locator('.set--sk').waitFor({ state: 'attached', timeout: 1400 }); const h = await p.locator('#set').evaluate((e) => e.offsetHeight); await p.locator('.set .fan').waitFor({ state: 'attached' }); const d = Math.abs((await p.locator('#set').evaluate((e) => e.offsetHeight)) - h); assert.ok(d < 90, `ก้อนเหมาขยับ ${d}px`); await done()
      }),
      ok(`${w} เปิดขายแล้ว: ใส่ตะกร้า → กรอกอีเมลผิด → แก้ → ส่งไปจ่ายเงิน`, async () => {
        const { p, done } = await open(w, { cart: ['trip-web'], sale: 'trip-web' }); let sent; await p.route('**/api/shop/checkout', (r) => { sent = r.request().postDataJSON(); return r.fulfill({ json: { url: G + '/terms' } }) })
        await p.goto(G + '/cart'); const f = p.locator('form.pay'); await f.waitFor(); await f.locator('[name=email]').fill('ผิด'); await f.locator('button.btn').click(); assert.ok(await p.locator('span.err').count(), 'ไม่เตือนอีเมลผิด'); assert.equal(sent, undefined)
        await f.locator('[name=email]').fill('nobody@example.com'); assert.equal(await f.locator('[name=promo]').isChecked(), false); await f.locator('[name=terms]').check({ force: true }); await f.locator('button.btn').click(); await p.waitForURL('**/terms'); assert.deepEqual(sent.slugs, ['trip-web']); assert.equal(sent.email, 'nobody@example.com'); assert.equal(sent.promo, false); await done()
      }),
    ])
  }
  await ok('แชต: คำถามอยู่แถวเดียว ซ่อนตอนพิมพ์ · มือถือหน้าหลังไม่เลื่อน', async () => { for (const w of [390, 1280]) { const { p, done } = await open(w); await p.goto(G + '/p/usable-web'); await p.locator('.chat').click(); const q = p.locator('.cw__q'), t = p.locator('.cw textarea'); await q.locator('button').first().waitFor(); assert.ok((await q.boundingBox()).height < 70, 'คำถามเกินแถวเดียว'); await t.fill('ถาม'); assert.equal(await q.isVisible(), false); await t.fill(''); await t.blur(); assert.ok(await q.isVisible()); if (w < 721) assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden')
    // iOS ดึงหน้าลงจนเด้ง = offsetTop ติดลบ: หน้าต่างต้องไม่ลอย · แป้นพิมพ์เด้งจริง = ต้องยกขึ้น
    if (w < 721) { const gap = (top, h) => p.evaluate(([top, h]) => { const v = visualViewport; Object.defineProperty(v, 'offsetTop', { value: top, configurable: true }); Object.defineProperty(v, 'height', { value: innerHeight - h, configurable: true }); v.dispatchEvent(new Event('scroll')); return Math.round(innerHeight - document.querySelector('.cw').getBoundingClientRect().bottom) }, [top, h]); await p.waitForTimeout(500); assert.equal(await gap(-250, 0), 0); await t.focus(); assert.equal(await gap(-250, 0), 0); assert.equal(await gap(0, 300), 300) }
    await done() } })
  await ok('แชต: เปิดขายแล้ว ไม่ตอบว่ายังไม่เปิด', async () => { const { p, done } = await open(1280, { sale: 'usable-web' }); await p.goto(G + '/terms'); await p.locator('.chat').click(); await p.waitForTimeout(600); assert.equal(await p.locator('.cw__q button', { hasText: 'เปิดขายเมื่อไหร่' }).count(), 0); assert.equal(await p.locator('.cw__q button').count(), 3); await done() })
  await ok('เลิกรับข่าว: ต้องกดเอง แล้วบอกว่าเลิกแล้ว', async () => { const { p, done } = await open(390); let n = 0; await p.route('**/api/shop/news/**', (r) => { n++; return r.fulfill({ json: { ok: true } }) }); await p.goto(G + '/?unsub=a.b'); const go = p.locator('dialog button', { hasText: 'เลิกรับข่าว' }); await go.waitFor(); assert.equal(n, 0); await go.click(); await p.locator('dialog', { hasText: 'เลิกแล้ว' }).waitFor(); assert.equal(n, 1); await done() })
  await ok('ร้านล่ม: หน้าแรกยังใช้ได้ skeleton ไม่ค้าง', async () => { const { p, done } = await open(1280); await p.route('**/api/shop/products', (r) => r.abort()); await p.goto(G, { waitUntil: 'load' }); await p.waitForTimeout(500); assert.equal(await p.locator('.set--sk').count(), 0); assert.ok((await p.locator('#shelf .book').count()) >= 7); await done() })
} finally { await b.close() }
console.log(bad.length ? `\nไม่ผ่าน ${bad.length} ข้อ ห้าม push` : '\nผ่านทุกข้อ'); process.exitCode = bad.length ? 1 : 0
