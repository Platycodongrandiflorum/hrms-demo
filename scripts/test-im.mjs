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
async function shot(name) {
  fs.mkdirSync('.shots', { recursive: true })
  await page.screenshot({ path: '.shots/' + name + '.png' })
  console.log('shot', name)
}
async function go(hash) {
  await page.evaluate((h) => { location.hash = h }, hash)
  await wait(1000)
}

await page.evaluateOnNewDocument(() => localStorage.clear())
await page.goto('http://127.0.0.1:5173/#/login', { waitUntil: 'networkidle0' })
await wait(500)
await page.type('#loginPhone', '15810805380', { delay: 10 })
await page.type('#loginPwd', '123456', { delay: 10 })
await page.click('.auth__btn')
await wait(1400)

await go('#/m/im/' + encodeURIComponent('我的消息'))

// 切换到王芳会话
await page.evaluate(() => {
  const item = [...document.querySelectorAll('.im-conv')].find((x) =>
    x.querySelector('.im-conv__name')?.textContent.includes('王芳')
  )
  item.click()
})
await wait(700)
await shot('im-test-chat')

// 发送消息 + 自动回复
await page.type('.im-input', '王芳你好，社保清单已收到，谢谢')
await page.keyboard.press('Enter')
await wait(500)
const sent = await page.evaluate(() =>
  [...document.querySelectorAll('.im-msg--self .im-bubble')].some((b) =>
    b.textContent.includes('社保清单已收到')
  )
)
console.log('message sent:', sent)
await wait(1500)
const replied = await page.evaluate(() =>
  [...document.querySelectorAll('.im-msg:not(.im-msg--self) .im-bubble')].some((b) =>
    ['收到，我稍后回复你', '好的，没问题', '我看一下，晚点同步', '明白，辛苦了'].includes(b.textContent.trim())
  )
)
console.log('auto reply:', replied)
await shot('im-test-send')

// 建群
await page.click('.pv-page-head__act button')
await wait(600)
await shot('im-test-group-modal')
await page.type('.pv-modal .im-form input.ui-input', '周会筹备组')
await page.evaluate(() => {
  const items = [...document.querySelectorAll('.im-picker__item:not(.is-disabled)')].slice(0, 3)
  items.forEach((el) => el.click())
})
await wait(300)
const selected = await page.evaluate(() => document.querySelectorAll('.im-selected__tag').length)
console.log('selected members:', selected)
await page.screenshot({ path: '.shots/im-test-group-selected.png' })
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.pv-modal .ui-btn--primary')].find((b) => b.textContent.includes('创建群聊'))
  btn.click()
})
await wait(1000)
await shot('im-test-group-created')

// 群内发消息
await page.type('.im-input', '本周五下午三点开个短会，麻烦大家预留时间')
await page.keyboard.press('Enter')
await wait(500)
await shot('im-test-group-msg')

// 群设置
await page.click('.im-chat-head__tools button[title="群设置"]')
await wait(600)
await shot('im-test-group-settings')
await page.evaluate(() => {
  const input = document.querySelector('.pv-modal .im-form input.ui-input')
  input.value = ''
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.type('.pv-modal .im-form input.ui-input', '周会筹备组（临时）')
await page.type('.pv-modal .im-form textarea', '周五 15:00 会议室 B-302，请准时参加。')
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.pv-modal .ui-btn--primary')].find((b) => b.textContent.includes('保存设置'))
  btn.click()
})
await wait(800)
const groupName = await page.evaluate(() => document.querySelector('.im-chat-head__name')?.textContent.trim())
console.log('group name after save:', groupName)
await shot('im-test-group-saved')

// 通讯录搜索 + 发消息
await go('#/m/im/' + encodeURIComponent('通讯录'))
await page.type('.im-contacts__search input', '周杰')
await wait(500)
await page.evaluate(() => document.querySelector('.im-tree__member--flat').click())
await wait(400)
await shot('im-test-contact')
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.im-profile__actions .ui-btn')].find((b) => b.textContent.includes('发消息'))
  btn.click()
})
await wait(1000)
const chatName = await page.evaluate(() => document.querySelector('.im-chat-head__name')?.textContent.trim())
const hash = await page.evaluate(() => location.hash)
console.log('contact chat:', chatName, hash)
await shot('im-test-contact-chat')

// 群聊页 + 解散群
await go('#/m/im/' + encodeURIComponent('群聊'))
await page.evaluate(() => {
  const item = [...document.querySelectorAll('.im-conv')].find((x) =>
    x.querySelector('.im-conv__name')?.textContent.includes('周会筹备组（临时）')
  )
  item.click()
})
await wait(600)
await shot('im-test-groups')
await page.click('.im-chat-head__tools button[title="群设置"]')
await wait(600)
await page.evaluate(() => document.querySelector('.im-danger button').click())
await wait(700)
await shot('im-test-disband-confirm')
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.el-message-box__btns button')].find((b) => b.textContent.trim() === '解散')
  btn.click()
})
await wait(900)
const groupsLeft = await page.evaluate(() => document.querySelectorAll('.im-conv').length)
const activeName = await page.evaluate(() => document.querySelector('.im-chat-head__name')?.textContent.trim())
console.log('groups left:', groupsLeft, 'active:', activeName)
await shot('im-test-disbanded')

// 删除会话
await go('#/m/im/' + encodeURIComponent('我的消息'))
const before = await page.evaluate(() => document.querySelectorAll('.im-conv').length)
await page.evaluate(() => document.querySelector('.im-conv .im-conv__del').click())
await wait(600)
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.el-message-box__btns button')].find((b) => b.textContent.trim() === '删除')
  btn.click()
})
await wait(700)
const after = await page.evaluate(() => document.querySelectorAll('.im-conv').length)
console.log('conversations:', before, '->', after)
await shot('im-test-deleted')

console.log(errors.length ? '--- errors ---\n' + errors.join('\n') : 'no console errors')
await browser.close()
