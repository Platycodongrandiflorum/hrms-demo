import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.evaluateOnNewDocument(() => localStorage.clear())
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(e.message))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await wait(500)
await page.type('#loginPhone', '15810805380')
await page.type('#loginPwd', '123456')
await page.click('.auth__btn')
await wait(1400)
await page.evaluate(() => { location.hash = encodeURI('#/m/attendance/排班管理') })
await wait(1100)
const buttons = await page.$$('button')
let clicked = false
for (const b of buttons) {
  const t = await b.evaluate((el) => el.textContent.trim())
  if (t === '排班') { await b.click(); clicked = true; break }
}
console.log('clicked:', clicked)
await wait(900)
await page.screenshot({ path: '.shots/test-att-schedule-detail.png' })
console.log('detail text:', (await page.evaluate(() => document.body.innerText)).split('\n').filter((x) => x.includes('排班表') || x.includes('2026-12')).slice(0, 5).join(' | '))
console.log('cells:', await page.$$eval('[class*=sched]', (els) => els.length))
console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no console errors')
await browser.close()
