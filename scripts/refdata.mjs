import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const out = process.argv[3]
const names = process.argv.slice(4)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu']
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0', timeout: 30000 })
const data = await page.evaluate((names) => {
  const out = {}
  for (const n of names) {
    try {
      // eslint-disable-next-line no-eval
      const v = eval(n)
      out[n] = Array.isArray(v) ? v : (typeof v === 'string' ? v : null)
    } catch (e) {
      out[n] = '__ERR__ ' + e.message
    }
  }
  return out
}, names)
fs.writeFileSync(out, JSON.stringify(data, null, 1))
console.log('wrote', out)
for (const k of names) {
  const v = data[k]
  console.log(k, Array.isArray(v) ? v.length : v)
}
await browser.close()
