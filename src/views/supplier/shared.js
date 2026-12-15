export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export function fmtMoney(n) {
  if (n == null || n === '' || Number.isNaN(Number(n))) return '—'
  return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export function moneySC(n) {
  if (n == null || n === '' || Number.isNaN(Number(n))) return '—'
  const v = Number(n)
  return (v < 0 ? '−¥' : '¥') + fmtMoney(Math.abs(v))
}

export function signed(n) {
  const v = Number(n) || 0
  return (v > 0 ? '+' : v < 0 ? '−' : '') + fmtMoney(Math.abs(v))
}

export const TAG_TYPE = {
  启用: 'success',
  禁用: 'error',
  社保供应商: 'primary',
  商险服务商: 'warning',
  弹性福利供应商: 'purple',
  健康服务供应商: 'success',
  人才测评供应商: 'cyan',
  其他服务供应商: 'geekblue',
  待接收: 'warning',
  待核对: 'primary',
  差异中: 'error',
  已核对: 'cyan',
  待付款: 'warning',
  已付款: 'success',
  已取票: 'success',
  待红冲: 'error',
  已红冲: 'default',
  已作废: 'default',
  背靠背: 'geekblue',
  独立成本: 'purple',
  预付核销: 'cyan',
  内部核算: 'default',
  一致: 'success',
  差异: 'error',
  有差异: 'error',
  无基准: 'warning',
  未认领: 'default',
  已认领: 'success',
  部分认领: 'warning',
  待认领: 'default',
  已归组: 'primary',
  已挂起: 'warning',
  转个人承担: 'geekblue',
  已结清: 'success',
  部分付款: 'warning',
  付款失败: 'error',
  已付: 'success',
  失败: 'error'
}

export const PAY_SEC = {
  已付款: 'paid',
  已取票: 'paid',
  待红冲: 'paid',
  已核对: 'ready',
  待付款: 'ready',
  待接收: 'noinv',
  待核对: 'noinv',
  差异中: 'noinv',
  已红冲: 'void',
  已作废: 'void'
}

export const PAY_FLOW = ['待接收', '待核对', '已核对', '待付款', '已付款', '已取票']
