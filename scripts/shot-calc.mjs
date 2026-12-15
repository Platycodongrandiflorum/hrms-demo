import puppeteer from 'puppeteer-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const phone = '15810805380'
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
await page.evaluateOnNewDocument(() => localStorage.clear())

const errors = []
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
page.on('pageerror', (err) => errors.push(err.message))

const goto = async (hash) => {
  await page.evaluate((h) => { location.hash = h }, encodeURI('#/' + hash))
  await new Promise((r) => setTimeout(r, 1200))
}
const clickText = async (text) => {
  const ok = await page.evaluate((t) => {
    const el = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t)
    if (!el) return false
    el.click()
    return true
  }, text)
  if (!ok) console.log('button not found:', text)
  await new Promise((r) => setTimeout(r, 700))
}

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 500))
await page.type('#loginPhone', phone, { delay: 5 })
await page.type('#loginPwd', '123456', { delay: 5 })
await page.click('.auth__btn')
await new Promise((r) => setTimeout(r, 1500))

await goto('m/calc/智能算薪计算器')
await clickText('填入示例数据')
await page.screenshot({ path: '.shots/calc-filled.png', fullPage: true })
console.log('calc gross:', await page.evaluate(() => document.querySelector('input[placeholder="请输入应发工资"]')?.value))
console.log('calc net text:', await page.evaluate(() => document.querySelector('.calc-stat--hero .calc-stat__value')?.textContent))

await goto('m/calc/购房贷款测算')
await clickText('填入示例数据')
await page.screenshot({ path: '.shots/plan-filled.png', fullPage: true })
console.log('plan hero:', await page.evaluate(() => document.querySelector('.calc-stat--hero .calc-stat__value')?.textContent))
console.log('plan rows:', await page.evaluate(() => document.querySelectorAll('.calc-scroll tbody tr').length))

await goto('m/calc/测算记录')
await page.screenshot({ path: '.shots/records2.png', fullPage: true })

await goto('m/calc/算薪参数')
await page.screenshot({ path: '.shots/policy2.png', fullPage: true })

await goto('m/calc/贷款参数')
await page.screenshot({ path: '.shots/loanpolicy2.png', fullPage: true })

await goto('m/calc/计算规则总览')
await page.screenshot({ path: '.shots/calcrules2.png', fullPage: true })

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors')
await browser.close()
