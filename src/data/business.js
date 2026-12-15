import RAW from './business-data.json'

export const clone = (v) => JSON.parse(JSON.stringify(v))
export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100
export const sumBy = (list, fn) => list.reduce((s, x) => s + (fn ? fn(x) : x), 0)

export const MONTHS = RAW.MONTHS
export const BIZ_LINES = RAW.BIZ_LINES
export const PROJECT_GROUPS = RAW.PROJECT_GROUPS
export const GROUP_MEMBERS = RAW.GROUP_MEMBERS
export const SITES = clone(RAW.SITES)
export const EXPENSE_CATS = RAW.EXPENSE_CATS
export const EXPENSES = clone(RAW.EXPENSES)
export const ALLOC_RULES = clone(RAW.ALLOC_RULES)
export const ALLOC_ADJUSTMENTS = clone(RAW.ALLOC_ADJUSTMENTS)
export const PROJECTS = clone(RAW.PROJECTS)
export const REVENUE = clone(RAW.REVENUE)
export const PASS_THROUGH = clone(RAW.PASS_THROUGH)
export const COST_ROWS = clone(RAW.COST_ROWS)

export const SELF_TAX = ['服务费', '货物']
export const COST_IN = ['独立成本', '预付核销', '人力成本']

export const ALLOC_BASIS = [
  { k: '按面积', unit: 'm²', from: '场地档案', desc: 'Σ 场地建筑面积，适合租金与物业费' },
  { k: '按人头', unit: '人', from: '项目人数快照', desc: 'Σ 项目月末在场人数，适合水电、办公、通讯' },
  { k: '按收入', unit: '元', from: '结算中心自营收入', desc: 'Σ 项目当期自营收入，适合管理费、渠道费' },
  { k: '按工位数', unit: '个', from: '场地档案', desc: 'Σ 场地工位数' },
  { k: '按人均定额', unit: '元/人', from: '规则内定额', desc: '项目人数 × 定额' },
  { k: '手工比例', unit: '%', from: '规则内配置', desc: '合计须为 100%' },
  { k: '不分摊', unit: '—', from: '—', desc: '只计期间费用，不进项目' }
]
export const basisOf = (k) => ALLOC_BASIS.find((b) => b.k === k) || {}

/* 运行时分摊结果：由执行分摊写入，作废/重算时替换；利润口径直接读取这里 */
export const ALLOC_RESULTS = []
export const ALLOC_VOIDED = []

export const FUNNEL = {
  year: '2026',
  stages: [
    { key: 'lead', name: '线索', count: 186, amount: 24600000, unit: '条',
      lostReason: [{ r: '预算不足', n: 42 }, { r: '无实际需求', n: 31 }, { r: '已选竞品', n: 22 }, { r: '联系不上', n: 18 }] },
    { key: 'opp', name: '商机', count: 98, amount: 18400000, unit: '个',
      lostReason: [{ r: '报价过高', n: 21 }, { r: '决策周期过长', n: 15 }, { r: '转自营', n: 9 }] },
    { key: 'contract', name: '合同', count: 54, amount: 11200000, unit: '份',
      lostReason: [{ r: '条款谈不拢', n: 12 }, { r: '客户预算削减', n: 8 }, { r: '资质不符', n: 5 }] },
    { key: 'project', name: '项目', count: 41, amount: 9600000, unit: '个',
      lostReason: [{ r: '客户终止', n: 4 }, { r: '交付能力不足', n: 3 }] },
    { key: 'cash', name: '回款', count: 36, amount: 8420000, unit: '笔',
      lostReason: [{ r: '逾期未回', n: 5 }, { r: '坏账核销', n: 1 }] }
  ],
  dwell: [
    { key: 'lead', name: '线索 → 商机', days: 12, benchmark: 9 },
    { key: 'opp', name: '商机 → 合同', days: 38, benchmark: 28 },
    { key: 'contract', name: '合同 → 项目', days: 6, benchmark: 7 },
    { key: 'project', name: '项目 → 回款', days: 64, benchmark: 45 }
  ]
}

