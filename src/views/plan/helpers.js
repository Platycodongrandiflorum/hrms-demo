import { MS_RULES, chargeItemOf, guessChargeCode } from '@/data/plan'

export { chargeItemOf, guessChargeCode }

const TAG_TYPES = {
  启用: 'success',
  停用: '',
  劳务派遣: 'primary',
  人事代理: '',
  外包服务: 'warning',
  招聘服务: 'success',
  灵活用工: 'primary',
  员工福利: 'primary',
  单价: '',
  比例: 'primary',
  综合报价: 'warning',
  一次性: '',
  每月: 'primary',
  每年: 'warning'
}

export function tagType(text) {
  return TAG_TYPES[text] ?? ''
}

export function fmtMoney(n) {
  if (n === null || n === undefined || n === '' || Number.isNaN(Number(n))) return '—'
  return Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

export function msRuleName(v) {
  const r = MS_RULES.find((x) => x.v === v)
  return r ? r.t : '到岗确认日'
}

export function msRuleText(m) {
  if (!m) return '到岗确认日'
  const v = m.rule || 'onboard'
  if (v === 'onboardCount') return `累计到岗 ≥ ${Number(m.n) || 0} 人`
  if (v === 'afterOnboard') return `到岗后 ${Number(m.offset) || 0} 天`
  if (v === 'projectClose') return `项目结项${m.evidence ? '·' + m.evidence : ''}`
  return msRuleName(v)
}

export function normalizeMilestones(ms) {
  return (ms || []).map((m, i) => {
    const o = {
      name: m.name || `节点${i + 1}`,
      pct: Number(m.pct) || 0,
      rule: m.rule || '',
      n: Number(m.n) || 0,
      offset: Number(m.offset) || 0,
      evidence: m.evidence || ''
    }
    if (!o.rule) {
      if (i === 0) {
        o.rule = 'onboard'
      } else if (/过保|保证期/.test(o.name)) {
        o.rule = 'guardEnd'
      } else {
        o.rule = 'afterOnboard'
        o.offset = o.offset || 30
      }
    }
    return o
  })
}

export function msPctSum(ms) {
  return (ms || []).reduce((s, m) => s + (Number(m.pct) || 0), 0)
}

export function splitText(p) {
  const ms = p.milestones || []
  if (!ms.length) return '一次性'
  if (ms.length === 1 && Number(ms[0].pct) === 100) return `${ms[0].name} 100%`
  return ms.map((m) => `${m.name} ${Number(m.pct || 0)}%`).join(' / ')
}

export function splitTextFull(p) {
  const ms = normalizeMilestones((p && p.milestones) || [])
  if (!ms.length) return '一次性'
  return ms.map((m) => `${m.name} ${Number(m.pct || 0)}%（${msRuleText(m)}）`).join(' / ')
}

export function trainText(p) {
  const t = p.trainItems || []
  if (!t.length) return '未配置课程包'
  return t
    .map((x) => {
      if (x.direct && x.direct !== '客户付费') return `${x.code} ${x.name}（${x.direct}）`
      return `${x.code} ${x.name} ${fmtMoney(x.price)}${Number(x.include) > 0 ? `（含 ${x.include} 人·超额 ${fmtMoney(x.overPrice)}）` : ''}`
    })
    .join(' / ')
}

export function trainAmount(item, graduate, confirm) {
  const g = Number(graduate) || 0
  const c = confirm === null || confirm === undefined || confirm === '' ? g : Number(confirm)
  const qty = Math.max(0, Math.min(g, c))
  const price = Number(item.price) || 0
  const inc = Number(item.include) || 0
  const over = Number(item.overPrice) || 0
  const base = inc > 0 ? Math.min(qty, inc) : qty
  const extraQty = inc > 0 ? Math.max(0, qty - inc) : 0
  return {
    qty,
    baseQty: base,
    overQty: extraQty,
    amount: Math.round(base * price + extraQty * (over > 0 ? over : price))
  }
}

export function parseTrainItems(str) {
  const out = []
  String(str || '')
    .split('\n')
    .forEach((line) => {
      const s = line.trim()
      if (!s) return
      const c = s.split(/[|｜]/).map((x) => x.trim())
      if (!c[0]) return
      out.push({
        code: c[0],
        name: c[1] || c[0],
        hours: Number(c[2]) || 0,
        price: Number(c[3]) || 0,
        include: Number(c[4]) || 0,
        overPrice: Number(c[5]) || 0,
        direct: c[6] || '客户付费'
      })
    })
  return out
}

export function trainItemsRaw(p) {
  return (p.trainItems || [])
    .map((x) => [x.code, x.name, Number(x.hours) || 0, Number(x.price) || 0, Number(x.include) || 0, Number(x.overPrice) || 0, x.direct || '客户付费'].join('|'))
    .join('\n')
}

export function monthlyText(p) {
  if (p.priceMode === '综合报价' && p.cycle === '每月') return '按月均摊（期数＝项目起止月数）'
  return '不适用'
}

export function guideText(p) {
  const g = p.lmGuide || []
  if (!g.length) return '—'
  return g
    .map((x) => {
      const seg = []
      if (Number(x.shift) > 0) seg.push(`${fmtMoney(x.shift)} 元/班`)
      if (Number(x.piece) > 0) seg.push(`${fmtMoney(x.piece)} 元/${x.unit || '件'}`)
      return `${x.city} ${seg.join(' + ') || '—'}`
    })
    .join('；')
}

export function priceText(p) {
  if (p.priceMode === '单价') {
    return `${fmtMoney(p.unitPrice)} ${p.priceUnit || (p.bizType === '人才测评' ? '元/人次' : '元/人')}`
  }
  if (p.priceMode === '比例') {
    const base = p.bizType === '灵活用工' ? '代收代付金额' : p.baseType || '—'
    const tail = p.bizType === '招聘服务' && Number(p.floor) > 0 ? `（保底 ${fmtMoney(p.floor)}）` : ''
    return `${Number(p.ratio) || 0}% × ${base}${tail}`
  }
  return `${fmtMoney(p.packagePrice)} 元/项目`
}

export function priceBookRows(p) {
  const rows = []
  if (p.bizType === '人才测评') {
    ;(p.assessGuide || []).forEach((g) => {
      rows.push({
        code: 'CH-01',
        name: g.code + (g.name ? `（${g.name}）` : ''),
        unit: '人次',
        sale: Number(g.salePrice) || 0,
        cost: Number(g.vendPrice) || 0,
        note: g.level || ''
      })
    })
    rows.push({ code: 'CH-02', name: '个人报告', unit: '份', sale: 0, cost: 0, note: '含在量表单价内' })
    ;(p.extras || []).forEach((e) => {
      const code = e.code || guessChargeCode(e.name)
      rows.push({
        code,
        name: e.name,
        unit: chargeItemOf(code).unit,
        sale: Number(e.amount) || 0,
        cost: 0,
        note: code === 'CH-10' ? '按合同额比例' : e.cycle
      })
    })
  } else if (p.bizType === '培训服务') {
    ;(p.trainItems || []).forEach((t) => {
      const noteParts = []
      if (Number(t.include) > 0) noteParts.push(`含 ${t.include} 人内按单价，超出按 ${fmtMoney(t.overPrice)}`)
      if (t.hours) noteParts.push(`${t.hours} 课时`)
      noteParts.push(t.direct || '客户付费')
      rows.push({
        code: t.code,
        name: t.name,
        unit: '人',
        sale: Number(t.price) || 0,
        cost: 0,
        note: noteParts.join(' · ')
      })
    })
  } else {
    const unit =
      p.priceMode === '比例'
        ? '% × 基数'
        : p.priceMode === '综合报价'
          ? '项目'
          : p.bizType === '灵活用工'
            ? '人月'
            : '人'
    rows.push({
      code: p.bizType === '员工福利' ? 'FS-01' : 'HR-01',
      name: `${p.bizType}服务费`,
      unit,
      sale:
        p.priceMode === '比例'
          ? Number(p.ratio) || 0
          : p.priceMode === '综合报价'
            ? Number(p.packagePrice) || 0
            : Number(p.unitPrice) || 0,
      cost: 0,
      note: p.priceMode
    })
  }
  return rows
}

export function tierPrice(p, headcount) {
  const valid = (p.tiers || []).filter((t) => Number(t.price) > 0)
  if (!valid.length) return Number(p.unitPrice) || 0
  const hit = valid.filter((t) => headcount >= t.from && headcount <= (t.to || 9999))[0]
  return hit ? Number(hit.price) : Number(valid[0].price) || 0
}

export function estimateOf(p) {
  const head = 100
  const salary = 8000
  const blocks = []
  const line = (text, opts = {}) => {
    blocks.push({ type: opts.type || 'line', parts: [{ text }] })
  }
  const parts = (list, opts = {}) => {
    blocks.push({ type: opts.type || 'line', parts: list })
  }

  if (p.bizType === '灵活用工') {
    if (p.priceMode === '比例') {
      const laborDemo = 300000
      const ratio = Number(p.ratio) || 0
      parts([
        { text: `按某账期人员报酬 ${fmtMoney(laborDemo)} 元估算：服务费 = ${fmtMoney(laborDemo)} × ${ratio}% = ` },
        { text: fmtMoney(Math.round((laborDemo * ratio) / 100)), strong: true },
        { text: ' 元' }
      ])
      line('人员报酬本身全额代收代付，不计入服务费。')
      return { blocks }
    }
    if (p.priceMode === '单价') {
      parts([
        { text: `按某账期 ${head} 名有验收记录的零工估算：服务费 = ${fmtMoney(p.unitPrice)} ${p.priceUnit || '元/人月'} × ${head} 人 = ` },
        { text: fmtMoney((Number(p.unitPrice) || 0) * head), strong: true },
        { text: ' 元' }
      ])
      line('不满月按整月计，同一人当月多个点位不重复计。')
      return { blocks }
    }
    const pkg = Number(p.packagePrice) || 0
    line(
      `项目服务费总价 ${fmtMoney(pkg)} 元${p.cycle === '每月' ? '，按项目起止月数均摊，末期按「总价 − 已出」收口。' : '，在项目首期账单一次性收取。'}`
    )
    if (p.cycle === '每月') {
      parts([
        { text: '例：项目周期 12 个月，每月约 ' },
        { text: fmtMoney(Math.round(pkg / 12)), strong: true },
        { text: ' 元；期数以项目实际起止日期为准，方案层不写死。' }
      ])
    }
    return { blocks }
  }

  if (p.bizType === '招聘服务') {
    const ms = p.milestones || []
    const msLines = (total) => {
      if (!ms.length) {
        line('一次性收取。')
        return
      }
      ms.forEach((m) => {
        parts([
          { text: `${m.name} ${m.pct}%　${fmtMoney(Math.round((total * Number(m.pct || 0)) / 100))} 元` },
          { text: `　触发：${msRuleText(m)}`, muted: true }
        ])
      })
    }
    if (p.priceMode === '比例') {
      const demo = 330000
      const demoLow = 250000
      const ratio = Number(p.ratio) || 0
      const floor = Number(p.floor) || 0
      const raw1 = Math.round((demo * ratio) / 100)
      const raw2 = Math.round((demoLow * ratio) / 100)
      const t1 = Math.max(floor, raw1)
      const t2 = Math.max(floor, raw2)
      line(`按入职年薪 ${fmtMoney(demo)} 元估算：`)
      parts([
        { text: `服务费 = max(保底 ${fmtMoney(p.floor)}, ${fmtMoney(demo)} × ${ratio}%) = max(${fmtMoney(p.floor)}, ${fmtMoney(raw1)}) = ` },
        { text: fmtMoney(t1), strong: true },
        { text: ' 元' }
      ])
      line('分期出账（归集账期由触发日所在月决定）', { type: 'subhead' })
      msLines(t1)
      if (floor > 0) {
        parts([
          { text: `若入职年薪为 ${fmtMoney(demoLow)}：${fmtMoney(demoLow)} × ${ratio}% = ${fmtMoney(raw2)} 低于保底 ${fmtMoney(p.floor)}，按 ` },
          { text: fmtMoney(t2), strong: true },
          { text: ' 收，保底出手。' }
        ])
      }
      return { blocks }
    }
    if (p.priceMode === '单价') {
      const qty = 10
      parts([
        { text: `按一批 ${qty} 名到岗估算：服务费 = ${fmtMoney(p.unitPrice)} 元/人 × ${qty} 人 = ` },
        { text: fmtMoney((Number(p.unitPrice) || 0) * qty), strong: true },
        { text: ' 元' }
      ])
      line(`按批次出账，每批到岗确认后生成一张账单；保证期 ${p.guaranteeDays || 0} 天。`)
      return { blocks }
    }
    const pkgRc = Number(p.packagePrice) || 0
    line(`项目包干总价 ${fmtMoney(pkgRc)} 元，按节点收款：`)
    msLines(pkgRc)
    line(`补录人员、追加需求不额外计价；保证期 ${p.guaranteeDays || 0} 天。`)
    return { blocks }
  }

  if (p.bizType === '培训服务') {
    const grad = 62
    const pays = (p.trainItems || []).filter((x) => (x.direct || '客户付费') === '客户付费')
    const frees = (p.trainItems || []).filter((x) => (x.direct || '客户付费') !== '客户付费')
    if (!pays.length) {
      line('尚未配置「客户付费」的课程包，无法试算应收；当前课程包只进成本。')
      return { blocks }
    }
    let total = 0
    line(`按一个班期结课 ${grad} 人估算（一个班期 = 一批）：`)
    pays.forEach((t) => {
      const r = trainAmount(t, grad, grad)
      total += r.amount
      const seg =
        Number(t.include) > 0
          ? `${Math.min(r.qty, Number(t.include))} × ${fmtMoney(t.price)} + ${r.overQty} × ${fmtMoney(t.overPrice)}`
          : `${r.qty} × ${fmtMoney(t.price)}`
      line(`${t.code} ${t.name}：${seg} = ${fmtMoney(r.amount)} 元`)
    })
    parts(
      [
        { text: '本批应收 ' },
        { text: fmtMoney(total), strong: true },
        { text: ` 元（含税，税点 ${p.taxRate}%）` }
      ],
      { type: 'summary' }
    )
    line('计费人数 = min(结业人数, 客户确认人数)，只减不增：客户确认少于结业按确认计，多于结业仍按结业计。')
    if (frees.length) {
      line(`${frees.map((x) => `${x.code} ${x.name}（${x.direct}）`).join('、')} 不出应收，成本仍计入项目毛利。`)
    }
    line('归集账期 = 班期结课日所在月，不取开班日。')
    return { blocks }
  }

  if (p.bizType === '人才测评') {
    const g = p.assessGuide || []
    if (!g.length) {
      line('尚未配置量表，无法试算。')
      return { blocks }
    }
    const sale = g.reduce((s, x) => s + (Number(x.salePrice) || 0) * head, 0)
    const vend = g.reduce((s, x) => s + (Number(x.vendPrice) || 0) * head, 0)
    const extra = (p.extras || []).reduce((s, x) => s + (Number(x.amount) || 0), 0)
    const gross = sale + extra
    const taxRate = Number(p.taxRate) || 0
    const taxIn = gross - gross / (1 + taxRate / 100)
    const netIn = gross - taxIn
    g.forEach((x) => {
      line(
        `${x.code}：${fmtMoney(x.salePrice)} × ${head} 人次 = ${fmtMoney((Number(x.salePrice) || 0) * head)}（量采成本 ${fmtMoney((Number(x.vendPrice) || 0) * head)}）`
      )
    })
    if (extra) line(`交付成果（汇总报告 / 解读会）：${fmtMoney(extra)}`)
    parts(
      [
        { text: '含税应收 ' },
        { text: fmtMoney(gross), strong: true },
        { text: ' 元 = 不含税 ' },
        { text: fmtMoney(netIn), strong: true },
        { text: ' + 销项税 ' },
        { text: fmtMoney(taxIn), strong: true },
        { text: `（税点 ${taxRate}%）` }
      ],
      { type: 'summary' }
    )
    line(
      `供应商成本 ${fmtMoney(vend)}，单人次毛利 ${fmtMoney(sale - vend)}。人才测评按含税报价成交，账单内做价税分离；与派遣、福利的价外税口径不同。`
    )
    return { blocks }
  }

  if (p.bizType === '员工福利' && p.priceMode === '比例') {
    const ratio = Number(p.ratio) || 0
    line(`服务费 = 本期代收代付金额 × ${ratio}%`)
    line('代收代付 = 保费 + 采购批次金额 + 到检费用（由福利项目按快照汇总）')
    parts(
      [
        { text: '开票税点 ' },
        { text: `${p.taxRate}%`, strong: true },
        { text: '，价税分离由福利账单完成；代收代付不计收入' }
      ],
      { type: 'summary' }
    )
    return { blocks }
  }

  let service = 0
  if (p.priceMode === '单价') {
    const up = tierPrice(p, head)
    service = up * head
    line(`服务费：${fmtMoney(up)} 元/人 × ${head} 人 = ${fmtMoney(service)} 元`)
  } else if (p.priceMode === '比例') {
    const base = p.baseType === '工资总额' ? salary * head : p.baseType === '服务人数' ? head : salary * head
    service = (base * (Number(p.ratio) || 0)) / 100
    line(`服务费：${fmtMoney(base)} 元 × ${p.ratio}% = ${fmtMoney(service)} 元`)
  } else {
    service = Number(p.packagePrice) || 0
    if (p.cycle === '每月') {
      service = service / 12
      line(`综合报价：${fmtMoney(p.packagePrice)} 元按 12 期均摊 = ${fmtMoney(service)} 元/月`)
    } else {
      line(`综合报价：${fmtMoney(p.packagePrice)} 元（${p.cycle}）`)
    }
  }
  if (p.archive && p.archiveFee) {
    const ar = Number(p.archiveFee) * head
    service += ar
    line(`档案服务费：${fmtMoney(p.archiveFee)} 元/人 × ${head} 人 = ${fmtMoney(ar)} 元`)
  }
  if (p.wholeFee && service < Number(p.wholeFee)) {
    line(`整户保底：计算值低于整户费，按 ${fmtMoney(p.wholeFee)} 元收取`)
    service = Number(p.wholeFee)
  }
  const tax = (service * (Number(p.taxRate) || 0)) / 100
  parts(
    [
      { text: '月服务费合计 ' },
      { text: fmtMoney(service), strong: true },
      { text: ' 元，价税合计 ' },
      { text: fmtMoney(service + tax), strong: true },
      { text: ` 元（税点 ${p.taxRate}%）` }
    ],
    { type: 'summary' }
  )
  return { blocks }
}
