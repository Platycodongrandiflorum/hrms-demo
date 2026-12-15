import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const label = process.argv[3]
const out = process.argv[4]

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (err) => errors.push('[pageerror] ' + err.message))
await page.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0', timeout: 30000 })
await new Promise((r) => setTimeout(r, 800))
const ok = await page.evaluate((t) => {
  const els = [...document.querySelectorAll('.nav__item')]
  const el = els.find((e) => e.textContent.trim().startsWith(t))
  if (!el) return false
  el.click()
  return true
}, label)
await new Promise((r) => setTimeout(r, 600))
fs.mkdirSync(out.replace(/[^/\\]+$/, ''), { recursive: true })
await page.screenshot({ path: out })
console.log(ok ? 'clicked ' + label : 'NOT FOUND ' + label)
if (errors.length) console.log(errors.join('\n'))
await browser.close()