/* 以 8~10 月真实数据为基准，按确定性算法补齐其余月份 */
const CUR_MONTH = '2026-10'
const REF = '2026-10'
const EARLY = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06',
  '2026-07', '2026-08', '2026-09', '2026-11']
const OPEN_MONTH = '2026-12'

function wave(month, i, spread) {
  const mm = parseInt(month.slice(5, 7), 10)
  const seed = (mm * 37 + i * 61) % 100
  return 1 + (seed / 100 - 0.5) * 2 * spread
}
function roundTo(v, unit) {
  return Math.max(0, Math.round(v / unit) * unit)
}
function seasonOf(m) {
  const mm = parseInt(m.slice(5, 7), 10)
  return mm === 1 ? 0.62 : mm === 2 ? 0.55 : mm === 3 ? 0.86 : mm === 4 ? 0.93
    : mm === 5 ? 0.97 : mm === 6 ? 1.0 : mm === 7 ? 1.02 : mm === 8 ? 1.0
      : mm === 9 ? 1.04 : 1.06
}

function backfillMonths() {
  const refRev = REVENUE.filter((r) => r.month === REF)
  const refCost = COST_ROWS.filter((c) => c.month === REF)
  const refPass = PASS_THROUGH.filter((p) => p.month === REF)
  const refExp = EXPENSES.filter((e) => e.month === REF)

  EARLY.concat([OPEN_MONTH]).forEach((m) => {
    let season = seasonOf(m)
    if (m === OPEN_MONTH) season *= 9 / 31
    const mmTag = m.replace('-', '').slice(2)

    refRev.forEach((r, ri) => {
      if (REVENUE.some((x) => x.month === m && x.projectId === r.projectId && x.taxItem === r.taxItem)) return
      const amt = roundTo(r.amount * season * wave(m, ri, 0.08), 100)
      if (amt <= 0) return
      const tag = r.billNo.indexOf('-') > 0
        ? r.billNo.slice(0, r.billNo.lastIndexOf('-')) + '-' + mmTag
        : 'SV-' + m.replace('-', '')
      REVENUE.push({ month: m, projectId: r.projectId, bizType: r.bizType, taxItem: r.taxItem, amount: amt, billNo: tag + '-' + (ri + 1) })
    })

    refCost.forEach((c, ci) => {
      if (COST_ROWS.some((x) => x.month === m && x.projectId === c.projectId && x.item === c.item)) return
      const amt = roundTo(c.amount * season * wave(m, ci + 3, 0.06), 10)
      COST_ROWS.push({
        month: m, projectId: c.projectId, nature: c.nature, item: c.item, amount: amt,
        payableNo: (c.payableNo || 'AP').replace(/\d{4}-/, mmTag + '-') + 'b',
        supplier: c.supplier
      })
    })

    refPass.forEach((p) => {
      if (PASS_THROUGH.some((x) => x.month === m && x.projectId === p.projectId)) return
      const inA = roundTo(p.inAmount * season * wave(m, 5, 0.05), 100)
      if (inA <= 0) return
      const outA = roundTo(inA * (p.outAmount / Math.max(p.inAmount, 1)) * wave(m, 9, 0.01), 100)
      PASS_THROUGH.push({ month: m, projectId: p.projectId, customer: p.customer, inAmount: inA, outAmount: outA })
    })

    refExp.forEach((e, ei) => {
      if (EXPENSES.some((x) => x.month === m && x.categoryId === e.categoryId && (x.siteId || '') === (e.siteId || ''))) return
      const fixedCat = ['EC01', 'EC02', 'EC03', 'EC04', 'EC05'].includes(e.categoryId)
      const amt = roundTo(e.amount * (fixedCat ? 1 : season) * wave(m, ei + 11, fixedCat ? 0.02 : 0.1), 10)
      if (amt <= 0) return
      const copy = clone(e)
      copy.month = m
      copy.amount = amt
      if (e.amount) copy.taxAmount = roundTo((Number(e.taxAmount) || 0) * (amt / e.amount), 0.1)
      copy.id = String(e.id || 'EX') + '-' + mmTag
      copy.createdAt = m + String(e.createdAt || '-08 10:00').slice(7)
      EXPENSES.push(copy)
    })
  })
}
backfillMonths()

