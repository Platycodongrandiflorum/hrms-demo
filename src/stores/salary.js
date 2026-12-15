import { defineStore } from 'pinia'
import {
  buildItems, ITEM_CATEGORIES, GROUP_SEED, buildRun, groupIdOfEmp, calcPayslip,
  EXT_PAY_SEED, SLIP_BATCH_SEED, recalcPayslipRow, recalcRun, recomputeBill,
  nextBillCode, billSvcFee, billPushable, billCanRevert, billPlanBlock, billOpenRuns,
  billSourceRows, clientById, planById, perfResultOf, PERF_BATCH, extNextNo,
  round2, dimText
} from '@/views/salary/seed'

const NOW = '2026-12-15 10:20'

function syncGroupLegacy(g) {
  g.dim = g.dim || 'company'
  g.memberRule = dimText(g)
  g.taxMode = g.taxCycle || g.taxMode || '次月报税'
  g.ruleMode = g.mode === 'Excel' ? 'Excel 配置' : '页面公式'
  g.ruleDesc = g.sheet || g.ruleDesc || '有绩效奖金版'
  g.billingType = g.dim
  g.customer = g.clientName || ''
  g.company = g.company || '北京正华中天企业管理有限公司'
  g.runCount = g.runCount != null ? g.runCount : (g.runs || 0)
  g.runs = g.runCount
  return g
}

