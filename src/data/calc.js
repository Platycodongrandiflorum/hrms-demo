export const clone = (v) => JSON.parse(JSON.stringify(v))
export const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? 0 : Number(v))
export const round2 = (n) => Math.round((num(n) + Number.EPSILON) * 100) / 100
export const clamp = (v, min, max) => Math.min(Math.max(v, min), max)

export const DEFAULT_POLICIES = {
  shanghai: {
    name: '上海', siMin: 7384, siMax: 36921, hfMin: 2690, hfMax: 36921, updated: '2026-07-01',
    rates: { p: { pension: 8, medical: 2, unemp: 0.5, hf: 7 }, e: { pension: 16, medical: 9.5, unemp: 0.5, injury: 0.26, hf: 7 } }
  },
  beijing: {
    name: '北京', siMin: 6821, siMax: 35283, hfMin: 2420, hfMax: 35283, updated: '2026-07-01',
    rates: { p: { pension: 8, medical: 2, unemp: 0.5, hf: 12 }, e: { pension: 16, medical: 9.8, unemp: 0.5, injury: 0.4, hf: 12 } }
  },
  shenzhen: {
    name: '深圳', siMin: 4588, siMax: 28383, hfMin: 2360, hfMax: 41190, updated: '2026-07-01',
    rates: { p: { pension: 8, medical: 2, unemp: 0.3, hf: 5 }, e: { pension: 16, medical: 6.2, unemp: 0.7, injury: 0.2, hf: 5 } }
  },
  hangzhou: {
    name: '杭州', siMin: 4812, siMax: 24930, hfMin: 2490, hfMax: 24930, updated: '2026-07-01',
    rates: { p: { pension: 8, medical: 2, unemp: 0.5, hf: 12 }, e: { pension: 14, medical: 9.9, unemp: 0.5, injury: 0.4, hf: 12 } }
  }
}

export const DEFAULT_LOAN_POLICIES = {
  shanghai: { name: '上海', personalMax: 500000, familyMax: 1000000, minDown: 20, maxYears: 30, balanceMultiplier: 15, priceRatio: 80, depositFactor: 0.6 },
  beijing: { name: '北京', personalMax: 600000, familyMax: 1200000, minDown: 20, maxYears: 30, balanceMultiplier: 15, priceRatio: 80, depositFactor: 0.6 },
  shenzhen: { name: '深圳', personalMax: 500000, familyMax: 900000, minDown: 20, maxYears: 30, balanceMultiplier: 15, priceRatio: 80, depositFactor: 0.6 },
  hangzhou: { name: '杭州', personalMax: 500000, familyMax: 1000000, minDown: 20, maxYears: 30, balanceMultiplier: 15, priceRatio: 80, depositFactor: 0.6 }
}

export const DEFAULT_LOAN_RATES = { first: { short: 2.1, long: 2.6 }, second: { short: 2.525, long: 3.075 } }

export const TAX_LEVELS = [
  { limit: 36000, rate: 0.03, quick: 0 },
  { limit: 144000, rate: 0.10, quick: 2520 },
  { limit: 300000, rate: 0.20, quick: 16920 },
  { limit: 420000, rate: 0.25, quick: 31920 },
  { limit: 660000, rate: 0.30, quick: 52920 },
  { limit: 960000, rate: 0.35, quick: 85920 },
  { limit: Infinity, rate: 0.45, quick: 181920 }
]

export const RATE_FIELDS = [
  { path: 'p.pension', label: '养老保险', who: '个人' },
  { path: 'p.medical', label: '医疗保险', who: '个人' },
  { path: 'p.unemp', label: '失业保险', who: '个人' },
  { path: 'p.hf', label: '住房公积金', who: '个人' },
  { path: 'e.pension', label: '养老保险', who: '单位' },
  { path: 'e.medical', label: '医疗保险（含生育）', who: '单位' },
  { path: 'e.unemp', label: '失业保险', who: '单位' },
  { path: 'e.injury', label: '工伤保险', who: '单位' },
  { path: 'e.hf', label: '住房公积金', who: '单位' }
]

export const SPECIAL_ITEMS = [
  { k: 'child', label: '子女教育', hint: '每名子女 2,000 元/月' },
  { k: 'baby', label: '3 岁以下婴幼儿照护', hint: '每名婴幼儿 2,000 元/月' },
  { k: 'edu', label: '继续教育', hint: '学历 400 元/月，职业资格取证当年 3,600 元' },
  { k: 'loan', label: '住房贷款利息', hint: '1,000 元/月，最长 240 个月' },
  { k: 'rent', label: '住房租金', hint: '按城市 800 / 1,100 / 1,500 元/月' },
  { k: 'elder', label: '赡养老人', hint: '独生子女 3,000 元/月，非独生分摊' }
]

