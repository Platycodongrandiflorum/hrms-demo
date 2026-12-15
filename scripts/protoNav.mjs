import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const text = process.argv[3] || ''
const out = process.argv[4] || '.shots/proto.png'
const width = Number(process.argv[5] || 1440)
const height = Number(process.argv[6] || 900)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width, height, deviceScaleFactor: 1 })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(e.message))

await page.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0', timeout: 30000 })
await new Promise((r) => setTimeout(r, 800))

if (text) {
  const clicked = await page.evaluate((t) => {
    const sels = ['.pf-nav__item', '.wj-menu__item', '.ui-menu__item', '.nm-nav__item', '.menu__item', '.side-menu__item', '[data-k]', '[data-page]']
    const els = [...document.querySelectorAll(sels.join(','))]
    const hit = els.find((el) => (el.textContent || '').trim().includes(t))
    if (hit) { hit.click(); return true }
    return false
  }, text)
  console.log('clicked:', clicked, text)
  await new Promise((r) => setTimeout(r, 900))
}

fs.mkdirSync(out.replace(/[^/\\]+$/, ''), { recursive: true })
await page.screenshot({ path: out })
console.log('saved', out)
if (errors.length) console.log('errors:\n' + errors.slice(0, 10).join('\n'))
else console.log('no console errors')
await browser.close()
