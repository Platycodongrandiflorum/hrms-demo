import { defineStore } from 'pinia'
import {
  AGREES,
  BILLS,
  CONTRACTS,
  CUSTOMERS,
  DETAILS,
  FPLANS,
  ORDERS,
  POST_REQ,
  PROJECTS,
  TASKS,
  TPLS,
  WORKERS
} from '@/data/flex'
import { addMonths, now, today } from '@/utils/bizFormat'

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

function uniqueDetails(list) {
  const seen = new Set()
  return list.map((d, i) => {
    if (!seen.has(d.id)) {
      seen.add(d.id)
      return { ...d, lines: [...(d.lines || [])], basis: [...(d.basis || [])] }
    }
    const id = `${d.id}-${i + 1}`
    seen.add(id)
    return { ...d, id, lines: [...(d.lines || [])], basis: [...(d.basis || [])] }
  })
}

function seedProjects() {
  return PROJECTS.map((p) => ({ ...p, sites: p.sites.map((s) => ({ ...s })) }))
}

function maxSeq(list, prefix, pattern) {
  let max = 0
  list.forEach((x) => {
    const s = String(x.id || '')
    if (!s.startsWith(prefix)) return
    const n = Number(s.slice(prefix.length))
    if (!Number.isNaN(n) && n > max) max = n
  })
  return max
}

function nextId(list, prefix, pad) {
  const max = maxSeq(list, prefix)
  return `${prefix}${String(max + 1).padStart(pad, '0')}`
}

function projectMonths(p) {
  if (!p || !p.start || !p.end) return 1
  const a = String(p.start).split('-')
  const b = String(p.end).split('-')
  const n = (Number(b[0]) - Number(a[0])) * 12 + (Number(b[1]) - Number(a[1])) + 1
  return n > 0 ? n : 1
}

/* 个税：自然人劳务报酬预扣；个体户经营所得核定 1.5% */
export function calcTax(gross, taxWay) {
  const g = Number(gross) || 0
  if (taxWay === '经营所得（核定征收）') return round2(g * 0.015)
  if (g <= 800) return 0
  const base = g <= 4000 ? g - 800 : g * 0.8
  const rate = base <= 20000 ? 0.2 : base <= 50000 ? 0.3 : 0.4
  const quick = base <= 20000 ? 0 : base <= 50000 ? 2000 : 7000
  return Math.max(0, round2(base * rate - quick))
}

export function revertBlockReasonOf(settle) {
  const s = settle || '待开票'
  if (s === '待开票') return ''
  if (s === '开票中') return '开票申请已发起，先在开票申请里撤回，再回来撤回结算单'
  if (s === '已开票') return '结算单已开票，钱已成立，不能撤回；改金额请红冲后重开'
  return '客户已回款，不能撤回；差异请走下期调整'
}

function taxNoteOf(gross, taxWay) {
  if (taxWay === '经营所得（核定征收）') return '核定附征率 1.5%'
  const g = Number(gross) || 0
  if (g <= 800) return '收入 ≤ 800 元，免预扣'
  const base = g <= 4000 ? g - 800 : g * 0.8
  const rate = base <= 20000 ? '20%' : base <= 50000 ? '30%' : '40%'
  const quick = base <= 20000 ? 0 : base <= 50000 ? 2000 : 7000
  return `应纳税所得额 ${round2(base).toLocaleString()} × ${rate}${quick ? ` − 速算扣除 ${quick}` : ''}`
}

function planModeText(plan) {
  if (!plan) return '—'
  if (plan.priceMode === '单价') return `单价 ${Number(plan.unitPrice || 0).toLocaleString()} ${plan.priceUnit || '元/人月'}`
  if (plan.priceMode === '比例') return `比例 ${plan.ratio}% × 人员报酬`
  return `综合报价 ${Number(plan.packagePrice || 0).toLocaleString()} 元/项目`
}

function billedFeeOf(bills, projectId, excludeId) {
  return round2(
    bills
      .filter((b) => b.project === projectId && b.id !== excludeId && b.status !== '已作废')
      .reduce((s, b) => s + Number(b.serviceFee || 0), 0)
  )
}

