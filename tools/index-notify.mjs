// หลัง push: หน้า HTML ที่เพิ่ม/แก้ → แจ้ง IndexNow (Bing/Yandex/…) + ส่งรายการหน้าใหม่เข้า Telegram ให้กด Request indexing ใน Search Console
// Google ไม่มี API ให้ขอ index บทความ (Indexing API ใช้ได้แค่ JobPosting/BroadcastEvent) → หน้าใหม่ต้องกดมือ · หน้าแก้ปล่อย sitemap + IndexNow
// ใช้: node tools/index-notify.mjs <before-sha> <after-sha>   · ทดสอบการแปลง path → URL: node tools/index-notify.mjs --test
// env: TELEGRAM_BOT_TOKEN · TELEGRAM_CHAT_ID (ไม่มี = ข้าม Telegram) · DRY=1 = พิมพ์อย่างเดียว ไม่ส่ง
// ponytail: เฟส 2 (ตรวจสถานะผ่าน URL Inspection API แล้วเตือนหน้าที่ครบ 3 วันยังไม่ index) รอ service account
import { execFileSync } from 'node:child_process'

const KEY = 'cbe555df5f595db58fac93b0d7b2e858' // ไฟล์ <KEY>.txt อยู่ที่ราก myfolio และ projects แล้ว
const MYFOLIO = 'https://myfolio.tanplanet.work', PROJECTS = 'https://projects.tanplanet.work'
const SKIP = /(^|\/)(404|_draft-[^/]*|index\.framer-original)\.html$|^_case-src\/|^tools\//

/** path ในรีโป → URL บนเว็บ · ไม่ใช่หน้าเว็บ = null */
export function toUrl(f) {
  if (!f.endsWith('.html') || SKIP.test(f)) return null
  let m = f.match(/^tanplanet-sites\/myfolio\/(.+)\.html$/)
  if (m) return `${MYFOLIO}/${m[1].replace(/(^|\/)index$/, '$1')}`.replace(/\/$/, '') || MYFOLIO
  if (f === 'index.html' || f === 'en/index.html') return `${PROJECTS}/${f.replace('index.html', '')}`
  m = f.match(/^((?:en\/)?[^/]+)\/index\.html$/) // หน้าผลงาน 1 ชั้น (en/ ได้) · แอปที่ซ้อนลึกกว่านั้นไม่ใช่หน้าที่ต้อง index
  if (m && !f.startsWith('tanplanet-sites/')) return `${PROJECTS}/${m[1]}/`
  return null
}

const MAIN = process.argv[1]?.endsWith('index-notify.mjs') // ถูก import จาก index-check.mjs = ใช้แค่ toUrl ไม่รันส่วนล่าง
if (MAIN && process.argv[2] === '--test') {
  const eq = (a, b) => { if (a !== b) throw new Error(`${a} !== ${b}`) }
  eq(toUrl('tanplanet-sites/myfolio/blog/dream-faculty.html'), `${MYFOLIO}/blog/dream-faculty`)
  eq(toUrl('tanplanet-sites/myfolio/en/contact.html'), `${MYFOLIO}/en/contact`)
  eq(toUrl('tanplanet-sites/myfolio/index.html'), MYFOLIO)
  eq(toUrl('tanplanet-sites/myfolio/blog/_draft-x.html'), null)
  eq(toUrl('foodlab/index.html'), `${PROJECTS}/foodlab/`)
  eq(toUrl('en/foodlab/index.html'), `${PROJECTS}/en/foodlab/`)
  eq(toUrl('en/index.html'), `${PROJECTS}/en/`)
  eq(toUrl('megacoach/liff-app/index.html'), null)
  eq(toUrl('404.html'), null)
  console.log('ok'); process.exit(0)
}

if (MAIN) await main()

async function main() {
  const [before, after] = process.argv.slice(2)
  const diff = execFileSync('git', ['diff', '--name-status', '--diff-filter=AM', `${before}..${after}`], { encoding: 'utf8' })
  const added = [], changed = []
  for (const line of diff.trim().split('\n').filter(Boolean)) {
    const [st, f] = line.split('\t'); const u = toUrl(f)
    if (u) (st === 'A' ? added : changed).push(u)
  }
  const all = [...added, ...changed]
  console.log(`เพิ่ม ${added.length} · แก้ ${changed.length}`); added.forEach((u) => console.log('+', u))
  if (!all.length || process.env.DRY) return

  // IndexNow: แยกตาม host · ล่ม = แค่ log ไม่ทำให้ job ล้ม
  for (const host of [MYFOLIO, PROJECTS]) {
    const urlList = all.filter((u) => u.startsWith(host))
    if (!urlList.length) continue
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(host).host, key: KEY, keyLocation: `${host}/${KEY}.txt`, urlList }),
    }).catch((e) => ({ status: e.message }))
    console.log('IndexNow', new URL(host).host, urlList.length, '→', r.status)
  }

  // Telegram: แจ้งเฉพาะเมื่อมีหน้าใหม่ (หน้าแก้ Google มาเก็บเองจาก sitemap — ไม่ต้องรบกวน)
  const { TELEGRAM_BOT_TOKEN: tk, TELEGRAM_CHAT_ID: chat } = process.env
  if (added.length && tk && chat) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    const text = [`🆕 <b>หน้าใหม่ขึ้นเว็บ ${added.length} หน้า</b> — กด Request indexing ใน Search Console`,
      ...added.slice(0, 15).map((u) => `• ${esc(u)}`), added.length > 15 ? `…และอีก ${added.length - 15} หน้า` : '',
      changed.length ? `\nหน้าที่แก้ ${changed.length} หน้า แจ้ง IndexNow แล้ว` : '',
      '\n<a href="https://search.google.com/search-console/inspect?resource_id=sc-domain%3Atanplanet.work">เปิด URL inspection</a>'].filter(Boolean).join('\n')
    const r = await fetch(`https://api.telegram.org/bot${tk}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    })
    console.log('Telegram', r.status)
  }
}
