const MAP = {
  执行中: 'primary',
  交付中: 'primary',
  履约中: 'primary',
  已生效: 'success',
  已结算: 'success',
  已入账单: 'success',
  已支付: 'success',
  已完成: 'success',
  有效: 'success',
  已核验: 'success',
  已发证: 'success',
  已结业: 'success',
  已推送: 'success',
  已生成: 'success',
  待排班: 'warning',
  已排班: 'primary',
  待结算: 'warning',
  待出账: 'warning',
  待推送: 'warning',
  待发证: 'warning',
  待考核: 'warning',
  待启动: 'warning',
  报名中: 'primary',
  延期: 'error',
  进行中: 'primary',
  待审核: 'warning',
  已报名: 'primary',
  已退班: 'default',
  已考核: 'success',
  已红冲: 'success',
  未结课: 'warning',
  临期: 'warning',
  可生成: 'warning',
  待班期结课: 'warning',
  待确认: 'warning',
  已过期: 'error',
  异常: 'error',
  已取消: 'error',
  已作废: 'default',
  草稿: 'default',
  停用: 'default',
  已关闭: 'default',
  已结束: 'default'
}

export function tagType(text) {
  return MAP[text] || ''
}

export function money(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function num(n) {
  return Number(n || 0).toLocaleString('zh-CN')
}

export function pct(a, b) {
  if (!b) return '—'
  return `${((a / b) * 100).toFixed(1)}%`
}

export function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function signed(n) {
  const v = Number(n) || 0
  return `${v < 0 ? '−' : ''}${money(Math.abs(v))}`
}

export function eventAgg(events = []) {
  let ar = 0
  let pushed = 0
  let ready = 0
  let untouched = 0
  let toRed = 0
  let taxAll = 0
  events.forEach((e) => {
    if (e.status === '不单独出账' || e.status === '已作废') return
    ar += Number(e.amount) || 0
    taxAll += Number(e.tax) || 0
    if (['已推送', '已入账单', '已红冲'].includes(e.status)) pushed += Number(e.amount) || 0
    else if (['待出账', '已生成'].includes(e.status)) ready += Number(e.amount) || 0
    else if (e.status === '待触达') untouched += Number(e.amount) || 0
    else if (e.status === '待红冲') toRed += Number(e.amount) || 0
  })
  const r2 = (n) => Math.round(n * 100) / 100
  return {
    ar: r2(ar),
    pushed: r2(pushed),
    ready: r2(ready),
    untouched: r2(untouched),
    toRed: r2(toRed),
    pending: r2(ready + toRed),
    tax: r2(taxAll)
  }
}

export function periodOf(date) {
  return date ? String(date).slice(0, 7) : ''
}
