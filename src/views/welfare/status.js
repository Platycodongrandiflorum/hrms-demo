export function tagType(text) {
  const t = String(text || '')
  if (/交付中|执行中|履约中|保障中|合作中|已推送/.test(t)) return 'primary'
  if (/生效|完成|已结算|已入账单|已支付|已确认|启用|正常|已报送|报告已出|已核销|已核算|已开票|已对账|已承保|已归档|已出账|已闭环|成本归集/.test(t)) return 'success'
  if (/待|已下单|草稿|待配置|待承保|待提交|待回传|待结算|待确认|待推送|待生成|待开票|待付款|已预约|已到检|待触达|待红冲/.test(t)) return 'warning'
  if (/到期|停用|异常|余额不足|已撤回|已终止|已作废|红冲|失败|爽约/.test(t)) return 'error'
  return 'default'
}

export function money(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function money0(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`
}

export function signed(n) {
  const v = Math.round(Number(n) || 0)
  return `${v < 0 ? '−¥' : '¥'}${Math.abs(v).toLocaleString('zh-CN')}`
}

export function qtyStr(n) {
  const v = Number(n) || 0
  return v < 0 ? `−${Math.abs(v)}` : String(v)
}

export function pct(n, digits = 1) {
  return `${(Number(n || 0) * 100).toFixed(digits)}%`
}

export function todayStr() {
  const d = new Date()
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const LINES = ['商业险', '弹性福利', '健康服务']
