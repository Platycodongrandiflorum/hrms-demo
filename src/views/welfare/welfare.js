import { LINES, pct, qtyStr, signed } from './status'

export { LINES, pct, qtyStr, signed }

export const isAddon = (p) => p?.kind === '附加项'

export function schemeOf(store, project) {
  if (!project) return null
  return (store.schemes || []).find((s) => s.planId === project.planId || s.code === project.scheme) || null
}

export function addonCatOf(store, addonId) {
  return (store.addonCatalog || []).find((a) => a.id === addonId) || null
}

export function feeRateOf(store, projectId) {
  const p = store.projectById(projectId)
  if (!p || isAddon(p) || !p.planId) return 0
  const s = schemeOf(store, p)
  return s ? Number(s.ratio) || 0 : 0
}

export function eventsOf(store, projectId) {
  return store.events.filter((e) => e.project === projectId)
}

export function eventsOfBill(store, billId) {
  return store.events.filter((e) => e.billId === billId)
}

export function billableOf(store, projectId, period) {
  return eventsOf(store, projectId).filter((e) => e.status === '待出账' && (!period || e.period === period))
}

export function billablePeriods(store, projectId) {
  const seen = {}
  const out = []
  eventsOf(store, projectId).forEach((e) => {
    if (e.status !== '待出账' || !e.period || seen[e.period]) return
    seen[e.period] = 1
    out.push(e.period)
  })
  return out.sort()
}

export function projAr(store, projectId) {
  const rate = feeRateOf(store, projectId)
  const live = eventsOf(store, projectId).filter(
    (e) => e.nature !== '内部成本' && e.status !== '不单独出账' && e.status !== '已作废'
  )
  const seg = (list) => {
    const dp = list.filter((e) => e.nature === '代收代付').reduce((s, e) => s + e.amount, 0)
    const goods = list.filter((e) => e.nature === '应税福利').reduce((s, e) => s + e.amount, 0)
    const fee = Math.round((dp * rate) / 100)
    return { dp, goods, fee, amt: dp + goods + fee }
  }
  const pushed = seg(live.filter((e) => ['已推送', '已入账单', '已红冲'].includes(e.status)))
  const ready = seg(live.filter((e) => ['待出账', '已生成'].includes(e.status)))
  const untouched = seg(live.filter((e) => e.status === '待触达'))
  const red = seg(live.filter((e) => e.status === '待红冲'))
  return {
    pushed: pushed.amt,
    ready: ready.amt,
    untouched: untouched.amt,
    red: red.amt,
    fee: pushed.fee,
    goods: pushed.goods,
    total: pushed.amt + ready.amt + untouched.amt + red.amt
  }
}

export function billSum(bill, key) {
  return (bill.lines || []).filter((l) => l.nature === key).reduce((s, l) => s + l.amount, 0)
}

export function billReceivable(bill) {
  if (!bill) return 0
  return billSum(bill, '代收代付') + billSum(bill, '自营收入') + billSum(bill, '应税福利')
}

export function billInternalCost(bill) {
  if (!bill) return 0
  return (bill.lines || []).filter((l) => l.nature === '内部成本').reduce((s, l) => s + l.amount, 0)
}

export function billCost(bill) {
  if (!bill) return 0
  return Math.round((bill.lines || []).reduce((s, l) => s + l.amount * (l.cost || 0), 0)) + (bill.supDiff || 0)
}

export function billTax(bill) {
  return (bill.lines || []).reduce((s, l) => s + (l.tax || 0), 0)
}

export function personPool(store, projectId) {
  const pool = []
  store.policies.filter((p) => p.project === projectId).forEach((p) => {
    store.insured.filter((i) => i.policy === p.id).forEach((i) => pool.push(i.person))
  })
  store.health.filter((h) => h.project === projectId).forEach((h) => pool.push(h.person))
  store.purchases.filter((p) => p.project === projectId).forEach((p) => {
    store.redeem.filter((r) => r.batch === p.id).forEach((r) => pool.push(r.person))
  })
  return [...new Set(pool)]
}

