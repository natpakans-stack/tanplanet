import { chromium } from '/Users/natpakansirirat/.claude/skills/playwright-skill/node_modules/playwright/index.mjs'
import { pathToFileURL } from 'url'
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 900, height: 800 }, deviceScaleFactor: 2 })
await p.goto(pathToFileURL(process.argv[2]).href, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
await (await p.$(process.argv[4]||'.phone')).screenshot({ path: process.argv[3] }); await b.close()
