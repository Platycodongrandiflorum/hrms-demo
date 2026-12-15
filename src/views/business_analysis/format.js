export function money(n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—'
  return Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

export function moneyC(n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—'
  return '¥' + money(n)
}

export function moneySC(n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—'
  return (Number(n) < 0 ? '−¥' : '¥') + money(Math.abs(Number(n)))
}

export function money0(n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—'
  return Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}

export function moneyC0(n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—'
  return '¥' + money0(n)
}

export function wan(n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—'
  const v = Number(n)
  if (Math.abs(v) >= 100000000) return (v / 100000000).toFixed(2) + ' 亿'
  if (Math.abs(v) >= 10000) return (v / 10000).toFixed(1) + ' 万'
  return money(v)
}

export function pct(n, digits = 1) {
  if (n == null || isNaN(Number(n))) return '—'
  const v = Number(n) * 100
  if (v > 200 || v < -200) return '不适用'
  return v.toFixed(digits) + '%'
}

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export function moneyShort(n) {
  const v = Number(n) || 0
  if (Math.abs(v) >= 10000) return (v / 10000).toFixed(1) + ' 万'
  return money(v)
}