export function billPersonRows(store, bill) {
  const rows = []
  ;(bill.lines || []).forEach((l, li) => {
    if (l.nature !== '代收代付' && l.nature !== '内部成本') return
    const people = Math.abs(Number(String(l.qty).replace(/[^\d]/g, '')) || 0)
    if (!people) return
    const pool = personPool(store, bill.project)
    const unit = Math.round(l.amount / people)
    let acc = 0
    for (let i = 0; i < people; i++) {
      const fee = i === people - 1 ? l.amount - acc : unit
      acc += fee
      rows.push({
        li,
        item: l.item,
        person: pool[i % Math.max(1, pool.length)] || `人员 ${i + 1}`,
        unit,
        fee
      })
    }
  })
  return rows
}

export function billWarnings(store, bill) {
  const w = []
  ;(bill.lines || []).filter((l) => l.nature === '代收代付' && l.amount === 0).forEach((l) => {
    w.push({ a: '计费为 0', b: l.item, c: '有交付但金额为 0，确认是否应计费' })
  })
  const per = billPersonRows(store, bill)
  const zero = per.filter((r) => r.fee === 0)
  if (zero.length) w.push({ a: '计费为 0', b: `${zero.length} 人`, c: '明细中存在 0 元行' })
  if (bill.supDiff) w.push({ a: '供应商对账差异', b: signed(bill.supDiff), c: `${bill.supDiffReason || ''}（只调成本，不动客户应收）` })
  const policyIds = store.policies.filter((p) => p.project === bill.project).map((p) => p.id)
  store.endorse
    .filter((e) => e.type === '替换' && policyIds.includes(e.policy))
    .forEach((e) => w.push({ a: '替换件', b: e.id, c: '换人不增减保费，明细中会出现在保但 0 净增' }))
  const miss = store.health.filter((x) => x.project === bill.project && x.state === '已爽约')
  if (miss.length) {
    w.push({ a: '爽约未到检', b: miss.map((x) => x.person).join('、'), c: '计费 0，不产生计费事件，保留在名单里供客户核对人数' })
  }
  store.insured
    .filter((i) => i.state === '等待期' && policyIds.includes(i.policy))
    .forEach((i) => w.push({ a: '等待期内计费', b: i.person, c: `等待期至 ${i.waitEnd}，本期计费但尚未生效` }))
  return w
}

export function genPreview(store, projectId, period) {
  const evs = billableOf(store, projectId, period)
  const dp = evs.filter((e) => e.nature === '代收代付').reduce((s, e) => s + e.amount, 0)
  const goods = evs.filter((e) => e.nature === '应税福利').reduce((s, e) => s + e.amount, 0)
  const cost = evs.filter((e) => e.nature === '内部成本').reduce((s, e) => s + e.amount, 0)
  const fee = Math.round((dp * feeRateOf(store, projectId)) / 100)
  const isInner = evs.some((e) => e.nature === '内部成本')
  return {
    events: evs,
    count: evs.length,
    dp,
    goods,
    cost,
    fee,
    isInner,
    total: cost > 0 ? cost : dp + fee + goods
  }
}

export function budgetUsed(store, projectId) {
  const pol = store.policies.filter((p) => p.project === projectId && p.status !== '已到期').reduce((s, p) => s + p.premium, 0)
  const pur = store.purchases.filter((p) => p.project === projectId && p.state !== '已取消').reduce((s, p) => s + p.amount, 0)
  const hp = store.healthPlan.filter((h) => h.project === projectId).reduce((s, h) => s + h.quota * h.price, 0)
  const addon = store.projects
    .filter((p) => p.kind === '附加项' && p.parentId === projectId)
    .reduce((s, a) => s + store.policies.filter((x) => x.project === a.id && x.status !== '已到期').reduce((t, x) => t + x.premium, 0), 0)
  return { policy: pol, purchase: pur, health: hp, addon, own: pol + pur + hp, total: pol + pur + hp }
}