function calcPlanFee(plan, bills, ctx = {}) {
  if (!plan) return { amount: 0, text: '方案缺失', mode: '' }
  const head = Number(ctx.headcount) || 0
  const labor = round2(ctx.labor)
  if (plan.priceMode === '单价') {
    const amount = round2((Number(plan.unitPrice) || 0) * head)
    return { amount, text: `${Number(plan.unitPrice).toLocaleString()} ${plan.priceUnit || '元/人月'} × ${head} 人`, mode: '单价' }
  }
  if (plan.priceMode === '比例') {
    const fee = Math.round((labor * (Number(plan.ratio) || 0)) / 100)
    return { amount: round2(fee), text: `${plan.ratio}% × 人员报酬 ${labor.toLocaleString()}`, mode: '比例' }
  }
  const total = Number(plan.packagePrice) || 0
  if (plan.cycle === '一次性') {
    return { amount: round2(total), text: `项目总价 ${total.toLocaleString()} 一次收取`, mode: '综合报价' }
  }
  const p = ctx.project || {}
  const months = projectMonths(p)
  const monthly = Math.round(total / months)
  const used = billedFeeOf(bills, p.id, ctx.excludeId)
  const left = round2(total - used)
  if (left <= 0) {
    return { amount: 0, text: `项目总价 ${total.toLocaleString()} 已收口，本期不再计提`, mode: '综合报价' }
  }
  const amount = Math.min(monthly, left)
  const tail = amount < monthly ? '（末期收口，总价已收完）' : ''
  return {
    amount: round2(amount),
    text: `项目总价 ${total.toLocaleString()} 按 ${months} 期均摊，本期 ${amount.toLocaleString()}${tail}`,
    mode: '综合报价'
  }
}

function mainAgreeOf(agrees, workerId) {
  return agrees.find(
    (a) => a.worker === workerId && ['劳务协议', '个体户·委托代征'].includes(a.agreeType) && a.status === '生效中'
  )
}

function authAgreeOf(agrees, workerId) {
  return agrees.find(
    (a) => a.worker === workerId && a.agreeType === '实名与电子签授权书' && a.status === '生效中'
  )
}

