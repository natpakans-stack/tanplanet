// /sitemap.xml — หน้าคงที่ + สินค้าทุกชิ้นที่ขึ้นหน้าร้าน (เพิ่มในหลังบ้านแล้วมาเอง) · CDN จำ 1 ชั่วโมง
import { esc } from './_story.js'
const CMS = process.env.CMS_URL || 'https://tanplanet-cms.vercel.app', SITE = 'https://shop.tanplanet.work'

export const paths = (items) => ['/', ...items.map((p) => `/p/${p.slug}`), ...items.map((p) => p.sampleUrl).filter((u) => u?.startsWith('/')), '/terms']

export default async function handler(req, res) {
  const r = await fetch(`${CMS}/api/shop/products`, { signal: AbortSignal.timeout(10_000) }).catch(() => null)
  if (!r?.ok) { res.statusCode = 503; res.setHeader('retry-after', '600'); return res.end() }
  res.setHeader('content-type', 'application/xml; charset=utf-8'); res.setHeader('cache-control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400')
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths((await r.json()).items).map((u) => `<url><loc>${esc(SITE + u)}</loc></url>`).join('\n')}\n</urlset>\n`)
}
