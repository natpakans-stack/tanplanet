// กราฟิกเทียบทรายแดง/ขาว: node sand.mjs → img/<slug>/sand-colors(-en).webp
import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import { pathToFileURL, fileURLToPath } from 'url'
import path from 'path'
import { execFileSync } from 'child_process'
const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(here, '../../../../tanplanet-sites/myfolio/blog/img/south-vietnam-saigon-mui-ne-dalat')
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })
for (const lang of ['th', 'en']) {
  await p.goto(pathToFileURL(path.join(here, 'sand.html')).href + '?lang=' + lang, { waitUntil: 'networkidle' })
  await p.evaluate(() => document.fonts.ready)
  const png = path.join(here, `sand-${lang}.png`); await p.screenshot({ path: png })
  const webp = path.join(out, `sand-colors${lang === 'en' ? '-en' : ''}.webp`)
  execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1200,900),Image.LANCZOS).save(sys.argv[2],"WEBP",quality=84,method=6)', png, webp])
  console.log('ok', webp)
}
await b.close()
