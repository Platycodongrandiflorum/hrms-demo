import { defineStore } from 'pinia'
import {
  BEVENTS,
  BIZ_PROJECTS,
  CANDIDATES,
  CHANNELS,
  CHECKS,
  CONTRACTS,
  COSTS,
  CUSTOMERS,
  GUARANTEES,
  INTERVIEWS,
  OFFERS,
  ONBOARDS,
  PLANS,
  POSITIONS,
  PROJECTS,
  PSETTLE,
  RECOMMENDS,
  REPLACEMENTS,
  SETTLEMENTS
} from '@/data/recruit'
import { addMonths, today } from '@/utils/bizFormat'

function clone(list) {
  return list.map((x) => ({
    ...x,
    tags: x.tags ? [...x.tags] : undefined,
    skills: x.skills ? [...x.skills] : undefined,
    scope: x.scope ? [...x.scope] : undefined,
    channel: x.channel ? [...x.channel] : undefined,
    pre: x.pre ? { ...x.pre } : undefined,
    milestones: x.milestones ? x.milestones.map((m) => ({ ...m })) : undefined,
    extras: x.extras ? x.extras.map((e) => ({ ...e })) : undefined,
    files: x.files ? [...x.files] : undefined
  }))
}

function dayAdd(date, days) {
  if (!date) return ''
  const d = new Date(String(date).replace(/-/g, '/'))
  d.setDate(d.getDate() + Number(days || 0))
  const z = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

function taxOf(amount, rate) {
  const r = Number(rate || 0)
  if (!amount || !r) return 0
  return Math.round(Number(amount) - Number(amount) / (1 + r / 100))
}

function nextEventId(bev) {
  const max = bev.reduce((m, e) => Math.max(m, Number(String(e.id).replace(/\D/g, '')) || 0), 0)
  return `BE-${String(max + 1).padStart(4, '0')}`
}

function nextSettleId(settlements) {
  const max = settlements.reduce((m, s) => Math.max(m, Number(String(s.id).replace(/\D/g, '').slice(-4)) || 0), 0)
  return `ST-2026-${String(max + 1).padStart(4, '0')}`
}

function planPerPerson(plan, offer) {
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

export const useRecruitStore = defineStore('recruit', {
  state: () => ({
    customers: CUSTOMERS,
    contracts: CONTRACTS,
    plans: PLANS,
    bizProjects: BIZ_PROJECTS,
    baseOnboard: {
      'RC-P-2026-0001': 0,
      'RC-P-2026-0002': 123,
      'RC-P-2026-0003': 11,
      'RC-P-2026-0004': 0,
      'RC-P-2026-0005': 19,
      'RC-P-2026-0006': 0,
      'RC-P-2026-0007': 1,
      'RC-P-2026-0008': 0,
      'RC-P-2026-0009': 1,
      'RC-P-2026-0010': 0
    },
    projects: clone(PROJECTS),
    positions: clone(POSITIONS),
    candidates: clone(CANDIDATES),
    recommends: clone(RECOMMENDS),
    interviews: clone(INTERVIEWS),
    checks: clone(CHECKS),
    offers: clone(OFFERS),
    onboards: clone(ONBOARDS),
    guarantees: clone(GUARANTEES),
    replacements: clone(REPLACEMENTS),
    channels: clone(CHANNELS),
    settlements: clone(SETTLEMENTS),
    psettle: clone(PSETTLE),
    bev: clone(BEVENTS),
    costs: clone(COSTS)
  }),
  getters: {
    customerById: (s) => (id) => s.customers.find((c) => c.id === id),
    projectById: (s) => (id) => s.projects.find((p) => p.id === id),
    positionById: (s) => (id) => s.positions.find((p) => p.id === id),
    candidateById: (s) => (id) => s.candidates.find((c) => c.id === id),
    planById: (s) => (id) => s.plans.find((p) => p.id === id),
    onboardById: (s) => (id) => s.onboards.find((o) => o.id === id),
    guaranteeById: (s) => (id) => s.guarantees.find((g) => g.id === id),
    positionsOf: (s) => (id) => s.positions.filter((p) => p.project === id),
    onboardsOf: (s) => (id) => s.onboards.filter((o) => o.project === id && o.status === '已确认'),
    onbOf() {
      return (id) => Number(this.baseOnboard[id] || 0) + this.onboardsOf(id).length
    },
    gapOf() {
      return (p) => Math.max(0, Number(p.headcount || 0) - this.onbOf(p.id))
    },
    rateOf() {
      return (p) => (p.headcount ? Math.round((this.onbOf(p.id) / p.headcount) * 100) : 0)
    },
    funnelOf: (s) => (id) => {
      const out = { arrived: 0, screened: 0, screenFail: 0, referred: 0, ivPending: 0, ivPass: 0, ivFail: 0, interviewed: 0, offers: 0, onboarded: 0 }
      s.positions.filter((p) => p.project === id).forEach((p) => {
        Object.keys(out).forEach((k) => (out[k] += Number(p[k] || 0)))
      })
      return out
    },
    eventsOf: (s) => (id) => s.bev.filter((e) => e.project === id),
    arOf() {
      return (id) =>
        this.eventsOf(id)
          .filter((e) => !['不单独出账', '已作废'].includes(e.status))
          .reduce((s, e) => s + Number(e.amount || 0), 0)
    },
    arPushedOf() {
      return (id) =>
        this.eventsOf(id)
          .filter((e) => ['已推送', '已入账单', '已并入', '已红冲'].includes(e.status))
          .reduce((s, e) => s + Number(e.amount || 0), 0)
    },
    arTaxOf() {
      return (id) =>
        this.eventsOf(id)
          .filter((e) => ['已推送', '已入账单', '已并入'].includes(e.status))
          .reduce((s, e) => s + Number(e.tax || 0), 0)
    },
    arReadyOf() {
      return (id) => this.eventsOf(id).filter((e) => e.status === '待推送').reduce((s, e) => s + Number(e.amount || 0), 0)
    },
    arUntouchedOf() {
      return (id) =>
        this.eventsOf(id)
          .filter((e) => ['待触达', '待到岗确认'].includes(e.status))
          .reduce((s, e) => s + Number(e.amount || 0), 0)
    },
    arRedOf() {
      return (id) => this.eventsOf(id).filter((e) => e.status === '待红冲').reduce((s, e) => s + Number(e.amount || 0), 0)
    },
    arCheckOf() {
      return (id) => {
        const total = this.arOf(id)
        const pushed = this.arPushedOf(id)
        const ready = this.arReadyOf(id)
        const untouched = this.arUntouchedOf(id)
        const red = this.arRedOf(id)
        return { total, pushed, ready, untouched, red, diff: Math.round((total - pushed - ready - untouched - red) * 100) / 100 }
      }
    },
    riskOf() {
      return (p) => {
        if (p.status === '已交付') return { key: 'done', label: '已交付' }
        if (p.status === '已终止') return { key: 'void', label: '已终止' }
        if (this.gapOf(p) <= 0) return { key: 'done', label: '已满足' }
        const days = p.expected ? Math.ceil((new Date(p.expected) - new Date(today())) / 86400000) : 999
        if (days < 0) return { key: 'over', label: `逾期 ${Math.abs(days)} 天` }
        if (days <= 7) return { key: 'warn', label: `临期 ${days} 天` }
        return { key: 'ok', label: '正常' }
      }
    }
  },
  actions: {
    /* ---------------- 项目 ---------------- */
    addProject(payload) {
      const seq = this.projects.reduce((m, p) => Math.max(m, Number(String(p.id).split('-').pop()) || 0), 0) + 1
      const id = `RC-P-2026-${String(seq).padStart(4, '0')}`
      const plan = this.planById(payload.planId)
      this.projects.unshift({
        id,
        ...payload,
        planId: payload.planId || '',
        guaranteeDays: payload.guaranteeDays ?? plan?.guaranteeDays ?? 0,
        settleCond: payload.settleCond || (plan ? `按方案里程碑 · ${plan.settleCycle || '到岗后结算'}` : '按方案里程碑'),
        status: '草稿',
        created: today(),
        approveNo: '',
        version: payload.version || 'v0',
        baseOnboard: 0
      })
      return id
    },
    updateProject(id, patch) {
      const p = this.projectById(id)
      if (!p) return
      const planChanged = patch.planId && patch.planId !== p.planId
      Object.assign(p, patch)
      if (planChanged) {
        const plan = this.planById(p.planId)
        const n = Number(String(p.version || 'v0').replace(/\D/g, '')) || 0
        p.version = `v${n + 1}`
        p.snap = `SNP-${today().replace(/-/g, '')}-${String(n + 1).padStart(2, '0')}`
        if (plan) {
          p.guaranteeDays = plan.guaranteeDays ?? p.guaranteeDays
          p.settleCond = `按方案里程碑 · ${plan.settleCycle || '到岗后结算'}`
        }
      }
    },
    submitProject(id) {
      const p = this.projectById(id)
      if (!p) return { ok: false, reason: '项目不存在' }
      if (!p.planId || !this.planById(p.planId)) return { ok: false, reason: '未选服务方案，不能提交立项审批' }
      if (p.status === '草稿') p.status = '待审批'
      return { ok: true }
    },
    approveProject(id) {
      const p = this.projectById(id)
      if (p && p.status === '待审批') {
        p.status = '招聘中'
        const seq = this.projects.reduce((m, x) => Math.max(m, Number(String(x.approveNo || '').split('-').pop()) || 0), 30) + 1
        p.approveNo = `RQ-${today().replace(/-/g, '')}-${String(seq).padStart(4, '0')}`
        if (!p.version || p.version === 'v0') p.version = 'v1'
      }
    },
    confirmProjectNode(projectId, nodeName, { date, confirmer, evidence } = {}) {
      const p = this.projectById(projectId)
      if (!p) return { ok: false }
      const plan = this.planById(p.planId)
      if (!plan) return { ok: false, reason: '项目未关联服务方案' }
      const msList = plan.milestones?.length ? plan.milestones : [{ name: '入职', pct: 100, rule: 'onboard' }]
      const m = msList.find((x) => x.name === nodeName)
      if (!m) return { ok: false, reason: '方案中不存在该节点' }
      if (m.rule === 'projectClose' && !evidence) return { ok: false, reason: '该节点需先提交举证材料' }
      const d = date || today()
      const period = d.slice(0, 7)
      const rate = Number(plan.taxRate || 6)
      const existing = this.bev.find((e) => e.project === projectId && e.node === nodeName && e.candidate === '')
      if (existing) {
        existing.date = d
        existing.period = period
        existing.status = '待推送'
        if (m.rule === 'projectClose') existing.note = `结项举证：${evidence}`
      } else {
        const onbCount = this.onbOf(projectId)
        const pjTotal =
          plan.priceMode === '综合报价'
            ? Number(plan.packagePrice || 0)
            : plan.priceMode === '单价'
              ? Number(plan.unitPrice || 0) * Number(p.headcount || 0)
              : Number(plan.floor || 0) * Number(p.headcount || 0)
        const prev = this.bev.filter((e) => e.project === projectId && e.candidate === '' && !['已作废'].includes(e.status))
        const allocated = prev.reduce((s, e) => s + Number(e.amount || 0), 0)
        const isLast = msList[msList.length - 1]?.name === nodeName
        const amount = isLast ? pjTotal - allocated : Math.round((pjTotal * Number(m.pct || 0)) / 100)
        const trigger = m.rule === 'guardEnd' ? '过保' : m.rule === 'projectClose' ? '结项' : '里程碑'
        this.bev.unshift({
          id: nextEventId(this.bev),
          project: projectId,
          candidate: '',
          trigger,
          stage: `${m.name} ${m.pct || 0}%`,
          node: nodeName,
          date: d,
          due: d,
          qty: Math.max(1, onbCount),
          base: pjTotal,
          rate: plan.ratio || 0,
          amount,
          tax: taxOf(amount, rate),
          period,
          planId: plan.id,
          snap: p.snap || '',
          status: '待推送',
          billNo: '',
          settleNo: '',
          note: m.rule === 'projectClose' ? `结项举证：${evidence}` : `节点确认：${confirmer || '王静'}`
        })
      }
      return { ok: true }
    },
    scanProjectNodes(projectId) {
      const todayStr = today()
      let count = 0
      this.bev.forEach((e) => {
        if (e.project === projectId && e.status === '待触达' && e.due && e.due <= todayStr) {
          e.status = '待推送'
          e.date = todayStr
          e.period = todayStr.slice(0, 7)
          e.note = `${e.note || ''}${e.note ? '；' : ''}到期自动触达`
          count += 1
        }
      })
      return count
    },
    terminateProject(id) {
      const p = this.projectById(id)
      if (p && p.status !== '已交付') p.status = '已终止'
    },
    removeProject(id) {
      const p = this.projectById(id)
      if (!p) return { ok: false }
      if (!['草稿', '已终止'].includes(p.status)) return { ok: false, reason: '仅草稿或已终止项目可删除' }
      this.projects = this.projects.filter((x) => x.id !== id)
      this.positions = this.positions.filter((x) => x.project !== id)
      return { ok: true }
    },
    /* ---------------- 职位 ---------------- */
    addPosition(payload) {
      const seq = 1000 + this.positions.length
      const id = payload.id || `P-${seq}`
      this.positions.push({
        id,
        ...payload,
        arrived: 0,
        screened: 0,
        screenFail: 0,
        referred: 0,
        ivPending: 0,
        ivPass: 0,
        ivFail: 0,
        interviewed: 0,
        offers: 0,
        onboarded: 0,
        status: payload.status || '寻访中'
      })
      return id
    },
    updatePosition(id, patch) {
      const p = this.positionById(id)
      if (p) Object.assign(p, patch)
    },
    closePosition(id) {
      const p = this.positionById(id)
      if (p) p.status = '已关闭'
    },
    reopenPosition(id) {
      const p = this.positionById(id)
      if (p) p.status = '寻访中'
    },
    /* ---------------- 候选人 ---------------- */
    addCandidate(payload) {
      const max = this.candidates.reduce((m, c) => Math.max(m, Number(String(c.id).replace(/\D/g, ''))), 0)
      const id = `C-${String(max + 1).padStart(3, '0')}`
      this.candidates.unshift({
        ...payload,
        id,
        status: payload.status || '新简历',
        dup: !!payload.dup,
        protect: '',
        follow: today(),
        owner: '王婷',
        tags: payload.tags || []
      })
      return id
    },
    updateCandidate(id, patch) {
      const c = this.candidateById(id)
      if (c) Object.assign(c, patch)
    },
    rejectCandidate(id, payload = {}) {
      const c = this.candidateById(id)
      if (!c) return
      c.status = '淘汰'
      c.rejectStage = payload.stage || ''
      c.rejectReason = payload.reason || ''
      c.rejectNote = payload.note || ''
    },
    restoreCandidate(id) {
      const c = this.candidateById(id)
      if (c) c.status = '人才库'
    },
    screenCandidate(id) {
      const c = this.candidateById(id)
      if (!c) return { ok: false }
      if (!['新简历', '筛选中'].includes(c.status)) return { ok: false, reason: '当前状态不能初筛通过' }
      const p = this.projectById(c.project)
      const plan = this.planById(p?.planId)
      c.status = '已推荐'
      c.screened = true
      if (p) {
        const months = Number(plan?.protectMonths || (p.source === '派驻需求' ? 6 : 12))
        c.protect = addMonths(today(), months)
        const max = this.recommends.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0)
        this.recommends.unshift({
          id: `RM-${String(max + 1).padStart(3, '0')}`,
          candidate: id,
          project: p.id,
          customer: p.customerId || '',
          position: c.position || '',
          at: today(),
          protectTo: c.protect,
          by: '王婷',
          kind: '首次',
          status: '在途',
          reason: ''
        })
        const pos = this.positionById(c.position)
        if (pos) pos.referred = Number(pos.referred || 0) + 1
      }
      c.follow = today()
      return { ok: true, protect: c.protect }
    },
    recommendCandidate({ candidateId, projectId, positionId, protectMonths, note }) {
      const c = this.candidateById(candidateId)
      if (!c) return { ok: false }
      if (c.status === '淘汰') return { ok: false, reason: '已淘汰候选人不能推荐' }
      const p = this.projectById(projectId)
      const plan = this.planById(p?.planId)
      const months = Number(protectMonths || plan?.protectMonths || (p?.source === '派驻需求' ? 6 : 12))
      const protect = addMonths(today(), months)
      c.status = '已推荐'
      c.project = projectId
      c.position = positionId || ''
      c.protect = protect
      c.follow = today()
      const max = this.recommends.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0)
      this.recommends.unshift({
        id: `RM-${String(max + 1).padStart(3, '0')}`,
        candidate: candidateId,
        project: projectId,
        customer: p?.customerId || '',
        position: positionId || '',
        at: today(),
        protectTo: protect,
        by: '王婷',
        kind: '首次',
        status: '推荐中',
        reason: note || ''
      })
      const pos = this.positionById(positionId)
      if (pos) pos.referred = Number(pos.referred || 0) + 1
      if (p) {
        c.project = projectId
      }
      return { ok: true, protect }
    },
    /* ---------------- 面试 ---------------- */
    scheduleInterview(payload) {
      const max = this.interviews.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, ''))), 0)
      const id = `IV-${max + 1}`
      this.interviews.unshift({
        ...payload,
        id,
        status: payload.status || '待确认',
        result: '未反馈',
        score: '',
        fb: '',
        note: payload.note || ''
      })
      return id
    },
    confirmInterview(id) {
      const iv = this.interviews.find((x) => x.id === id)
      if (iv && ['待安排', '待确认'].includes(iv.status)) iv.status = '待面试'
    },
    finishInterview(id, { result, score, fb }) {
      const iv = this.interviews.find((x) => x.id === id)
      if (!iv) return
      iv.status = '已面试'
      iv.result = result
      iv.score = score
      iv.fb = fb
      const c = this.candidateById(iv.candidate)
      if (c) {
        if (result === '通过') {
          c.status = '面试中'
        } else if (result === '淘汰') {
          c.status = '淘汰'
          c.rejectStage = '面试后'
          c.rejectReason = '客户淘汰'
          c.rejectNote = fb || ''
        }
      }
      const pos = this.positionById(iv.position)
      if (pos) {
        if (result === '通过') pos.ivPass = Number(pos.ivPass || 0) + 1
        else if (result === '淘汰') pos.ivFail = Number(pos.ivFail || 0) + 1
      }
    },
    /* ---------------- 背调 ---------------- */
    addCheck(payload) {
      const max = this.checks.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, ''))), 0)
      const id = `BK-${String(max + 1).padStart(3, '0')}`
      this.checks.unshift({
        ...payload,
        id,
        status: '待发起',
        result: '',
        report: '',
        auth: '',
        pushedTo: '',
        pushedAt: '',
        pushCount: 0
      })
      const c = this.candidateById(payload.candidate)
      if (c) c.status = payload.mode === '自主' ? c.status : '背调中'
      return id
    },
    startCheck(id) {
      const c = this.checks.find((x) => x.id === id)
      if (c && c.status === '待发起') {
        c.status = '进行中'
        c.start = today()
      }
    },
    finishCheck(id, result, note) {
      const c = this.checks.find((x) => x.id === id)
      if (!c) return
      c.status = '已完成'
      c.result = result
      if (note != null) c.note = note
      c.end = today()
    },
    pushCheck(id, to) {
      const c = this.checks.find((x) => x.id === id)
      if (!c || c.status !== '已完成') return { ok: false }
      c.pushedTo = to || c.pushedTo || '客户 HR'
      c.pushedAt = today()
      c.pushedBy = '王婷'
      c.pushCount = (c.pushCount || 0) + 1
      return { ok: true }
    },
    /* ---------------- Offer ---------------- */
    addOffer(payload) {
      const max = this.offers.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, ''))), 0)
      const id = `OF-${String(max + 1).padStart(3, '0')}`
      this.offers.unshift({
        ...payload,
        id,
        status: '待发放',
        confirmed: '',
        billingBase: payload.annual,
        attach: ''
      })
      return id
    },
    confirmOffer(id, payload = {}) {
      const o = this.offers.find((x) => x.id === id)
      if (!o) return { ok: false }
      const base = payload.billingBase != null && payload.billingBase !== '' ? Number(payload.billingBase) : Number(o.annual || 0)
      o.status = '已接受'
      o.confirmed = payload.confirmed || today()
      o.billingBase = base
      o.valid = payload.valid || dayAdd(today(), 7)
      if (payload.trial) o.trial = payload.trial
      if (payload.note) o.note = payload.note
      const c = this.candidateById(o.candidate)
      if (c) c.status = '待入职'
      return { ok: true }
    },
    rejectOffer(id) {
      const o = this.offers.find((x) => x.id === id)
      if (o) o.status = '已拒绝'
    },
    /* ---------------- 到岗 ---------------- */
    confirmOnboard(id, payload = {}) {
      const o = this.onboardById(id)
      if (!o) return { ok: false }
      if (o.status === '已确认') return { ok: true, already: true, events: [] }
      const p = this.projectById(o.project)
      const plan = this.planById(p?.planId)
      o.status = '已确认'
      o.actual = payload.actual || today()
      o.confirmer = payload.confirmer || '王静'
      o.empNo = payload.empNo || o.empNo || `E${String(Date.now()).slice(-6)}`
      if (payload.pre) o.pre = { ...(o.pre || {}), ...payload.pre }
      const c = this.candidateById(o.candidate)
      if (c) c.status = '已到岗'
      const pos = this.positionById(o.position)
      if (pos) pos.onboarded = Number(pos.onboarded || 0) + 1
      const events = this.generateEventsForOnboard(o)
      if (!this.guarantees.some((g) => g.onboard === id)) {
        const gDays = Number(plan?.guaranteeDays ?? p?.guaranteeDays ?? 0)
        if (gDays > 0) {
          const max = this.guarantees.reduce((m, g) => Math.max(m, Number(String(g.id).replace(/\D/g, ''))), 0)
          this.guarantees.unshift({
            id: `GT-${String(max + 1).padStart(3, '0')}`,
            onboard: id,
            candidate: o.candidate,
            project: o.project,
            start: o.actual,
            days: gDays,
            status: '保障中',
            leave: '',
            reason: '',
            replace: '',
            refund: '',
            way: ''
          })
        }
      }
      if (p) {
        const gap = Math.max(0, Number(p.headcount || 0) - this.onbOf(p.id))
        if (p.status === '招聘中' || p.status === '部分交付') p.status = gap <= 0 ? '已交付' : '部分交付'
      }
      return { ok: true, events }
    },
    generateEventsForOnboard(o) {
      if (!o || o.eventsGenerated) return []
      const p = this.projectById(o.project)
      const plan = this.planById(p?.planId)
      const offer =
        this.offers.find((x) => x.candidate === o.candidate && x.project === o.project && x.status === '已接受') ||
        this.offers.find((x) => x.candidate === o.candidate && x.project === o.project) ||
        this.offers.find((x) => x.candidate === o.candidate)
      const actual = o.actual || today()
      const base = Number(offer?.billingBase || offer?.annual || 0)
      if (p?.billTo === 'biz') {
        const ev = {
          id: nextEventId(this.bev),
          project: p.id,
          candidate: o.candidate,
          onboard: o.id,
          trigger: '到岗',
          stage: '整笔 100%',
          node: '到岗',
          date: actual,
          due: actual,
          qty: 1,
          base,
          rate: Number(plan?.ratio || 0),
          amount: planPerPerson(plan, offer),
          tax: 0,
          period: '',
          planId: p.planId,
          snap: p.snap || '',
          status: '不单独出账',
          billNo: '',
          settleNo: '',
          note: '随主业务项目统一计费，不单独出账'
        }
        this.bev.unshift(ev)
        o.eventsGenerated = true
        return [ev]
      }
      if (!plan) return []
      if (plan.priceMode === '综合报价') {
        o.eventsGenerated = true
        return []
      }
      const total = planPerPerson(plan, offer)
      if (total <= 0) return []
      const msList = plan.milestones?.length ? plan.milestones : [{ name: '入职', pct: 100, rule: 'onboard' }]
      const gDays = Number(plan.guaranteeDays ?? p?.guaranteeDays ?? 30)
      const rate = Number(plan.taxRate || 6)
      const created = []
      let allocated = 0
      msList.forEach((m, i) => {
        const isLast = i === msList.length - 1
        const amount = isLast ? total - allocated : Math.round((total * Number(m.pct || 0)) / 100)
        allocated += amount
        const rule = m.rule || 'onboard'
        let due = actual
        if (rule === 'guardEnd') due = dayAdd(actual, gDays)
        else if (rule === 'afterOnboard') due = dayAdd(actual, Number(m.n || 30))
        else if (rule === 'projectStart') due = today()
        else due = dayAdd(actual, gDays || 30)
        const fireNow = i === 0 && ['onboard', 'projectStart'].includes(rule)
        const trigger = rule === 'guardEnd' ? '过保' : rule === 'afterOnboard' ? '到期' : rule === 'projectStart' ? '启动' : '到岗'
        const ev = {
          id: nextEventId(this.bev),
          project: p.id,
          candidate: o.candidate,
          onboard: o.id,
          trigger,
          stage: `${m.name} ${m.pct || 0}%`,
          node: m.name,
          date: fireNow ? actual : '',
          due,
          qty: 1,
          base,
          rate: Number(plan.ratio || 0),
          amount,
          tax: taxOf(amount, rate),
          period: fireNow ? actual.slice(0, 7) : '',
          planId: plan.id,
          snap: p.snap || '',
          status: fireNow ? '待推送' : '待触达',
          billNo: '',
          settleNo: '',
          note: `${plan.name} · ${m.name}节点`
        }
        this.bev.unshift(ev)
        created.push(ev)
      })
      o.eventsGenerated = true
      return created
    },
    /* ---------------- 保证期 ---------------- */
    recordGuaranteeLeave(id, { date, reason, way = '免费替换', candidateId = '', note = '' }) {
      const g = this.guaranteeById(id)
      if (!g) return { ok: false }
      if (!['保障中', '替换中'].includes(g.status)) return { ok: false, reason: '当前状态不可发起离职处理' }
      const leaveDate = date || today()
      g.leave = leaveDate
      g.reason = reason
      g.way = way
      const maxRp = this.replacements.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0)
      if (way === '按比例退款') {
        const totalDays = Number(g.days || 90)
        const elapsed = Math.max(0, Math.floor((new Date(leaveDate.replace(/-/g, '/')) - new Date(String(g.start || leaveDate).replace(/-/g, '/'))) / 86400000))
        const ratio = Math.max(0, Math.min(1, (totalDays - elapsed) / totalDays))
        const fee = this.bev
          .filter((e) => e.project === g.project && e.candidate === g.candidate && Number(e.amount || 0) > 0 && !['已作废'].includes(e.status))
          .reduce((s, e) => s + Number(e.amount || 0), 0)
        const refundAbs = Math.round(fee * ratio)
        const refundAmt = -refundAbs
        const p = this.projectById(g.project)
        const plan = this.planById(p?.planId)
        if (refundAmt < 0) {
          this.bev.unshift({
            id: nextEventId(this.bev),
            project: g.project,
            candidate: g.candidate,
            trigger: '退款',
            stage: `按比例退款 ${Math.round(ratio * 100)}%`,
            node: '退款',
            date: leaveDate,
            due: leaveDate,
            qty: 1,
            base: fee,
            rate: 0,
            amount: refundAmt,
            tax: taxOf(refundAmt, plan?.taxRate || 6),
            period: leaveDate.slice(0, 7),
            planId: p?.planId || '',
            snap: p?.snap || '',
            status: '待红冲',
            billNo: '',
            settleNo: '',
            note: `保证期离职按比例退款：已履约 ${totalDays - Math.min(totalDays, elapsed)}/${totalDays} 天`
          })
        }
        g.status = '已退款'
        g.refund = refundAbs
        g.replace = ''
        this.replacements.unshift({
          id: `RP-${String(maxRp + 1).padStart(3, '0')}`,
          guarantee: id,
          onboard: g.onboard,
          project: g.project,
          from: g.candidate,
          leave: leaveDate,
          reason,
          way: '按比例退款',
          to: '',
          toOnboard: '',
          plan: '',
          status: '已完成',
          created: today(),
          finished: today(),
          by: '王婷',
          note: note || `按比例退款 ￥${refundAbs.toLocaleString('zh-CN')}`
        })
        return { ok: true, status: '已退款', refund: refundAbs }
      }
      g.status = '替换中'
      g.replace = candidateId || ''
      g.refund = ''
      this.replacements.unshift({
        id: `RP-${String(maxRp + 1).padStart(3, '0')}`,
        guarantee: id,
        onboard: g.onboard,
        project: g.project,
        from: g.candidate,
        leave: leaveDate,
        reason,
        way: '免费替换',
        to: candidateId || '',
        toOnboard: '',
        plan: '',
        status: '处理中',
        created: today(),
        by: '王婷',
        note: note || '保证期离职，安排免费替换'
      })
      return { ok: true, status: '替换中' }
    },
    passGuarantee(id) {
      const g = this.guaranteeById(id)
      if (!g) return { ok: false, reason: '保证记录不存在' }
      if (g.status !== '保障中') return { ok: false, reason: '仅保障中的记录可标记过保' }
      g.status = '已过保'
      return { ok: true }
    },
    replaceGuarantee(id, { candidateId, planDate }) {
      const g = this.guaranteeById(id)
      if (!g) return ''
      if (!candidateId) return ''
      if (g.status === '已退款') return ''
      const c = this.candidateById(candidateId)
      const rp = this.replacements.find((x) => x.guarantee === id && x.status === '处理中')
      const max = this.onboards.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0)
      const obId = `OB-${String(max + 1).padStart(3, '0')}`
      this.onboards.unshift({
        id: obId,
        candidate: candidateId,
        project: g.project,
        position: this.candidateById(g.candidate)?.position || '',
        batch: '替换',
        plan: planDate || today(),
        actual: '',
        confirmer: '',
        way: '',
        proof: '',
        pre: { idcard: false, medical: false, check: false, resign: false },
        r7: '',
        r30: '',
        status: '待到岗',
        settle: false,
        empNo: ''
      })
      g.status = '替换中'
      g.replace = candidateId
      g.refund = ''
      if (rp) {
        rp.to = candidateId
        rp.toOnboard = obId
        rp.plan = planDate || today()
        rp.note = `替换 ${c?.name || ''} 到岗`
      } else {
        const maxRp = this.replacements.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0)
        this.replacements.unshift({
          id: `RP-${String(maxRp + 1).padStart(3, '0')}`,
          guarantee: id,
          onboard: g.onboard,
          project: g.project,
          from: g.candidate,
          leave: g.leave,
          reason: g.reason,
          way: '免费替换',
          to: candidateId,
          toOnboard: obId,
          plan: planDate || today(),
          status: '处理中',
          created: today(),
          by: '王婷',
          note: `替换 ${c?.name || ''} 到岗`
        })
      }
      return obId
    },
    finishReplacement(guaranteeId) {
      const g = this.guaranteeById(guaranteeId)
      if (!g) return { ok: false, reason: '保证记录不存在' }
      const rp = this.replacements.find((x) => x.guarantee === guaranteeId && x.status === '处理中')
      if (!rp) return { ok: false, reason: '没有进行中的替换记录' }
      if (rp.way === '免费替换') {
        const ob = this.onboardById(rp.toOnboard)
        if (!rp.to || !ob) return { ok: false, reason: '请先安排替换候选人' }
        if (ob.status !== '已确认') return { ok: false, reason: '替换候选人尚未确认到岗，暂不能完成替换' }
      }
      rp.status = '已完成'
      rp.finished = today()
      g.status = rp.way === '按比例退款' ? '已退款' : '已替换'
      const tailRemoved = []
      this.bev.forEach((e) => {
        if (e.project === g.project && e.candidate === g.candidate && ['待触达', '待推送'].includes(e.status)) {
          e.status = '已作废'
          e.note = `${e.note || ''}${e.note ? '；' : ''}保证期离职，尾期不再收取`
          tailRemoved.push(e.id)
        }
      })
      return { ok: true, tailRemoved }
    },
    /* ---------------- 渠道 ---------------- */
    addChannel(payload) {
      const max = this.channels.reduce((m, c) => Math.max(m, Number(String(c.id).replace(/\D/g, ''))), 0)
      const id = `CH-${String(max + 1).padStart(2, '0')}`
      this.channels.push({ ...payload, id, resumes: 0, valid: 0, interviews: 0, onboards: 0, retained: 0, status: '启用' })
      return id
    },
    toggleChannel(id) {
      const c = this.channels.find((x) => x.id === id)
      if (c) c.status = c.status === '启用' ? '停用' : '启用'
    },
    /* ---------------- 结算 ---------------- */
    generateSettlement(projectId, period) {
      const p = this.projectById(projectId)
      if (!p) return ''
      const ready = this.bev.filter((e) => e.project === projectId && e.status === '待推送')
      if (!ready.length) return ''
      const usePeriod = period || ready[0].period || today().slice(0, 7)
      const events = ready.filter((e) => (e.period || usePeriod) === usePeriod)
      if (!events.length) return ''
      const ar = events.reduce((s, e) => s + Number(e.amount || 0), 0)
      const tax = events.reduce((s, e) => s + Number(e.tax || 0), 0) || Math.round((ar / 1.06) * 0.06)
      const ps = this.psettle
        .filter((x) => x.project === projectId && x.period === usePeriod)
        .reduce((s, x) => s + Number(x.net || 0), 0)
      const cost = this.costs
        .filter((c) => c.project === projectId && c.period === usePeriod)
        .reduce((s, c) => s + Number(c.amount || 0), 0)
      const st = {
        id: nextSettleId(this.settlements),
        project: projectId,
        period: usePeriod,
        ar,
        tax,
        net: ar - tax,
        ps,
        cost,
        status: '已生成',
        pushedAt: '',
        billId: '',
        invoiced: false,
        invoiceNo: '',
        voidReason: '',
        redOf: ''
      }
      this.settlements.unshift(st)
      events.forEach((e) => {
        e.status = '已并入'
        e.settleNo = st.id
      })
      return st.id
    },
    pushSettlement(id) {
      const st = this.settlements.find((x) => x.id === id)
      if (!st) return { ok: false, reason: '结算单不存在' }
      if (!['已生成', '已撤回'].includes(st.status)) return { ok: false, reason: '仅已生成的结算单可推送' }
      st.status = '已推送'
      st.pushedAt = today()
      const prefix = `RC-${String(st.period).replace('-', '')}-`
      const max = this.settlements.reduce((m, x) => {
        if (!String(x.billId || '').startsWith(prefix)) return m
        return Math.max(m, Number(String(x.billId).split('-').pop()) || 0)
      }, 0)
      st.billId = `${prefix}${String(max + 1).padStart(3, '0')}`
      this.bev.forEach((e) => {
        if (e.settleNo === id && ['已并入', '待推送'].includes(e.status)) {
          e.status = '已推送'
          e.billNo = st.billId
        }
      })
      return { ok: true }
    },
    invoiceSettlement(id) {
      const st = this.settlements.find((x) => x.id === id)
      if (!st) return { ok: false, reason: '结算单不存在' }
      if (!['已推送', '已入账单'].includes(st.status)) return { ok: false, reason: '仅已推送结算单可登记开票' }
      if (st.invoiced) return { ok: false, reason: '该结算单已开票' }
      st.invoiced = true
      st.invoiceNo = `FP${today().replace(/-/g, '').slice(0, 8)}${String(Math.floor(Math.random() * 900) + 100)}`
      st.status = '已入账单'
      return { ok: true, invoiceNo: st.invoiceNo }
    },
    revertSettlement(id) {      const st = this.settlements.find((x) => x.id === id)
      if (!st) return { ok: false, reason: '结算单不存在' }
      if (st.status !== '已推送') return { ok: false, reason: '仅已推送的结算单可撤回' }
      if (st.invoiced) return { ok: false, reason: '已开票结算单不能撤回，请走红字冲抵' }
      this.bev.forEach((e) => {
        if (e.settleNo === id) {
          e.status = '待推送'
          e.settleNo = ''
          e.billNo = ''
        }
      })
      st.status = '已撤回'
      st.voidReason = '撤回重推；业务单据号沿用'
      st.pushedAt = ''
      return { ok: true }
    },
    redSettlement(projectId, period) {
      const events = this.bev.filter(
        (e) => e.project === projectId && e.status === '待红冲' && (!period || e.period === period)
      )
      if (!events.length) return ''
      const orig = events.find((e) => e.settleNo)
      const ar = events.reduce((s, e) => s + Number(e.amount || 0), 0)
      const tax = events.reduce((s, e) => s + Number(e.tax || 0), 0)
      const st = {
        id: nextSettleId(this.settlements),
        project: projectId,
        period: period || events[0].period || today().slice(0, 7),
        ar,
        tax,
        net: ar - tax,
        ps: 0,
        cost: 0,
        status: '已生成',
        pushedAt: '',
        billId: '',
        invoiced: false,
        invoiceNo: '',
        voidReason: '红字冲抵',
        redOf: orig?.settleNo || ''
      }
      this.settlements.unshift(st)
      events.forEach((e) => {
        e.status = '已红冲'
        e.settleNo = st.id
      })
      return st.id
    },
    payrollSettle(id) {
      const x = this.psettle.find((p) => p.id === id)
      if (!x) return { ok: false, reason: '结算记录不存在' }
      if (x.settleTo !== 'payroll') return { ok: false, reason: '仅内部人员并入工资' }
      if (x.status !== '待付') return { ok: false, reason: '仅待付记录可操作' }
      const prefix = `PR-${String(x.period || today().slice(0, 7)).replace('-', '')}-`
      const max = this.psettle.reduce((m, p) => {
        if (!String(p.psNo || '').startsWith(prefix)) return m
        return Math.max(m, Number(String(p.psNo).split('-').pop()) || 0)
      }, 0)
      x.psNo = `${prefix}${String(max + 1).padStart(3, '0')}`
      x.status = '已并入工资'
      return { ok: true, psNo: x.psNo }
    },
    laborSettle(id) {
      const x = this.psettle.find((p) => p.id === id)
      if (!x) return { ok: false, reason: '结算记录不存在' }
      if (x.settleTo !== 'labor') return { ok: false, reason: '仅外部人员生成付款单' }
      if (x.status !== '待付') return { ok: false, reason: '仅待付记录可操作' }
      const prefix = `PM-${String(x.period || today().slice(0, 7)).replace('-', '')}-`
      const max = this.psettle.reduce((m, p) => {
        if (!String(p.psNo || '').startsWith(prefix)) return m
        return Math.max(m, Number(String(p.psNo).split('-').pop()) || 0)
      }, 0)
      x.psNo = `${prefix}${String(max + 1).padStart(3, '0')}`
      x.status = '已生成付款单'
      return { ok: true, psNo: x.psNo }
    },
    transferCosts(projectId) {
      const p = this.projectById(projectId)
      if (!p) return { ok: false, reason: '项目不存在' }
      if (p.billTo !== 'biz') return { ok: false, reason: '仅随主业务计费的项目可转出成本' }
      const to = p.bizProject || ''
      if (!to) return { ok: false, reason: '未指定主业务项目' }
      let cost = 0
      let ps = 0
      let count = 0
      this.costs.forEach((c) => {
        if (c.project === projectId && !c.transferTo) {
          c.transferTo = to
          cost += Number(c.amount || 0)
          count += 1
        }
      })
      this.psettle.forEach((x) => {
        if (x.project === projectId && !x.transferTo) {
          x.transferTo = to
          ps += Number(x.net || 0)
          count += 1
        }
      })
      return { ok: true, cost, ps, count }
    },
    /* ---------------- 进度 ---------------- */
    weeklyOnboards() {
      return [{ l: 'W41', v: 18 }, { l: 'W42', v: 26 }, { l: 'W43', v: 31 }, { l: 'W44', v: 22 }, { l: 'W45', v: 34 }]
    }
  }
})
