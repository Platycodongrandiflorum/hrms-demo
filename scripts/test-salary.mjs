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

async function goto(hash) {
  await page.evaluate((h) => { location.hash = h }, encodeURI('#/' + hash))
  await wait(1200)
}
async function clickText(sel, text) {
  const handles = await page.$$(sel)
  for (const h of handles) {
    const t = await h.evaluate((el) => el.textContent.trim())
    if (t.includes(text)) { await h.click(); return true }
  }
  return false
}

// 1. 一键算薪：连续计算两次，检查是否覆盖
await goto('m/salary/一键算薪')
await clickText('button', '计算薪资')
await wait(900)
await page.screenshot({ path: '.shots/test-salary-calc-modal.png' })
console.log('after calc modal text:', (await page.evaluate(() => document.body.innerText)).split('\n').filter((x) => x.includes('本次计算') || x.includes('应发') || x.includes('实发')).slice(0, 6).join(' | '))
await clickText('.ui-modal button', '关闭')
await wait(400)
await clickText('button', '计算薪资')
await wait(900)
await clickText('.ui-modal button', '关闭')
await wait(400)
const runRows = await page.$$eval('.ui-table tbody tr', (rows) => rows.map((r) => r.innerText.replace(/\n/g, ' ')))
console.log('run rows after twice:', runRows.filter((r) => r.includes('2026-12')).length, runRows.filter((r) => r.includes('2026-12')).join(' || '))
await page.screenshot({ path: '.shots/test-salary-run-after.png' })

// 2. 账单页切换 2026-12
await goto('m/salary/薪资账单')
await page.evaluate(() => {
  const input = document.querySelector('input[type=month]')
  input.value = '2026-12'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
})
await wait(600)
const billText = await page.evaluate(() => document.querySelector('.ui-card:last-of-type')?.innerText || '')
console.log('bills dec contains CB:', billText.includes('CB-202612'), 'rows:', (billText.match(/2026-12/g) || []).length)
await page.screenshot({ path: '.shots/test-salary-bills-dec.png' })

// 3. 工资条页出现 2026-12 批次并可发送
await goto('m/salary/工资条管理')
const slipRows = await page.$$eval('.ui-table tbody tr', (rows) => rows.map((r) => r.innerText.replace(/\n/g, ' ')))
console.log('slip rows:', slipRows.length, slipRows[0])
await clickText('button', '全部发送草稿')
await wait(700)
await page.screenshot({ path: '.shots/test-salary-slips-sent.png' })

// 4. 报表各页签
await goto('m/salary/薪资报表')
for (const tab of ['部门汇总', '应发构成', '个税汇总', '月度趋势']) {
  await clickText('.page-tab', tab)
  await wait(500)
  const rows = await page.$$eval('.ui-table tbody tr', (r) => r.length)
  console.log('report tab', tab, 'rows', rows)
  await page.screenshot({ path: `.shots/test-salary-report-${tab}.png` })
}

// 5. 薪资项新增大类 / 新增薪资项
await goto('m/salary/薪资项管理')
await clickText('button', '+ 新增大类')
await wait(300)
await page.type('.ui-modal input', '测试大类')
await clickText('.ui-modal button', '保存')
await wait(500)
console.log('category added:', (await page.evaluate(() => document.body.innerText)).includes('测试大类'))
await clickText('.items-side__item', '测试大类')
await wait(300)
await clickText('.items-side__add', '+ 新增大类')
await page.keyboard.press('Escape')
await wait(200)
await page.screenshot({ path: '.shots/test-salary-items.png' })

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors')
await browser.close()
