export const fmt2 = (n) =>
  (Number(n) || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const money = (n) => '¥' + fmt2(n)
export const pct = (n) => (Number(n) || 0).toFixed(2).replace(/\.00$/, '') + '%'
export const wan = (n) => ((Number(n) || 0) / 10000).toFixed(1) + ' 万'
