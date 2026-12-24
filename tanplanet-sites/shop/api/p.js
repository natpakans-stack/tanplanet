// /p/<slug> — หน้าสินค้า สร้างที่เซิร์ฟเวอร์จากหลังบ้าน (Google และ preview ลิงก์เห็นชื่อ รูป ราคา) · CDN จำ 60 วินาที
import { readFile } from 'node:fs/promises'
import { HEADER, TAIL } from './_shell.js'

const CMS = process.env.CMS_URL || 'https://tanplanet-cms.vercel.app', SITE = 'https://shop.tanplanet.work'
const TOPIC = { clip: 'คลิป', ai: 'ระบบ AI', web: 'เว็บและแอป', other: 'เรื่องอื่น' }
// ชนิดสินค้าที่ไม่ใช่หนังสือ: รูปสัดส่วนไหนก็ได้ (class fit = เห็นทั้งรูป)
const fit = (p) => (p.kind === 'ebook' ? '' : ' class="fit"')
const SAMPLE = { ebook: 'ทดลองอ่าน', tool: 'ดูเดโม' }
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const baht = (n) => (n ? `฿${n.toLocaleString('en-US')}` : 'ฟรี')
const abs = (u) => (u.startsWith('/') ? SITE + u : u)
// ภาพตอนแชร์ลิงก์: 7 เล่มแรกมีแนวนอน 1200×630 (tools/shop-og.mjs) · สินค้าที่เพิ่มทีหลังใช้รูปปก
const share = (u) => { const m = u.match(/\/covers\/([a-z0-9-]+)\.webp$/); return m ? `${SITE}/og/${m[1]}.jpg` : abs(u) }
const book = (p) => `<li><a class="book" href="/p/${esc(p.slug)}"><img${fit(p)} src="${esc(p.cover)}" alt="" width="375" height="500" loading="lazy">${esc(p.title)}${p.desc ? `<span class="gain">${esc(p.desc)}</span>` : ''}${p.status === 'SALE' ? `<span class="price">${baht(p.price)}${p.fullPrice ? ` <s>${baht(p.fullPrice)}</s>` : ''}</span>` : '<span class="price soon">เร็ว ๆ นี้</span>'}</a></li>`

// ผลงาน/บทความของเรื่องนั้น — แหล่งเดียวคือ index.html (แก้ที่นั่นที่เดียว หน้าสินค้าเปลี่ยนตาม)
let home
async function related(topic) {
  home ??= await readFile(new URL('../index.html', import.meta.url), 'utf8')
  return home.match(new RegExp(`<article id="${topic}">.*?(<div class="more">.*?</div>)</article>`, 's'))?.[1] ?? ''
}

// รูปเดียว = ภาพนิ่ง · หลายรูป = เลื่อน/ปัดดู + รูปย่อ (shop.js) ไม่มี JS ก็ยังเลื่อนได้
function media(p) {
  const any = p.kind === 'ebook' ? '' : ' any', shots = p.images ?? [p.cover]
  if (shots.length < 2) return `<img class="pd__cover${any}" src="${esc(p.cover)}" alt="${esc(p.title)}" width="750" height="1000" fetchpriority="high">`
  return `<div class="pd__media${any}"><div class="shots" tabindex="0" role="region" aria-label="รูปสินค้า ${shots.length} รูป เลื่อนดูได้">${shots.map((u, i) => `<img src="${esc(u)}" alt="${esc(p.title)} รูปที่ ${i + 1}" width="750" height="1000" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join('')}</div>
