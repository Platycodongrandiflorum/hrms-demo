import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const dir = 'qa-shots'
fs.mkdirSync(dir, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const logs = []
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') logs.push('CONSOLE ' + m.text()) })
async function shot(name) {
  await sleep(350)
  await page.screenshot({ path: `${dir}/${name}.png` })
  console.log('SHOT', name)
}
async function goto(hash) {
  await page.evaluate((h) => { location.hash = h }, hash)
  await sleep(500)
}
async function clickExact(text, scope = 'body') {
  const ok = await page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document.body
    const hit = [...root.querySelectorAll('button, a')].find((b) => (b.innerText || '').trim() === text)
    if (hit) { hit.click(); return true }
    return false
  }, { text, scope })
  console.log('CLICK', text, ok)
  return ok
}
async function clickContains(text, scope = 'body') {
  const ok = await page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document.body
    const hit = [...root.querySelectorAll('button, a')].find((b) => (b.innerText || '').trim().includes(text))
    if (hit) { hit.click(); return true }
    return false
  }, { text, scope })
  console.log('CLICK~', text, ok)
  return ok
}

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await sleep(300)
await page.type('#loginPhone', '15810805380')
await page.type('#loginPwd', '123456')
await page.click('.auth__btn')
await sleep(1400)

// approval start
await goto('#/m/approval/' + encodeURIComponent('我的申请'))
await clickContains('发起申请', '.pv-page-head')
await sleep(500)
await shot('20-approval-start')
const startPage = await page.evaluate(() => ({
  head: document.querySelector('.pv-page-head__title')?.innerText.trim(),
  cats: [...document.querySelectorAll('.ap-cat-tabs .ui-tabs__tab')].map((x) => x.innerText.trim()),
  cards: [...document.querySelectorAll('.ap-fn-card')].slice(0, 8).map((x) => x.innerText.trim().replace(/\s+/g, ' '))
}))
console.log('START_PAGE', JSON.stringify(startPage))
// click 请假 card
const cardOk = await page.evaluate(() => {
  const b = [...document.querySelectorAll('.ap-fn-card')].find((x) => x.innerText.includes('请假'))
  if (b) { b.click(); return true }
  return false
})
console.log('CARD_CLICK', cardOk)
await sleep(500)
const approvalModal = await page.evaluate(() => {
  const m = document.querySelector('.pv-modal')
  if (!m) return null
  return {
    head: m.querySelector('.ui-modal__head')?.innerText.trim(),
    sections: [...m.querySelectorAll('.ap-form-section__title')].map((x) => x.innerText.trim()),
    fields: [...m.querySelectorAll('.ui-field__label')].map((x) => x.innerText.trim()),
    footer: [...m.querySelectorAll('.ui-modal__foot button')].map((x) => x.innerText.trim())
  }
})
console.log('APPROVAL_MODAL', JSON.stringify(approvalModal))
await shot('21-approval-form')
await clickExact('取消')
await sleep(300)
await clickContains('返回我的申请')
await sleep(300)

// perf self modal
await goto('#/m/perf/' + encodeURIComponent('我的绩效'))
await clickExact('绩效评定')
await sleep(400)
const selfOk = await page.evaluate(() => {
  const b = [...document.querySelectorAll('tbody button')].find((x) => x.innerText.trim() === '自评')
  if (b) { b.click(); return true }
  return false
})
console.log('SELF_ROW_CLICK', selfOk)
await sleep(500)
await shot('22-perf-self-modal')
const selfModal = await page.evaluate(() => {
  const m = document.querySelector('.pv-modal')
  if (!m) return null
  return {
    head: m.querySelector('.ui-modal__head')?.innerText.trim(),
    ths: [...m.querySelectorAll('thead th')].map((x) => x.innerText.trim()),
    rows: m.querySelectorAll('tbody tr').length,
    footer: [...m.querySelectorAll('.ui-modal__foot button')].map((x) => x.innerText.trim())
  }
})
console.log('SELF_MODAL', JSON.stringify(selfModal))
await clickExact('取消')
await sleep(300)
// 评他
await clickExact('评他')
await sleep(400)
await shot('23-perf-eval-other')
const gradeOk = await page.evaluate(() => {
  const b = [...document.querySelectorAll('tbody button')].find((x) => x.innerText.trim() === '去评分')
  if (b) { b.click(); return true }
  return false
})
console.log('GRADE_CLICK', gradeOk)
await sleep(500)
await shot('24-perf-grade-modal')
await clickExact('取消')
await sleep(300)
// score tab
await clickExact('绩效分数确认')
await sleep(400)
await shot('25-perf-score')
const blocked = await page.evaluate(() => [...document.querySelectorAll('.pf-blocked')].map((x) => x.innerText.trim()))
console.log('BLOCKED', JSON.stringify(blocked))
const detailOk = await page.evaluate(() => {
  const b = [...document.querySelectorAll('tbody button')].find((x) => x.innerText.trim() === '查看考核详情')
  if (b) { b.click(); return true }
  return false
})
console.log('DETAIL_CLICK', detailOk)
await sleep(500)
await shot('26-perf-score-detail')
const detail = await page.evaluate(() => {
  const m = document.querySelector('.pv-modal')
  if (!m) return null
  return {
    head: m.querySelector('.ui-modal__head')?.innerText.trim(),
    ths: [...m.querySelectorAll('thead th')].map((x) => x.innerText.trim()),
    thread: m.querySelector('.pf-thread')?.innerText.trim().slice(0, 120)
  }
})
console.log('SCORE_DETAIL', JSON.stringify(detail))

console.log('ERRORS', JSON.stringify(logs))
await browser.close()