export const siteOf = (id) => SITES.find((s) => s.id === id) || null
export const catOf = (id) => EXPENSE_CATS.find((c) => c.id === id) || null
export const catName = (id) => (catOf(id) || {}).name || '—'
export const projOf = (id) => PROJECTS.find((p) => p.projectId === id) || null
export const projName = (id) => (projOf(id) || {}).name || id
export const ruleOf = (id) => ALLOC_RULES.find((r) => r.id === id) || null
export const expTotal = (e) => round2((Number(e.amount) || 0) + (Number(e.taxAmount) || 0))

export function membersOf(groupId, month) {
  const rows = GROUP_MEMBERS.filter((x) => x.groupId === groupId && x.month === month)
  if (rows.length) return rows
  const all = GROUP_MEMBERS.filter((x) => x.groupId === groupId)
  if (!all.length) return []
  const latest = all.map((x) => x.month).sort().pop()
  return all.filter((x) => x.month === latest)
}

export function revenueOf(month, projectId) {
  return round2(sumBy(REVENUE.filter((r) => r.month === month && r.projectId === projectId && SELF_TAX.includes(r.taxItem)), (r) => r.amount))
}
export function directCostOf(month, projectId) {
  return round2(sumBy(COST_ROWS.filter((c) => c.month === month && c.projectId === projectId && COST_IN.includes(c.nature)), (c) => c.amount))
}
export function laborCostOf(month, projectId) {
  return round2(sumBy(COST_ROWS.filter((c) => c.month === month && c.projectId === projectId && c.nature === '人力成本'), (c) => c.amount))
}
export function directExpenseOf(month, projectId) {
  return EXPENSES.filter((e) => e.month === month && e.costKind === '直接成本' && e.projectId === projectId)
}
export function passOf(month, projectId) {
  return PASS_THROUGH.filter((p) => p.month === month && p.projectId === projectId)
}

export function rulesOfCat(catId, month) {
  return ALLOC_RULES.filter((r) => {
    if (r.categoryId !== catId || r.status !== '生效') return false
    if (r.effectiveFrom && r.effectiveFrom > month) return false
    if (r.effectiveTo && r.effectiveTo < month) return false
    return true
  }).sort((a, b) => a.priority - b.priority)
}

export function resolveRule(rule, month) {
  const targets = []
  const add = (id, w) => {
    if (!w) return
    const ex = targets.find((t) => t.id === id)
    if (ex) ex.w += w
    else targets.push({ id, name: projName(id), w })
  }
  if (rule.basis === '按面积') {
    const siteIds = rule.siteIds && rule.siteIds.length ? rule.siteIds : SITES.map((s) => s.id)
    siteIds.map(siteOf).filter(Boolean).forEach((s) => {
      let pool
      if (rule.siteTargets && rule.siteTargets[s.id]) {
        pool = rule.siteTargets[s.id].map((id) => ({ projectId: id }))
      } else {
        let mem = []
        ;(s.groups || []).forEach((g) => { mem = mem.concat(membersOf(g, month)) })
        pool = mem.length ? mem : rule.targetIds.map((id) => ({ projectId: id }))
      }
      const per = s.area / (pool.length || 1)
      pool.forEach((m) => add(m.projectId, per))
    })
  } else if (rule.basis === '按人头') {
    rule.targetIds.forEach((id) => {
      const p = projOf(id)
      add(id, p ? p.headcount : 0)
    })
  } else if (rule.basis === '按收入') {
    const list = rule.targetIds.length ? rule.targetIds : PROJECTS.map((p) => p.projectId)
    list.forEach((id) => add(id, revenueOf(month, id)))
  } else if (rule.basis === '按工位数') {
    ;(rule.siteIds || []).map(siteOf).filter(Boolean).forEach((s) => {
      let mem = []
      ;(s.groups || []).forEach((g) => { mem = mem.concat(membersOf(g, month)) })
      const per = s.seatCapacity / (mem.length || 1)
      mem.forEach((m) => add(m.projectId, per))
    })
  } else if (rule.basis === '按人均定额') {
    const quota = Number(rule.quota) || 0
    rule.targetIds.forEach((id) => {
      const p = projOf(id)
      add(id, (p ? p.headcount : 0) * quota)
    })
  } else if (rule.basis === '手工比例') {
    rule.targetIds.forEach((id) => add(id, Number(rule.manualRatio[id]) || 0))
  }
  return { rule, targets, wTotal: round2(sumBy(targets, (t) => t.w)) }
}