<div class="thumbs">${shots.map((u, i) => `<button type="button" aria-label="ดูรูปที่ ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${esc(u)}" alt="" width="75" height="100" loading="lazy"></button>`).join('')}</div></div>`
}

// รายละเอียดจากหลังบ้าน (markdown) → หน้าเล่าเรื่อง · รูปแบบดูจากของในหัวข้อ ไม่ต้องมีช่องพิเศษในหลังบ้าน
// ## + รูป = แถวภาพคู่ข้อความ (อันแรก = แผงสีของเล่ม) · ## + 1. 2. = แถบขั้นตอน · ## + ### = สารบัญกดเปิด · ## + ลิงก์งานเรา = การ์ดอ่านต่อ · นอกนั้น = หัวข้อซ้าย เนื้อหาขวา
const pic = (t, top) => { const k = t.match(/\/story\/([\w-]+)\.webp/)?.[1]
  return CLIP.has(k) ? `<video src="/story/${k}.mp4" poster="/story/${k}.webp" width="960" height="860" muted loop playsinline preload="none" data-clip aria-label="${t.match(/alt="([^"]*)"/)?.[1] ?? ''}"></video><button type="button" class="clip" aria-label="หยุดคลิป"></button>`
    : t.replace('<img', `<img width="1200" height="900" ${top ? '' : 'loading="lazy" '}decoding="async"`) }
// ยังไม่เปิดขายก็ต้องมีทางไปต่อ: อ่านตัวอย่างก่อน (ถ้ามี) แล้วทักเพจให้บอกวันเปิดขาย
const soon = (p) => { const ask = (line) => `<a class="btn${line ? ' btn--line' : ''}" href="https://m.me/61593379727249?ref=${encodeURIComponent(p.slug)}&amp;text=${encodeURIComponent(`สนใจ "${p.title}" เปิดขายแล้วบอกด้วยนะ`)}" target="_blank" rel="noopener">บอกฉันเมื่อเปิดขาย</a>`
  return p.sampleUrl ? `<a class="btn" href="${esc(p.sampleUrl)}">อ่านตัวอย่างฟรี</a>${ask(1)}` : `${ask()}<a class="btn btn--line" href="/#shelf">ดูเล่มอื่น</a>` }
const CLIP = new Set(['trip-web-1']) // ภาพที่มีคลิปหน้าจอจริงคู่กัน: /story/<ชื่อ>.mp4 (ภาพเดิมเป็นปกคลิป)
const TINT = { 'youtube-channel': ['#dc2616', '#fff'], 'clip-covers': ['#0a30b4', '#fff'], 'faceless-clips': ['#1b1218', '#fff'], 'ai-routine': ['#0a3828', '#fff'], 'money-coach': ['#f9e4c9', '#1f2f63'], 'usable-web': ['#1d1026', '#fff'], 'trip-web': ['#0b5f4d', '#fff'] }
const thumb = (u) => { const m = u.match(/^https:\/\/(projects|blog)\.tanplanet\.work\/([a-z0-9-]+)\/?$/); return m && (m[1] === 'blog' ? `https://myfolio.tanplanet.work/blog/covers/${m[2]}.webp` : `https://projects.tanplanet.work/pj/covers/${m[2]}-th.webp`) }
function sell(h, slug) {
  if (!h) return ''
  let n = 0
  const one = (s) => {
    // ภาษาไทยเว้นวรรค = จบวลี ให้ขึ้นบรรทัดใหม่ตรงนั้นก่อน
    const m = s.match(/^(<h2.*?<\/h2>)(.*)$/s), head = (m?.[1] ?? '').replace(/>([^<]+)</, (_, t) => `>${t.split(' ').map((w) => `<span>${w}</span>`).join(' ')}<`), rest = m?.[2] ?? s, img = rest.match(/<p>(<img [^>]*>)<\/p>/)
    if (img) {
      const top = !n++, [c, on] = TINT[slug] ?? ['#ececef', '#1f1f1f']
      return `<section class="st${top ? ' st--top' : n % 2 ? ' st--r' : ''}"${top ? ` style="--c:${c};--on:${on}"` : ''}><div class="st__pic">${pic(img[1], top)}</div><div class="prose">${head}${rest.replace(img[0], '')}</div></section>`
    }
    if (rest.includes('<h3')) return `<section class="toc" id="toc">${head}<div>${rest.split(/(?=<h3)/).filter((x) => x.trim()).map((x, i) => { const k = x.match(/^<h3[^>]*>(.*?)<\/h3>(.*)$/s); return k ? `<details${i ? '' : ' open'}><summary><i>${i + 1}</i><span>${k[1]}</span></summary>${k[2]}</details>` : x }).join('')}</div></section>`
    const links = [...rest.matchAll(/<li><a href="([^"]+)">(.*?)<\/a>(.*?)<\/li>/gs)]
    if (links.length && links.every((l) => thumb(l[1]))) return `<section class="reads">${head}<ul>${links.map(([, u, t, d]) => `<li><a href="${u}"><img src="${thumb(u)}" alt="" width="640" height="336" loading="lazy" decoding="async"><b>${t}</b><span>${d.trim()}</span></a></li>`).join('')}</ul></section>`
    if (/^\s*<ol>/.test(rest)) return `<section class="steps">${head}${rest}</section>`
    return `<section class="row">${head}<div class="prose">${rest}</div></section>`
  }
  return `<div class="sell">${h.split(/(?=<h2)/).filter((s) => s.trim()).map(one).join('')}</div>`
}

