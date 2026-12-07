// หลัง push: หน้า HTML ที่เพิ่ม/แก้ → แจ้ง IndexNow (Bing/Yandex/…) (ไม่แจ้ง Telegram)
// Google ไม่มี API ให้ขอ index บทความ (Indexing API ใช้ได้แค่ JobPosting/BroadcastEvent) → หน้าใหม่ต้องกดมือ · หน้าแก้ปล่อย sitemap + IndexNow
// ใช้: node tools/index-notify.mjs <before-sha> <after-sha>   · ทดสอบการแปลง path → URL: node tools/index-notify.mjs --test
// env: TELEGRAM_BOT_TOKEN · TELEGRAM_CHAT_ID (ไม่มี = ข้าม Telegram) · DRY=1 = พิมพ์อย่างเดียว ไม่ส่ง
// ponytail: เฟส 2 (ตรวจสถานะผ่าน URL Inspection API แล้วเตือนหน้าที่ครบ 3 วันยังไม่ index) รอ service account
import { execFileSync } from 'node:child_process'

const KEY = 'cbe555df5f595db58fac93b0d7b2e858' // ไฟล์ <KEY>.txt อยู่ที่ราก myfolio และ projects แล้ว
export const MYFOLIO = 'https://myfolio.tanplanet.work', PROJECTS = 'https://projects.tanplanet.work', BLOG = 'https://blog.tanplanet.work'
const SKIP = /(^|\/)(404|_draft-[^/]*|index\.framer-original)\.html$|^_case-src\/|^tools\//

/** path ในรีโป → URL บนเว็บ · ไม่ใช่หน้าเว็บ = null */
export function toUrl(f) {
  if (!f.endsWith('.html') || SKIP.test(f)) return null
  // บล็อกย้ายไป blog.tanplanet.work (3 ธ.ค. 2026) · myfolio/blog/x → 301 ไปที่นั่น
  let m = f.match(/^tanplanet-sites\/myfolio\/(en\/)?blog\/([^/]+)\.html$/)
  if (m) return `${BLOG}/${m[1] || ''}${m[2]}`
  m = f.match(/^tanplanet-sites\/myfolio\/(.+)\.html$/)
  if (m) return `${MYFOLIO}/${m[1].replace(/(^|\/)index$/, '$1')}`.replace(/\/$/, '') || MYFOLIO
  if (f === 'index.html' || f === 'en/index.html') return `${PROJECTS}/${f.replace('index.html', '')}`
  m = f.match(/^((?:en\/)?[^/]+)\/index\.html$/) // หน้าผลงาน 1 ชั้น (en/ ได้) · แอปที่ซ้อนลึกกว่านั้นไม่ใช่หน้าที่ต้อง index
  if (m && !f.startsWith('tanplanet-sites/')) return `${PROJECTS}/${m[1]}/`
  return null
}

const MAIN = process.argv[1]?.endsWith('index-notify.mjs') // ถูก import จาก index-check.mjs = ใช้แค่ toUrl ไม่รันส่วนล่าง
if (MAIN && process.argv[2] === '--test') {
  const eq = (a, b) => { if (a !== b) throw new Error(`${a} !== ${b}`) }
  eq(toUrl('tanplanet-sites/myfolio/blog/dream-faculty.html'), `${BLOG}/dream-faculty`)
  eq(toUrl('tanplanet-sites/myfolio/en/blog/dream-faculty.html'), `${BLOG}/en/dream-faculty`)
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

  // ponytail: ไม่แจ้ง Telegram แล้ว — แทนไม่ต้องกดเอง · index-check ส่งผลสรุปแทน
}
