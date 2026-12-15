import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const out = process.argv[3] || '.shots/x/data.json'
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] })
const p = await b.newPage()
await p.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 300))
const data = await p.evaluate(() => {
  const skip = new Set(['CURRENT', 'ACTIONS', 'S', '_CRC', 'MS_RULES', 'TAG_MAP', 'MENU', 'ROUTE', 'FILTER_MAP', 'DETAIL_TABS'])
  const out = {}
  const src = document.documentElement.innerHTML
  const names = [...src.matchAll(/^var\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/gm)].map((m) => m[1])
  for (const n of new Set(names)) {
    if (skip.has(n)) continue
    try {
      const v = window[n]
      const j = JSON.parse(JSON.stringify(v))
      if (JSON.stringify(j).length < 200000) out[n] = j
    } catch (e) {}
  }
  return out
})
fs.mkdirSync(out.replace(/[^/\\]+$/, ''), { recursive: true })
fs.writeFileSync(out, JSON.stringify(data, null, 1))
console.log('saved', out, Object.keys(data).map((k) => k + ':' + (Array.isArray(data[k]) ? data[k].length : typeof data[k])).join(', '))
await b.close()