// คำพูดจริงจากคนอ่าน (หลังบ้าน › สินค้า) · ไม่ใส่ดาวรวมใน JSON-LD เพราะร้านไม่ได้เก็บคะแนน
const reviews = (r = []) => (r.length ? `<section class="sec"><h2>คนที่อ่านแล้ว</h2><ul class="says">${r.map((x) => `<li><blockquote>${esc(x.text)}</blockquote><p><b>${esc(x.name)}</b>${x.role ? `<span>${esc(x.role)}</span>` : ''}${x.free ? '<span>ได้เล่มฟรีเพื่อรีวิว</span>' : ''}</p></li>`).join('')}</ul></section>` : '')
const proofLine = (x) => [x?.buyers && `${x.buyers.toLocaleString('en-US')} คนมีเล่มนี้แล้ว`, x?.reads && `ทดลองอ่านแล้ว ${x.reads.toLocaleString('en-US')} ครั้ง`].filter(Boolean).join(' · ')

export function render(p, work) {
  const sale = p.status === 'SALE', url = `${SITE}/p/${p.slug}`, desc = p.desc || `${p.title} สินค้าดิจิทัลจาก tanplanet`
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: desc, ...(p.cover ? { image: (p.images ?? [p.cover]).map(abs) } : {}), url, brand: { '@type': 'Brand', name: 'tanplanet' }, ...(sale ? { offers: { '@type': 'Offer', price: p.price, priceCurrency: 'THB', availability: 'https://schema.org/InStock', url } } : {}) }
  const story = sell(p.bodyHtml, p.slug), more = [story.includes('id="toc"') && '<a class="link" href="#toc">ดูสารบัญ</a>', p.sampleUrl && sale && `<a class="link" href="${esc(p.sampleUrl)}"${p.sampleUrl.startsWith('/') ? '' : ' target="_blank" rel="noopener"'}>${SAMPLE[p.kind] ?? 'ดูตัวอย่าง'}</a>`].filter(Boolean)
  const specs = p.specs.map((s) => [esc(s.k), s.v])
  const parts = p.parts ?? [], out = parts.filter((x) => x.status === 'SALE').length
  const facts = sale && p.kind !== 'bundle' ? [['ชนิดไฟล์', p.types.join(', ')], ...specs, ['จำนวนไฟล์', p.fileCount > 1 ? p.fileCount : ''], ['การรับสินค้า', 'ลิงก์ทางอีเมล']].filter(([, v]) => v) : specs
  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} · tanplanet Shop</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:type" content="product"><meta property="og:url" content="${url}"><meta property="og:description" content="${esc(desc)}">${p.cover ? `<meta property="og:image" content="${esc(share(p.cover))}"><meta property="og:image:alt" content="${esc(p.title)}">` : ''}<meta property="og:site_name" content="tanplanet Shop"><meta property="og:locale" content="th_TH"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Thai:wght@400;500;600&display=swap">
