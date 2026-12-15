import puppeteer from 'puppeteer-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
await page.evaluateOnNewDocument(() => localStorage.clear())
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(e.message))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await wait(500)
await page.type('#loginPhone', '15810805380', { delay: 5 })
await page.type('#loginPwd', '123456', { delay: 5 })
await page.click('.auth__btn')
await wait(1400)
async function goto(hash) { await page.evaluate((h) => { location.hash = h }, encodeURI('#/' + hash)); await wait(1100) }
async function clickText(sel, text, root = page) {
  const handles = await root.$$(sel)
  for (const h of handles) {
    const t = await h.evaluate((el) => el.textContent.trim())
    if (t.includes(text) && t.length <= text.length + 16) { await h.click(); return true }
  }
  for (const h of handles) {
    const t = await h.evaluate((el) => el.textContent.trim())
    if (t.includes(text)) { await h.click(); return true }
  }
  return false
}

// 方案：新增
await goto('m/social/社保方案')
await clickText('button', '新增社保方案')
await wait(400)
await page.type('.ui-modal input', '重庆市·标准社保方案')
await clickText('.ui-modal button', '保存')
await wait(600)
console.log('plan count after add:', await page.evaluate(() => [...document.querySelectorAll('.plan-title')].map((x) => x.innerText).join('|')))

// 档案：批量调基
await goto('m/social/社保档案')
await clickText('button', '批量调基')
await wait(400)
await clickText('.ui-modal button', '确认调基')
await wait(600)
console.log('archive toast visible:', await page.evaluate(() => document.body.innerText.includes('已调整')))

// 增减员：确认第一条
await goto('m/social/增减员清单')
const chgBefore = await page.evaluate(() => document.querySelector('.chg-stats')?.innerText.replace(/\s+/g, ' '))
await clickText('button', '确认参保')
await wait(600)
const chgAfter = await page.evaluate(() => document.querySelector('.chg-stats')?.innerText.replace(/\s+/g, ' '))
console.log('changes before:', chgBefore)
console.log('changes after :', chgAfter)

// 补缴：导入 + 批量登记
await goto('m/social/补缴申请')
await clickText('button', '导入补缴明细')
await wait(400)
await clickText('.ui-modal button', '确认导入')
await wait(600)
await clickText('button', '登记结果')
await wait(500)
await clickText('.ui-modal button', '批量登记成功')
await wait(500)
await page.screenshot({ path: '.shots/test-social-makeup.png' })
console.log('makeup stats:', await page.evaluate(() => document.querySelector('.mk-stats')?.innerText.replace(/\s+/g, ' ')))

// 台账：维度切换 + 生成 + 批量确认
await goto('m/social/社保台账')
for (const d of ['按服务方案', '按社保方案', '按缴费主体', '按险种']) {
  await clickText('.ledger-dim__tab', d)
  await wait(350)
  const head = await page.evaluate(() => document.querySelector('.ledger-title')?.innerText.replace(/\s+/g, ' '))
  console.log('dim', d, '->', head)
}
const genBtn = await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.includes('生成台账'))?.innerText)
console.log('generate button:', genBtn)
await clickText('button', '生成台账')
await wait(500)
const firstDraft = await page.$('.ui-table tbody tr input[type=checkbox]:not(:disabled)')
if (firstDraft) { await firstDraft.click(); await wait(200); await clickText('button', '批量确认'); await wait(500) }
console.log('ledger stats:', await page.evaluate(() => document.querySelector('.ledger-stats')?.innerText.replace(/\s+/g, ' ')))
await page.screenshot({ path: '.shots/test-social-ledger.png' })

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors')
await browser.close()