function allocateAmounts(amount, targets, wTotal) {
  if (!targets.length) return []
  const out = targets.map((t) => ({
    id: t.id, name: t.name, w: t.w, ratio: wTotal ? t.w / wTotal : 0,
    allocAmount: wTotal ? round2(amount * t.w / wTotal) : 0, isTail: false
  }))
  let maxIdx = 0
  out.forEach((o, i) => { if (o.w > out[maxIdx].w) maxIdx = i })
  const others = round2(sumBy(out.filter((o, i) => i !== maxIdx), (o) => o.allocAmount))
  out[maxIdx].allocAmount = round2(amount - others)
  out[maxIdx].isTail = true
  return out
}

export function runAlloc(month) {
  const out = []
  EXPENSES.filter((e) => e.month === month && e.isAllocable).forEach((e) => {
    const rs = rulesOfCat(e.categoryId, month)
    if (!rs.length) return
    const r = rs[0]
    if (r.basis === '不分摊') return
    const resolved = resolveRule(r, month)
    if (!(resolved.wTotal > 0)) return
    allocateAmounts(expTotal(e), resolved.targets, resolved.wTotal).forEach((row) => {
      out.push({
        month, expenseId: e.id, categoryId: e.categoryId, categoryName: catName(e.categoryId),
        ruleId: r.id, ruleVersion: r.version || 1, ruleName: r.name, basis: r.basis,
        targetId: row.id, targetName: row.name,
        weight: round2(row.w), weightTotal: resolved.wTotal,
        ratio: row.ratio, allocAmount: row.allocAmount, isTail: row.isTail,
        expenseAmount: expTotal(e),
        headcountSnapshot: r.basis === '按人头' ? (projOf(row.id) || {}).headcount : null,
        snapshotMonth: month, stale: false
      })
    })
  })
  return out
}

export function adjRecordOf(month, expenseId, targetId) {
  return ALLOC_ADJUSTMENTS.find((a) => a.month === month && a.expenseId === expenseId &&
    a.targetId === targetId && a.status !== '已驳回') || null
}

export function adjustmentOf(month, expenseId, targetId) {
  return adjRecordOf(month, expenseId, targetId)
}

export function finalizedAmount(row) {
  const adj = adjustmentOf(row.month, row.expenseId, row.targetId)
  return round2(row.allocAmount + (adj && adj.status === '已批准' ? adj.delta : 0))
}

export function allocRowsOf(month) {
  return ALLOC_RESULTS.filter((a) => a.month === month && !a.stale)
}
export function staleRowsOf(month) {
  return ALLOC_RESULTS.filter((a) => a.month === month && a.stale)
}

export function allocOfProject(month, projectId) {
  return round2(sumBy(allocRowsOf(month).filter((a) => a.targetId === projectId), finalizedAmount))
}

