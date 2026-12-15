import puppeteer from 'puppeteer-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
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

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const goto = async (hash) => {
  await page.evaluate((h) => { location.hash = h }, encodeURI('#/' + hash))
  await wait(1200)
}
const clickText = async (text) => {
  const ok = await page.evaluate((t) => {
    const el = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t)
    if (!el) return false
    el.click()
    return true
  }, text)
  await wait(600)
  return ok
}
const text = (sel) => page.evaluate((s) => document.querySelector(s)?.textContent?.trim() || '', sel)

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await wait(500)
await page.type('#loginPhone', '15810805380', { delay: 5 })
await page.type('#loginPwd', '123456', { delay: 5 })
await page.click('.auth__btn')
await wait(1500)

// 1. 算薪：示例 → 保存
await goto('m/calc/智能算薪计算器')
await clickText('填入示例数据')
console.log('net:', await text('.calc-stat--hero .calc-stat__value'))
await clickText('保存测算结果')
console.log('save modal open:', await page.evaluate(() => !!document.querySelector('.ui-modal, .ui-dialog, [role="dialog"]')))
await page.type('input[placeholder="如：一线生产岗 · 标准档"]', '自动化测试测算')
await clickText('保存')
await wait(500)

// 2. 记录：应有 4 条，首条为刚保存的
await goto('m/calc/测算记录')
console.log('records count text:', await text('.statline__item:first-child .statline__v'))
console.log('first record name:', await text('tbody tr:first-child .pv-cell__main'))
console.log('table overflow:', await page.evaluate(() => {
  const el = document.querySelector('.pv-table-wrap')
  return el ? el.scrollWidth - el.clientWidth : -1
}))

// 3. 复用
await clickText('复用')
await wait(800)
console.log('after reuse hash:', decodeURIComponent(await page.evaluate(() => location.hash)))
console.log('after reuse gross:', await page.evaluate(() => document.querySelector('input[placeholder="请输入应发工资"]')?.value))
console.log('after reuse net:', await text('.calc-stat--hero .calc-stat__value'))

// 4. 专项附加扣除明细
await clickText('填写明细')
console.log('special modal:', await page.evaluate(() => document.body.innerText.includes('专项附加扣除明细')))
const spInput = await page.$('.ui-modal input[type="number"], [role="dialog"] input[type="number"]')
if (spInput) {
  await spInput.click({ clickCount: 3 })
  await spInput.type('2000')
  await clickText('保存并合计')
  console.log('special total field:', await page.evaluate(() => {
    const inputs = [...document.querySelectorAll('input[type="number"]')]
    return inputs.map((i) => i.value).filter((v) => v === '2000').length
  }))
}

// 5. 贷款：示例 → 展开全部
await goto('m/calc/购房贷款测算')
await clickText('填入示例数据')
console.log('plan monthly:', await text('.calc-stat--hero .calc-stat__value'))
await clickText('展开全部 360 期')
await wait(500)
console.log('plan rows after expand:', await page.evaluate(() => document.querySelectorAll('.calc-scroll tbody tr').length))
console.log('plan table overflow:', await page.evaluate(() => {
  const el = document.querySelector('.calc-scroll')
  return el ? el.scrollWidth - el.clientWidth : -1
}))

// 6. 参数：修改起征点
await goto('m/calc/算薪参数')
console.log('policy table overflow:', await page.evaluate(() => {
  const el = document.querySelector('.pv-table-wrap')
  return el ? el.scrollWidth - el.clientWidth : -1
}))

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors')
await browser.close()