export function taxLevelOf(taxable) {
  const t = Math.max(0, taxable)
  for (let i = 0; i < TAX_LEVELS.length; i++) {
    if (t <= TAX_LEVELS[i].limit) return TAX_LEVELS[i]
  }
  return TAX_LEVELS[TAX_LEVELS.length - 1]
}

export function taxOf(taxable) {
  const t = Math.max(0, taxable)
  if (t <= 0) return 0
  const l = taxLevelOf(t)
  return Math.max(0, round2(t * l.rate - l.quick))
}

export function rateSummary(rates) {
  return {
    p: round2(num(rates.p.pension) + num(rates.p.medical) + num(rates.p.unemp) + num(rates.p.hf)),
    e: round2(num(rates.e.pension) + num(rates.e.medical) + num(rates.e.unemp) + num(rates.e.injury) + num(rates.e.hf))
  }
}

/* 算薪：s = { city, policies, rates, autoSi, siBase, autoHf, hfBase, gross, month, special, other, threshold } */
export function basesFor(s) {
  const pol = s.policies[s.city]
  const gross = Math.max(0, num(s.gross))
  let siBase, hfBase, siClamp = '', hfClamp = ''
  if (s.autoSi) {
    siBase = clamp(gross, pol.siMin, pol.siMax)
    if (gross > 0 && gross < pol.siMin) siClamp = 'low'
    if (gross > pol.siMax) siClamp = 'high'
  } else {
    siBase = Math.max(0, num(s.siBase))
  }
  if (s.autoHf) {
    hfBase = clamp(gross, pol.hfMin, pol.hfMax)
    if (gross > 0 && gross < pol.hfMin) hfClamp = 'low'
    if (gross > pol.hfMax) hfClamp = 'high'
  } else {
    hfBase = Math.max(0, num(s.hfBase))
  }
  return { siBase: round2(siBase), hfBase: round2(hfBase), siClamp, hfClamp }
}

export function calcAt(s) {
  const r = s.rates
  const b = basesFor(s)
  const base = b.siBase
  const hfBase = b.hfBase
  const gross = Math.max(0, num(s.gross))

  const pPension = round2(base * num(r.p.pension) / 100)
  const pMedical = round2(base * num(r.p.medical) / 100)
  const pUnemp = round2(base * num(r.p.unemp) / 100)
  const pHf = round2(hfBase * num(r.p.hf) / 100)
  const pSi = round2(pPension + pMedical + pUnemp)

  const ePension = round2(base * num(r.e.pension) / 100)
  const eMedical = round2(base * num(r.e.medical) / 100)
  const eUnemp = round2(base * num(r.e.unemp) / 100)
  const eInjury = round2(base * num(r.e.injury) / 100)
  const eHf = round2(hfBase * num(r.e.hf) / 100)
  const eSi = round2(ePension + eMedical + eUnemp + eInjury)

  const personal = round2(pSi + pHf)
  const employer = round2(eSi + eHf)
  const cost = round2(gross + employer)

  const m = Math.min(12, Math.max(1, Number(s.month) || 1))
  const special = Math.max(0, num(s.special))
  const other = Math.max(0, num(s.other))
  const threshold = Math.max(0, num(s.threshold))
  const monthlyDeduct = round2(threshold + personal + special + other)
  const monthlyTaxable = Math.max(0, round2(gross - monthlyDeduct))
  const cumTaxable = round2(monthlyTaxable * m)
  const cumTax = taxOf(cumTaxable)
  const prevTaxable = round2(monthlyTaxable * (m - 1))
  const prevTax = taxOf(prevTaxable)
  const tax = Math.max(0, round2(cumTax - prevTax))
  const net = round2(gross - personal - tax)

  return {
    gross: round2(gross), month: m, siBase: base, hfBase,
    siClamp: b.siClamp, hfClamp: b.hfClamp,
    pPension, pMedical, pUnemp, pHf, pSi, personal,
    ePension, eMedical, eUnemp, eInjury, eHf, eSi, employer, cost,
    monthlyDeduct, monthlyTaxable, cumTaxable, cumTax, prevTax, tax, net,
    threshold, special, other, rates: r
  }
}

