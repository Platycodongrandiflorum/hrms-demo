import { defineStore } from 'pinia'
import {
  CUSTOMERS, CONTRACTS, PLANS, BATCHES, PROJECTS, DELIV, STAFF,
  PARTS, REPS, DISPUTES, SCALES, REDS, CHANGES
} from '@/data/assessment'

const clone = (x) => JSON.parse(JSON.stringify(x))

const CI_NAME = {
  'CH-01': '量表测评',
  'CH-02': '个人报告',
  'CH-04': '汇总报告',
  'CH-06': '解读会·本地',
  'CH-07': '解读会·异地',
  'CH-09': '方案设计',
  'CH-10': '项目管理费',
  'CH-11': '平台使用费'
}
function ciName(code) {
  return CI_NAME[code] || code
}

function pad(n, w = 2) {
  return String(n).padStart(w, '0')
}

function pad4(n) {
  return String(n).padStart(4, '0')
}

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function nowStr() {
  const d = new Date()
  return `${today()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function monthOf(dateStr) {
  return String(dateStr || today()).slice(0, 7)
}

const NAMES = ['陈嘉怡', '李卓', '王浩然', '周敏', '孙浩然', '赵一鸣', '秦明', '顾磊', '吴宇航', '钱多多', '冯思远', '蒋文博']

function chargeByItem(p, item) {
  return (p.charges || []).find((c) => c.item === item)
}

function chargeByCode(p, code) {
  return (p.charges || []).find((c) => c.code === code)
}

function staffPeriod(s) {
  return String(s.id || '').slice(3, 7) + '-' + String(s.id || '').slice(7, 9)
}

/* 成本口径：只算已经交付（非待触达）的计费事件，加人员结算与差旅 */
function costLinesOf(p, period, events, staffList) {
  const out = []
  const evs = events.filter((e) => e.project === p.id && (!period || e.period === period) && e.status !== '待触达' && e.status !== '已作废' && e.status !== '不单独出账')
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
          via: 'supplier'
        })
      }
    })
  evs
    .filter((e) => e.code !== 'CH-01' && e.code !== 'CH-WF')
    .forEach((e) => {
      const ch = (p.charges || []).find((c) => c.code === e.code)
      if (ch && ch.cost) {
        out.push({
          name: `交付成本 · ${e.name}`,
          qty: e.qty,
          price: ch.cost,
          amount: e.qty * ch.cost,
          source: e.ref || e.id,
          via: 'supplier'
        })
      }
    })
  staffList
    .filter((s) => s.project === p.id && s.status !== '作废' && (!period || staffPeriod(s) === period))
    .forEach((s) =>
      out.push({
        name: `人员结算 · ${s.payee}`,
        qty: 1,
        price: s.gross,
        amount: s.gross,
        source: s.id,
        via: s.entity === '内部员工' ? 'payroll' : 'labor',
        payee: s.payee
      })
    )
  if (p.travel && (!period || period === p.firstPeriod)) {
    out.push({ name: '差旅', qty: 1, price: p.travel, amount: p.travel, source: '报销单', via: 'expense' })
  }
  return out
}

function buildSettleOf(p, period, events, staffList, customers, opts) {
  const evs = events.filter(
    (e) => e.project === p.id && e.period === period && ['待出账', '已生成'].includes(e.status)
  )
  const lines = evs.map((e) => ({
    code: e.code,
    name: e.name,
    unit: e.unit,
    qty: e.qty,
    price: e.price,
    amount: e.amount,
    source: e.source,
    ref: e.ref,
    evId: e.id
  }))
  const total = lines.reduce((s, l) => s + l.amount, 0)
  const tax = Math.round(total - total / (1 + p.taxRate / 100))
  const net = total - tax
  const costRows = costLinesOf(p, period, events, staffList)
  const cost = costRows.reduce((s, l) => s + l.amount, 0)
  const customer = (customers || []).find((c) => c.id === p.customerId)
  return {
    id: opts.id,
    bizNo: opts.id,
    kind: '正数',
    project: p.id,
    customerId: p.customerId,
    customer: customer ? customer.short : p.customerId,
    planId: p.planId,
    planVersion: p.planVersion,
    contractNo: p.contractNo,
    period,
    status: opts.status,
    billId: opts.billId || '',
    invoiceNo: opts.invoiceNo || '',
    pushedAt: opts.pushedAt || '',
    createdAt: opts.createdAt || '',
    taxRate: p.taxRate,
    settleCycle: p.settleCycle,
    invoiceEntity: p.invoiceEntity,
    evIds: evs.map((e) => e.id),
    lines,
    total,
    tax,
    net,
    costRows,
    cost,
    grossProfit: net - cost,
    margin: net ? ((net - cost) / net * 100).toFixed(1) : '0.0',
    attach: `项目结算单 ${opts.id}.pdf`
  }
}

function seedEvents(projects, deliv) {
  const events = []
  const push = (o) => {
    events.push({
      id: `EV-${pad4(events.length + 1)}`,
      project: o.project,
      period: o.period,
      code: o.code,
      name: o.name,
      unit: o.unit || '人次',
      qty: o.qty,
      price: o.price,
      amount: o.amount,
      source: o.source,
      ref: o.ref,
      status: o.status || '待出账',
      settleId: o.settleId || '',
      note: o.note || ''
    })
  }
  projects.forEach((p) => {
    const locked = p.lockedPeriods || []
    const pq = p.periodQty || {}
    Object.keys(pq)
      .sort()
      .forEach((per) => {
        const isLocked = locked.indexOf(per) >= 0
        const scaleCharges = (p.charges || []).filter((c) => c.code === 'CH-01')
        scaleCharges.forEach((c) => {
          const q = (pq[per] || {})[c.item] || 0
          if (!q) return
          push({
            project: p.id,
            period: per,
            code: c.code,
            name: `量表测评 · ${c.item}`,
            unit: '人次',
            qty: q,
            price: c.price,
            amount: q * c.price,
            source: '订单',
            ref: `参评人 × ${c.item}（${per} 完成 ${q} 人次）`,
            status: isLocked ? '待出账' : '待触达',
            note: isLocked ? '人次已锁定 · 差额已归因' : '人次未锁定，核对通过才可出账'
          })
        })
      })
    deliv
      .filter((d) => d.project === p.id)
      .forEach((d) => {
        const ch = (p.charges || []).find((c) => c.code === d.code)
        if (!ch) return
        const per = d.confirmed ? monthOf(d.at) : monthOf(d.planDate)
        push({
          project: p.id,
          period: per,
          code: d.code,
          name:
            ciName(d.code) +
            (d.kind && d.kind !== ciName(d.code) ? ` · ${d.kind}` : '') +
            (d.qty * ch.price === 0 ? '（含在报价内）' : ''),
          unit: ch.unit,
          qty: d.qty,
          price: ch.price,
          amount: d.qty * ch.price,
          source: '交付物',
          ref: d.id,
          status: d.confirmed ? '待出账' : '待触达',
          note: d.confirmed ? `客户 ${d.by} 于 ${d.at} 确认` : `计划 ${d.planDate}，未交付`
        })
      })
    ;(p.charges || [])
      .filter((c) => ['CH-09', 'CH-10', 'CH-11'].includes(c.code))
      .forEach((c) => {
        Object.keys(pq)
          .sort()
          .forEach((per) => {
            const isLocked = locked.indexOf(per) >= 0 || c.code === 'CH-09'
            push({
              project: p.id,
              period: per,
              code: c.code,
              name: `${ciName(c.code)} · ${c.item}`,
              unit: c.unit,
              qty: 1,
              price: c.price,
              amount: c.price,
              source: '账期',
              ref: `方案 ${p.planId} ${p.planVersion}`,
              status: isLocked ? '待出账' : '待触达'
            })
          })
      })
  })
  /* 整户保底：同客户 + 同合同 + 同方案，账期锁定后不足才补差 */
  const seen = {}
  projects.forEach((p) => {
    if (!p.wholeFee) return
    const group = projects.filter(
      (x) => x.customerId === p.customerId && x.contractNo === p.contractNo && x.planId === p.planId
    )
    const gkey = group.map((x) => x.id).sort().join(',')
    const pers = {}
    group.forEach((x) => Object.keys(x.periodQty || {}).forEach((k) => (pers[k] = 1)))
    Object.keys(pers)
      .sort()
      .forEach((per) => {
        const key = `${gkey}|${per}`
        if (seen[key]) return
        seen[key] = 1
        if (!group.some((x) => (x.lockedPeriods || []).indexOf(per) >= 0)) return
        const sum = group.reduce(
          (s, x) => s + events.filter((e) => e.project === x.id && e.period === per).reduce((n, e) => n + e.amount, 0),
          0
        )
        if (sum >= p.wholeFee) return
        const gap = p.wholeFee - sum
        const host = group
          .slice()
          .sort(
            (a, b) =>
              events.filter((e) => e.project === b.id && e.period === per).reduce((n, e) => n + e.amount, 0) -
              events.filter((e) => e.project === a.id && e.period === per).reduce((n, e) => n + e.amount, 0)
          )[0]
        push({
          project: host.id,
          period: per,
          code: 'CH-WF',
          name: '整户保底补差',
          unit: '项',
          qty: 1,
          price: gap,
          amount: gap,
          source: '保底',
          ref: `整户保底 ¥${p.wholeFee} − 本期合计 ¥${sum}`,
          status: '待出账',
          note: `整户（${group.map((x) => x.id).join(' + ')}）按期汇总，不足才补差`
        })
      })
  })
  return events
}

function seedOrders(projects, settles) {
  const orders = []
  projects.forEach((p) => {
    if (!p.locked || !p.stats.completed) return
    const scaleCharges = (p.charges || []).filter((c) => c.code === 'CH-01')
    const bill = settles.find((b) => b.project === p.id && b.kind !== '红字')
    let n = 1
    for (let i = 0; i < p.stats.completed; i++) {
      scaleCharges.forEach((c) => {
        orders.push({
          no: `PO-${p.id.slice(-3)}-${pad4(n++)}`,
          project: p.id,
          customer: p.customerId,
          name: NAMES[i % NAMES.length],
          scale: c.item,
          price: c.price,
          status: '已完成',
          period: p.firstPeriod,
          billId: bill ? bill.id : ''
        })
      })
    }
  })
  return orders
}

function seedState() {
  const projects = clone(PROJECTS)
  const deliv = clone(DELIV)
  const staff = clone(STAFF)
  const customers = clone(CUSTOMERS)
  const events = seedEvents(projects, deliv)

  const settles = []
  const mk = (pid, period, opts) => {
    const p = projects.find((x) => x.id === pid)
    const s = buildSettleOf(p, period, events, staff, customers, opts)
    settles.push(s)
    events.forEach((e) => {
      if (e.project === pid && e.period === period && e.status !== '待触达' && e.status !== '已作废') {
        e.status = opts.status
        e.settleId = opts.id
      }
    })
    return s
  }
  mk('AS-2026-003', '2026-09', {
    id: 'TS-AS-2026-0001',
    status: '已入账单',
    billId: 'RC-202609-004',
    invoiceNo: '04512098',
    pushedAt: '2026-10-08 09:30',
    createdAt: '2026-10-06 16:20'
  })
  mk('AS-2026-002', '2026-10', {
    id: 'TS-AS-2026-0002',
    status: '已推送',
    billId: 'RC-202610-007',
    pushedAt: '2026-11-01 10:12',
    createdAt: '2026-10-31 15:40'
  })
  mk('AS-2026-001', '2026-11', {
    id: 'TS-AS-2026-0003',
    status: '已生成',
    createdAt: '2026-11-30 17:10'
  })
  staff.forEach((s) => {
    const hit = settles.find((b) => b.evIds && b.evIds.some((eid) => {
      const ev = events.find((x) => x.id === eid)
      return ev && ev.project === s.project && ev.period === staffPeriod(s)
    }))
    if (hit && !s.billId) {
      s.billId = hit.id
      s.status = '已归集'
    }
  })
  const orders = seedOrders(projects, settles)
  return { customers, projects, events, deliv, staff, settles, orders }
}

/* 账单管理已发出的号段，保证 RC 号与已有账单不冲突 */
const RC_BASE = { '202609': 3, '202610': 6, '202611': 2 }

export const useAssessmentStore = defineStore('assessment', {
  state: () => {
    const seeded = seedState()
    return {
      customers: seeded.customers,
      contracts: clone(CONTRACTS),
      plans: clone(PLANS),
      batches: clone(BATCHES),
      projects: seeded.projects,
      events: seeded.events,
      deliv: seeded.deliv,
      staff: seeded.staff,
      orders: seeded.orders,
      settles: seeded.settles,
      parts: clone(PARTS),
      reps: clone(REPS),
      disputes: clone(DISPUTES),
      scales: clone(SCALES),
      reds: clone(REDS),
      changes: clone(CHANGES),
      settleSeq: 3
    }
  },
  getters: {
    customerById: (s) => (id) => s.customers.find((c) => c.id === id),
    contractByNo: (s) => (no) => s.contracts.find((c) => c.no === no),
    contractsOfCustomer: (s) => (cid) => s.contracts.filter((c) => c.customerId === cid),
    planById: (s) => (id) => s.plans.find((p) => p.id === id),
    projectById: (s) => (id) => s.projects.find((p) => p.id === id),
    scaleByCode: (s) => (code) => s.scales.find((x) => x.code === code),
    settleById: (s) => (id) => s.settles.find((x) => x.id === id),
    settleOfProject: (s) => (id) =>
      s.settles.find((x) => x.project === id && x.status !== '已作废' && x.kind !== '红字') ||
      s.settles.find((x) => x.project === id && x.status !== '已作废'),
    settlesOfProject: (s) => (id) => s.settles.filter((x) => x.project === id && x.status !== '已作废'),
    eventsOfProject: (s) => (id) => s.events.filter((e) => e.project === id && e.status !== '已作废'),
    eventsOfPeriod: (s) => (id, period) => s.events.filter((e) => e.project === id && e.period === period && e.status !== '已作废'),
    eventsOfSettle: (s) => (settleId) => {
      const st = s.settles.find((x) => x.id === settleId)
      if (!st) return []
      return s.events.filter((e) => (st.evIds || []).includes(e.id))
    },
    ordersOfProject: (s) => (id) => s.orders.filter((o) => o.project === id),
    redsOfProject: (s) => (id) => s.reds.filter((r) => r.project === id),
    partsOfProject: (s) => (id) => s.parts.filter((p) => p.project === id),
    delivOfProject: (s) => (id) => s.deliv.filter((d) => d.project === id),
    staffAllOfProject: (s) => (id) => s.staff.filter((x) => x.project === id),
    staffOfProject: (s) => (id) => s.staff.filter((x) => x.project === id && x.status !== '作废'),
    repsOfProject: (s) => (id) => s.reps.filter((r) => r.project === id),
    disputesOfProject: (s) => (id) => s.disputes.filter((d) => d.project === id),
    batchesOfScale: (s) => (code) => s.batches.filter((b) => b.scale === code)
  },
  actions: {
    nextProjectId() {
      const nums = this.projects
        .map((p) => String(p.id).match(/(\d+)$/))
        .filter(Boolean)
        .map((m) => Number(m[1]))
      return `AS-2026-${pad(Math.max(0, ...nums) + 1, 3)}`
    },
    nextSettleNo() {
      this.settleSeq += 1
      return `TS-AS-2026-${pad4(this.settleSeq)}`
    },
    nextBillId(period) {
      const ym = String(period || '2026-11').replace('-', '')
      const used = [RC_BASE[ym] || 0]
      this.settles.forEach((b) => {
        const m = /^RC-\d{6}-(\d+)$/.exec(b.billId || '')
        if (m && String(b.billId).slice(3, 9) === ym) used.push(Number(m[1]))
      })
      return `RC-${ym}-${pad(Math.max(...used) + 1, 3)}`
    },
    bestBatch(scale, qty) {
      const list = this.batches
        .filter((b) => b.scale === scale && b.left >= qty)
        .sort((a, b) => (a.due < b.due ? -1 : 1))
      return list[0] || null
    },
    /* 三步向导立项：客户 → 合同 → 方案，再填项目信息，最后选量表并预占点数 */
    createProjectWizard(data) {
      const plan = this.planById(data.planId)
      if (!plan) return { ok: false, msg: '请选择服务方案' }
      const contract = this.contractByNo(plan.contractNo)
      if (!contract) return { ok: false, msg: '方案未关联合同' }
      const name = String(data.name || '').trim()
      if (!name) return { ok: false, msg: '请填写项目名称' }
      const size = Number(data.size) || 0
      if (size <= 0) return { ok: false, msg: '请填写计划人数' }
      if (size < (plan.minQty || 0)) {
        return { ok: false, msg: `计划人数 ${size} 低于方案起订量 ${plan.minQty} 人次，不可立项` }
      }
      if (data.start < contract.start || data.end > contract.end) {
        return { ok: false, msg: `项目周期须在合同有效期 ${contract.start} ~ ${contract.end} 内` }
      }
      if (data.end <= data.start) return { ok: false, msg: '结束日期须晚于开始日期' }
      if ((contract.amount - contract.used) < (plan.wholeFee || 0)) {
        return { ok: false, msg: `合同剩余额度不足以覆盖整户保底 ¥${plan.wholeFee}` }
      }
      const sub0 = (plan.items || []).find((i) => i.code === 'CH-01') || { sub: [] }
      const chosen = Array.isArray(data.scales) && data.scales.length ? data.scales : sub0.sub.map((s) => s.name)
      if (!chosen.length) return { ok: false, msg: '请至少选择一个量表' }
      const reserve = []
      for (const sc of chosen) {
        const batch = this.bestBatch(sc, size)
        if (!batch) return { ok: false, msg: `${sc} 点数不足：需 ${size} 人次` }
        reserve.push({ batch: batch.id, scale: sc, qty: size })
      }
      const id = this.nextProjectId()
      const charges = []
      chosen.forEach((sc) => {
        const sub = (sub0.sub || []).find((s) => s.name === sc)
        if (sub) charges.push({ code: 'CH-01', item: sc, unit: '人次', price: sub.price, cost: sub.cost })
      })
      ;['CH-02', 'CH-04', 'CH-06', 'CH-07'].forEach((code) => {
        const it = (plan.items || []).find((i) => i.code === code)
        if (it) charges.push({ code, item: ciName(code), unit: code === 'CH-04' ? '份' : code === 'CH-06' || code === 'CH-07' ? '场' : '份', price: it.price, cost: it.cost })
      })
      const start = data.start
      const p = {
        id,
        planId: plan.id,
        planVersion: plan.version,
        contractNo: plan.contractNo,
        customerId: plan.customerId,
        name,
        scene: data.scene || '校园招聘',
        head: data.head || plan.owner,
        size,
        start,
        end: data.end,
        status: '草稿',
        taxRate: plan.taxRate,
        settleCycle: plan.settleCycle,
        invoiceEntity: plan.invoiceEntity,
        wholeFee: plan.wholeFee,
        minQty: plan.minQty,
        billingMode: '按月',
        firstPeriod: monthOf(start),
        periodQty: {},
        lockedPeriods: [],
        charges,
        scales: chosen,
        travel: 0,
        reserve,
        stats: { imported: 0, dup: 0, sent: 0, started: 0, completed: 0 },
        vendorCompleted: 0,
        reportChannel: 'API',
        lastSync: '—',
        locked: false,
        attr: ''
      }
      this.projects.unshift(p)
      reserve.forEach((r) => {
        const b = this.batches.find((x) => x.id === r.batch)
        if (b) {
          b.reserved += r.qty
          b.left -= r.qty
        }
      })
      plan.projects = (plan.projects || 0) + 1
      return { ok: true, id, reserve }
    },
    addProject(data) {
      const id = this.nextProjectId()
      const plan = this.planById(data.planId)
      const customer = this.customerById(data.customerId)
      this.projects.unshift({
        id,
        planId: data.planId,
        planVersion: plan ? plan.version : 'v1.0',
        contractNo: plan ? plan.contractNo : '',
        customerId: data.customerId,
        name: data.name || (customer ? `${customer.short} 测评项目` : '新建测评项目'),
        scene: data.scene || '社会招聘',
        head: data.head || '李静',
        size: Number(data.size) || 0,
        start: data.start || today(),
        end: data.end || today(),
        status: '草稿',
        taxRate: 6,
        settleCycle: plan ? plan.settleCycle : '月结 30 天',
        invoiceEntity: '上海外服',
        wholeFee: plan ? plan.wholeFee : 0,
        minQty: plan ? plan.minQty : 0,
        billingMode: data.billingMode || '一次性',
        firstPeriod: monthOf(data.start || today()),
        periodQty: {},
        lockedPeriods: [],
        charges: plan ? plan.items.map((it) => ({ code: it.code, item: it.sub?.[0]?.name || '', unit: '人次', price: it.price, cost: it.cost })) : [],
        scales: plan ? plan.items.flatMap((it) => (it.sub || []).map((x) => x.name)) : [],
        travel: 0,
        reserve: [],
        stats: { imported: 0, dup: 0, sent: 0, started: 0, completed: 0 },
        vendorCompleted: 0,
        reportChannel: 'API',
        lastSync: '—',
        locked: false,
        attr: ''
      })
      return id
    },
    updateProject(id, patch) {
      const p = this.projectById(id)
      if (p) Object.assign(p, patch)
    },
    activateProject(id) {
      const p = this.projectById(id)
      if (p && p.status === '草稿') p.status = '待结算'
    },
    lockProject(id) {
      const p = this.projectById(id)
      if (!p) return
      p.locked = true
      if (p.status === '草稿') p.status = '待结算'
      const periods = Object.keys(p.periodQty || {}).sort()
      p.lockedPeriods = periods.slice()
      if (!p.firstPeriod && periods.length) p.firstPeriod = periods[0]
      this.events.forEach((e) => {
        if (e.project === id && e.status === '待触达' && e.source !== '交付物') {
          e.status = '待出账'
          e.note = '人次已锁定 · 差额已归因'
        }
      })
    },
    addParticipant(projectId, data) {
      this.parts.unshift({
        project: projectId,
        scale: data.scale,
        name: data.name,
        phone: data.phone,
        src: data.src || 'Excel 导入',
        job: data.job || '',
        state: '待发放',
        vendorState: '—',
        channel: '—',
        sent: today().slice(5),
        start: '—',
        done: '—',
        time: '—',
        resend: 0,
        report: '—'
      })
      const p = this.projectById(projectId)
      if (p) {
        p.stats.imported += 1
        p.stats.sent += 1
      }
    },
    addDeliver(projectId, data) {
      const p = this.projectById(projectId)
      if (!p) return ''
      const nums = this.deliv.map((d) => Number(String(d.id).replace(/\D/g, '')) || 0)
      const id = `DV-${String(Math.max(0, ...nums) + 1).padStart(3, '0')}`
      const ch = (p.charges || []).find((c) => c.code === data.code)
      if (!ch) return ''
      this.deliv.push({
        id,
        project: projectId,
        code: data.code,
        kind: ciName(data.code),
        qty: Number(data.qty) || 1,
        price: ch.price,
        owner: data.owner || p.head,
        hours: data.hours || '—',
        planDate: data.planDate || today(),
        done: false,
        confirmed: false,
        by: '—',
        at: '—'
      })
      this.events.push({
        id: `EV-${pad4(this.events.length + 1)}`,
        project: projectId,
        period: monthOf(data.planDate || today()),
        code: data.code,
        name: ciName(data.code) + (ch.price === 0 ? '（含在报价内）' : ''),
        unit: ch.unit,
        qty: Number(data.qty) || 1,
        price: ch.price,
        amount: (Number(data.qty) || 1) * ch.price,
        source: '交付物',
        ref: id,
        status: '待触达',
        settleId: '',
        note: `计划 ${data.planDate || today()}，未交付`
      })
      return id
    },
    confirmDeliver(id) {
      const d = this.deliv.find((x) => x.id === id)
      if (!d || d.confirmed) return
      d.done = true
      d.confirmed = true
      d.by = '客户 HR'
      d.at = today()
      this.events.forEach((e) => {
        if (e.project === d.project && e.ref === d.id && e.source === '交付物' && e.status === '待触达') {
          e.status = '待出账'
          e.period = monthOf(d.at)
          e.note = `客户 ${d.by} 于 ${d.at} 确认`
        }
      })
    },
    claimRep(projectId, ext, name) {
      const r = this.reps.find((x) => x.project === projectId && x.ext === ext)
      if (r) {
        r.name = name
        r.matched = true
      }
    },
    generateOrders(projectId) {
      const p = this.projectById(projectId)
      if (!p) return { ok: false, msg: '项目不存在' }
      if (!p.locked) return { ok: false, msg: '请先在人次核对中锁定本批人次' }
      if (!p.stats.completed) return { ok: false, msg: '本项目尚无完成人次，无法生成订单' }
      const before = this.orders.filter((o) => o.project === projectId).length
      if (!before) {
        const scaleCharges = (p.charges || []).filter((c) => c.code === 'CH-01')
        const bill = this.settleOfProject(projectId)
        let n = 1
        for (let i = 0; i < p.stats.completed; i++) {
          scaleCharges.forEach((c) => {
            this.orders.push({
              no: `PO-${p.id.slice(-3)}-${pad4(n++)}`,
              project: p.id,
              customer: p.customerId,
              name: NAMES[i % NAMES.length],
              scale: c.item,
              price: c.price,
              status: '已完成',
              period: p.firstPeriod,
              billId: bill ? bill.id : ''
            })
          })
        }
      }
      const bill = this.settleOfProject(projectId)
      if (bill) {
        this.orders.forEach((o) => {
          if (o.project === projectId && !o.billId) o.billId = bill.id
        })
      }
      const count = this.orders.filter((o) => o.project === projectId).length
      return { ok: true, count, existed: count === before }
    },
    addScale(data) {
      this.scales.push({
        code: data.code,
        name: data.name,
        vendor: data.vendor,
        type: data.type,
        level: data.level || 'Standard',
        vendPrice: Number(data.vendPrice) || 0,
        term: data.term || '',
        status: '在用',
        enabled: true
      })
    },
    updateScale(code, patch) {
      const s = this.scaleByCode(code)
      if (s) Object.assign(s, patch)
    },
    toggleScale(code) {
      const s = this.scaleByCode(code)
      if (!s) return
      s.enabled = !s.enabled
      s.status = s.enabled ? '在用' : '停用'
    },
    addBatch(data) {
      const nums = this.batches.map((b) => Number(String(b.id).replace(/\D/g, '')) || 0)
      const id = `PC-2026-${pad(Math.max(0, ...nums) + 1, 2)}`
      const total = Number(data.total) || 0
      this.batches.unshift({
        id,
        scale: data.scale,
        vendor: data.vendor || this.scaleByCode(data.scale)?.vendor || 'SHL',
        total,
        reserved: 0,
        used: 0,
        left: total,
        due: data.due || today(),
        price: Number(data.price) || this.scaleByCode(data.scale)?.vendPrice || 0,
        status: '正常',
        po: data.po || `PO-${today().slice(0, 4)}-${pad(this.batches.length + 1, 4)}`
      })
      return id
    },
    addChange(data) {
      const nums = this.changes.map((c) => Number(String(c.id).replace(/\D/g, '')) || 0)
      this.changes.unshift({
        id: `CH-2026-${pad(Math.max(0, ...nums) + 1, 3)}`,
        project: data.project,
        type: data.type,
        before: data.before,
        after: data.after,
        reason: data.reason,
        effect: data.effect || '待执行',
        state: '已生效'
      })
    },
    /* 可出账账期：有「待出账」事件且该账期没有未作废结算单 */
    genPeriodsOf(projectId) {
      const evs = this.events.filter((e) => e.project === projectId && e.status !== '已作废')
      const pers = [...new Set(evs.map((e) => e.period))].sort()
      return pers.filter(
        (per) =>
          !this.settles.some((b) => b.project === projectId && b.period === per && b.status !== '已作废') &&
          evs.some((e) => e.period === per && e.status === '待出账')
      )
    },
    generateSettle(projectId, period) {
      const p = this.projectById(projectId)
      if (!p) return { ok: false, msg: '项目不存在' }
      const per = period || this.genPeriodsOf(projectId)[0]
      if (!per) return { ok: false, msg: '本期无可出账事件：人次未锁定或交付物未确认' }
      if (this.settles.some((b) => b.project === projectId && b.period === per && b.status !== '已作废')) {
        return { ok: false, msg: '该账期已生成结算单' }
      }
      const evs = this.events.filter((e) => e.project === projectId && e.period === per && e.status === '待出账')
      if (!evs.length) return { ok: false, msg: '该账期没有待出账事件' }
      const id = this.nextSettleNo()
      const settle = buildSettleOf(p, per, this.events, this.staff, this.customers, {
        id,
        status: '已生成',
        createdAt: nowStr()
      })
      this.settles.push(settle)
      this.events.forEach((e) => {
        if ((settle.evIds || []).includes(e.id)) {
          e.status = '已生成'
          e.settleId = id
        }
      })
      this.orders.forEach((o) => {
        if (o.project === projectId && !o.billId) o.billId = id
      })
      this.staff.forEach((s) => {
        if (s.project === projectId && s.status !== '作废' && !s.billId && staffPeriod(s) === per) {
          s.billId = id
          s.status = '已归集'
        }
      })
      if (p.status !== '已结算') p.status = '待结算'
      return { ok: true, id, total: settle.total }
    },
    pushSettle(id) {
      const s = this.settles.find((x) => x.id === id)
      if (!s || s.status !== '已生成') return ''
      s.billId = this.nextBillId(s.period)
      s.status = '已推送'
      s.pushedAt = nowStr()
      this.events.forEach((e) => {
        if ((s.evIds || []).includes(e.id)) {
          e.status = '已推送'
          e.settleId = s.id
        }
      })
      const p = this.projectById(s.project)
      if (p) p.status = '已结算'
      return s.billId
    },
    settleDeliver(id) {
      const s = this.settles.find((x) => x.id === id)
      if (!s || s.status !== '已推送') return false
      s.status = '已入账单'
      this.events.forEach((e) => {
        if ((s.evIds || []).includes(e.id)) {
          e.status = '已入账单'
          e.settleId = s.id
        }
      })
      const p = this.projectById(s.project)
      if (p) p.status = '已结算'
      return true
    },
    /* 撤回：仅已生成未推送；结算单置已作废保留原号，事件退回待出账 */
    revertSettle(id) {
      const s = this.settles.find((x) => x.id === id)
      if (!s || s.status !== '已生成') return false
      s.status = '已作废'
      this.events.forEach((e) => {
        if ((s.evIds || []).includes(e.id)) {
          e.status = '待出账'
          e.settleId = ''
        }
      })
      this.orders.forEach((o) => {
        if (o.billId === id) o.billId = ''
      })
      this.staff.forEach((x) => {
        if (x.billId === id) {
          x.billId = ''
          x.status = '未归集'
        }
      })
      const p = this.projectById(s.project)
      if (p) {
        const active = this.settles.filter((x) => x.project === p.id && x.status !== '已作废')
        p.status = active.some((x) => ['已推送', '已入账单'].includes(x.status)) ? '已结算' : p.locked ? '待结算' : '草稿'
      }
      return true
    },
    /* 申请红冲：只对已入账单（已开票） */
    addRedRequest(settleId, amount, reason) {
      const st = this.settles.find((x) => x.id === settleId)
      if (!st) return { ok: false, msg: '结算单不存在' }
      if (st.status !== '已入账单') return { ok: false, msg: '只有已开票入账的结算单需要红冲；未推送的直接撤回' }
      const amt = Number(amount) || 0
      if (amt <= 0) return { ok: false, msg: '红冲金额必须大于 0' }
      const done = this.reds
        .filter((r) => r.settleId === settleId && (r.status === '已红冲' || r.status === '待红冲'))
        .reduce((s, r) => s + Math.abs(r.amount), 0)
      const rest = st.total - done
      if (amt > rest) return { ok: false, msg: `红冲金额超过可冲余额 ¥${rest}` }
      if (!String(reason || '').trim()) return { ok: false, msg: '退费原因必填' }
      const nums = this.reds.map((r) => Number(String(r.id).split('-').pop()) || 0)
      const id = `RD-2026-${pad(Math.max(0, ...nums) + 1, 3)}`
      this.reds.push({
        id,
        settleId,
        project: st.project,
        amount: -amt,
        reason: String(reason).trim(),
        status: '待红冲',
        at: today()
      })
      return { ok: true, id }
    },
    /* 生成红字单：负数结算单落库，原单置已红冲 */
    doRed(redId) {
      const r = this.reds.find((x) => x.id === redId)
      if (!r || r.status !== '待红冲') return { ok: false, msg: '该红冲申请已处理' }
      const orig = this.settles.find((x) => x.id === r.settleId && x.status !== '已作废')
      if (!orig) return { ok: false, msg: '原结算单不存在' }
      const amt = Math.abs(r.amount)
      const tax = -Math.round(amt - amt / (1 + (orig.taxRate || 6) / 100))
      const net = -(amt + tax)
      this.settles.push({
        id: r.id,
        bizNo: r.id,
        kind: '红字',
        redOf: orig.id,
        project: orig.project,
        customerId: orig.customerId,
        customer: orig.customer,
        planId: orig.planId,
        planVersion: orig.planVersion,
        contractNo: orig.contractNo,
        period: orig.period,
        status: '已红冲',
        billId: orig.billId,
        invoiceNo: '',
        pushedAt: nowStr(),
        createdAt: nowStr(),
        taxRate: orig.taxRate,
        settleCycle: orig.settleCycle,
        invoiceEntity: orig.invoiceEntity,
        evIds: [],
        lines: [{ code: 'CH-RD', name: `红冲 · ${r.reason}`, unit: '项', qty: 1, price: -amt, amount: -amt, source: '红冲', ref: r.id }],
        total: -amt,
        tax,
        net,
        costRows: [],
        cost: 0,
        grossProfit: 0,
        margin: '0.0',
        attach: `红字结算单 ${r.id}.pdf`,
        reason: r.reason
      })
      r.status = '已红冲'
      orig.status = '已红冲'
      return { ok: true, id: r.id }
    },
    addStaff(projectId, data) {
      const p = this.projectById(projectId)
      const gross = Number(data.gross) || 0
      const entity = data.entity || '外部个人'
      let tax = 0
      let taxWay = '工资薪金（不代扣）'
      if (entity === '外部个人') {
        tax = Math.round(gross * 0.8 * 0.2)
        taxWay = '劳务报酬 20%'
      }
      if (entity === '个体户') {
        tax = Math.round(gross * 0.015)
        taxWay = '经营所得 1.5%'
      }
      const per = today().slice(0, 7).replace('-', '')
      const n = this.staff.length + 1
      const id = `PS-${per}-${pad(n + 100)}`
      this.staff.push({
        id,
        project: projectId,
        payee: String(data.payee || '').trim() || '未命名',
        entity,
        deliver: String(data.deliver || '').trim() || '—',
        gross,
        deduct: 0,
        tax,
        taxWay,
        net: gross - tax,
        status: '未归集',
        billId: ''
      })
      return id
    },
    adjustStaff(id, deduct, reason) {
      const s = this.staff.find((x) => x.id === id)
      if (!s) return { ok: false, msg: '明细不存在' }
      if (!String(reason || '').trim()) return { ok: false, msg: '请填写调整原因，调整必须留痕' }
      s.deduct = Math.max(Number(deduct) || 0, 0)
      const base = Math.max(s.gross - s.deduct, 0)
      if (s.entity === '内部员工') s.tax = 0
      else if (s.entity === '外部个人') s.tax = Math.round(base * 0.8 * 0.2)
      else s.tax = Math.round(base * 0.015)
      s.net = base - s.tax
      s.adjustReason = reason
      return { ok: true }
    },
    voidStaff(id) {
      const s = this.staff.find((x) => x.id === id)
      if (!s) return { ok: false, msg: '明细不存在' }
      if (s.billId) return { ok: false, msg: '该明细已归集账单，请先撤回账单后再作废' }
      s.status = '作废'
      return { ok: true }
    },
    updateDispute(id, patch) {
      const d = this.disputes.find((x) => x.id === id)
      if (d) Object.assign(d, patch)
    }
  }
})