<link rel="stylesheet" href="/shop.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${HEADER}
<main class="wrap in">
<p class="crumb"><a href="/#shelf">ร้านค้า</a> / <a href="/#${p.topic === 'other' ? 'shelf' : p.topic}">${TOPIC[p.topic]}</a></p>
<div class="pd">${media(p)}
<div><h1>${esc(p.title)}</h1>${p.descHtml ? `<div class="pd__lead prose">${p.descHtml}</div>` : ''}${proofLine(p.proof) ? `<p class="proof">${proofLine(p.proof)}</p>` : ''}
${sale ? `<p class="pd__price">${baht(p.price)}${p.fullPrice ? `<s>${baht(p.fullPrice)}</s><small>ประหยัด ${baht(p.fullPrice - p.price)}</small>` : ''}</p>
<div class="acts"><button type="button" class="btn" data-buy="${esc(p.slug)}">${p.price ? 'ซื้อเลย' : 'รับฟรีทางอีเมล'}</button><button type="button" class="btn btn--line" data-add="${esc(p.slug)}">ใส่ตะกร้า</button></div>
${out < parts.length ? `<p class="note"><b>อ่านได้ทันที ${out} เล่ม อีก ${parts.length - out} เล่มได้เองเมื่อออก ไม่ต้องจ่ายเพิ่ม</b></p>` : ''}${(p.sets ?? []).map((s) => `<a class="upsell" href="/p/${esc(s.slug)}"><span><b>${esc(s.title)} ${baht(s.price)}</b>ได้ครบ ${s.parts.length} เล่ม รวมเล่มนี้</span><i aria-hidden="true">→</i></a>`).join('')}
<p class="note">ชำระแล้วรับลิงก์ดาวน์โหลดทางอีเมล ไม่ต้องสมัครสมาชิก · <a class="link" href="/terms">เงื่อนไขการซื้อ</a></p>` : `${p.price ? `<p class="pd__price">${baht(p.price)}</p>` : ''}<div class="acts">${soon(p)}</div><p class="note">ยังไม่เปิดขาย ทักเพจทิ้งไว้ เปิดเมื่อไหร่ผมทักกลับ · <a class="link" href="https://myfolio.tanplanet.work/contact">รีบใช้ ให้ผมทำให้</a></p>`}
${more.length ? `<p class="more2">${more.join('')}</p>` : ''}
${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
<p class="share__h" id="sh">แชร์</p><div class="share" data-share role="group" aria-labelledby="sh"></div>
</div></div>
${parts.length ? `<section class="sec"><h2>ในชุดมี ${parts.length} เล่ม</h2><ul class="books books--in">${parts.map(book).join('')}</ul></section>` : ''}
${story}
${reviews(p.reviews)}
${work && !story.includes('class="reads"') ? `<section class="sec">${work.replace(/h4>/g, 'h2>')}</section>` : ''}
${p.more.length ? `<section class="sec"><h2>สินค้าอื่น</h2><ul class="books">${p.more.map(book).join('')}</ul></section>` : ''}${TAIL}`
}

export default async function handler(req, res) {
  const slug = new URL(req.url, SITE).searchParams.get('slug') ?? ''
  const send = (status, html, cache) => { res.statusCode = status; res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', cache); res.end(html) }
  const r = /^[a-z0-9-]{1,80}$/.test(slug) ? await fetch(`${CMS}/api/shop/products/${slug}`, { signal: AbortSignal.timeout(10_000) }).catch(() => ({ status: 502 })) : { status: 404 }
  if (r.status === 200) { const p = await r.json(); return send(200, render(p, await related(p.topic)), 'public, max-age=0, s-maxage=60, stale-while-revalidate=600') }
  const missing = r.status === 404
  send(missing ? 404 : 503, `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${missing ? 'ไม่พบสินค้านี้' : 'ร้านขัดข้องชั่วคราว'}</title><link rel="stylesheet" href="/shop.css"></head><body>${HEADER}<main class="wrap in"><h1>${missing ? 'ไม่พบสินค้านี้' : 'ร้านขัดข้องชั่วคราว'}</h1><p class="pd__lead">${missing ? 'ลิงก์อาจเปลี่ยนไป หรือสินค้านี้ไม่มีแล้ว' : 'ลองโหลดหน้านี้ใหม่อีกครั้งในอีกสักครู่'}</p><p class="acts">${missing ? '' : '<a class="btn" href="">ลองอีกครั้ง</a>'}<a class="btn${missing ? '' : ' btn--line'}" href="/#shelf">ดูสินค้าทั้งหมด</a></p>${missing ? '<div data-picks></div>' : ''}${TAIL}`, 'no-store')
}
