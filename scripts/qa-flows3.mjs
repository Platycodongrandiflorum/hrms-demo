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

async function clickText(text, scope = 'body') {
  return page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document.body
    const els = [...root.querySelectorAll('button, a, [role="tab"], .ui-tabs__tab')]
    const hit = els.find((b) => (b.innerText || '').trim() === text)
    if (hit) { hit.click(); return true }
    return false
  }, { text, scope })
}
async function shot(name, fullPage = false) {
  await sleep(350)
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage })
  console.log('SHOT', name)
}
async function goto(hash) {
  await page.evaluate((h) => { location.hash = h }, hash)
  await sleep(500)
}

await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await sleep(300)
await page.type('#loginPhone', '15810805380')
await page.type('#loginPwd', '123456')
await page.click('.auth__btn')
await sleep(1400)

// 1 approval start + form
await goto('#/m/approval/' + encodeURIComponent('我的申请'))
await shot('01-approval-list')
await clickText('发起申请')
await sleep(500)
await shot('02-approval-start')
await clickText('请假')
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
await shot('03-approval-form')

// 2 perf
await goto('#/m/perf/' + encodeURIComponent('我的绩效'))
await shot('04-perf-confirm')
const perfTabs = await page.evaluate(() => [...document.querySelectorAll('.ui-tabs__tab')].map((x) => x.innerText.trim()))
console.log('PERF_TABS', JSON.stringify(perfTabs))
await clickText('绩效评定')
await sleep(400)
await shot('05-perf-eval-self')
const firstSelf = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === '自评')
  if (b) { b.click(); return true }
  return false
})
console.log('OPEN_SELF', firstSelf)
await sleep(500)
await shot('06-perf-self-modal')
await clickText('取消')
await sleep(300)
await clickText('评他')
await sleep(400)
await shot('07-perf-eval-other')
await clickText('分数确认')
await sleep(400)
await shot('08-perf-score')
await clickText('查看考核详情')
await sleep(500)
await shot('09-perf-score-detail')
await clickText('关闭')
await sleep(300)

// 3 learn exam editor
await goto('#/m/learn/' + encodeURIComponent('考试管理'))
await shot('10-exam-list')
await clickText('新建考试')
await sleep(500)
await shot('11-exam-editor')
const editor = await page.evaluate(() => {
  const m = document.querySelector('.pv-modal')
  if (!m) return null
  return {
    head: m.querySelector('.ui-modal__head')?.innerText.trim(),
    fields: [...m.querySelectorAll('.ui-field__label')].map((x) => x.innerText.trim()),
    types: [...m.querySelectorAll('.ex-type-btn')].map((x) => x.innerText.trim().replace(/\s+/g, ' ')),
    footer: [...m.querySelectorAll('.ui-modal__foot button')].map((x) => x.innerText.trim())
  }
})
console.log('EXAM_EDITOR', JSON.stringify(editor))
// add a question and pick personnel
await clickText('单选题')
await sleep(300)
const pick = await page.evaluate(() => {
  const b = [...document.querySelectorAll('.pv-modal button')].find((x) => x.innerText.trim() === '选择人员')
  if (b) { b.click(); return true }
  return false
})
console.log('PICK_PERSON', pick)
await sleep(300)
const summary = await page.evaluate(() => document.querySelector('.ex-person')?.innerText.trim())
console.log('PERSON_SUMMARY', summary)
await shot('12-exam-editor-filled')
// fill name and save draft
await page.evaluate(() => {
  const input = document.querySelector('.pv-modal input.ui-input')
  input.value = 'QA 演示考试'
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
await clickText('保存草稿')
await sleep(700)
const afterSave = await page.evaluate(() => ({
  modal: !!document.querySelector('.pv-modal'),
  hasRow: [...document.querySelectorAll('td')].some((x) => x.innerText.includes('QA 演示考试'))
}))
console.log('AFTER_SAVE', JSON.stringify(afterSave))
await shot('13-exam-list-after-save')

console.log('ERRORS', JSON.stringify(logs))
await browser.close()
