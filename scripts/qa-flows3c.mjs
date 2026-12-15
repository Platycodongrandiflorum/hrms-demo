import puppeteer from 'puppeteer-core'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await sleep(300)
await page.type('#loginPhone', '15810805380'); await page.type('#loginPwd', '123456'); await page.click('.auth__btn')
await sleep(1400)
const goto = async (h) => { await page.evaluate((x) => { location.hash = x }, h); await sleep(500) }

await goto('#/m/perf/' + encodeURIComponent('我的绩效'))
await page.evaluate(() => [...document.querySelectorAll('.ui-tabs__tab')].find((x) => x.innerText.trim() === '绩效评定').click())
await sleep(400)
await page.evaluate(() => [...document.querySelectorAll('tbody button')].find((x) => x.innerText.trim() === '自评').click())
await sleep(500)
await page.screenshot({ path: 'qa-shots/30-self-modal-fit.png' })

await goto('#/m/learn/' + encodeURIComponent('考试管理'))
await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === '新建考试').click())
await sleep(500)
await page.screenshot({ path: 'qa-shots/31-exam-editor-wide.png' })
const dims = await page.evaluate(() => {
  const m = document.querySelector('.pv-modal')
  const body = document.querySelector('.pv-modal__body')
  return { modal: m.getBoundingClientRect().width, bodyW: body.clientWidth, bodyH: body.clientHeight, scrollH: body.scrollHeight }
})
console.log('EXAM_MODAL', JSON.stringify(dims))

await goto('#/m/approval/' + encodeURIComponent('我的申请'))
await page.evaluate(() => [...document.querySelectorAll('.pv-page-head button')].find((x) => x.innerText.includes('发起申请')).click())
await sleep(400)
await page.evaluate(() => [...document.querySelectorAll('.ap-fn-card')].find((x) => x.innerText.includes('请假')).click())
await sleep(500)
await page.evaluate(() => { document.querySelector('.pv-modal__body').scrollTop = 9999 })
await sleep(300)
await page.screenshot({ path: 'qa-shots/32-approval-form-bottom.png' })
await browser.close()
