// เปิดร้านในเครื่อง :4600 เหมือนบน Vercel (cleanUrls + /p/<slug>) · /api/* ส่งต่อไปหลังบ้าน (CMS_URL · ค่าเริ่ม :4100) · รัน: node tools/shop-dev.mjs
import { createServer, request } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
process.env.CMS_URL ??= 'http://localhost:4100'
const root = path.resolve(import.meta.dirname, '../tanplanet-sites/shop'), { default: product } = await import(path.join(root, 'api/p.js')), { default: sitemap } = await import(path.join(root, 'api/sitemap.js'))
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain' }
createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), m = p.match(/^\/p\/([^/]+)$/)
  if (m) { req.url = `/api/p?slug=${encodeURIComponent(m[1])}`; return product(req, res) }
  if (p === '/sitemap.xml') return sitemap(req, res)
  if (p.startsWith('/api/')) return req.pipe(request(process.env.CMS_URL + req.url, { method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res) }).on('error', () => res.writeHead(502).end()))
  const f = path.join(root, p === '/' ? 'index.html' : path.extname(p) ? p : `${p}.html`)
  const ok = f.startsWith(root + path.sep) && (await readFile(f).catch(() => null))
  res.writeHead(ok ? 200 : 404, { 'content-type': ok ? TYPE[path.extname(f)] ?? 'application/octet-stream' : TYPE['.html'], 'cache-control': 'no-store' }).end(ok || (await readFile(path.join(root, '404.html'))))
}).listen(Number(process.env.PORT ?? 4600), '127.0.0.1', function () { console.log(`http://localhost:${this.address().port}`) })