export const useSalaryStore = defineStore('salary', {
  state: () => ({
    items: buildItems(),
    categories: ITEM_CATEGORIES.map((c) => ({ ...c })),
    groups: GROUP_SEED.map((g) => syncGroupLegacy({ ...g, depts: [...(g.depts || [])], people: [...(g.people || [])], exclude: [...(g.exclude || [])] })),
    runs: [],
    seeded: false,
    bills: [],
    slips: SLIP_BATCH_SEED.map((s) => ({ ...s })),
    extPays: EXT_PAY_SEED.map((x) => ({ ...x })),
    billSeq: 1,
    billFloor: {},
    perfCfg: { batchId: PERF_BATCH.id, onlyPublished: true, manualAllow: true, overwrite: false, fallback: true }
  }),
  getters: {
    categoryCounts(state) {
      const map = {}
      state.categories.forEach((c) => {
        map[c.name] = state.items.filter((i) => i.category === c.name).length
      })
      return map
    },
    categoryCountById(state) {
      const map = {}
      state.categories.forEach((c) => {
        map[c.id] = state.items.filter((i) => i.cat === c.id).length
      })
      return map
    }
  },
  actions: {
    ensureSeeded(employees) {
      if (this.seeded || !employees || !employees.length) return
      const enabled = this.groups.filter((g) => g.status === '启用')
      const nov = '2026-11'
      const oct = '2026-10'
      const dec = '2026-12'

      const novRuns = enabled.map((g, i) => {
        const r = buildRun(nov, g, employees, `2026-12-09 17:${String(10 + i * 6).padStart(2, '0')}`)
        r.status = '已锁定'
        r.lockedAt = `2026-12-10 09:${String(10 + i * 6).padStart(2, '0')}`
        r.operator = '黄丽娜'
        return r
      })
      const octGroups = [5, 4, 2].map((id) => this.groups.find((g) => g.id === id)).filter(Boolean)
      const octRuns = octGroups.map((g, i) => {
        const r = buildRun(oct, g, employees, `2026-11-09 16:${String(20 + i * 5).padStart(2, '0')}`)
        r.status = '已锁定'
        r.lockedAt = `2026-11-10 09:${String(5 + i * 5).padStart(2, '0')}`
        r.operator = '黄丽娜'
        return r
      })
      // 本月（2026-12）总部月薪制已计算未锁定，便于直接进入算薪工作区
      const decGroup = this.groups.find((g) => g.id === 5)
      const decRun = buildRun(dec, decGroup, employees, '2026-12-14 10:30')
      decRun.status = '已计算'
      this.runs = [decRun, ...novRuns, ...octRuns]

      const paidRead = [0.79, 0.9, 0.86, 1]
      this.slips.forEach((s, idx) => {
        const run = this.runs.find((r) => r.period === s.period && r.groupId === s.groupId)
        if (run) {
          s.count = run.count
          if (s.status === '已发送') {
            s.sent = run.count
            s.read = Math.round(run.count * paidRead[idx % paidRead.length])
          }
        }
      })
      // 2026-11 有一条草稿批次，模拟未发送
      if (!this.slips.some((s) => s.period === '2026-11' && s.groupId === 3)) {
        const draftRun = this.runs.find((r) => r.period === '2026-11' && r.groupId === 3)
        this.slips.unshift({
          id: 99, period: '2026-11', groupId: 3, groupName: '工厂时薪制', count: draftRun ? draftRun.count : 0,
          sent: 0, read: 0, status: '草稿', sendTime: '', channel: ''
        })
      }
      // 2026-12 总部月薪制草稿批次
      this.slips.unshift({
        id: 100, period: dec, groupId: 5, groupName: '总部月薪制', count: decRun.count,
        sent: 0, read: 0, status: '草稿', sendTime: '', channel: ''
      })

      // 账单种子（新结构，覆盖 2026-11 / 2026-10）
      const mkBill = (code, type, period, groupIds, status, extra = {}) => {
        const base = {
          id: 'B-' + code,
          code,
          type,
          period,
          groupIds,
          clientId: '',
          clientName: '',
          planId: '',
          planCode: '',
          planName: '',
          planVer: '',
          planCity: '',
          status,
          createdAt: '',
          creator: '黄丽娜',
          confirmedAt: '',
          confirmer: '',
          voidReason: '',
          voidAt: '',
          settleCode: '',
          settleStatus: '',
          pushAt: '',
          pushVer: 0,
          batchNo: '',
          batchAt: '',
          serviceFee: 0,
          ...extra
        }
        if (type === 'client') {
          const g = this.groups.find((x) => x.id === groupIds[0])
          if (g) {
            const p = planById(g.planId)
            const c = clientById(g.clientId)
            Object.assign(base, {
              clientId: g.clientId, clientName: c ? c.short : g.clientName,
              planId: g.planId, planCode: g.planCode, planName: g.planName, planVer: g.planVer, planCity: g.planCity
            })
            if (p) base.serviceFee = round2(billSvcFee({ ...base, people: 0 }))
          }
        }
        recomputeBill(base, this.runs)
        if (type === 'client') base.serviceFee = billSvcFee(base)
        return base
      }

      const bills = [
        mkBill('CB-2026-11-001', 'company', nov, [3], '已作废', {
          createdAt: '2026-12-09 18:10', voidReason: '薪资组薪资项调整后重新生成', voidAt: '2026-12-10 09:40'
        }),
        mkBill('CB-2026-11-002', 'company', nov, [5, 4], '已确认', {
          createdAt: '2026-12-10 10:10', confirmedAt: '2026-12-10 11:05', confirmer: '周敏'
        }),
        mkBill('CB-2026-11-003', 'client', nov, [2], '已推送', {
          createdAt: '2026-12-10 10:12', confirmedAt: '2026-12-10 11:08', confirmer: '周敏',
          settleCode: 'CB-2026-11-003', settleStatus: '待开票', pushAt: '2026-12-10 14:20', pushVer: 1
        }),
        mkBill('CB-2026-11-004', 'company', nov, [3], '待确认', {
          createdAt: '2026-12-10 10:15'
        }),
        mkBill('CB-2026-10-001', 'company', oct, [5, 4, 2], '已确认', {
          createdAt: '2026-11-10 10:20', confirmedAt: '2026-11-10 11:00', confirmer: '周敏'
        })
      ]
      this.bills = bills
      this.billSeq = 5
      this.billFloor = { '2026-11': 4, '2026-10': 1 }

      // 外部计提：已导入的补凭证号（种子已带）
      this.seeded = true
    },

    groupMembers(groupId, employees) {
      return employees.filter((e) => groupIdOfEmp(e) === groupId)
    },
    runBy(period, groupId) {
      return this.runs.find((r) => r.period === period && r.groupId === groupId) || null
    },
    runPayroll(period, groupId, employees) {
      const group = this.groups.find((g) => g.id === groupId)
      if (!group) return null
      const idx = this.runs.findIndex((r) => r.period === period && r.groupId === groupId)
      if (idx >= 0 && this.runs[idx].status === '已锁定') return { locked: true, run: this.runs[idx] }
      const run = buildRun(period, group, employees, NOW)
      run.status = '已计算'
      if (idx >= 0) {
        this.runs.splice(idx, 1, run)
      } else {
        this.runs.unshift(run)
        group.runCount = (group.runCount || 0) + 1
        group.runs = group.runCount
      }
      return { locked: false, run }
    },
    setRunLock(runId, locked) {
      const run = this.runs.find((r) => r.id === runId)
      if (!run) return null
      run.status = locked ? '已锁定' : '已计算'
      run.lockedAt = locked ? NOW : ''
      run.operator = '黄丽娜'
      return run
    },
    recalcRun(runId) {
      const run = this.runs.find((r) => r.id === runId)
      if (!run) return null
      run.payslips.forEach((p) => recalcPayslipRow(p))
      return recalcRun(run)
    },
    updatePayslip(runId, empNo, patch) {
      const run = this.runs.find((r) => r.id === runId)
      if (!run) return null
      const p = run.payslips.find((x) => x.empNo === empNo)
      if (!p) return null
      Object.assign(p, patch)
      recalcPayslipRow(p)
      recalcRun(run)
      return p
    },
    removeRunRow(runId, empNo) {
      const run = this.runs.find((r) => r.id === runId)
      if (!run) return false
      const i = run.payslips.findIndex((x) => x.empNo === empNo)
      if (i < 0) return false
      run.payslips.splice(i, 1)
      recalcRun(run)
      return true
    },
    addRunRow(runId, employees, empNo, permanent) {
      const run = this.runs.find((r) => r.id === runId)
      if (!run) return null
      if (run.payslips.some((x) => x.empNo === empNo)) return null
      const group = this.groups.find((g) => g.id === run.groupId)
      const emp = employees.find((e) => e.no === empNo)
      if (!group || !emp) return null
      // 用该薪资组口径重新计算该员工
      const p = calcPayslip(emp, run.period, group)
      run.payslips.push(p)
      recalcRun(run)
      if (permanent && !(group.people || []).includes(emp.no)) {
        group.people = [...(group.people || []), emp.no]
        group.count = (group.count || 0) + 1
      }
      return p
    },
    applyPerfSync(runId, cfg) {
      const run = this.runs.find((r) => r.id === runId)
      if (!run) return { synced: 0, skipped: 0, total: 0, amount: 0 }
      Object.assign(this.perfCfg, cfg)
      let synced = 0
      let skipped = 0
      let amount = 0
      run.payslips.forEach((p) => {
        const r = perfResultOf(p.empNo)
        const usable = r && r.status === 'published' && r.score != null
        if (!usable) {
          if (cfg.onlyPublished || !cfg.fallback) { skipped += 1; return }
          if (cfg.manualAllow && p.perfCoefManual && !cfg.overwrite) { skipped += 1; return }
          const before = p.perf
          p.perfCoef = 1.0
          p.perfCoefSource = 'fallback'
          p.perfCoefGrade = '—'
          p.perfCoefScore = null
          p.perfCoefManual = false
          recalcPayslipRow(p)
          synced += 1
          amount += p.perf - before
          return
        }
        if (cfg.manualAllow && p.perfCoefManual && !cfg.overwrite) { skipped += 1; return }
        const before = p.perf
        p.perfCoef = r.coef
        p.perfCoefSource = 'perf'
        p.perfCoefGrade = r.grade
        p.perfCoefScore = r.score
        p.perfCoefManual = false
        recalcPayslipRow(p)
        synced += 1
        amount += p.perf - before
      })
      recalcRun(run)
      return { synced, skipped, total: run.payslips.length, amount: round2(amount) }
    },

    /* ---------------- 账单 ---------------- */
    openRuns(period) {
      return billOpenRuns(period, this.runs, this.bills)
    },
    createBill({ type, period, groupIds, clientId, planId }) {
      const ids = (groupIds || []).map(Number)
      if (!ids.length) return { ok: false, message: '请选择需要出账的薪资组' }
      const open = billOpenRuns(period, this.runs, this.bills).map((r) => r.groupId)
      if (ids.some((g) => !open.includes(g))) return { ok: false, message: '所选薪资组中存在已被出账或未锁定的记录，请刷新后重试' }
      if (type === 'client') {
        if (!clientId || !planId) return { ok: false, message: '请选择客户与服务方案' }
        const block = billPlanBlock(planId)
        if (block) return { ok: false, message: block }
      }
      const code = nextBillCode(period, this.bills, this.billFloor[period] || 0)
      const codeNo = Number(String(code).slice(-3)) || 0
      this.billSeq += 1
      this.billFloor = { ...this.billFloor, [period]: Math.max(this.billFloor[period] || 0, codeNo) }
      let clientName = ''
      let plan = null
      if (type === 'client') {
        const c = clientById(clientId)
        clientName = c ? c.short : ''
        plan = planById(planId)
      }
      const bill = {
        id: 'B-' + code + '-' + Date.now(),
        code,
        type,
        period,
        groupIds: ids,
        clientId: type === 'client' ? clientId : '',
        clientName,
        planId: type === 'client' ? planId : '',
        planCode: plan ? plan.code : '',
        planName: plan ? plan.name : '',
        planVer: plan ? plan.version : '',
        planCity: plan ? plan.city : '',
        status: '待确认',
        createdAt: NOW,
        creator: '黄丽娜',
        confirmedAt: '',
        confirmer: '',
        voidReason: '',
        voidAt: '',
        settleCode: '',
        settleStatus: '',
        pushAt: '',
        pushVer: 0,
        batchNo: '',
        batchAt: '',
        serviceFee: 0,
        people: 0,
        gross: 0,
        amount: 0
      }
      recomputeBill(bill, this.runs)
      if (type === 'client') bill.serviceFee = billSvcFee(bill)
      this.bills.unshift(bill)
      return { ok: true, bill }
    },
    confirmBill(billId) {
      const b = this.bills.find((x) => x.id === billId)
      if (!b) return { ok: false, message: '账单不存在' }
      if (b.status !== '待确认') return { ok: false, message: '仅待确认账单可确认' }
      b.status = '已确认'
      b.confirmedAt = NOW
      b.confirmer = '黄丽娜'
      return { ok: true, bill: b }
    },
    deleteBill(billId) {
      const i = this.bills.findIndex((x) => x.id === billId)
      if (i < 0) return { ok: false, message: '账单不存在' }
      if (this.bills[i].status !== '待确认') return { ok: false, message: '仅待确认账单可删除' }
      this.bills.splice(i, 1)
      return { ok: true }
    },
    voidBill(billId, reason) {
      const b = this.bills.find((x) => x.id === billId)
      if (!b) return { ok: false, message: '账单不存在' }
      if (b.status !== '已确认') return { ok: false, message: '仅已确认账单可作废' }
      if (!String(reason || '').trim()) return { ok: false, message: '请填写作废原因' }
      b.status = '已作废'
      b.voidReason = String(reason).trim()
      b.voidAt = NOW
      return { ok: true, bill: b }
    },
    pushBill(billId) {
      const b = this.bills.find((x) => x.id === billId)
      if (!b) return { ok: false, message: '账单不存在' }
      if (!billPushable(b)) return { ok: false, message: '仅客户薪资账单且已确认状态可推送结算单' }
      if (!(b.groupIds || []).length) return { ok: false, message: '账单来源薪资组已不存在' }
      const block = billPlanBlock(b.planId)
      if (block) return { ok: false, message: block }
      const rows = billSourceRows(b, this.runs)
      if (!rows.length || rows.some((r) => r.status !== '已锁定')) return { ok: false, message: '来源薪资组未锁定，不能推送结算单' }
      const people = rows.reduce((s, r) => s + (r.people != null ? r.people : r.count), 0)
      const amount = round2(rows.reduce((s, r) => s + r.gross, 0))
      if (people !== b.people || Math.abs(amount - b.amount) > 0.01) {
        return { ok: false, message: '来源算薪结果已变更，请先重新生成账单' }
      }
      b.status = '已推送'
      b.settleCode = b.code
      b.settleStatus = '待开票'
      b.pushAt = NOW
      b.pushVer = (b.pushVer || 0) + 1
      b.serviceFee = billSvcFee(b)
      return { ok: true, bill: b }
    },
    revertBill(billId) {
      const b = this.bills.find((x) => x.id === billId)
      if (!b) return { ok: false, message: '账单不存在' }
      const chk = billCanRevert(b)
      if (!chk.ok) return { ok: false, message: chk.reason === '—' ? '当前状态不能撤回结算单' : chk.reason }
      b.status = '已确认'
      b.settleCode = ''
      b.settleStatus = ''
      b.pushAt = ''
      b.batchNo = ''
      b.batchAt = ''
      b.serviceFee = 0
      return { ok: true, bill: b }
    },
    regenBill(billId) {
      const b = this.bills.find((x) => x.id === billId)
      if (!b) return { ok: false, message: '账单不存在' }
      if (b.status !== '待确认') return { ok: false, message: '仅待确认账单可重新生成' }
      recomputeBill(b, this.runs)
      if (b.type === 'client') b.serviceFee = billSvcFee(b)
      b.createdAt = NOW
      b.creator = '黄丽娜'
      return { ok: true, bill: b }
    },

    /* ---------------- 工资条 ---------------- */
    ensureSlipBatch(period, groupId, groupName, count) {
      let batch = this.slips.find((s) => s.period === period && s.groupId === groupId)
      if (!batch) {
        batch = {
          id: Math.max(0, ...this.slips.map((s) => s.id)) + 1,
          period, groupId, groupName, count, sent: 0, read: 0, status: '草稿', sendTime: '', channel: ''
        }
        this.slips.unshift(batch)
      } else {
        batch.groupName = groupName
        batch.count = count
      }
      return batch
    },
    sendSlips(batchId, channelOrOpts) {
      const s = this.slips.find((x) => x.id === batchId)
      if (!s) return null
      const channel = typeof channelOrOpts === 'string' ? channelOrOpts : ((channelOrOpts && channelOrOpts.channel) || '钉钉工作通知')
      s.status = '已发送'
      s.sent = s.count
      s.read = s.count > 0 ? Math.round(s.count * 0.6) : 0
      s.sendTime = NOW
      s.channel = channel
      return s
    },
    resendSlips(batchId, channel) {
      const s = this.slips.find((x) => x.id === batchId)
      if (!s) return null
      s.status = '已发送'
      s.sent = s.count
      s.read = 0
      s.sendTime = NOW
      s.channel = channel || s.channel || '钉钉工作通知'
      return s
    },
    revokeSlips(batchId) {
      const s = this.slips.find((x) => x.id === batchId)
      if (!s) return null
      s.status = '草稿'
      s.sent = 0
      s.sendTime = ''
      s.channel = ''
      return s
    },
    sendAllDrafts(channel) {
      const drafts = this.slips.filter((s) => s.status === '草稿')
      drafts.forEach((s) => this.sendSlips(s.id, channel || '钉钉工作通知'))
      return drafts.length
    },

    /* ---------------- 外部计提 ---------------- */
    importExtPay(id) {
      const p = this.extPays.find((x) => x.id === id)
      if (!p || p.status === '已导入') return null
      p.prNo = extNextNo(this.extPays, p.period)
      p.status = '已导入'
      p.voucher = p.prNo
      return p
    },
    importExtPays(ids) {
      const pending = this.extPays.filter((x) => ids.includes(x.id) && x.status === '待导入')
      const byPeriod = {}
      pending.forEach((p) => { (byPeriod[p.period] = byPeriod[p.period] || []).push(p) })
      const result = {}
      Object.keys(byPeriod).forEach((period) => {
        const prNo = extNextNo(this.extPays, period)
        byPeriod[period].forEach((p) => {
          p.prNo = prNo
          p.status = '已导入'
          p.voucher = prNo
        })
        result[period] = prNo
      })
      return { count: pending.length, map: result }
    },

    /* ---------------- 薪资项 / 类别 ---------------- */
    addItem(payload) {
      const nums = this.items.map((i) => Number(String(i.id).replace(/\D/g, '')) || 0)
      const id = 'I' + String(Math.max(0, ...nums) + 1).padStart(2, '0')
      const cat = this.categories.find((c) => c.name === payload.category || c.id === payload.cat)
      const item = {
        id,
        cat: cat ? cat.id : 'c1',
        category: cat ? cat.name : payload.category,
        name: payload.name,
        code: payload.code,
        type: payload.type || '数字',
        source: payload.source || '导入',
        builtin: false,
        formula: payload.formula || '',
        used: payload.used !== false,
        taxable: payload.taxable !== false,
        tax: payload.taxable !== false ? '是' : '否',
        dec: Number(payload.dec) || 0,
        remark: payload.remark || '',
        status: payload.used !== false ? '已使用' : '未使用'
      }
      this.items.push(item)
      return item
    },
    updateItem(idOrCode, payload) {
      const item = this.items.find((i) => i.id === idOrCode || i.code === idOrCode)
      if (!item) return null
      const cat = payload.category ? this.categories.find((c) => c.name === payload.category || c.id === payload.cat) : null
      Object.assign(item, payload)
      if (cat) { item.cat = cat.id; item.category = cat.name }
      item.tax = item.taxable ? '是' : '否'
      item.status = item.used ? '已使用' : '未使用'
      return item
    },
    toggleItemUsed(id) {
      const item = this.items.find((i) => i.id === id)
      if (!item || item.builtin) return null
      item.used = !item.used
      item.status = item.used ? '已使用' : '未使用'
      return item
    },
    addCategory(payload) {
      const p = typeof payload === 'string' ? { name: payload } : payload
      const name = String(p.name || '').trim()
      if (!name) return { ok: false, message: '请填写类别名称' }
      if (this.categories.some((c) => c.name === name)) return { ok: false, message: '已有同名薪资项类别' }
      const id = 'c' + (Math.max(0, ...this.categories.map((c) => Number(String(c.id).replace(/\D/g, '')) || 0)) + 1)
      const cat = { id, name, builtin: false, desc: p.desc || '' }
      this.categories.push(cat)
      return { ok: true, category: cat }
    },
    updateCategory(idOrName, payload) {
      const c = this.categories.find((x) => x.id === idOrName || x.name === idOrName)
      if (!c) return { ok: false, message: '类别不存在' }
      const name = String(payload.name || '').trim()
      if (!name) return { ok: false, message: '请填写类别名称' }
      if (c.builtin && name !== c.name) return { ok: false, message: '内置类别不能改名' }
      if (this.categories.some((x) => x.id !== c.id && x.name === name)) return { ok: false, message: '已有同名薪资项类别' }
      const oldName = c.name
      c.name = name
      c.desc = payload.desc != null ? payload.desc : c.desc
      if (oldName !== name) {
        this.items.forEach((i) => { if (i.category === oldName) i.category = name })
      }
      return { ok: true, category: c }
    },
    removeCategory(idOrName) {
      const c = this.categories.find((x) => x.id === idOrName || x.name === idOrName)
      if (!c) return { ok: false, message: '类别不存在' }
      if (c.builtin) return { ok: false, message: '内置类别不可删除' }
      const used = this.items.filter((i) => i.cat === c.id || i.category === c.name)
      if (used.length) return { ok: false, message: `该类别下还有 ${used.length} 个薪资项，请先迁移或删除后再删除类别`, count: used.length, items: used }
      this.categories = this.categories.filter((x) => x.id !== c.id)
      return { ok: true }
    },

    /* ---------------- 薪资组 ---------------- */
    addGroup(payload) {
      const id = Math.max(0, ...this.groups.map((g) => g.id)) + 1
      const g = syncGroupLegacy({
        ...payload,
        id,
        people: [...(payload.people || [])],
        depts: [...(payload.depts || [])],
        exclude: [...(payload.exclude || [])],
        runCount: 0,
        runs: 0,
        createdAt: NOW,
        creator: '黄丽娜'
      })
      this.groups.push(g)
      return id
    },
    updateGroup(id, payload) {
      const g = this.groups.find((x) => x.id === id)
      if (!g) return null
      Object.assign(g, payload)
      syncGroupLegacy(g)
      return g
    },
    removeGroup(id) {
      if (this.runs.some((r) => r.groupId === id)) return { ok: false, message: '该薪资组已有核算记录，不能删除，可停用' }
      this.groups = this.groups.filter((g) => g.id !== id)
      return { ok: true }
    },
    copyGroup(id) {
      const g = this.groups.find((x) => x.id === id)
      if (!g) return null
      const copy = syncGroupLegacy({
        ...g,
        id: Math.max(0, ...this.groups.map((x) => x.id)) + 1,
        name: `${g.name}（副本）`,
        code: `${g.code}-C`,
        status: '停用',
        people: [...(g.people || [])],
        depts: [...(g.depts || [])],
        exclude: [...(g.exclude || [])],
        createdAt: NOW,
        creator: '黄丽娜',
        runCount: 0,
        runs: 0
      })
      this.groups.push(copy)
      return copy
    }
  }
})