export const useFlexStore = defineStore('flex', {
  state: () => ({
    plans: FPLANS.map((p) => ({ ...p, posts: [...(p.posts || [])], cities: p.cities.map((c) => ({ ...c })) })),
    contracts: CONTRACTS.map((c) => ({ ...c })),
    projects: seedProjects(),
    tasks: TASKS.map((t) => ({ ...t, skillReq: [...(t.skillReq || [])] })),
    workers: WORKERS.map((w) => ({ ...w, skills: [...(w.skills || [])] })),
    orders: ORDERS.map((o) => ({ ...o, files: [...(o.files || [])] })),
    details: uniqueDetails(DETAILS),
    bills: BILLS.map((b) => ({ ...b })),
    agrees: AGREES.map((a) => ({ ...a })),
    tpls: TPLS.map((t) => ({ ...t })),
    postReq: POST_REQ,
    customers: CUSTOMERS
  }),
  getters: {
    planById: (s) => (id) => s.plans.find((p) => p.id === id),
    contractByNo: (s) => (no) => s.contracts.find((c) => c.no === no),
    projectById: (s) => (id) => s.projects.find((p) => p.id === id),
    taskById: (s) => (id) => s.tasks.find((t) => t.id === id),
    workerById: (s) => (id) => s.workers.find((w) => w.id === id),
    orderById: (s) => (id) => s.orders.find((o) => o.id === id),
    detailById: (s) => (id) => s.details.find((d) => d.id === id),
    billById: (s) => (id) => s.bills.find((b) => b.id === id),
    siteById() {
      return (id) => {
        for (const p of this.projects) {
          const site = p.sites.find((s) => s.id === id)
          if (site) return site
        }
        return null
      }
    },
    siteRec() {
      return (id) => {
        for (const p of this.projects) {
          const site = p.sites.find((s) => s.id === id)
          if (site) return { site, project: p }
        }
        return null
      }
    },
    projectOfTask() {
      return (task) => this.projects.find((p) => p.id === task?.project)
    },
    guideOf() {
      return (project, city) => {
        const plan = this.planById(project?.planId)
        if (!plan) return null
        return plan.cities.find((c) => c.city === city) || null
      }
    },
    detailsOfBill: (s) => (billId) => s.details.filter((d) => d.billId === billId),
    billsOfProject: (s) => (projectId) => s.bills.filter((b) => b.project === projectId && b.status !== '已作废'),
    agreeById: (s) => (id) => s.agrees.find((a) => a.id === id),
    workerAgree() {
      return (id) => this.agrees.find((a) => a.id === id)
    }
  },
  actions: {
    planFeeOf(planId, ctx = {}) {
      return calcPlanFee(this.planById(planId), this.bills, ctx)
    },
    canTakeOrder(w) {
      if (!w || w.status === '已冻结' || w.realNameStatus !== '已认证') return false
      return !!(mainAgreeOf(this.agrees, w.id) && authAgreeOf(this.agrees, w.id))
    },
    eligibleWorkers(task) {
      if (!task) return []
      const rec = this.siteRec(task.site)
      return this.workers.filter((w) => {
        if (!this.canTakeOrder(w)) return false
        if (rec && w.city !== rec.site.city) return false
        const need = (this.postReq[task.post] || {}).skills || task.skillReq || []
        if (need.length && !need.some((s) => (w.skills || []).includes(s))) return false
        return true
      })
    },
    planAvail(planId) {
      const plan = this.planById(planId)
      const ct = plan ? this.contractByNo(plan.contractNo) : null
      const used = this.projects.filter((p) => p.planId === planId).length
      return { plan, contract: ct, used, ok: !!ct && ct.status === '履约中' && plan?.status === '启用' }
    },
    refreshWorkerStatus(w) {
      if (!w || w.status === '已冻结') return
      const open = this.orders.some(
        (o) => o.worker === w.id && ['待验收', '退回整改'].includes(o.acceptStatus)
      )
      w.status = open ? '履约中' : '可接单'
    },
    /* ---------- 项目 ---------- */
    addProject(payload) {
      const id = nextId(this.projects, 'FLP-', 3)
      const customer = this.customers.find((c) => c.id === payload.customerId)
      let siteMax = this.projects.reduce((m, p) => Math.max(m, maxSeq(p.sites, 'FLS-')), 0)
      const sites = (payload.sites || []).filter((s) => s.city).map((s) => {
        siteMax += 1
        return {
          ...s,
          id: s.id || `FLS-${String(siteMax).padStart(4, '0')}`,
          status: s.status || '筹备中'
        }
      })
      this.projects.unshift({
        ...payload,
        id,
        customer: customer?.name || payload.customer || '',
        created: today(),
        status: sites.length ? '执行中' : '筹备中',
        sites
      })
      return id
    },
    updateProject(id, patch) {
      const p = this.projectById(id)
      if (!p) return
      // 客户、合同、方案、负责人、金额、账期由方案带出，仅允许修改名称、周期与状态
      const allowed = {}
      ;['name', 'start', 'end', 'status'].forEach((k) => {
        if (patch[k] !== undefined) allowed[k] = patch[k]
      })
      Object.assign(p, allowed)
    },
    addSite(projectId, site) {
      const p = this.projectById(projectId)
      if (!p) return ''
      const id = nextId(this.projects.flatMap((x) => x.sites), 'FLS-', 4)
      p.sites.push({
        id,
        city: site.city,
        addr: site.addr,
        owner: site.owner || p.owner,
        quota: Number(site.quota) || 1,
        status: site.status || '筹备中'
      })
      return id
    },
    endProject(id) {
      const p = this.projectById(id)
      if (!p) return { ok: false }
      if (this.tasks.some((t) => t.project === id && ['招募中', '已满员'].includes(t.status))) {
        return { ok: false, reason: '项目下仍有未结束的任务包，请先撤回或结束任务' }
      }
      p.status = '已结束'
      p.sites.forEach((s) => (s.status = '已结束'))
      this.tasks.forEach((t) => {
        if (t.project === id && t.status !== '已撤回') t.status = '已结束'
      })
      return { ok: true }
    },
    /* ---------- 任务 ---------- */
    addTask(payload) {
      const id = nextId(this.tasks, 'FLT-', 4)
      this.tasks.unshift({
        ...payload,
        id,
        status: '待发布',
        filled: 0,
        accShift: 0,
        accPiece: 0,
        publisher: '李静',
        publishedAt: '',
        skillReq: this.postReq[payload.post]?.skills || [],
        certReq: this.postReq[payload.post]?.cert || ''
      })
      return id
    },
    publishTask(id) {
      const t = this.taskById(id)
      if (t) {
        t.status = t.filled >= t.quota ? '已满员' : '招募中'
        t.publishedAt = now()
      }
    },
    withdrawTask(id) {
      const t = this.taskById(id)
      if (t && ['待发布', '招募中', '已满员'].includes(t.status)) t.status = '已撤回'
    },
    _createOrder(t, w, way) {
      t.filled += 1
      if (t.filled >= t.quota) t.status = '已满员'
      const id = nextId(this.orders, 'FLO-', 4)
      this.orders.unshift({
        id,
        task: t.id,
        worker: w.id,
        way,
        at: now(),
        reportShift: 0,
        reportPiece: 0,
        proof: '',
        files: [],
        submitAt: '',
        acceptStatus: '待报验',
        verifyShift: 0,
        verifyPiece: 0,
        acceptAt: '',
        rejectNote: '',
        settleId: '',
        confirmNo: ''
      })
      w.orderCount = Number(w.orderCount || 0) + 1
      this.refreshWorkerStatus(w)
      return id
    },
    createOrder(taskId, workerId, way = '指派') {
      const t = this.taskById(taskId)
      const w = this.workerById(workerId)
      if (!t || !w) return { ok: false, reason: '任务或人员不存在' }
      if (way === '接单' && t.status !== '招募中') return { ok: false, reason: '仅招募中的任务可以接单' }
      if (t.filled >= t.quota) return { ok: false, reason: '任务名额已满' }
      if (w.status === '已冻结') return { ok: false, reason: '该零工已冻结，不能接单或指派' }
      if (!this.canTakeOrder(w)) return { ok: false, reason: '该零工协议未齐套或未完成实名认证' }
      const rec = this.siteRec(t.site)
      if (rec && w.city !== rec.site.city) return { ok: false, reason: `该零工所在城市（${w.city}）与点位城市（${rec.site.city}）不一致` }
      const need = (this.postReq[t.post] || {}).skills || t.skillReq || []
      if (need.length && !need.some((s) => (w.skills || []).includes(s))) {
        return { ok: false, reason: `该零工技能与岗位要求（${need.join('、')}）不匹配` }
      }
      const id = this._createOrder(t, w, way)
      return { ok: true, id }
    },
    assignTask(id, workerId) {
      return this.createOrder(id, workerId, '指派')
    },
    takeTask(id, workerId) {
      return this.createOrder(id, workerId, '接单')
    },
    /* ---------- 零工 ---------- */
    addWorker(payload) {
      const id = nextId(this.workers, 'FW-', 3)
      const todayStr = today()
      const entity = payload.entityType || '自然人'
      const mainId = nextId(this.agrees.filter((a) => /^FA-\d+$/.test(a.id)), 'FA-', 3)
      const authId = nextId(this.agrees.filter((a) => /^FA-A\d+$/.test(a.id)), 'FA-A', 3)
      this.workers.unshift({
        ...payload,
        id,
        entityType: entity,
        status: '可接单',
        realNameStatus: '待认证',
        piplConsentAt: now(),
        orderCount: 0,
        acceptRate: 0,
        rating: 0,
        joined: todayStr,
        agreeId: mainId
      })
      this.agrees.unshift({
        id: authId,
        worker: id,
        agreeType: '实名与电子签授权书',
        tplId: 'TPL-FL-03',
        tplVer: 'v2.1',
        start: todayStr,
        end: '',
        status: '待签署',
        signWay: '待电子签',
        signPlatform: 'e签宝',
        signedAt: '',
        taxWay: '',
        renewFrom: ''
      })
      this.agrees.unshift({
        id: mainId,
        worker: id,
        agreeType: entity === '个体户' ? '个体户·委托代征' : '劳务协议',
        tplId: entity === '个体户' ? 'TPL-FL-02' : 'TPL-FL-01',
        tplVer: entity === '个体户' ? 'v1.0' : 'v3.2',
        start: todayStr,
        end: '2027-10-31',
        status: '待签署',
        signWay: '待电子签',
        signPlatform: 'e签宝',
        signedAt: '',
        taxWay: entity === '个体户' ? '经营所得（核定征收）' : '劳务报酬（预扣预缴）',
        renewFrom: ''
      })
      return id
    },
    freezeWorker(id) {
      const w = this.workerById(id)
      if (w) w.status = '已冻结'
    },
    unfreezeWorker(id) {
      const w = this.workerById(id)
      if (w) {
        w.status = '可接单'
        this.refreshWorkerStatus(w)
      }
    },
    /* ---------- 验收 ---------- */
    acceptOrder(id, shift, piece, confirmNo = '') {
      const o = this.orderById(id)
      if (!o) return { ok: false }
      o.acceptStatus = '已通过'
      o.verifyShift = Number(shift) || 0
      o.verifyPiece = Number(piece) || 0
      o.confirmNo = (confirmNo || '').trim()
      o.acceptAt = now()
      o.rejectNote = ''
      const w = this.workerById(o.worker)
      this.refreshWorkerStatus(w)
      return { ok: true }
    },
    rejectOrder(id, note) {
      const o = this.orderById(id)
      if (!o) return
      o.acceptStatus = '退回整改'
      o.rejectNote = note || '报验凭证不完整'
      o.verifyShift = 0
      o.verifyPiece = 0
      o.acceptAt = ''
      o.confirmNo = ''
      this.refreshWorkerStatus(this.workerById(o.worker))
    },
    reportOrder(payload) {
      const { orderId, taskId, workerId, shift, piece, proof, files } = payload
      let o = orderId ? this.orderById(orderId) : null
      if (!o) {
        o = this.orders.find(
          (x) => x.task === taskId && x.worker === workerId && ['待报验', '退回整改'].includes(x.acceptStatus)
        )
      }
      const t = this.taskById(o?.task || taskId)
      if (!t) return { ok: false, reason: '任务包不存在' }
      if (!o) {
        const w = this.workerById(workerId)
        if (!w) return { ok: false, reason: '零工不存在' }
        o = {
          id: nextId(this.orders, 'FLO-', 4),
          task: t.id,
          worker: w.id,
          way: '代报验',
          at: now(),
          reportShift: 0,
          reportPiece: 0,
          proof: '',
          files: [],
          submitAt: '',
          acceptStatus: '待报验',
          verifyShift: 0,
          verifyPiece: 0,
          acceptAt: '',
          rejectNote: '',
          settleId: '',
          confirmNo: ''
        }
        this.orders.unshift(o)
      }
      o.way = o.way || '代报验'
      o.reportShift = Number(shift) || 0
      o.reportPiece = Number(piece) || 0
      o.proof = proof || '代报验记录'
      o.files = (files || []).map((f) => ({ ...f }))
      o.submitAt = now()
      o.acceptStatus = '待验收'
      o.rejectNote = ''
      o.verifyShift = 0
      o.verifyPiece = 0
      o.acceptAt = ''
      o.confirmNo = ''
      this.refreshWorkerStatus(this.workerById(o.worker))
      return { ok: true, id: o.id, updated: !!orderId }
    },
    /* ---------- 结算 ---------- */
    detailGross(order) {
      const t = this.taskById(order.task)
      if (!t) return 0
      return round2(
        Number(order.verifyShift || 0) * Number(t.shiftPrice || 0) +
          Number(order.verifyPiece || 0) * Number(t.piecePrice || 0)
      )
    },
    orderOfDetail(d) {
      return d.basis?.[0]?.order || d.order || ''
    },
    pendingOrders() {
      const linked = new Set(this.details.filter((d) => d.status !== '已作废').map((d) => this.orderOfDetail(d)).filter(Boolean))
      return this.orders.filter((o) => o.acceptStatus === '已通过' && !o.settleId && !linked.has(o.id))
    },
    settleLines(t, vs, vp) {
      const lines = []
      if (!t) return lines
      if (t.priceUnit === '班次') {
        lines.push({ name: '验收班次结算', qty: vs, unit: '班', price: t.shiftPrice, amount: round2(vs * t.shiftPrice) })
      } else if (t.priceUnit === '件量') {
        lines.push({ name: '验收件量结算', qty: vp, unit: t.qtyUnit, price: t.piecePrice, amount: round2(vp * t.piecePrice) })
      } else {
        if (vs) lines.push({ name: '班次（保底）', qty: vs, unit: '班', price: t.shiftPrice, amount: round2(vs * t.shiftPrice) })
        if (vp) lines.push({ name: '件量（计件）', qty: vp, unit: t.qtyUnit, price: t.piecePrice, amount: round2(vp * t.piecePrice) })
      }
      return lines
    },
    generateDetails(orderId) {
      const list = orderId ? this.orders.filter((o) => o.id === orderId) : this.pendingOrders()
      const groups = {}
      list.forEach((o) => {
        if (o.acceptStatus !== '已通过') return
        const period = String(o.acceptAt || '').slice(0, 7) || today().slice(0, 7)
        const key = `${o.worker}|${o.task}|${period}`
        ;(groups[key] ||= []).push(o)
      })
      const created = []
      Object.values(groups).forEach((orders) => {
        const first = orders[0]
        const t = this.taskById(first.task)
        const w = this.workerById(first.worker)
        if (!t || !w) return
        const period = String(first.acceptAt || '').slice(0, 7) || today().slice(0, 7)
        const mainAgree = mainAgreeOf(this.agrees, w.id) || this.agrees.find((a) => a.worker === w.id && ['劳务协议', '个体户·委托代征'].includes(a.agreeType))
        const agType = mainAgree?.agreeType || (w.entityType === '个体户' ? '个体户·委托代征' : '劳务协议')
        const taxWay = agType === '个体户·委托代征' ? '经营所得（核定征收）' : '劳务报酬（预扣预缴）'
        const vs = orders.reduce((s, o) => s + Number(o.verifyShift || 0), 0)
        const vp = orders.reduce((s, o) => s + Number(o.verifyPiece || 0), 0)
        const lines = this.settleLines(t, vs, vp)
        const gross = round2(lines.reduce((s, l) => s + l.amount, 0))
        if (!gross) return
        const tax = calcTax(gross, taxWay)
        const id = nextId(this.details, 'FLS-', 4)
        const periodText = t.periodStart && t.periodEnd ? `${t.periodStart} ~ ${t.periodEnd}` : period
        this.details.unshift({
          id,
          billId: '',
          project: t.project,
          site: t.site,
          task: t.id,
          worker: w.id,
          period,
          periodText,
          taxWay,
          status: '待结算',
          created: now(),
          creator: '李静',
          lines,
          basis: orders.map((o) => ({
            order: o.id,
            qty: `${o.verifyShift || 0} 班${o.verifyPiece ? ` + ${o.verifyPiece} 件` : ''}`,
            at: o.acceptAt,
            proof: o.proof || '—',
            fileCount: (o.files || []).length
          })),
          gross,
          deduct: 0,
          tax,
          net: round2(gross - tax)
        })
        created.push(id)
      })
      return created
    },
    billGroups(period) {
      const pending = this.details.filter((d) => d.status === '待结算' && (!period || d.period === period))
      const map = {}
      pending.forEach((d) => {
        const key = `${d.project}|${d.period}`
        ;(map[key] ||= []).push(d)
      })
      return Object.entries(map).map(([key, list]) => {
        const [project, p] = key.split('|')
        const exist = this.bills.find((b) => b.project === project && b.period === p && b.status !== '已作废')
        return { project, period: p, list, existing: exist || null, blocked: !!exist }
      })
    },
    generateBills(period) {
      const groups = this.billGroups(period)
      const created = []
      groups.forEach((g) => {
        if (g.existing) return
        const p = this.projectById(g.project)
        const plan = this.planById(p?.planId)
        const labor = round2(g.list.reduce((s, d) => s + Number(d.gross), 0))
        const headcount = new Set(g.list.map((d) => d.worker)).size
        const fee = calcPlanFee(plan, this.bills, { project: p, labor, headcount })
        const seq = String(
          this.bills
            .filter((b) => b.period === g.period)
            .reduce((max, b) => {
              const n = Number(String(b.id).split('-').pop())
              return n > max ? n : max
            }, 0) + 1
        ).padStart(3, '0')
        const id = `FLPS-${g.period}-${seq}`
        const dates = g.list.map((d) => String(d.periodText || '')).filter((x) => x.includes('~')).map((x) => x.split('~').map((v) => v.trim()))
        const starts = dates.map((x) => x[0]).filter(Boolean).sort()
        const ends = dates.map((x) => x[1]).filter(Boolean).sort()
        this.bills.unshift({
          id,
          project: g.project,
          planId: p?.planId || plan?.id || '',
          period: g.period,
          periodStart: starts[0] || p?.start || '',
          periodEnd: ends[ends.length - 1] || p?.end || '',
          customerId: p?.customerId,
          customer: p?.customer,
          contract: p?.contract,
          owner: p?.owner,
          planMode: fee.mode || plan?.priceMode || '比例',
          feeText: fee.text,
          taxRate: p?.taxRate ?? plan?.taxRate ?? 6,
          labor,
          serviceFee: fee.amount,
          total: round2(labor + fee.amount),
          costTotal: labor,
          taxSum: round2(g.list.reduce((s, d) => s + Number(d.tax), 0)),
          headcount,
          detailCount: g.list.length,
          orderCount: g.list.reduce((s, d) => s + (d.basis?.length || 0), 0),
          status: '待确认',
          settle: '',
          settleAt: '',
          invoiceNo: '',
          settleNo: '',
          pushedAt: '',
          created: now(),
          creator: '李静',
          confirmer: '',
          confirmedAt: '',
          voidReason: ''
        })
        g.list.forEach((d) => {
          d.billId = id
          d.status = '已并入账单'
          d.settleId = id
          ;(d.basis || []).forEach((x) => {
            const o = x.order && this.orderById(x.order)
            if (o) o.settleId = id
          })
        })
        created.push(id)
      })
      return created
    },
    recalcBill(id) {
      const b = this.billById(id)
      if (!b) return { ok: false, reason: '账单不存在' }
      if (b.status !== '已确认') return { ok: false, reason: '仅已确认的账单可以重算' }
      const pending = this.details.filter((d) => d.status === '待结算' && d.project === b.project && d.period === b.period)
      const before = { labor: b.labor, serviceFee: b.serviceFee, total: b.total, detailCount: b.detailCount, headcount: b.headcount }
      pending.forEach((d) => {
        d.billId = id
        d.status = '已并入账单'
        d.settleId = id
        ;(d.basis || []).forEach((x) => {
          const o = x.order && this.orderById(x.order)
          if (o) o.settleId = id
        })
      })
      const all = this.details.filter((d) => d.billId === id)
      const p = this.projectById(b.project)
      const plan = this.planById(p?.planId || b.planId)
      const labor = round2(all.reduce((s, d) => s + Number(d.gross), 0))
      const headcount = new Set(all.map((d) => d.worker)).size
      const fee = calcPlanFee(plan, this.bills, { project: p, labor, headcount, excludeId: b.id })
      b.labor = labor
      b.headcount = headcount
      b.detailCount = all.length
      b.orderCount = all.reduce((s, d) => s + (d.basis?.length || 0), 0)
      b.serviceFee = fee.amount
      b.feeText = fee.text
      b.total = round2(labor + fee.amount)
      b.costTotal = labor
      b.taxSum = round2(all.reduce((s, d) => s + Number(d.tax), 0))
      if (plan) {
        b.planId = plan.id
        b.planMode = fee.mode || plan.priceMode
      }
      return { ok: true, added: pending.length, before, after: { labor, serviceFee: fee.amount, total: b.total, detailCount: b.detailCount, headcount } }
    },
    confirmBill(id) {
      const b = this.billById(id)
      if (b && b.status === '待确认') {
        b.status = '已确认'
        b.confirmer = '李静'
        b.confirmedAt = now()
      }
    },
    pushBill(id) {
      const b = this.billById(id)
      if (!b) return { ok: false }
      if (b.status !== '已确认') return { ok: false, reason: '仅已确认的账单可以推送' }
      const dup = this.bills.find(
        (x) => x.id !== b.id && x.project === b.project && x.period === b.period && x.status === '已推送'
      )
      if (dup) return { ok: false, reason: `同项目同账期已推送账单 ${dup.id}，不能重复推送` }
      b.status = '已推送'
      b.settle = '待开票'
      b.pushedAt = now()
      b.settleNo = b.id
      return { ok: true }
    },
    voidBill(id) {
      const b = this.billById(id)
      if (!b || !['待确认', '已确认'].includes(b.status)) return { ok: false, reason: '仅待确认或已确认的账单可以作废' }
      b.status = '已作废'
      this.details.forEach((d) => {
        if (d.billId === id) {
          d.billId = ''
          d.status = '待结算'
          d.settleId = ''
          ;(d.basis || []).forEach((x) => {
            const o = x.order && this.orderById(x.order)
            if (o && o.settleId === id) o.settleId = ''
          })
        }
      })
      return { ok: true }
    },
    revertBill(id) {
      const b = this.billById(id)
      if (!b || b.status !== '已推送') return { ok: false, reason: '仅已推送的结算单可以撤回' }
      const settle = b.settle || '待开票'
      if (settle !== '待开票') return { ok: false, reason: revertBlockReasonOf(settle) }
      b.status = '已确认'
      b.pushedAt = ''
      b.settle = ''
      b.settleNo = ''
      return { ok: true }
    },
    voidDetail(id) {
      const d = this.detailById(id)
      if (!d) return { ok: false, reason: '明细不存在' }
      if (d.status !== '待结算') return { ok: false, reason: '仅待结算的明细可以作废' }
      d.status = '已作废'
      ;(d.basis || []).forEach((x) => {
        const o = x.order && this.orderById(x.order)
        if (o && !d.billId) o.settleId = ''
      })
      return { ok: true }
    },
    /* ---------- 协议 ---------- */
    signAgree(id) {
      const a = this.agreeById(id)
      if (a && a.status === '待签署') {
        a.status = '生效中'
        a.signWay = '电子签'
        a.signPlatform = a.signPlatform || 'e签宝'
        a.signedAt = now()
        if (a.agreeType === '实名与电子签授权书') {
          const w = this.workerById(a.worker)
          if (w) w.realNameStatus = '已认证'
        }
        if (a.agreeType === '个人信息处理同意书') {
          const w = this.workerById(a.worker)
          if (w) w.piplConsentAt = now()
        }
        this.refreshWorkerStatus(this.workerById(a.worker))
      }
    },
    renewAgree(id, { start, end }) {
      const old = this.agreeById(id)
      if (!old) return ''
      old.status = '已终止'
      const nid = nextId(this.agrees.filter((a) => /^FA-R?\d+$/.test(a.id)), 'FA-R', 3)
      this.agrees.unshift({
        ...old,
        id: nid,
        start,
        end,
        status: '待签署',
        signWay: '待电子签',
        signedAt: '',
        renewFrom: old.id
      })
      return nid
    },
    addAgree(payload) {
      const prefix = payload.agreeType === '实名与电子签授权书' ? 'FA-A' : payload.agreeType === '个人信息处理同意书' ? 'FA-P' : 'FA-'
      const id = nextId(this.agrees.filter((a) => /^FA-\d+$/.test(a.id) || (prefix !== 'FA-' && a.id.startsWith(prefix))), prefix, 3)
      const tpl = this.tpls.find((t) => t.id === (payload.tplId || 'TPL-FL-01')) || this.tpls[0]
      const agreeType = payload.agreeType || tpl.agreeType || '劳务协议'
      this.agrees.unshift({
        ...payload,
        id,
        agreeType,
        tplId: tpl.id,
        tplVer: tpl.ver,
        status: '待签署',
        signWay: '待电子签',
        signPlatform: 'e签宝',
        signedAt: '',
        taxWay: agreeType === '个体户·委托代征' ? '经营所得（核定征收）' : agreeType === '劳务协议' ? '劳务报酬（预扣预缴）' : '',
        renewFrom: ''
      })
      return id
    },
    batchSign(ids) {
      let n = 0
      ids.forEach((id) => {
        const a = this.agreeById(id)
        if (a && a.status === '待签署') {
          a.status = '生效中'
          a.signWay = '电子签'
          a.signedAt = now()
          if (a.agreeType === '实名与电子签授权书') {
            const w = this.workerById(a.worker)
            if (w) w.realNameStatus = '已认证'
            this.refreshWorkerStatus(this.workerById(a.worker))
          }
          n += 1
        }
      })
      return n
    },
    agreeEnd(id) {
      const a = this.agreeById(id)
      return a?.end || ''
    },
    nextYear(dateStr) {
      return addMonths(dateStr, 12)
    },
    taxNote(gross, taxWay) {
      return taxNoteOf(gross, taxWay)
    },
    planModeLabel(planId) {
      return planModeText(this.planById(planId))
    }
  }
})
