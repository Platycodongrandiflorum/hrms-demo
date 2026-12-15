export function pct(a, b) {
  return b ? Math.round((Number(a || 0) / Number(b || 1)) * 100) : 0
}

export function dayAdd(date, days) {
  if (!date) return '—'
  const d = new Date(String(date).replace(/-/g, '/'))
  d.setDate(d.getDate() + Number(days || 0))
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function preReady(store, o) {
  if (!o || !o.pre) return false
  const pj = store.projectById(o.project)
  const keys = ['idcard', 'medical', 'resign']
  if (!pj || pj.checkPolicy !== '免背调') keys.push('check')
  return keys.every((k) => o.pre[k])
}

export function preKeys(store, o) {
  const pj = store.projectById(o?.project)
  const keys = ['idcard', 'medical', 'resign']
  if (!pj || pj.checkPolicy !== '免背调') keys.push('check')
  return keys
}

export function riskType(key) {
  return { over: 'error', warn: 'warning', done: 'success', void: 'default', ok: 'default' }[key] || 'default'
}

export function custName(store, id) {
  return store.customerById(id)?.name || '—'
}

export function custShort(store, id) {
  return store.customerById(id)?.short || store.customerById(id)?.name || '—'
}

export function billToText(store, p) {
  if (!p) return '—'
  if (p.billTo === 'biz') {
    const b = store.bizProjects.find((x) => x.id === p.bizProject)
    return `归 ${b ? b.id : '主业务项目'}`
  }
  return '本项目出账'
}

export function psNetOf(store, id) {
  return store.psettle.filter((x) => x.project === id).reduce((s, x) => s + Number(x.net || 0), 0)
}

export function psTaxOf(store, id) {
  return store.psettle.filter((x) => x.project === id).reduce((s, x) => s + Number(x.tax || 0), 0)
}

export function costOf(store, id) {
  return store.costs.filter((x) => x.project === id).reduce((s, x) => s + Number(x.amount || 0), 0)
}

/* 方案单人应收估算：比例取年薪比例与保底孰高，单价按人，综合报价按整单 */
export function offerPlanTotal(plan, offer) {
  if (!plan) return 0
  const annual = Number(offer?.billingBase || offer?.annual || 0)
  if (plan.priceMode === '比例') {
    if (!annual) return 0
    return Math.round(Math.max(Number(plan.floor || 0), (annual * Number(plan.ratio || 0)) / 100))
  }
  if (plan.priceMode === '单价') return Math.round(Number(plan.unitPrice || 0))
  if (plan.priceMode === '综合报价') return Math.round(Number(plan.packagePrice || 0))
  return 0
}

export function projectPlanTotal(plan, p, onbCount) {
  if (!plan) return 0
  const heads = Number(p?.headcount || 0)
  if (plan.priceMode === '比例') return Math.round(Number(plan.floor || 0) * heads)
  if (plan.priceMode === '单价') {
    const count = onbCount != null ? Number(onbCount) : heads
    return Math.round(Number(plan.unitPrice || 0) * count)
  }
  if (plan.priceMode === '综合报价') return Math.round(Number(plan.packagePrice || 0))
  return 0
}

export function planPriceText(plan) {
  if (!plan) return '未选方案'
  if (plan.priceMode === '比例') {
    return `年薪 ${plan.ratio || 0}%${Number(plan.floor) ? ` · 保底 ${Number(plan.floor) / 10000} 万` : ''}`
  }
  if (plan.priceMode === '单价') return `单价 ${Number(plan.unitPrice || 0).toLocaleString('zh-CN')} 元/人`
  if (plan.priceMode === '综合报价') return `综合报价 ${(Number(plan.packagePrice || 0) / 10000).toFixed(1)} 万`
  return plan.priceMode || '—'
}

/* 里程碑节点规则 */
export function normMilestones(plan) {
  const list = plan?.milestones?.length ? plan.milestones : [{ name: '入职', pct: 100, rule: 'onboard' }]
  const total = list.reduce((s, m) => s + Number(m.pct || 0), 0) || 100
  return list.map((m) => ({ ...m, pct: Number(m.pct || 0) || Math.round((Number(m.pct || 0) / total) * 100) }))
}

export function msRuleText(m) {
  if (!m) return '—'
  if (m.rule === 'onboard') return '首人实际到岗确认日（A）'
  if (m.rule === 'projectStart') return '项目启动日（A）'
  if (m.rule === 'guardEnd') return '首人到岗确认 + 保证期届满（A）'
  if (m.rule === 'afterOnboard') return `首人到岗确认后 ${m.n || 30} 天（A）`
  if (m.rule === 'onboardCount') return `累计到岗满 ${m.n || 1} 人（A）`
  if (m.rule === 'projectClose') return '项目结项并提交举证（B）'
  return m.rule || '—'
}

export function msCondition(store, p, m, firstOnboardDate, onbCount) {
  const baseDate = firstOnboardDate || ''
  const add = (d, n) => {
    if (!d) return ''
    const dt = new Date(String(d).replace(/-/g, '/'))
    dt.setDate(dt.getDate() + Number(n || 0))
    const z = (x) => String(x).padStart(2, '0')
    return `${dt.getFullYear()}-${z(dt.getMonth() + 1)}-${z(dt.getDate())}`
  }
  let due = ''
  let ok = false
  let actual = ''
  let hint = ''
  const plan = store.planById(p?.planId)
  const gDays = Number(plan?.guaranteeDays ?? p?.guaranteeDays ?? 0)
  if (m.rule === 'onboard' || m.rule === 'projectStart') {
    due = baseDate
    ok = !!baseDate
    actual = baseDate
    hint = ok ? `首人已到岗（${baseDate}）` : '尚未有确认到岗'
  } else if (m.rule === 'guardEnd') {
    due = baseDate ? add(baseDate, gDays) : ''
    ok = !!due && due <= new Date().toISOString().slice(0, 10)
    hint = due ? `保证期 ${gDays} 天，届满日 ${due}` : '待首人到岗后计算'
  } else if (m.rule === 'afterOnboard') {
    due = baseDate ? add(baseDate, m.n || 30) : ''
    ok = !!due && due <= new Date().toISOString().slice(0, 10)
    hint = due ? `到岗后 ${m.n || 30} 天到期（${due}）` : '待首人到岗后计算'
  } else if (m.rule === 'onboardCount') {
    const need = Number(m.n || 1)
    due = baseDate || ''
    ok = Number(onbCount || 0) >= need
    hint = `当前累计到岗 ${onbCount || 0} 人 / 需 ${need} 人`
  } else if (m.rule === 'projectClose') {
    due = p?.expected || ''
    ok = p?.status === '已交付' || p?.status === '已终止'
    hint = '需项目结项并提交举证材料'
  } else {
    due = baseDate
    ok = !!baseDate
    hint = '按方案约定'
  }
  return { ok, actual, due, hint }
}
