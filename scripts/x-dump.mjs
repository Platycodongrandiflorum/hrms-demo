import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const outDir = process.argv[3] || '.shots/x'
const views = (process.argv[4] || '').split(',').filter(Boolean)
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] })
const p = await b.newPage()
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
await p.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 300))
fs.mkdirSync(outDir, { recursive: true })
const list = views.length ? views : await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-view]')].map((e) => e.getAttribute('data-view')))])
for (const v of list) {
  const r = await p.evaluate((v) => {
    S.view = v
    if (S.detailId === undefined) S.detailId = ''
    render()
    return { key: v, html: document.getElementById('view-root').innerHTML }
  }, v)
  fs.writeFileSync(`${outDir}/${v}.html`, r.html)
  console.log(v, r.html.length)
}
console.log('errs', errs)
await b.close()
