import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const file = process.argv[2]
const outDir = process.argv[3] || '.shots/x-flex'
const vars = process.argv[4] || 'PROJECTS,TASKS,WORKERS,AGREES,ORDERS,DETAILS,BILLS'
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] })
const p = await b.newPage()
await p.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 300))

const html = fs.readFileSync(file, 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
let code = scripts[scripts.length - 1][1]
const names = vars.split(',')
code = code.replace(/\nrender\(\);\s*\}\)\(\);\s*$/, `\nwindow.__DATA={${names.join(',')}};window.__S=S;window.__render=render;\nrender();\n})();`)

await p.evaluate(code)
await new Promise((r) => setTimeout(r, 300))
const data = await p.evaluate(() => window.__DATA)
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(outDir + '/data.json', JSON.stringify(data, null, 1))
const views = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-go]')].map((e) => e.getAttribute('data-go')))])
console.log('views', views.join(','))
for (const v of views) {
  const r = await p.evaluate((v) => {
    window.__S.view = v
    window.__render()
    return (document.getElementById('view-root') || document.getElementById('page')).innerHTML
  }, v)
  fs.writeFileSync(`${outDir}/${v}.html`, r)
  console.log(v, r.length)
}
await b.close()
