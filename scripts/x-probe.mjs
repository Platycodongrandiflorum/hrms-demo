import puppeteer from 'puppeteer-core'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] })
const p = await b.newPage()
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
await p.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 500))
const info = await p.evaluate(() => {
  const s = typeof S !== 'undefined' ? JSON.parse(JSON.stringify(S)) : null
  const navs = [...document.querySelectorAll('[data-view]')].map((e) => ({ t: e.textContent.trim(), v: e.getAttribute('data-view') }))
  return { title: document.title, s, navs }
})
console.log(JSON.stringify(info, null, 1).slice(0, 8000))
console.log('errs', errs)
await b.close()
