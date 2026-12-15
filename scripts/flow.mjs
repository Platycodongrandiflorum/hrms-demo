import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const phone = process.argv[2] || '15810805380'
let hash = process.argv[3] || ''
if (hash && !hash.startsWith('#')) hash = '#/' + hash.replace(/^\/+/, '')
const out = process.argv[4] || '.shots/flow.png'
const width = Number(process.argv[5] || 1440)
const height = Number(process.argv[6] || 900)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width, height, deviceScaleFactor: 1 })
await page.evaluateOnNewDocument(() => localStorage.clear())

const errors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`)
})
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`))

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 600))

await page.type('#loginPhone', phone, { delay: 10 })
await page.type('#loginPwd', '123456', { delay: 10 })
await page.click('.auth__btn')
await new Promise((r) => setTimeout(r, 1500))

if (hash) {
  await page.evaluate((h) => { location.hash = h }, encodeURI(hash))
  await new Promise((r) => setTimeout(r, 1500))
  console.log('final hash:', await page.evaluate(() => decodeURIComponent(location.hash)))
  console.log('page title:', await page.evaluate(() => document.querySelector('.pv-page-head__title')?.textContent))
}

fs.mkdirSync(out.replace(/[^/\\]+$/, ''), { recursive: true })
await page.screenshot({ path: out })
fs.writeFileSync(out.replace(/\.png$/, '.html'), await page.content())
console.log('saved', out)
if (errors.length) console.log('--- console errors ---\n' + errors.slice(0, 20).join('\n'))
else console.log('no console errors')
await browser.close()
