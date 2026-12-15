import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text()) })
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message))

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function clickText(text, tag = 'button') {
  const ok = await page.evaluate((t, tg) => {
    const el = [...document.querySelectorAll(tg)].find((x) => x.textContent.trim() === t || x.textContent.trim().includes(t))
    if (!el) return false
    el.click()
    return true
  }, text, tag)
  if (!ok) throw new Error('not found: ' + text)
  await wait(500)
}
async function shot(name) {
  fs.mkdirSync('.shots', { recursive: true })
  await page.screenshot({ path: '.shots/' + name + '.png' })
  console.log('shot', name)
}

await page.evaluateOnNewDocument(() => localStorage.clear())
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await wait(500)
await page.type('#loginPhone', '15810805380', { delay: 10 })
await page.type('#loginPwd', '123456', { delay: 10 })
await page.click('.auth__btn')
await wait(1400)
await page.evaluate(() => { location.hash = '#/m/survey/' + encodeURIComponent('问卷调查') })
await wait(1200)

await clickText('我的问卷', '.page-tab')
await shot('sv-test-my')

await clickText('继续填写', 'button')
await shot('sv-test-fill')

// Q1 单选
await page.evaluate(() => {
  document.querySelector('.sv-question[data-q="1"]').querySelectorAll('.sv-opt')[1].click()
})
await wait(300)
// Q4 (index 3) 单选
await page.evaluate(() => {
  document.querySelector('.sv-question[data-q="4"]').querySelectorAll('.sv-opt')[1].click()
})
await wait(300)
// Q6 多选前两项
await page.evaluate(() => {
  const opts = document.querySelector('.sv-question[data-q="6"]').querySelectorAll('.sv-opt')
  opts[0].click(); opts[1].click()
})
await wait(300)
// Q7 矩阵每行第 4 列
await page.evaluate(() => {
  document.querySelector('.sv-question[data-q="7"]').querySelectorAll('tbody tr').forEach((tr) => {
    tr.querySelectorAll('.sv-dot')[3].click()
  })
})
await wait(600)
await shot('sv-test-filled')
await clickText('提交问卷', 'button')
await shot('sv-test-thanks')
await clickText('返回我的问卷', 'button')
await shot('sv-test-my-done')

await page.evaluate(() => {
  const t = [...document.querySelectorAll('.page-tab')].find((x) => x.textContent.trim() === '答卷明细')
  t.click()
})
await wait(800)
await shot('sv-test-responses')

await page.evaluate(() => {
  const t = [...document.querySelectorAll('.page-tab')].find((x) => x.textContent.trim() === '数据看板')
  t.click()
})
await wait(800)
await shot('sv-test-dashboard')

console.log(errors.length ? '--- errors ---\n' + errors.join('\n') : 'no console errors')
await browser.close()
