import { defineStore } from 'pinia'
import {
  PROJECTS, SITES, EXPENSES, ALLOC_RULES, ALLOC_ADJUSTMENTS, EXPENSE_CATS,
  ALLOC_RESULTS, ALLOC_VOIDED, round2, expTotal, runAlloc
} from '@/data/business'

function pad(n, w = 2) { return String(n).padStart(w, '0') }
function nowStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function nextSeq(list, prefix) {
  const nums = list
    .map((x) => String(x.id || x.projectId || ''))
    .filter((x) => x.startsWith(prefix))
    .map((x) => Number(x.slice(prefix.length).replace(/\D/g, '')) || 0)
  return Math.max(0, ...nums) + 1
}

function markMonthResultsStale(month, expenseId, stale) {
  ALLOC_RESULTS.forEach((r) => {
    if (r.month === month && (!expenseId || r.expenseId === expenseId)) r.stale = stale
  })
}

export const useBusinessStore = defineStore('business', {
  state: () => ({
    projects: PROJECTS,
    sites: SITES,
    expenses: EXPENSES,
    rules: ALLOC_RULES,
    categories: EXPENSE_CATS,
    adjustments: ALLOC_ADJUSTMENTS,
    allocResults: ALLOC_RESULTS,
    allocVoided: ALLOC_VOIDED,
    allocRuns: {
      '2026-08': { status: '已结账', at: '2026-08-30 18:00', by: '李静', closedAt: '2026-08-30 18:30', closedBy: '陈立', stale: false },
      '2026-09': { status: '已结账', at: '2026-09-30 18:00', by: '李静', closedAt: '2026-09-30 18:30', closedBy: '陈立', stale: false },
      '2026-10': { status: '待结账', at: '2026-10-31 18:20', by: '李静', stale: false }
    },
    currentUser: '陈立',
    revision: 0
  }),
  getters: {
    projectOptions: (s) => s.projects.map((p) => ({ id: p.projectId, name: p.name }))
  },
  actions: {
    addProject(payload) {
      const seq = nextSeq(this.projects, 'PRJ-')
      const projectId = payload.projectId || `PRJ-2026-${pad(seq, 4)}`
      this.projects.push({
        projectId,
        name: payload.name,
        customer: payload.customer,
        planId: payload.planId || '',
        bizType: payload.bizType || '劳务派遣',
        groupId: payload.groupId || '',
        headcount: Number(payload.headcount) || 0,
        status: payload.status || '执行中',
        owner: payload.owner || '',
        contractAmt: Number(payload.contractAmt) || 0,
        start: payload.start || '',
        end: payload.end || ''
      })
      this.revision++
      return projectId
    },
    updateProject(projectId, payload) {
      const p = this.projects.find((x) => x.projectId === projectId)
      if (!p) return
      Object.assign(p, payload, { headcount: Number(payload.headcount) || 0, contractAmt: Number(payload.contractAmt) || 0 })
      this.revision++
    },
    removeProject(projectId) {
      const i = this.projects.findIndex((x) => x.projectId === projectId)
      if (i >= 0) this.projects.splice(i, 1)
      this.revision++
    },

    addSite(payload) {
      const seq = nextSeq(this.sites, 'ST-')
      const id = `ST-${pad(seq, 4)}`
      this.sites.push({
        id, name: payload.name, city: payload.city, address: payload.address || '',
        area: Number(payload.area) || 0, usageArea: Number(payload.usageArea) || Number(payload.area) || 0,
        propertyType: payload.propertyType || '租赁', monthlyRent: Number(payload.monthlyRent) || 0,
        seatCapacity: Number(payload.seatCapacity) || 0, owner: payload.owner || '',
        status: payload.status || '使用中', startDate: payload.startDate || '',
        endDate: payload.endDate || '', groups: payload.groups || [], note: payload.note || ''
      })
      this.revision++
      return id
    },
    updateSite(id, payload) {
      const s = this.sites.find((x) => x.id === id)
      if (!s) return
      Object.assign(s, payload, {
        area: Number(payload.area) || 0, usageArea: Number(payload.usageArea) || 0,
        monthlyRent: Number(payload.monthlyRent) || 0, seatCapacity: Number(payload.seatCapacity) || 0
      })
      this.revision++
    },
    removeSite(id) {
      const i = this.sites.findIndex((x) => x.id === id)
      if (i >= 0) this.sites.splice(i, 1)
      this.revision++
    },
    voidSite(id) {
      const s = this.sites.find((x) => x.id === id)
      if (!s) return
      s.status = '停用'
      this.revision++
    },

    addExpense(payload) {
      const month = payload.month
      const prefix = `EX-${month.replace('-', '')}-`
      const seq = nextSeq(this.expenses.filter((e) => e.month === month), prefix)
      const id = payload.id || `${prefix}${pad(seq, 3)}`
      const cat = this.categories.find((c) => c.id === payload.categoryId)
      const costKind = payload.costKind || '期间费用'
      this.expenses.push({
        id, month, categoryId: payload.categoryId,
        amount: Number(payload.amount) || 0, taxAmount: Number(payload.taxAmount) || 0,
        siteId: payload.siteId || '', supplier: payload.supplier || '',
        costKind, projectId: costKind === '直接成本' ? (payload.projectId || '') : '',
        isAllocable: payload.isAllocable != null ? !!payload.isAllocable : (costKind !== '直接成本' && (cat ? !!cat.isAlloc : true)),
        payableId: payload.payableId || '', invoiceNo: payload.invoiceNo || '—',
        source: payload.source || '手工录入',
        createdBy: payload.createdBy || this.currentUser, createdAt: payload.createdAt || nowStr(),
        remark: payload.remark || '', version: 1, invalid: false
      })
      this.revision++
      return id
    },
    updateExpense(id, payload) {
      const e = this.expenses.find((x) => x.id === id)
      if (!e) return
      const prevMonth = e.month
      const changed = e.amount !== (Number(payload.amount) || 0) ||
        e.taxAmount !== (Number(payload.taxAmount) || 0) ||
        (e.siteId || '') !== (payload.siteId || '') ||
        e.categoryId !== payload.categoryId ||
        e.costKind !== payload.costKind ||
        (e.projectId || '') !== (payload.projectId || '') ||
        (payload.month && prevMonth !== payload.month)
      const cat = this.categories.find((c) => c.id === payload.categoryId)
      const costKind = payload.costKind || '期间费用'
      Object.assign(e, payload, {
        amount: Number(payload.amount) || 0, taxAmount: Number(payload.taxAmount) || 0,
        costKind, projectId: costKind === '直接成本' ? (payload.projectId || '') : '',
        isAllocable: costKind !== '直接成本' && (cat ? !!cat.isAlloc : true),
        invalid: changed ? true : e.invalid, version: (e.version || 1) + 1
      })
      if (changed) {
        markMonthResultsStale(prevMonth, e.id, true)
        markMonthResultsStale(e.month, e.id, true)
        const run = this.allocRuns[e.month]
        if (run) run.stale = true
        const prevRun = this.allocRuns[prevMonth]
        if (prevRun) prevRun.stale = true
      }
      this.revision++
      return changed
    },
    removeExpense(id) {
      const i = this.expenses.findIndex((x) => x.id === id)
      if (i < 0) return
      const e = this.expenses[i]
      this.expenses.splice(i, 1)
      markMonthResultsStale(e.month, e.id, true)
      if (this.allocRuns[e.month]) this.allocRuns[e.month].stale = true
      this.revision++
    },

    addRule(payload) {
      const seq = nextSeq(this.rules, 'AR-2026-')
      const id = `AR-2026-${pad(seq, 3)}`
      this.rules.push({
        id, name: payload.name, categoryId: payload.categoryId, basis: payload.basis,
        targetLevel: '项目', targetIds: payload.targetIds || [], siteIds: payload.siteIds || [],
        siteTargets: payload.siteTargets || {}, manualRatio: payload.manualRatio || {},
        quota: Number(payload.quota) || 0, priority: Number(payload.priority) || 50,
        effectiveFrom: payload.effectiveFrom || '2026-01', effectiveTo: payload.effectiveTo || '',
        status: payload.status || '生效', version: 1, updatedBy: payload.updatedBy || this.currentUser,
        updatedAt: nowStr(), note: payload.note || ''
      })
      this.revision++
      return id
    },
    updateRule(id, payload) {
      const r = this.rules.find((x) => x.id === id)
      if (!r) return
      Object.assign(r, payload, {
        targetIds: payload.targetIds || [], siteIds: payload.siteIds || [],
        siteTargets: payload.siteTargets != null ? payload.siteTargets : (r.siteTargets || {}),
        manualRatio: payload.manualRatio || {}, quota: Number(payload.quota) || 0,
        priority: Number(payload.priority) || r.priority,
        updatedBy: payload.updatedBy || this.currentUser,
        version: payload.version || (r.version || 1) + 1, updatedAt: nowStr()
      })
      this.revision++
    },
    removeRule(id) {
      const i = this.rules.findIndex((x) => x.id === id)
      if (i >= 0) this.rules.splice(i, 1)
      this.revision++
    },
    stopRule(id, by = '陈立') {
      const r = this.rules.find((x) => x.id === id)
      if (!r) return
      r.status = '停用'
      r.updatedBy = by
      r.updatedAt = nowStr()
      this.revision++
    },

    approveAdjustment(id, by = '陈立') {
      const a = this.adjustments.find((x) => x.id === id)
      if (!a) return
      a.status = '已批准'
      a.approvedBy = by
      a.approvedAt = nowStr()
      this.revision++
    },
    rejectAdjustment(id, by = '陈立') {
      const a = this.adjustments.find((x) => x.id === id)
      if (!a) return
      a.status = '已驳回'
      a.approvedBy = by
      a.approvedAt = nowStr()
      this.revision++
    },
    revokeAdjustment(id, by = '陈立') {
      const a = this.adjustments.find((x) => x.id === id)
      if (!a || (a.status !== '已批准' && a.status !== '待审批')) return
      a.status = '已驳回'
      a.approvedBy = by
      a.approvedAt = nowStr()
      a.revoked = true
      this.revision++
    },
    addAdjustment(payload) {
      const seq = nextSeq(this.adjustments, 'ADJ')
      const id = `ADJ${pad(seq, 4)}`
      this.adjustments.push({
        id, month: payload.month, expenseId: payload.expenseId,
        targetId: payload.targetId, categoryName: payload.categoryName || '',
        targetName: payload.targetName || '', systemAmount: round2(payload.systemAmount),
        delta: round2(payload.delta), peerTargetId: payload.peerTargetId || '',
        peerTargetName: payload.peerTargetName || '',
        reason: payload.reason, status: '待审批', createdBy: payload.createdBy || this.currentUser,
        createdAt: nowStr(), approvedBy: '', approvedAt: ''
      })
      this.revision++
      return id
    },
    /* 成对提交调整：调增一行同时调减承接行，保证费用总额不变 */
    submitAdjustmentPair(payload) {
      const { month, expenseId, targetId, peerId } = payload
      const at = nowStr()
      const by = payload.createdBy || this.currentUser
      for (let i = this.adjustments.length - 1; i >= 0; i--) {
        const a = this.adjustments[i]
        if (a.month === month && a.expenseId === expenseId && (a.targetId === targetId || a.targetId === peerId)) {
          this.adjustments.splice(i, 1)
        }
      }
      const seq = nextSeq(this.adjustments, 'ADJ')
      const gid = `ADJ${pad(seq, 4)}`
      const delta = round2(payload.delta)
      this.adjustments.push({
        id: gid, month, expenseId, targetId,
        categoryName: payload.categoryName, targetName: payload.targetName,
        systemAmount: round2(payload.systemAmount), delta,
        peerTargetId: peerId, peerTargetName: payload.peerTargetName,
        reason: payload.reason, status: '待审批',
        createdBy: by, createdAt: at, approvedBy: '', approvedAt: ''
      })
      this.adjustments.push({
        id: `ADJ${pad(seq + 1, 4)}`, month, expenseId, targetId: peerId,
        categoryName: payload.categoryName, targetName: payload.peerTargetName,
        systemAmount: round2(payload.peerAmount), delta: round2(-delta),
        peerTargetId: targetId, peerTargetName: payload.targetName,
        reason: payload.reason, status: '待审批',
        createdBy: by, createdAt: at, approvedBy: '', approvedAt: '', pairId: gid
      })
      this.revision++
      return gid
    },

    runAllocation(month, by = '陈立') {
      const rows = runAlloc(month)
      for (let i = ALLOC_RESULTS.length - 1; i >= 0; i--) {
        if (ALLOC_RESULTS[i].month === month) ALLOC_RESULTS.splice(i, 1)
      }
      rows.forEach((r) => ALLOC_RESULTS.push(r))
      for (let i = this.adjustments.length - 1; i >= 0; i--) {
        if (this.adjustments[i].month === month) this.adjustments.splice(i, 1)
      }
      this.expenses.filter((e) => e.month === month).forEach((e) => { e.invalid = false })
      const total = round2(rows.reduce((s, r) => s + r.allocAmount, 0))
      this.allocRuns[month] = { status: '待结账', at: nowStr(), by, total, stale: false }
      this.revision++
      return { total, rowCount: rows.length }
    },
    closeAllocation(month, by = '陈立') {
      if (this.allocRuns[month]) {
        this.allocRuns[month].status = '已结账'
        this.allocRuns[month].closedAt = nowStr()
        this.allocRuns[month].closedBy = by
        this.allocRuns[month].stale = false
      }
      this.revision++
    },
    voidAllocation(month, reason, by = '陈立') {
      const rows = ALLOC_RESULTS.filter((r) => r.month === month)
      const total = round2(rows.reduce((s, r) => s + r.allocAmount, 0))
      ALLOC_VOIDED.push({
        month, rowCount: rows.length, total, reason, by, at: nowStr(), status: '已作废'
      })
      for (let i = ALLOC_RESULTS.length - 1; i >= 0; i--) {
        if (ALLOC_RESULTS[i].month === month) ALLOC_RESULTS.splice(i, 1)
      }
      for (let i = this.adjustments.length - 1; i >= 0; i--) {
        if (this.adjustments[i].month === month) this.adjustments.splice(i, 1)
      }
      this.expenses.filter((e) => e.month === month).forEach((e) => { e.invalid = false })
      this.allocRuns[month] = { status: '已作废', at: '', by: '', voidedAt: nowStr(), voidBy: by, reason }
      this.revision++
      return total
    }
  }
})
