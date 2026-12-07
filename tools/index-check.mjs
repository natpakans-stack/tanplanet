// เฟส 2 ของ index-notify: ทุกเช้าถาม Google (URL Inspection API) ว่าหน้าที่เพิ่มเข้า repo ครบ 3 / 7 / 14 วันพอดี index แล้วหรือยัง
// ส่งแค่ผลสรุปเข้า Telegram (Tan's Tasks ห้อง alert) · ทุกเช้าส่ง sitemap ให้ Google ด้วย (ปุ่ม Request indexing ไม่มี API)
// ไม่มี state: นับวันจาก commit ที่เพิ่มไฟล์ (git log --diff-filter=A) → แต่ละหน้าถูกถามแค่ 3 ครั้งในชีวิต
// ใช้: node tools/index-check.mjs   · ทดสอบ logic เลือกวัน: node tools/index-check.mjs --test
// env: GSC_SA_KEY (JSON key ของ gsc-reader@tanplanet-seo · สิทธิ์ Full ใน Search Console — ต้อง Full ถึงส่ง sitemap ได้) · TELEGRAM_BOT_TOKEN · TELEGRAM_CHAT_ID · DRY=1
import { execFileSync } from 'node:child_process'
import { createSign } from 'node:crypto'
import { toUrl, MYFOLIO, PROJECTS, BLOG } from './index-notify.mjs'

const SITE = 'sc-domain:tanplanet.work'
const CHECK_DAYS = [3, 7, 14]
const DAY = 86400_000

/** หน้าใหม่ที่อายุครบวันตรวจพอดีวันนี้ → [{ url, days }] */
export function due(added, now = Date.now()) {
  return added.map(({ url, at }) => ({ url, days: Math.floor((now - at) / DAY) })).filter((x) => CHECK_DAYS.includes(x.days))
}

if (process.argv[2] === '--test') {
  const now = Date.UTC(2026, 11, 10, 2)
  const r = due([{ url: 'a', at: now - 3 * DAY - 3600_000 }, { url: 'b', at: now - 5 * DAY }, { url: 'c', at: now - 14 * DAY }], now)
  if (JSON.stringify(r.map((x) => x.url)) !== '["a","c"]') throw new Error(JSON.stringify(r))
  console.log('ok'); process.exit(0)
}

// ไฟล์ HTML ที่ถูกเพิ่มใน 15 วันล่าสุด + เวลา commit ที่เพิ่ม (ครั้งแรก)
const log = execFileSync('git', ['log', '--since=15 days ago', '--diff-filter=A', '--name-only', '--format=@%ct'], { encoding: 'utf8' })
const seen = new Map(); let at = 0
for (const line of log.split('\n')) {
  if (line.startsWith('@')) { at = Number(line.slice(1)) * 1000; continue }
  const url = line && toUrl(line.trim())
  if (url) seen.set(url, at) // log เรียงใหม่→เก่า · ทับด้วยอันเก่ากว่า = เวลาที่เพิ่มครั้งแรก
}
// PROBE=<url> = ตรวจ URL นี้ทันที (ทดสอบการต่อ Google · ไม่ส่ง Telegram)
const todo = process.env.PROBE ? [{ url: process.env.PROBE, days: 0 }] : due([...seen].map(([url, at]) => ({ url, at })))
console.log(`หน้าใหม่ 15 วัน: ${seen.size} · ถึงวันตรวจ: ${todo.length}`)

const key = process.env.GSC_SA_KEY && JSON.parse(process.env.GSC_SA_KEY)
if (!key) { console.log('ไม่มี GSC_SA_KEY — ข้าม'); process.exit(0) }

// service account → access token (JWT RS256 · ไม่ใช้ SDK) · scope webmasters (เต็ม) = ส่ง sitemap ได้ · ต้องให้สิทธิ์ "Full" ใน Search Console
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url')
const iat = Math.floor(Date.now() / 1000)
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/webmasters', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 })}`
const jwt = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`
const tok = await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
})).json()
if (!tok.access_token) throw new Error(`ขอ token ไม่ได้: ${tok.error_description || tok.error}`)

// ทุกเช้าส่ง sitemap ให้ Google อ่านใหม่ (lastmod ในไฟล์บอกว่าหน้าไหนเปลี่ยน) — ทางอัตโนมัติที่ Google เปิดให้
// ponytail: ส่งทุกวันแม้ไม่เปลี่ยน (ไม่มีผลเสีย) · ปุ่ม "Request indexing" ไม่มี API สำหรับหน้าบล็อก
const SITEMAPS = [`${MYFOLIO}/sitemap.xml`, `${PROJECTS}/sitemap.xml`, `${BLOG}/sitemap.xml`]
const smFail = []
if (!process.env.PROBE && !process.env.DRY) for (const sm of SITEMAPS) {
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/sitemaps/${encodeURIComponent(sm)}`, { method: 'PUT', headers: { authorization: `Bearer ${tok.access_token}` } })
  console.log('ส่ง sitemap', sm, '→', r.status)
  if (!r.ok) smFail.push(`${sm} (${r.status} ${(await r.json().catch(() => ({}))).error?.message || ''})`)
}
if (!todo.length && !smFail.length) process.exit(0)

const missing = [], ok = []
for (const { url, days } of todo) {
  const r = await (await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST', headers: { authorization: `Bearer ${tok.access_token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ inspectionUrl: url, siteUrl: SITE }),
  })).json()
  const s = r.inspectionResult?.indexStatusResult
  console.log(days, 'วัน', url, '→', s?.verdict ?? r.error?.message, s?.coverageState ?? '')
  if (s?.verdict === 'PASS') ok.push(url)
  else if (!/noindex/i.test(s?.coverageState || '')) missing.push({ url, days, why: s?.coverageState || r.error?.message || 'ไม่ทราบ' })
}

// แทนไม่ต้องลงมือ — sitemap ส่งอัตโนมัติทุกเช้า · Telegram ส่งแค่ผลสรุป
const { TELEGRAM_BOT_TOKEN: tk, TELEGRAM_CHAT_ID: chat } = process.env
if ((ok.length || missing.length || smFail.length) && tk && chat && !process.env.DRY && !process.env.PROBE) {
  const text = `📊 <b>ผล Google index วันนี้</b>\nตรวจ ${ok.length + missing.length} หน้า · ✅ index แล้ว ${ok.length} · ⏳ ยังรอ ${missing.length}` +
    (missing.length ? '\nส่ง sitemap ให้ Google อ่านใหม่แล้ว รอ Google เข้ามาเก็บเอง ไม่ต้องทำอะไร' : '') +
    (smFail.length ? `\n⚠️ ส่ง sitemap ไม่ผ่าน: ${smFail.join(' · ')}` : '')
  const r = await fetch(`https://api.telegram.org/bot${tk}/sendMessage`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, message_thread_id: Number(process.env.TELEGRAM_THREAD_ID) || undefined, text, parse_mode: 'HTML' }),
  })
  console.log('Telegram', r.status)
}
