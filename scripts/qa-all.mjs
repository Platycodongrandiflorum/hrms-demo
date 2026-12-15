import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const pages = JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8'))
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox','--disable-gpu','--hide-scrollbars'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
let errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
page.on('pageerror', (e) => errs.push(e.message))
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await new Promise(r => setTimeout(r, 400))
await page.type('#loginPhone','15810805380'); await page.type('#loginPwd','123456'); await page.click('.auth__btn')
await new Promise(r => setTimeout(r, 1400))
const fails = []
for (const p of pages) {
  errs = []
  await page.evaluate((h) => { location.hash = h }, encodeURI('#/m/' + p.module + '/' + p.key))
  await new Promise(r => setTimeout(r, 380))
  const r = await page.evaluate(() => {
    const root = document.querySelector('.module-page')
    const txt = (root?.innerText || '').trim()
    const head = document.querySelector('.pv-page-head__title, .pv-page-head h1, .pv-page-head')?.innerText?.trim() || ''
    const ov = [...document.querySelectorAll('.pv-table-wrap')].map(e => e.scrollWidth - e.clientWidth).filter(v => v > 2)
    return { len: txt.length, head, ov, bad: /undefined|NaN/.test(txt) }
  })
  if (r.len < 20 || errs.length || r.ov.length || r.bad) {
    fails.push({ route: p.module + '/' + p.key, expect: p.title, head: r.head, len: r.len, ov: r.ov, bad: r.bad, errs: errs.slice(0, 3) })
    await page.screenshot({ path: '.shots/qa-fail-' + p.module + '-' + p.key.replace(/[~\/]/g, '_') + '.png' })
  }
}
console.log('total', pages.length, 'fails', fails.length)
for (const f of fails) console.log(JSON.stringify(f))
await browser.close()