/* 执行分摊前置校验：返回阻断项与提示项，已结账 / 结果失效等依赖状态由入参传入 */
export function allocChecks(month, settledInfo = null) {
  const exps = EXPENSES.filter((e) => e.month === month && e.isAllocable)
  const items = []

  const noRule = exps.filter((e) => !rulesOfCat(e.categoryId, month).length)
  const noRuleNames = [...new Set(noRule.map((e) => catName(e.categoryId)))]
  items.push({
    k: 'rule', ok: !noRule.length, title: '费用都有分摊规则',
    fail: noRuleNames.length ? `${noRuleNames.join('、')} 还没配分摊规则` : '',
    hint: '没配规则的费用无法分摊，会漏掉项目成本', fixText: '去配置规则', fixTo: 'rules'
  })

  const zero = []
  exps.forEach((e) => {
    const r = rulesOfCat(e.categoryId, month)[0]
    if (!r || r.basis === '不分摊') return
    const rs = resolveRule(r, month)
    if (!(rs.wTotal > 0)) zero.push(catName(e.categoryId))
  })
  const zeroNames = [...new Set(zero)]
  items.push({
    k: 'denom', ok: !zeroNames.length, title: '分摊基数有效',
    fail: zeroNames.length ? `${zeroNames.join('、')} 的分摊基数算出来是 0` : '',
    hint: '检查项目人数、场地面积是否已维护', fixText: '去核对场地', fixTo: 'sites'
  })

  const badRatio = []
  ALLOC_RULES.filter((r) => r.status === '生效' && r.basis === '手工比例').forEach((r) => {
    if (r.effectiveFrom && r.effectiveFrom > month) return
    if (r.effectiveTo && r.effectiveTo < month) return
    let sum = 0
    r.targetIds.forEach((id) => { sum += Number(r.manualRatio[id]) || 0 })
    if (Math.abs(sum - 100) > 0.001) badRatio.push(`${r.name} 比例合计 ${sum}%`)
    if (!r.targetIds.length) badRatio.push(`${r.name} 未指定分摊对象`)
  })
  items.push({
    k: 'ratio', ok: !badRatio.length, title: '手工比例是 100%', fail: badRatio.join('、'),
    hint: '比例之和不等于 100%，分摊后总额会对不上', fixText: '去修正', fixTo: 'rules'
  })

  const mismatch = []
  PROJECT_GROUPS.forEach((g) => {
    const mem = membersOf(g.id, month)
    if (!mem.length) return
    const hc = sumBy(mem, (m) => m.headcount)
    if (g.id === 'SG-SB-0007' && hc !== 132) {
      mismatch.push(`${g.name} 组内 ${hc} 人，供应商账单按 132 人计费`)
    }
  })
  items.push({
    k: 'headcount', ok: !mismatch.length, soft: true, title: '人数与账单一致',
    fail: mismatch.join('；'), hint: '差异不影响执行，但会让按人头的分摊金额有偏差',
    fixText: '去核对人数', fixTo: 'sites'
  })

  const settled = !!(settledInfo && settledInfo.status === '已结账')
  items.push({
    k: 'settled', ok: !settled, title: '本期未结账',
    fail: settled ? `本期已于 ${settledInfo.closedAt || settledInfo.at || ''} 结账，需先作废才能重算` : '',
    hint: '已结账期间不允许直接重算', fixText: '去作废', fixTo: 'void'
  })

  const changed = exps.filter((e) => e.invalid)
  items.push({
    k: 'stale', ok: !changed.length, title: '结果与费用一致',
    fail: changed.length ? `${changed.length} 笔费用生成结果后又被修改过` : '',
    hint: '这些费用对应的分摊结果已失效，需要重算', fixText: '重新分摊', fixTo: 'run'
  })

  const blocked = items.some((it) => !it.ok && !it.soft)
  return { month, items, blocked }
}

export function plOfProject(month, projectId) {
  const p = projOf(projectId) || {}
  const rev = revenueOf(month, projectId)
  const labor = laborCostOf(month, projectId)
  const directOther = round2(directCostOf(month, projectId) - labor +
    sumBy(directExpenseOf(month, projectId), expTotal))
  const directCost = round2(labor + directOther)
  const gross = round2(rev - directCost)
  const alloc = allocOfProject(month, projectId)
  const full = round2(gross - alloc)
  const pass = round2(sumBy(passOf(month, projectId), (x) => x.inAmount))
  let flag = null
  if (rev <= 0 && directCost > 0) flag = { text: '有成本无收入', tone: 'danger' }
  else if (rev > 0 && directCost <= 0) flag = { text: '有收入无成本', tone: 'warn' }
  else if (full < 0) flag = { text: '全成本亏损', tone: 'danger' }
  else if (rev > 0 && (rev - directCost) / rev < 0.1) flag = { text: '毛利偏低', tone: 'warn' }
  return {
    projectId, month, name: p.name || projectId, bizType: p.bizType || '—',
    customer: p.customer || '—', groupId: p.groupId || '', status: p.status || '',
    headcount: p.headcount || 0, contractAmt: p.contractAmt || 0,
    rev, laborCost: labor, directCost, gross,
    grossRate: rev > 10000 ? gross / rev : null,
    alloc, fullCost: full,
    fullRate: rev > 10000 ? full / rev : null,
    passThrough: pass, flag
  }
}

