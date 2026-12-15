import puppeteer from 'puppeteer-core'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const logs = []
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') logs.push('CONSOLE ' + m.text()) })
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await sleep(300)
await page.type('#loginPhone', '15810805380'); await page.type('#loginPwd', '123456'); await page.click('.auth__btn')
await sleep(1400)
const goto = async (h) => { await page.evaluate((x) => { location.hash = x }, h); await sleep(600) }

await goto('#/m/learn/' + encodeURIComponent('考试管理'))
await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === '新建考试').click())
await sleep(500)
await page.evaluate(() => {
  const i = document.querySelector('.pv-modal input.ui-input')
  i.value = 'QA 发布考试'
  i.dispatchEvent(new Event('input', { bubbles: true }))
})
// add 单选 + 多选 + 判断 + 填空 + 简答
for (const t of ['单选题', '多选题', '判断题', '填空题', '简答题']) {
  await page.evaluate((t) => {
    const b = [...document.querySelectorAll('.ex-type-btn')].find((x) => x.innerText.trim().startsWith(t))
    if (b) b.click()
  }, t)
  await sleep(120)
}
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.pv-modal button')].find((x) => x.innerText.trim() === '选择人员')
  b.click()
})
await sleep(200)
const before = await page.evaluate(() => ({
  qsum: document.querySelector('.ex-qsum')?.innerText.trim(),
  types: [...document.querySelectorAll('.ex-types .ui-tag')].map((x) => x.innerText.trim()),
  bodyH: document.querySelector('.pv-modal__body')?.clientHeight,
  scrollH: document.querySelector('.pv-modal__body')?.scrollHeight
}))
console.log('EDITOR_STATE', JSON.stringify(before))
await page.screenshot({ path: 'qa-shots/33-exam-editor-filled.png' })
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.pv-modal .ui-modal__foot button')].find((x) => x.innerText.trim() === '发布考试')
  b.click()
})
await sleep(700)
const listState = await page.evaluate(() => ({
  modal: !!document.querySelector('.pv-modal'),
  row: [...document.querySelectorAll('tbody tr')].map((x) => x.innerText.replace(/\s+/g, ' ')).find((x) => x.includes('QA 发布考试'))
}))
console.log('LIST_STATE', JSON.stringify(listState))

await goto('#/m/learn/' + encodeURIComponent('在线考试'))
const examRow = await page.evaluate(() => {
  const tr = [...document.querySelectorAll('tbody tr')].find((x) => x.innerText.includes('QA 发布考试'))
  if (!tr) return null
  const b = [...tr.querySelectorAll('button')].find((x) => x.innerText.trim() === '开始考试')
  if (b) { b.click(); return true }
  return false
})
console.log('OPEN_EXAM', examRow)
await sleep(600)
const qState = await page.evaluate(() => ({
  head: document.querySelector('.pv-modal .ui-modal__head')?.innerText.trim(),
  bar: document.querySelector('.exam-bar')?.innerText.trim(),
  items: [...document.querySelectorAll('.q-item')].map((x) => ({ type: x.querySelector('.q-type')?.innerText.trim(), opts: x.querySelectorAll('.q-opt').length, textarea: !!x.querySelector('textarea'), fill: !!x.querySelector('input.ui-input') }))
}))
console.log('TAKE_STATE', JSON.stringify(qState))
await page.screenshot({ path: 'qa-shots/34-exam-take.png' })
console.log('ERRORS', JSON.stringify(logs))
await browser.close()
