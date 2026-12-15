import { defineStore } from 'pinia'
import {
  CLIENTS, CONTRACTS, SCHEMES, PROJECTS, PLANS, POLICIES, ROSTERS, ENDORSE,
  INSURED, CLAIMS, PURCHASES, REDEEM, HEALTH_PLAN, HEALTH, FULFILL, WEVENTS,
  BILLS, CATALOG, ADDON_CATALOG, SUPPLIERS, COMM, PREPAY
} from '@/data/welfare'

const clone = (x) => JSON.parse(JSON.stringify(x))

function pad(n, w = 2) {
  return String(n).padStart(w, '0')
}

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function addDays(dateStr, days) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function yuan0(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`
}

function yuanSigned(n) {
  const v = Math.round(Number(n) || 0)
  return `${v < 0 ? '−¥' : '¥'}${Math.abs(v).toLocaleString('zh-CN')}`
}

function qtyStr(n) {
  const v = Number(n) || 0
  return v < 0 ? `−${Math.abs(v)}` : String(v)
}

function maskId(id) {
  const s = String(id || '').replace(/\s/g, '')
  if (!s) return '****'
  return `****${s.slice(-4)}`
}

export const useWelfareStore = defineStore('welfare', {
  state: () => ({
    clients: clone(CLIENTS),
    contracts: clone(CONTRACTS),
    schemes: clone(SCHEMES),
    projects: clone(PROJECTS),
    plans: clone(PLANS),
    policies: clone(POLICIES),
    rosters: clone(ROSTERS),
    endorse: clone(ENDORSE),
    insured: clone(INSURED),
    claims: clone(CLAIMS),
    purchases: clone(PURCHASES),
    redeem: clone(REDEEM),
    healthPlan: clone(HEALTH_PLAN),
    health: clone(HEALTH),
    fulfill: clone(FULFILL),
    events: clone(WEVENTS),
    bills: clone(BILLS),
    catalog: clone(CATALOG),
    addonCatalog: clone(ADDON_CATALOG),
    suppliers: clone(SUPPLIERS),
    commissions: clone(COMM),
    prepay: clone(PREPAY),
    fundLogs: []
  }),
  getters: {
    clientById: (s) => (id) => s.clients.find((c) => c.id === id),
    projectById: (s) => (id) => s.projects.find((p) => p.id === id),
    planById: (s) => (id) => s.plans.find((p) => p.id === id),
    policyById: (s) => (id) => s.policies.find((p) => p.id === id),
    catalogById: (s) => (id) => s.catalog.find((c) => c.id === id),
    schemeOfProject: (s) => (id) => {
      const p = s.projects.find((x) => x.id === id)
      if (!p) return null
      return s.schemes.find((x) => x.planId === p.planId || x.code === p.scheme) || null
    },
    planCountOfProject: (s) => (id) => s.plans.filter((p) => p.project === id).length,
    policyCountOfProject: (s) => (id) => s.policies.filter((p) => p.project === id).length,
    healthPlanOfProject: (s) => (id) => s.healthPlan.filter((h) => h.project === id),
    purchasesOfProject: (s) => (id) => s.purchases.filter((p) => p.project === id),
    billsOfProject: (s) => (id) => s.bills.filter((b) => b.project === id),
    plansOfProject: (s) => (id) => s.plans.filter((p) => p.project === id)
  },
  actions: {
    /* ---------- 编号生成 ---------- */
    nextProjectId() {
      const nums = this.projects
        .map((p) => String(p.id).match(/^WJ-(\d{4})-(\d+)$/))
        .filter(Boolean)
        .map((m) => Number(m[2]))
      return `WJ-2026-${pad(Math.max(0, ...nums) + 1, 4)}`
    },
    nextPlanId(seedYear = 2026) {
      const nums = this.plans
        .map((p) => String(p.id).match(/^BF-\d{4}-(\d+)$/))
        .filter(Boolean)
        .map((m) => Number(m[1]))
      return `BF-${seedYear}-${pad(Math.max(0, ...nums) + 1, 3)}`
    },
    nextPolicyId(year) {
      const y = year || '2026'
      const nums = this.policies
        .map((p) => String(p.id).match(/^PB-\d{4}-(\d+)$/))
        .filter(Boolean)
        .map((m) => Number(m[1]))
      return `PB-${y}-${pad(Math.max(0, ...nums) + 1, 3)}`
    },
    nextFulfillId() {
      const ym = today().replace(/-/g, '').slice(0, 6)
      const prefix = `FO-${ym}-`
      const nums = this.fulfill
        .filter((f) => String(f.id).startsWith(prefix))
        .map((f) => Number(String(f.id).slice(prefix.length)) || 0)
      return `${prefix}${pad(Math.max(0, ...nums) + 1, 3)}`
    },
    nextBillNo(period) {
      const year = String(period || today()).slice(0, 4) || '2026'
      const nums = this.bills
        .map((b) => String(b.id).match(/^TS-\d{4}-(\d+)/))
        .filter(Boolean)
        .map((m) => Number(m[1]))
      return `TS-${year}-${pad(Math.max(0, ...nums) + 1, 4)}`
    },
    nextIcNo(period) {
      const ym = String(period || today().slice(0, 7)).replace('-', '')
      const re = new RegExp(`^IC-${ym}-(\\d+)$`)
      const nums = this.bills.map((b) => re.exec(b.id)).filter(Boolean).map((m) => Number(m[1]))
      return `IC-${ym}-${pad(Math.max(0, ...nums) + 1, 3)}`
    },
    nextRcNo(period) {
      const ym = String(period || today().slice(0, 7)).replace('-', '')
      const prefix = `RC-${ym}-`
      const nums = this.bills
        .filter((b) => String(b.billId || '').startsWith(prefix))
        .map((b) => Number(/(\d+)$/.exec(b.billId || '')?.[1]) || 0)
      return `${prefix}${pad(Math.max(0, ...nums) + 1, 3)}`
    },
    feeRateOf(projectId) {
      const p = this.projectById(projectId)
      if (!p || p.kind === '附加项' || !p.planId) return 0
      const s = this.schemes.find((x) => x.planId === p.planId)
      return s ? Number(s.ratio) || 0 : 0
    },

    /* ---------- 项目 ---------- */
    addProject(data) {
      const id = this.nextProjectId()
      const client = this.clientById(data.customerId)
      const scheme = data.schemeCode ? this.schemes.find((s) => s.code === data.schemeCode || s.planId === data.planId) : null
      this.projects.unshift({
        id,
        name: data.name || (client ? `${client.short} ${data.year || 2026} 年度福利` : '新建福利项目'),
        customerId: data.customerId || 'C-01',
        contract: data.contract || scheme?.contractNo || '',
        planId: data.planId || scheme?.planId || '',
        scheme: data.scheme || scheme?.code || '',
        ver: data.ver || scheme?.ver || 'v1',
        snapshot: data.snapshot || '—',
        headcount: Number(data.headcount) || 0,
        budget: data.budget === '' || data.budget == null ? null : Number(data.budget),
        capping: null,
        start: data.start || today(),
        end: data.end || today(),
        owner: data.owner || '李静',
        status: '草稿',
        lines: data.lines || [],
        kind: '项目',
        bizType: data.bizType || '员工福利',
        chargeMode: data.chargeMode || '单独收费',
        personSource: data.personSource || '员工管理',
        parentId: null,
        priceSource: data.planId || scheme ? '方案快照' : '外部项目'
      })
      return id
    },
    addAddon(data) {
      const nums = this.projects
        .map((p) => String(p.id).match(/^WJ-(\d{4})-(\d+)$/))
        .filter(Boolean)
        .map((m) => Number(m[2]))
      const id = `WJ-2026-${pad(Math.max(0, ...nums) + 1, 4)}`
      const parent = this.projectById(data.parentId)
      this.projects.unshift({
        id,
        name: data.name,
        customerId: parent ? parent.customerId : 'C-01',
        contract: parent ? parent.contract : '',
        planId: null,
        scheme: null,
        ver: null,
        snapshot: '—',
        headcount: Number(data.headcount) || (parent ? parent.headcount : 0),
        budget: null,
        capping: null,
        start: data.start || today(),
        end: data.end || today(),
        owner: data.owner || '王强',
        status: '交付中',
        lines: [data.line || '商业险'],
        kind: '附加项',
        bizType: '员工福利',
        chargeMode: data.chargeMode || '单独收费',
        personSource: parent ? parent.personSource : '员工管理',
        parentId: data.parentId,
        priceSource: '附加服务目录',
        addonId: data.addonId || ''
      })
      return id
    },
    updateProject(id, patch) {
      const p = this.projectById(id)
      if (p) Object.assign(p, patch)
    },
    activateProject(id) {
      const p = this.projectById(id)
      if (!p) return
      p.status = '交付中'
      if (!p.snapshot || p.snapshot === '—') p.snapshot = `SNP-${today().replace(/-/g, '')}-01`
    },

    /* ---------- 计划 ---------- */
    addPlan(data) {
      const year = String(data.start || today()).slice(0, 4) || '2026'
      const id = this.nextPlanId(year)
      this.plans.unshift({
        id,
        project: data.project,
        line: data.line,
        name: data.name,
        headcount: Number(data.headcount) || 0,
        start: data.start || today(),
        end: data.end || today(),
        status: '生效'
      })
      return id
    },

    /* ---------- 保单 ---------- */
    addPolicy(data) {
      const id = this.nextPolicyId(String(data.start || today()).slice(0, 4))
      const price = Number(data.price) || 0
      const insured = Number(data.insured) || 0
      this.policies.unshift({
        id,
        project: data.project,
        plan: data.plan,
        customerId: data.customerId,
        product: data.product,
        productId: data.productId || '',
        vendor: data.vendor || '平安团险',
        policyNo: data.policyNo || '—',
        roster: data.roster || '—',
        insured,
        price,
        premium: price * insured,
        start: data.start || today(),
        end: data.end || today(),
        wait: Number(data.wait) || 0,
        renew: data.renew || '',
        status: '待承保',
        applied: today(),
        activated: '—'
      })
      return id
    },
    activatePolicy(id, data = {}) {
      const p = this.policyById(id)
      if (!p) return false
      const no = String(data.policyNo || '').trim()
      if (!no) return false
      p.policyNo = no
      p.activated = data.activated || p.start || today()
      if (data.insured != null && Number(data.insured) > 0) {
        p.insured = Number(data.insured)
        p.premium = p.insured * p.price
      }
      p.status = '生效'
      const f = this.fulfill.find((x) => x.ref === p.id && x.line === '商业险')
      if (f) {
        f.state = '已完成'
        f.proof = `保单 ${p.policyNo}（${p.activated}）`
      }
      return true
    },
    renewPolicy(id, data = {}) {
      const p = this.policyById(id)
      if (!p) return ''
      const start = data.start || addDays(p.end, 1)
      const end = data.end || addDays(addDays(start, 365), -1)
      const price = Number(data.price) || p.price
      if (price <= 0) return ''
      const newId = this.nextPolicyId(String(start).slice(0, 4))
      this.policies.unshift({
        id: newId,
        project: p.project,
        plan: p.plan,
        customerId: p.customerId,
        product: p.product,
        productId: p.productId,
        vendor: p.vendor,
        policyNo: '—',
        roster: p.roster,
        insured: p.insured,
        price,
        premium: p.insured * price,
        start,
        end,
        wait: p.wait,
        renew: addDays(end, -30),
        status: '待承保',
        applied: today(),
        activated: '—',
        renewedFrom: p.id
      })
      p.status = '已到期'
      p.renewedTo = newId
      return newId
    },
    endorsePolicy(id, type, count, data = {}) {
      const p = this.policyById(id)
      if (!p) return ''
      const isAdd = type === '增员'
      const isRep = type === '替换'
      const qty = Number(count) || 0
      if (qty <= 0) return ''
      const effect = data.effect || today()
      let amount = 0
      if (isAdd) amount = Math.round(p.price * qty)
      else if (isRep) amount = 0
      else amount = -Math.round((p.price * qty * 3) / 12)

      const names = (data.names || []).filter(Boolean)
      if (isAdd) {
        p.insured += qty
        p.premium += amount
        const wait = Number(p.wait) || 0
        names.slice(0, qty).forEach((rawName) => {
          const parts = String(rawName).split(/[,，\t]/).map((s) => s.trim())
          const person = parts[0]
          if (!person) return
          this.insured.push({
            policy: p.id,
            person,
            relation: '本人',
            dept: parts[2] || '—',
            idMask: maskId(parts[1]),
            eff: effect,
            waitEnd: wait ? addDays(effect, wait) : '—',
            state: wait ? '等待期' : '保障中'
          })
        })
      } else if (!isRep) {
        p.insured = Math.max(0, p.insured - qty)
        p.premium += amount
        names.forEach((rawName) => {
          const person = String(rawName).split(/[,，\t]/)[0].trim()
          const hit = this.insured.find((i) => i.policy === p.id && i.person === person && i.state !== '已终止')
          if (hit) hit.state = '已终止'
        })
      } else {
        names.forEach((rawName) => {
          const parts = String(rawName).split(/→|->|,|，/).map((s) => s.trim())
          const oldName = parts[0]
          const newName = parts[1]
          if (!oldName || !newName) return
          const hit = this.insured.find((i) => i.policy === p.id && i.person === oldName && i.state !== '已终止')
          if (hit) {
            hit.person = newName
            hit.idMask = maskId(parts[2])
            hit.eff = effect
            hit.state = Number(p.wait) ? '等待期' : '保障中'
            hit.waitEnd = Number(p.wait) ? addDays(effect, Number(p.wait)) : '—'
          }
        })
      }

      const prefix = `EN-${today().replace(/-/g, '').slice(0, 6)}-`
      const nums = this.endorse
        .filter((e) => String(e.id).startsWith(prefix))
        .map((e) => Number(String(e.id).slice(prefix.length)) || 0)
      const endId = `${prefix}${pad(Math.max(0, ...nums) + 1, 3)}`
      this.endorse.unshift({
        id: endId,
        policy: id,
        type,
        count: qty,
        amount,
        apply: today(),
        effect,
        approve: data.approve || '李静',
        state: '已生效',
        note: isRep
          ? '替换不增减保费'
          : isAdd
            ? data.billing || '全年计费'
            : '按未满 3 个月退还',
        names: isRep ? names.map((s) => String(s).replace(/,|，/g, ' → ')) : names.map((s) => String(s).split(/[,，\t]/)[0].trim())
      })

      this.addFulfill({
        id: this.nextFulfillId(),
        line: '商业险',
        sub: isAdd ? '批单承保' : isRep ? '批单替换' : '批单退费',
        project: p.project,
        supplier: p.vendor,
        ref: endId,
        qty: `${isRep ? '' : (isAdd ? '' : '-')}${qty} 人`,
        amount,
        proof: '待回填批单号',
        deliver: '到人（承保）',
        state: '已提交'
      })
      return endId
    },

    /* ---------- 采购 ---------- */
    addPurchase(data) {
      const id = `PU-${today().slice(0, 7).replace('-', '')}${pad(this.purchases.length + 1, 2)}`
      const people = Number(data.people) || 0
      const unit = Number(data.unit) || 0
      this.purchases.unshift({
        id,
        pkgId: data.pkgId,
        project: data.project,
        plan: data.plan,
        people,
        unit,
        amount: people * unit,
        ordered: '—',
        ret: '—',
        redeemed: 0,
        settle: data.settle || '按实际核销',
        state: '待下单',
        receiptNo: '',
        source: ''
      })
      return id
    },
    placePurchase(id, data = {}) {
      const p = this.purchases.find((x) => x.id === id)
      if (!p) return
      p.state = '已下单'
      p.ordered = data.date || today()
      if (data.receiptNo) p.receiptNo = data.receiptNo
      const f = this.fulfill.find((x) => x.ref === p.id && x.line === '弹性福利')
      if (f) {
        f.state = '已提交'
        f.proof = `已下单 ${p.ordered}，待回传`
      }
    },
    returnPurchase(id, redeemed, data = {}) {
      const p = this.purchases.find((x) => x.id === id)
      if (!p) return false
      const n = Number(redeemed) || 0
      if (n < 0 || n > p.people) return false
      p.redeemed = n
      p.ret = data.date || today()
      p.source = data.source || '供应商系统接口'
      p.state = '已结算'
      const f = this.fulfill.find((x) => x.ref === p.id && x.line === '弹性福利')
      if (f) {
        f.state = n < p.people && p.settle !== '发放包干不退' ? '异常' : '已完成'
        f.proof = `核销回传 ${p.ret}（${n}/${p.people}）`
      }
      return true
    },

    /* ---------- 健康服务 ---------- */
    reportHealth(projectId, count) {
      const hp = this.healthPlan.find((h) => h.project === projectId)
      if (!hp) return
      hp.issued = Math.min(hp.quota, hp.issued + (Number(count) || 0))
    },
    reportHealthRoster(projectId, payload = {}) {
      const fallback = this.healthPlan.find((h) => h.project === projectId)
      const hp = payload.hpId ? this.healthPlan.find((h) => h.id === payload.hpId) || fallback : fallback
      if (!hp) return { ok: false, message: '未找到对应体检名额' }
      const rows = (payload.rows || []).filter((r) => r && r.person)
      if (!rows.length) return { ok: false, message: '请填写体检名单，每行一人' }
      const seen = new Set()
      const deduped = rows.filter((r) => {
        const name = String(r.person).trim()
        if (!name || seen.has(name)) return false
        seen.add(name)
        return true
      })
      const fresh = deduped.filter((r) => !this.health.some((h) => h.project === hp.project && h.person === String(r.person).trim()))
      if (!fresh.length) return { ok: false, message: '名单内人员全部已在册，无需重复报送' }
      const remain = hp.quota - hp.issued
      if (fresh.length > remain) {
        return { ok: false, message: `名额不足：${hp.id} 剩余 ${remain} 人，本次 ${fresh.length} 人被阻断，请整批调整后再报送` }
      }
      const pkgName = payload.pkg || hp.pkg
      const price = Number(payload.price) || hp.price
      const vendor = payload.vendor || hp.vendor
      const city = payload.city || '待定'
      fresh.forEach((r) => {
        this.health.unshift({
          project: hp.project,
          person: r.person,
          dept: r.dept || '—',
          pkg: pkgName,
          vendor,
          city,
          price,
          booking: '—',
          check: '—',
          report: '—',
          reportId: '—',
          abnormal: false,
          state: '待预约'
        })
      })
      hp.issued += fresh.length
      this.fulfill.unshift({
        id: this.nextFulfillId(),
        line: '健康服务',
        sub: '名单报送',
        project: hp.project,
        supplier: vendor,
        ref: hp.id,
        qty: `${fresh.length} 人`,
        amount: 0,
        proof: `名单报送回执 ${today()}（${fresh.length} 人，${pkgName}）`,
        deliver: '到人（预约）',
        state: '已完成'
      })
      return { ok: true, added: fresh.length, skipped: rows.length - fresh.length, hpId: hp.id }
    },
    healthBook(member, date) {
      if (!member) return
      member.booking = date || today()
      member.state = '已预约'
    },
    healthCheckIn(member, data = {}) {
      if (!member) return
      member.check = data.date || today()
      if (data.checkNo) member.checkNo = data.checkNo
      member.state = '已到检'
    },
    healthReport(member, data = {}) {
      if (!member) return
      if (!data.reportId) return false
      member.reportId = data.reportId
      member.report = data.date || today()
      member.abnormal = Boolean(data.abnormal)
      member.state = '报告已出'
      return true
    },

    /* ---------- 交付凭证 ---------- */
    addFulfill(data) {
      const id = data.id || this.nextFulfillId()
      this.fulfill.unshift({
        id,
        line: data.line,
        sub: data.sub,
        project: data.project,
        supplier: data.supplier,
        ref: data.ref || '—',
        qty: data.qty || '—',
        amount: Number(data.amount) || 0,
        proof: data.proof || '—',
        deliver: data.deliver || '',
        state: data.state || '待提交',
        proofType: data.proofType || '',
        doneAt: data.doneAt || ''
      })
      return id
    },
    applyFulfill(id) {
      const f = this.fulfill.find((x) => x.id === id)
      if (!f) return
      f.state = '已提交'
      if (!f.proof || f.proof === '—' || String(f.proof).startsWith('待')) {
        f.proof = '已提交，待回填凭证'
      }
    },
    submitFulfill(id, proof) {
      const f = this.fulfill.find((x) => x.id === id)
      if (!f) return
      f.state = '已完成'
      f.proof = proof || f.proof
    },
    proofFulfill(id, data = {}) {
      const f = this.fulfill.find((x) => x.id === id)
      if (!f) return
      if (!data.proofNo) return false
      f.state = '已完成'
      f.doneAt = data.date || today()
      f.proofType = data.proofType || ''
      if (data.qty) f.qty = data.qty
      f.proof = `${f.proofType ? `${f.proofType} ` : ''}${data.proofNo}（${f.doneAt}）`
      return true
    },

    /* ---------- 目录 ---------- */
    toggleCatalog(id) {
      const c = this.catalogById(id)
      if (!c) return
      c.status = c.status === '启用' ? '停用' : '启用'
    },
    updateCatalog(id, patch) {
      const c = this.catalogById(id)
      if (c) Object.assign(c, patch)
    },
    addCatalog(data) {
      const prefixMap = { 保险产品: 'PRD', 体检套餐: 'PKG', 福利包: 'FP' }
      const prefix = data.prefix || prefixMap[data.type] || 'PRD'
      const nums = this.catalog
        .filter((c) => String(c.id).startsWith(`${prefix}-`))
        .map((c) => Number(String(c.id).slice(prefix.length + 1)) || 0)
      const id = `${prefix}-${pad(Math.max(0, ...nums) + 1, 2)}`
      this.catalog.push({
        id,
        type: data.type,
        name: data.name,
        vendor: data.vendor,
        unit: data.unit || '人·年',
        price: Number(data.price) || 0,
        param: data.param || '',
        scope: data.scope || '',
        status: '启用'
      })
      return id
    },
    addAddonCatalog(data) {
      const nums = this.addonCatalog.map((a) => Number(String(a.id).replace(/\D/g, '')) || 0)
      const id = data.id || `AC-${pad(Math.max(0, ...nums) + 1, 2)}`
      this.addonCatalog.push({
        id,
        name: data.name,
        line: data.line || '商业险',
        vendor: data.vendor,
        unit: data.unit || '人·年',
        price: Number(data.price) || 0,
        cost: Number(data.cost) || 0,
        scope: data.scope || '',
        state: '启用'
      })
      return id
    },
    updateAddonCatalog(id, patch) {
      const a = this.addonCatalog.find((x) => x.id === id)
      if (a) Object.assign(a, patch)
    },
    toggleAddonCatalog(id) {
      const a = this.addonCatalog.find((x) => x.id === id)
      if (!a) return
      a.state = a.state === '启用' ? '停用' : '启用'
    },

    /* ---------- 佣金 ---------- */
    confirmCommission(idx) {
      const c = this.commissions[idx]
      if (c) c.state = '已确认'
    },
    payCommission(idx) {
      const c = this.commissions[idx]
      if (c) c.state = '已支付'
    },

    /* ---------- 账单 ---------- */
    syncBillLinesFor(billId) {
      const b = this.bills.find((x) => x.id === billId)
      if (!b) return
      const evs = this.events.filter((e) => e.billId === billId && e.status !== '已作废')
      const inner = b.kind === '内部核算单'
      const lines = []
      if (inner) {
        evs.forEach((e) => {
          lines.push({
            item: `${e.line} · ${e.type}`,
            basis: `${e.note || ''}（凭证 ${e.ref}）`,
            qty: `${qtyStr(e.qty)} 人`,
            amount: e.amount,
            nature: '内部成本',
            cost: e.costRate == null ? 1 : e.costRate
          })
        })
      } else {
        evs
          .filter((e) => e.nature !== '应税福利')
          .forEach((e) => {
            lines.push({
              item: `${e.line} · ${e.type}`,
              basis: `${e.note || ''}（凭证 ${e.ref}）`,
              qty: `${qtyStr(e.qty)}${e.line === '弹性福利' ? ' 份' : ' 人'}`,
              amount: e.amount,
              nature: e.nature,
              cost: e.costRate == null ? 0 : e.costRate
            })
          })
        const dp = evs.filter((e) => e.nature === '代收代付').reduce((s, e) => s + e.amount, 0)
        const rate = b.rate == null ? this.feeRateOf(b.project) : b.rate
        if (rate > 0) {
          const p = this.projectById(b.project)
          lines.push({
            item: '服务费',
            basis: `方案 ${p?.scheme || '—'}：代收代付 ${yuanSigned(dp)} × ${rate}%`,
            qty: '—',
            amount: Math.round((dp * rate) / 100),
            nature: '自营收入',
            cost: 0
          })
        }
        const goodsEvs = evs.filter((e) => e.nature === '应税福利')
        if (goodsEvs.length) {
          const goods = goodsEvs.reduce((s, e) => s + e.amount, 0)
          const gtax = goodsEvs.reduce((s, e) => s + (e.tax || 0), 0)
          lines.push({
            item: '应税福利（实物 / 购物卡）',
            basis: `${goodsEvs.map((e) => e.ref).join('、')}：面值进应收，个税 10% 由客户在工资中代扣，不进我方收入`,
            qty: `${goodsEvs.reduce((s, e) => s + Math.abs(e.qty), 0)} 人`,
            amount: goods,
            nature: '应税福利',
            cost: 0.92,
            tax: gtax
          })
        }
      }
      b.lines = lines
    },
    createBill(projectId, period) {
      const evs = this.events.filter(
        (e) => e.project === projectId && e.status === '待出账' && (!period || e.period === period)
      )
      if (!evs.length) return ''
      const actualPeriod = period || evs[0].period || today().slice(0, 7)
      const inner = evs.some((e) => e.nature === '内部成本')
      const id = inner ? this.nextIcNo(actualPeriod) : this.nextBillNo(actualPeriod)
      const p = this.projectById(projectId)
      const total = evs.reduce((s, e) => s + e.amount, 0)
      let allocate = ''
      if (inner && p) {
        const start = new Date(p.start)
        const end = new Date(p.end)
        const months = Math.max(1, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1)
        allocate = `${p.start} ~ ${p.end} 按账期均摊 ${yuan0(total / months)}/月`
      }
      this.bills.unshift({
        id,
        project: projectId,
        period: actualPeriod,
        kind: inner ? '内部核算单' : '客户账单',
        docKind: '正数',
        state: '已生成',
        billId: '',
        invoiced: false,
        invoiceNo: '',
        pushedAt: '',
        redOf: '',
        supDiff: 0,
        supDiffReason: '—',
        rate: inner ? 0 : this.feeRateOf(projectId),
        allocate,
        apAt: '',
        apNo: '',
        lines: []
      })
      evs.forEach((e) => {
        e.status = inner ? '已核算' : '已生成'
        e.billId = id
      })
      this.syncBillLinesFor(id)
      return id
    },
    createRedBill(projectId) {
      const reds = this.events.filter((e) => e.project === projectId && e.status === '待红冲')
      if (!reds.length) return ''
      const id = this.nextBillNo(reds[0].period)
      const original = this.bills.find((b) => b.project === projectId && b.kind !== '内部核算单' && b.docKind === '正数')
      this.bills.unshift({
        id,
        project: projectId,
        period: reds[0].period || today().slice(0, 7),
        kind: '客户账单',
        docKind: '红字',
        state: '已生成',
        billId: '',
        invoiced: false,
        invoiceNo: '',
        pushedAt: '',
        redOf: original ? original.id : '',
        supDiff: 0,
        supDiffReason: '—',
        rate: this.feeRateOf(projectId),
        allocate: '',
        apAt: '',
        apNo: '',
        lines: []
      })
      reds.forEach((e) => {
        e.status = '已红冲'
        e.billId = id
      })
      this.syncBillLinesFor(id)
      return id
    },
    pushBill(id) {
      const b = this.bills.find((x) => x.id === id)
      if (!b || b.kind === '内部核算单') return ''
      if (b.state !== '已生成') return b.billId || ''
      const rc = this.nextRcNo(b.period)
      b.state = '已推送'
      b.pushedAt = today()
      b.billId = rc
      this.events.filter((e) => e.billId === b.id).forEach((e) => {
        e.status = '已推送'
      })
      return rc
    },
    registerInvoice(id, no, date) {
      const b = this.bills.find((x) => x.id === id)
      if (!b) return false
      b.invoiced = true
      b.invoiceNo = no || `045${String(13000 + this.bills.length)}`
      b.invoiceDate = date || today()
      b.state = '已入账单'
      this.events.filter((e) => e.billId === b.id).forEach((e) => {
        e.status = '已入账单'
      })
      return true
    },
    registerCostDiff(id, diff, reason) {
      const b = this.bills.find((x) => x.id === id)
      if (!b || b.kind === '内部核算单') return false
      b.supDiff = Number(diff) || 0
      b.supDiffReason = reason || '—'
      return true
    },
    revertBill(id) {
      const b = this.bills.find((x) => x.id === id)
      if (!b) return { ok: false, message: '单据不存在' }
      if (b.invoiced) return { ok: false, message: `该单已开票（${b.invoiceNo}），只能红冲，不能撤回` }
      if (!['已生成', '已推送'].includes(b.state)) return { ok: false, message: `当前状态 ${b.state} 不可撤回` }
      this.events.filter((e) => e.billId === b.id).forEach((e) => {
        e.status = e.amount < 0 ? '待红冲' : '待出账'
        e.billId = ''
      })
      const idx = this.bills.indexOf(b)
      if (idx >= 0) this.bills.splice(idx, 1)
      return { ok: true, id }
    },
    lockInternalBill(id) {
      const b = this.bills.find((x) => x.id === id)
      if (!b || b.kind !== '内部核算单') return false
      b.state = '已归档'
      return true
    },
    pushAp(id) {
      const b = this.bills.find((x) => x.id === id)
      if (!b) return ''
      if (b.apAt) return b.apNo
      const seq = this.bills.filter((x) => x.apAt).length + 1
      b.apAt = today()
      b.apNo = `AP-${today().replace(/-/g, '').slice(0, 6)}-${pad(seq, 3)}`
      return b.apNo
    },

    /* ---------- 资金 ---------- */
    recharge(customerId, amount, data = {}) {
      const p = this.prepay.find((x) => x.customerId === customerId)
      const n = Number(amount) || 0
      if (p) p.add += n
      if (n > 0) {
        this.fundLogs.unshift({
          id: `RCG-${pad(this.fundLogs.length + 1, 3)}`,
          type: '客户充值',
          customerId,
          amount: n,
          date: data.date || today(),
          bankSerial: data.bankSerial || '—',
          note: data.note || ''
        })
      }
    },
    paySupplier(vendor, amount, data = {}) {
      const n = Number(amount) || 0
      if (n <= 0) return false
      this.fundLogs.unshift({
        id: `PAY-${pad(this.fundLogs.length + 1, 3)}`,
        type: '供应商付款',
        vendor,
        amount: n,
        date: data.date || today(),
        bankAccount: data.bankAccount || '基本户',
        note: data.note || ''
      })
      let remaining = n
      this.commissions.forEach((c, idx) => {
        if (c.vendor !== vendor || c.state === '已支付' || remaining <= 0) return
        if (c.state === '待确认') this.confirmCommission(idx)
        if (remaining >= c.amt) {
          this.payCommission(idx)
          remaining -= c.amt
        }
      })
      return true
    }
  }
})
