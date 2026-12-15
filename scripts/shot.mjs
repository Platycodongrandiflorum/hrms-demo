import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const url = process.argv[2] || 'http://127.0.0.1:5173/#/login'
const out = process.argv[3] || '.shots/shot.png'
const width = Number(process.argv[4] || 1440)
const height = Number(process.argv[5] || 900)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width, height, deviceScaleFactor: 1 })

const errors = []
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') {
    errors.push(`[${msg.type()}] ${msg.text()}`)
  }
})
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`))

await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 }).catch((e) => errors.push('[goto] ' + e.message))
await new Promise((r) => setTimeout(r, 1200))

fs.mkdirSync(out.replace(/[^/\\]+$/, ''), { recursive: true })
await page.screenshot({ path: out, fullPage: false })
const html = await page.content()
fs.writeFileSync(out.replace(/\.png$/, '.html'), html)

console.log('saved', out)
if (errors.length) {
  console.log('--- console issues ---')
  console.log(errors.slice(0, 30).join('\n'))
} else {
  console.log('no console errors')
}
await browser.close()
