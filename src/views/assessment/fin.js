import { useAssessmentStore } from '@/stores/assessment'

const REV_STATUS = ['待出账', '已生成', '已推送', '已入账单']

function chargeByCode(p, code) {
  return (p.charges || []).find((c) => c.code === code)
}

function staffPeriod(s) {
  return String(s.id || '').slice(3, 7) + '-' + String(s.id || '').slice(7, 9)
}

export function eventsOf(p, period) {
  const store = useAssessmentStore()
  return store.eventsOfProject(p.id).filter((e) => !period || e.period === period)
}

export function evSum(p, statuses, period) {
  return eventsOf(p, period)
    .filter((e) => statuses.includes(e.status))
    .reduce((s, e) => s + (Number(e.amount) || 0), 0)
}

export function delivOf(p) {
  const store = useAssessmentStore()
  return store.delivOfProject(p.id)
}

export function delivAmount(p) {
  return delivOf(p).reduce((s, d) => s + (Number(d.qty) || 0) * (Number(d.price) || 0), 0)
}

export function revLines(p, period) {
  return eventsOf(p, period)
    .filter((e) => REV_STATUS.includes(e.status))
    .map((e) => ({
      code: e.code,
      name: e.name,
      unit: e.unit,
      qty: e.qty,
      price: e.price,
      amount: e.amount,
      source: e.source,
      ref: e.ref,
      evId: e.id,
      status: e.status
    }))
}

export function revTotal(p, period) {
  return revLines(p, period).reduce((s, l) => s + l.amount, 0)
}

export function costLines(p, period) {
  const store = useAssessmentStore()
  const out = []
  const evs = eventsOf(p, period).filter((e) => e.status !== '待触达' && e.status !== '已作废' && e.status !== '不单独出账')
  evs
    .filter((e) => e.code === 'CH-01')
    .forEach((e) => {
      const c = (p.charges || []).find((x) => x.code === 'CH-01' && e.name.indexOf(x.item) >= 0)
      if (c) {
        out.push({
          name: `量表采购 · ${c.item}`,
          qty: e.qty,
          price: c.cost,
          amount: e.qty * c.cost,
          source: '点数批次',
          sup: /SHL|OPQ/i.test(c.item) ? 'SHL 量表 · 点数采购' : '上海倍智测评咨询有限公司',
          via: 'supplier'
        })
      }
    })
  evs
    .filter((e) => e.code !== 'CH-01' && e.code !== 'CH-WF')
    .forEach((e) => {
      const ch = chargeByCode(p, e.code)
      if (ch && ch.cost) {
        out.push({
          name: `交付成本 · ${e.name}`,
          qty: e.qty,
          price: ch.cost,
          amount: e.qty * ch.cost,
          source: e.ref,
          sup: '上海倍智测评咨询有限公司',
          via: 'supplier'
        })
      }
    })
  store.staff
    .filter((s) => s.project === p.id && s.status !== '作废' && (!period || staffPeriod(s) === period))
    .forEach((s) =>
      out.push({
        name: `人员结算 · ${s.payee}`,
        qty: 1,
        price: s.gross,
        amount: s.gross,
        source: s.id,
        sup: '',
        via: s.entity === '内部员工' ? 'payroll' : 'labor',
        payee: s.payee
      })
    )
  if (p.travel && (!period || period === p.firstPeriod)) {
    out.push({ name: '差旅', qty: 1, price: p.travel, amount: p.travel, source: '报销单', sup: '', via: 'expense' })
  }
  return out
}

export function costTotal(p, period) {
  return costLines(p, period).reduce((s, l) => s + l.amount, 0)
}

export function redOf(p) {
  const store = useAssessmentStore()
  return store.reds
    .filter((r) => r.project === p.id && r.status === '待红冲')
    .reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0)
}

export function redDoneOf(p) {
  const store = useAssessmentStore()
  return store.reds
    .filter((r) => r.project === p.id && r.status === '已红冲')
    .reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0)
}

/* 五段口径：应收净额 = 已出账 + 待出账 + 未触达 − 待红冲 */
export function arOf(p) {
  const pushed = evSum(p, ['已推送', '已入账单']) - redDoneOf(p)
  const ready = evSum(p, ['待出账', '已生成'])
  const untouched = evSum(p, ['待触达'])
  const red = redOf(p)
  return {
    pushed,
    ready,
    untouched,
    red,
    total: pushed + ready + untouched - red
  }
}

export function receivable(p) {
  return arOf(p).total
}

export function splitOf(p) {
  const a = arOf(p)
  return {
    total: a.total,
    billed: a.pushed,
    pending: a.ready,
    unreached: a.untouched,
    red: a.red
  }
}

export function staffOf(p) {
  const store = useAssessmentStore()
  return store.staffOfProject(p.id)
}

export function staffCost(p) {
  return staffOf(p).reduce((s, x) => s + (Number(x.gross) || 0), 0)
}

export function gross(p) {
  return revTotal(p)
}

export function costOf(p) {
  return costTotal(p)
}

export function settleOf(p) {
  const store = useAssessmentStore()
  return store.settleOfProject(p.id)
}

export function monthRevenue(p, period = '2026-11') {
  if (p.status === '草稿') return 0
  return evSum(p, ['待出账', '已生成', '已推送', '已入账单'], period)
}

/* 项目结算状态（汇总页逐项目状态） */
export function stateOf(p) {
  const store = useAssessmentStore()
  const mine = store.settlesOfProject(p.id)
  const a = arOf(p)
  if (p.status === '草稿' && !store.eventsOfProject(p.id).some((e) => e.status !== '待触达')) return '未锁定'
  if (mine.some((b) => b.status === '已生成')) return '待推送'
  if (a.red > 0) return '待红冲'
  if (a.ready > 0) return '待出账'
  if (a.untouched > 0) return '未锁定'
  if (a.total > 0) return '已闭环'
  if (!store.eventsOfProject(p.id).length) return '未交付'
  return p.status === '草稿' ? '未锁定' : '未交付'
}

export function marginOf(revenue, cost, taxRate = 6) {
  const tax = Math.round(revenue - revenue / (1 + taxRate / 100))
  const net = revenue - tax
  const profit = net - cost
  return { net, profit, rate: net ? profit / net : 0 }
}

/* 整户保底试算 */
export function wholeGapOf(p, period) {
  if (!p.wholeFee) return null
  const store = useAssessmentStore()
  const group = store.projects.filter(
    (x) => x.customerId === p.customerId && x.contractNo === p.contractNo && x.planId === p.planId
  )
  let sum = 0
  group.forEach((x) => {
    eventsOf(x, period).forEach((e) => {
      if (e.status !== '已作废') sum += Number(e.amount) || 0
    })
  })
  return { whole: p.wholeFee, sum, gap: Math.max(0, p.wholeFee - sum), group: group.map((x) => x.id) }
}