export function internalCostOfProject(store, projectId) {
  return store.bills
    .filter((b) => b.project === projectId && b.kind === '内部核算单')
    .reduce((s, b) => s + billInternalCost(b), 0)
}

export function projectSummaryRows(store) {
  return store.projects
    .filter((p) => eventsOf(store, p.id).length || store.bills.some((b) => b.project === p.id))
    .map((p) => {
      const a = projAr(store, p.id)
      const evs = eventsOf(store, p.id)
      const mine = store.bills.filter((b) => b.project === p.id)
      const custB = mine.filter((b) => b.kind !== '内部核算单')
      const c = custB.reduce((s, b) => s + billCost(b), 0)
      const inner = evs.filter((e) => e.nature === '内部成本' && e.status !== '已作废').reduce((s, e) => s + e.amount, 0)
      const tax = evs.filter((e) => e.nature === '应税福利' && e.status !== '已作废').reduce((s, e) => s + (e.tax || 0), 0)
      const undelivered = mine.some((b) => b.kind !== '内部核算单' && b.state === '已生成')
      const addon = isAddon(p)
      let st = '未交付'
      if (addon) {
        st = p.chargeMode === '含在主项目报价' ? '成本归集' : p.chargeMode === '客户直付供应商' ? '仅台账' : '待出账'
      } else if (undelivered) st = '待推送'
      else if (a.red) st = '待红冲'
      else if (a.ready) st = '待出账'
      else if (a.total) st = '已闭环'
      return {
        project: p.id,
        customer: store.clientById(p.customerId)?.short || '—',
        name: p.name,
        addon,
        ar: a,
        cost: c,
        inner,
        tax,
        gross: addon ? -inner : a.pushed - c,
        state: st
      }
    })
}

export function projectGross(store, project) {
  if (!project) return 0
  const bl = store.bills.filter((b) => b.project === project.id)
  const custBills = bl.filter((b) => b.kind !== '内部核算单')
  const intBills = bl.filter((b) => b.kind === '内部核算单')
  const rece = custBills.reduce((s, b) => s + billReceivable(b), 0)
  const goodsCost = custBills.reduce((s, b) => s + billCost(b), 0)
  const innerCost = intBills.reduce((s, b) => s + billInternalCost(b), 0)
  const absorbed = store.projects.filter((k) => k.kind === '附加项' && k.parentId === project.id && k.chargeMode === '含在主项目报价')
  const kidCost = absorbed.reduce((s, k) => s + internalCostOfProject(store, k.id), 0)
  return rece - goodsCost - innerCost - kidCost
}

export function arSegments(store, projectId) {
  const ar = projAr(store, projectId)
  return [
    { key: 'pushed', label: '已出账', basis: '已推送 / 已入账单 / 已红冲的事件 + 对应服务费', amount: ar.pushed, action: '已进客户账单' },
    { key: 'ready', label: '待出账', basis: '已交付未并入结算单 + 预估服务费', amount: ar.ready, action: ar.ready ? '可生成账单' : '—' },
    { key: 'untouched', label: '未触达', basis: '核销未回传 / 履约未完成，只做预估（含预估服务费）', amount: ar.untouched, action: '不进账单' },
    { key: 'red', label: '待红冲', basis: '原单已开票的清退，需单独出红字单', amount: ar.red, action: ar.red ? '需红字单' : '—' }
  ]
}

export function chargeDesc(store, p) {
  if (!p) return '—'
  if (p.kind !== '附加项') return p.chargeMode || '单独收费'
  const cat = addonCatOf(store, p.addonId)
  return cat ? `${p.chargeMode}（${cat.name}）` : p.chargeMode
}
