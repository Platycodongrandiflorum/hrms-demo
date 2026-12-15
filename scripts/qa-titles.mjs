import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const pages = JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8'))
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox','--disable-gpu','--hide-scrollbars'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await new Promise(r=>setTimeout(r,300))
await page.type('#loginPhone','15810805380'); await page.type('#loginPwd','123456'); await page.click('.auth__btn')
await new Promise(r=>setTimeout(r,1300))
const out = []
for (const p of pages) {
  await page.evaluate(h=>{location.hash=h}, encodeURI('#/m/'+p.module+'/'+p.key))
  await new Promise(r=>setTimeout(r,260))
  const head = await page.evaluate(() => (document.querySelector('.pv-page-head__title')?.innerText || '').trim())
  if (head !== p.title) out.push({ route: p.module+'/'+p.key, expect: p.title, head })
}
console.log('mismatch', out.length)
for (const x of out) console.log(JSON.stringify(x))
await browser.close()
