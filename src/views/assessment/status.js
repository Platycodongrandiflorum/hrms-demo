const MAP = {
  待结算: 'warning',
  已结算: 'success',
  草稿: 'default',
  已生成: 'warning',
  已推送: 'success',
  已入账单: 'success',
  待推送: 'warning',
  待红冲: 'error',
  已闭环: 'success',
  待出账: 'warning',
  未锁定: 'default',
  在用: 'success',
  临期: 'warning',
  停用: 'default',
  正常: 'success',
  已完成: 'success',
  已开考: 'primary',
  待发放: 'warning',
  已失效: 'error',
  已作废: 'default',
  已生效: 'success',
  已归档: 'success',
  未生成: 'warning',
  已归集: 'success',
  未归集: 'warning',
  已关闭: 'default',
  已冲销: 'success',
  已红冲: 'success',
  未交付: 'default',
  待交付: 'warning',
  已开票: 'success',
  未开票: 'default',
  已驳回: 'error'
}

export function tagType(text) {
  return MAP[text] || ''
}

export function money(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function money0(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`
}

export function signedMoney0(n) {
  return Number(n) < 0 ? `-${money0(Math.abs(n))}` : money0(n)
}

export function num(n) {
  return Number(n || 0).toLocaleString('zh-CN')
}

export function pct(ratio, digits = 1) {
  return `${(Number(ratio || 0) * 100).toFixed(digits)}%`
}

export function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function monthOf() {
  return todayStr().slice(0, 7)
}