export function allPL(month) {
  return PROJECTS.map((p) => plOfProject(month, p.projectId))
    .filter((x) => x.rev > 0 || x.directCost > 0 || x.alloc > 0 || x.passThrough > 0)
}

export function cockpitData(monthList, projectId = '') {
  const months = Array.isArray(monthList) ? monthList : [monthList]
  let pls = []
  months.forEach((m) => { pls = pls.concat(allPL(m)) })
  if (projectId) pls = pls.filter((p) => p.projectId === projectId)
  const inM = (v) => months.includes(v)
  const rev = round2(sumBy(pls, (p) => p.rev))
  const direct = round2(sumBy(pls, (p) => p.directCost))
  const gross = round2(sumBy(pls, (p) => p.gross))
  const alloc = round2(sumBy(pls, (p) => p.alloc))
  const full = round2(sumBy(pls, (p) => p.fullCost))
  let passRows = PASS_THROUGH.filter((p) => inM(p.month))
  if (projectId) passRows = passRows.filter((p) => p.projectId === projectId)
  const passIn = round2(sumBy(passRows, (p) => p.inAmount))
  const passOut = round2(sumBy(passRows, (p) => p.outAmount))
  const byBiz = BIZ_LINES.map((b) => {
    const sub = pls.filter((p) => p.bizType === b)
    const r = round2(sumBy(sub, (p) => p.rev))
    const f = round2(sumBy(sub, (p) => p.fullCost))
    return { biz: b, rev: r, gross: round2(sumBy(sub, (p) => p.gross)), full: f,
      rate: r > 10000 ? f / r : null, count: sub.length }
  }).filter((x) => x.count > 0)
  return {
    months, pls, selfRev: rev, direct, gross, alloc, full,
    grossRate: rev > 10000 ? gross / rev : null,
    fullRate: rev > 10000 ? full / rev : null,
    passIn, passOut, passNet: round2(passIn - passOut), byBiz,
    headcount: round2(sumBy(projectId ? PROJECTS.filter((p) => p.projectId === projectId) : PROJECTS, (p) => p.headcount))
  }
}

export function monthsOfPeriod(grain, year, month) {
  if (grain === 'year') return MONTHS.filter((m) => m.slice(0, 4) === String(year))
  if (grain === 'quarter') {
    const q = Math.ceil(Number(month.slice(5, 7)) / 3)
    return MONTHS.filter((m) => m.slice(0, 4) === String(year) && Math.ceil(Number(m.slice(5, 7)) / 3) === q)
  }
  return [month]
}

export function prevPeriod(grain, year, month) {
  if (grain === 'year') return MONTHS.filter((m) => m.slice(0, 4) === String(Number(year) - 1))
  if (grain === 'quarter') {
    const q = Math.ceil(Number(month.slice(5, 7)) / 3)
    return q === 1
      ? MONTHS.filter((m) => m.slice(0, 4) === String(Number(year) - 1) && Math.ceil(Number(m.slice(5, 7)) / 3) === 4)
      : MONTHS.filter((m) => m.slice(0, 4) === String(year) && Math.ceil(Number(m.slice(5, 7)) / 3) === q - 1)
  }
  const idx = MONTHS.indexOf(month)
  return idx > 0 ? [MONTHS[idx - 1]] : []
}

export function trendOf(endMonth) {
  return MONTHS.filter((m) => m <= endMonth)
    .map((m) => ({ month: m, ...cockpitData([m]) }))
    .filter((t) => t.pls.length)
}

/* 初始化已生成的分摊结果：8、9 月已结账历史，10 月当前待结账 */
;['2026-08', '2026-09', '2026-10'].forEach((m) => {
  ALLOC_RESULTS.push(...runAlloc(m))
})

export const DEFAULT_MONTH = CUR_MONTH