export function validateCalc(s) {
  const errs = []
  if (!(num(s.gross) > 0)) errs.push('请填写大于 0 的应发工资')
  if (!s.autoSi && !(num(s.siBase) > 0)) errs.push('社保缴费基数需大于 0')
  if (!s.autoHf && !(num(s.hfBase) > 0)) errs.push('公积金缴存基数需大于 0')
  RATE_FIELDS.forEach((f) => {
    const [who, key] = f.path.split('.')
    const v = num(s.rates[who][key])
    if (v < 0 || v > 100) errs.push(f.who + f.label + '比例应在 0%–100% 之间')
  })
  if (num(s.special) < 0) errs.push('专项附加扣除不能为负数')
  if (num(s.other) < 0) errs.push('其他扣除不能为负数')
  if (!(num(s.threshold) > 0)) errs.push('个税起征点需大于 0')
  return errs
}

/* 贷款：p = { plan, loanPolicies, loanRates } */
export function amortize(P, annual, n, mode) {
  const i = annual / 100 / 12
  let balance = Math.max(0, P)
  const rows = []
  if (P <= 0 || n <= 0) return { rows, totalInterest: 0, totalPay: 0, first: 0, last: 0 }
  if (mode === 'equalP') {
    const each = round2(P / n)
    for (let k = 1; k <= n; k++) {
      const interest = round2(balance * i)
      const principal = k === n ? round2(balance) : each
      const pay = round2(principal + interest)
      balance = Math.max(0, round2(balance - principal))
      rows.push({ k, pay, principal, interest, balance })
    }
  } else {
    const m = i > 0 ? P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1) : P / n
    const monthly = round2(m)
    for (let k = 1; k <= n; k++) {
      const interest = round2(balance * i)
      const principal = k === n ? round2(balance) : round2(monthly - interest)
      const pay = round2(principal + interest)
      balance = Math.max(0, round2(balance - principal))
      rows.push({ k, pay, principal, interest, balance })
    }
  }
  const totalInterest = round2(rows.reduce((t, r) => t + r.interest, 0))
  return { rows, totalInterest, totalPay: round2(P + totalInterest), first: rows[0].pay, last: rows[rows.length - 1].pay }
}

export function planCityPolicy(s) {
  return s.loanPolicies[s.plan.city] || s.loanPolicies.shanghai
}

export function planDown(s) {
  const price = Math.max(0, num(s.plan.price))
  const pct = clamp(num(s.plan.downPct), 0, 100)
  const down = round2(price * pct / 100)
  return { price, pct, down, loan: round2(price - down) }
}

export function planCap(s) {
  const L = planCityPolicy(s)
  const years = Math.min(L.maxYears, Math.max(1, Math.floor(num(s.plan.years) || L.maxYears)))
  const couple = s.plan.borrower === 'couple'
  const balance = Math.max(0, num(s.plan.mainBalance)) + (couple ? Math.max(0, num(s.plan.coBalance)) : 0)
  const monthly = Math.max(0, num(s.plan.mainMonthly)) + (couple ? Math.max(0, num(s.plan.coMonthly)) : 0)
  const balanceCap = round2(balance * L.balanceMultiplier)
  const depositCap = round2(monthly * 12 * years * L.depositFactor)
  const priceCap = round2(planDown(s).price * L.priceRatio / 100)
  const limitCap = couple ? L.familyMax : L.personalMax
  return {
    name: L.name, years, couple, balanceCap, depositCap, priceCap, limitCap,
    cap: Math.max(0, round2(Math.min(balanceCap, depositCap, priceCap, limitCap)))
  }
}

export function planHfRate(s) {
  const years = Math.max(1, Math.floor(num(s.plan.years) || 30))
  const r = s.loanRates[s.plan.houseNo === 'second' ? 'second' : 'first']
  return years <= 5 ? num(r.short) : num(r.long)
}

