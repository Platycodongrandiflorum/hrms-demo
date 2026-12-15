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
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const goto = async (hash) => {
  await page.evaluate((h) => { location.hash = h }, encodeURI('#/' + hash))
  await wait(1200)
}
const clickText = async (text, idx = 0) => {
  await page.evaluate((t, i) => {
    const els = [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === t)
    if (els[i]) els[i].click()
  }, text, idx)
  await wait(600)
}

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await wait(500)
await page.type('#loginPhone', '15810805380', { delay: 5 })
await page.type('#loginPwd', '123456', { delay: 5 })
await page.click('.auth__btn')
await wait(1500)

await goto('m/calc/算薪参数')
await clickText('编辑', 0)
await page.screenshot({ path: '.shots/policy-edit.png' })
await page.keyboard.press('Escape')
await wait(400)

await goto('m/calc/智能算薪计算器')
await clickText('填入示例数据')
await clickText('填写明细')
await page.screenshot({ path: '.shots/special-modal.png' })

await goto('m/calc/贷款参数')
await clickText('编辑', 0)
await page.screenshot({ path: '.shots/loanpolicy-edit.png' })

await browser.close()