export function planCalc(s) {
  const d = planDown(s)
  const cap = planCap(s)
  const years = cap.years
  const n = years * 12
  const type = ['hf', 'combo', 'cm'].includes(s.plan.type) ? s.plan.type : 'combo'
  const repay = s.plan.repay === 'equalP' ? 'equalP' : 'equalPay'
  let hfAmt = 0
  if (type === 'hf') hfAmt = Math.min(d.loan, cap.cap)
  if (type === 'combo') hfAmt = clamp(num(s.plan.hfAmount) || 0, 0, Math.min(d.loan, cap.cap))
  hfAmt = round2(hfAmt)
  const cmAmt = type === 'combo' ? round2(d.loan - hfAmt) : (type === 'cm' ? d.loan : 0)
  const hfRate = planHfRate(s)
  const cmRate = Math.max(0, num(s.plan.cmRate))
  const hf = amortize(hfAmt, hfRate, n, repay)
  const cm = amortize(cmAmt, cmRate, n, repay)
  const rows = []
  for (let k = 1; k <= n; k++) {
    const a = hf.rows[k - 1]
    const b = cm.rows[k - 1]
    const hfPay = a ? a.pay : 0
    const cmPay = b ? b.pay : 0
    rows.push({
      k, hfPay, cmPay, pay: round2(hfPay + cmPay),
      principal: round2((a ? a.principal : 0) + (b ? b.principal : 0)),
      interest: round2((a ? a.interest : 0) + (b ? b.interest : 0)),
      balance: round2((a ? a.balance : 0) + (b ? b.balance : 0))
    })
  }
  const totalPay = round2(hf.totalPay + cm.totalPay)
  const totalInterest = round2(hf.totalInterest + cm.totalInterest)
  const covered = round2(hfAmt + cmAmt)
  return {
    price: d.price, downPct: d.pct, down: d.down, need: d.loan, type, repay, years, n, hfRate, cmRate,
    hfAmt, cmAmt, hf, cm, rows, totalPay, totalInterest, covered, gap: round2(d.loan - covered), cap,
    L: Object.assign({}, planCityPolicy(s), cap),
    first: rows.length ? rows[0].pay : 0, last: rows.length ? rows[rows.length - 1].pay : 0
  }
}

export function validatePlan(s) {
  const errs = []
  const L = planCityPolicy(s)
  if (!(num(s.plan.price) > 0)) errs.push('请填写大于 0 的房屋总价')
  const pct = num(s.plan.downPct)
  if (!(pct >= 0 && pct <= 100)) errs.push('首付比例需在 0%–100% 之间')
  else if (pct < L.minDown) errs.push('首付比例不得低于城市最低首付 ' + L.minDown + '%')
  const y = num(s.plan.years)
  if (!(y >= 1 && y <= L.maxYears)) errs.push('贷款年限需在 1–' + L.maxYears + ' 年之间')
  if (s.plan.type === 'combo' && !(num(s.plan.hfAmount) >= 0)) errs.push('公积金贷款额需大于等于 0')
  if (s.plan.type !== 'cm' && !(num(s.plan.mainYears) >= 1)) errs.push('主贷人缴存年限需满 1 年')
  if (s.plan.type !== 'hf' && !(num(s.plan.cmRate) >= 0 && num(s.plan.cmRate) <= 10)) errs.push('商业贷款利率需在 0%–10% 之间')
  return errs
}

export function planMissing(s) {
  const p = s.plan
  const miss = []
  if (p.price === '' || !(num(p.price) > 0)) miss.push({ label: '房屋总价', field: 'price' })
  if (p.downPct === '') miss.push({ label: '首付比例', field: 'downPct' })
  if (p.years === '' || !(num(p.years) > 0)) miss.push({ label: '贷款年限', field: 'years' })
  if (p.type === 'combo' && p.hfAmount === '') miss.push({ label: '公积金贷款额', field: 'hfAmount' })
  if (p.type !== 'cm') {
    if (p.mainBalance === '') miss.push({ label: '账户余额', field: 'mainBalance' })
    if (p.mainMonthly === '') miss.push({ label: '月缴存额', field: 'mainMonthly' })
    if (p.mainYears === '') miss.push({ label: '缴存年限', field: 'mainYears' })
  }
  if (p.type !== 'hf' && p.cmRate === '') miss.push({ label: '商业贷款利率', field: 'cmRate' })
  return miss
}

/* 记录种子：无真实员工信息 */
function seedRecord(id, name, at, snapshot, policies, threshold) {
  const s = { ...snapshot, policies, threshold }
  const c = calcAt(s)
  return {
    id, name, at, snapshot,
    result: { gross: c.gross, net: c.net, tax: c.tax, personal: c.personal, employer: c.employer, cost: c.cost }
  }
}

export function seedRecords() {
  const mk = (city, month, gross) => ({
    city, month, gross, siBase: 0, hfBase: 0, autoSi: true, autoHf: true,
    special: 0, other: 0, rates: clone(DEFAULT_POLICIES[city].rates)
  })
  return [
    seedRecord('RC-2026-003', '一线生产岗 · 标准档', '2026-10-26 15:20', mk('shanghai', 10, 20000), DEFAULT_POLICIES, 5000),
    seedRecord('RC-2026-002', '研发主管 · 调薪测算', '2026-10-19 10:05', mk('beijing', 10, 35000), DEFAULT_POLICIES, 5000),
    seedRecord('RC-2026-001', '销售顾问 · 提成折算', '2026-09-28 17:42', mk('shenzhen', 9, 12000), DEFAULT_POLICIES, 5000)
  ]
}
