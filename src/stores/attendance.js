import { defineStore } from 'pinia'
import {
  SHIFT_SEED, GROUP_SEED, SOURCE_SEED, LEAVE_TYPE_SEED, SHIFT_CYCLES_SEED,
  buildSchedules, leaveBalanceRows, buildSwapSeed
} from '@/views/attendance/data'

export const useAttendanceStore = defineStore('attendance', {
  state: () => ({
    shifts: SHIFT_SEED.map((s) => ({ ...s, segTimes: s.segTimes.map((x) => [...x]) })),
    groups: GROUP_SEED.map((g) => ({ ...g, ways: [...g.ways], places: [...g.places], wifi: [...g.wifi], cardTypes: [...(g.cardTypes || [])], assistants: [...(g.assistants || [])] })),
    sources: SOURCE_SEED.map((s) => ({ ...s })),
    leaveTypes: LEAVE_TYPE_SEED.map((t) => ({ ...t, tiers: t.tiers.map((x) => [...x]) })),
    schedules: {},
    cycles: SHIFT_CYCLES_SEED.map((c) => ({ ...c, days: [...c.days] })),
    swaps: [],
    seeded: false,
    recordOverrides: {},
    leaveAdjust: {},
    leaveTxns: [
      { id: 'LV-001', empNo: 'E1001', name: '陈嘉宁', type: '年假', amount: -1, reason: '请假审批通过', date: '2026-12-08', balance: 8 },
      { id: 'LV-002', empNo: 'E1003', name: '李娜', type: '调休', amount: 8, reason: '周末加班折算', date: '2026-12-06', balance: 16 },
      { id: 'LV-003', empNo: 'E1005', name: '赵强', type: '病假', amount: -1, reason: '请假审批通过', date: '2026-12-02', balance: 0 }
    ],
    punchExtras: []
  }),
  getters: {
    activeShifts: (state) => state.shifts.filter((s) => s.status === '启用')
  },
  actions: {
    ensureSeeded(employees) {
      if (this.seeded || !employees || !employees.length) return
      this.schedules = buildSchedules(employees)
      this.swaps = buildSwapSeed(employees, this.schedules)
      this.seeded = true
    },
    nextCycleId() {
      const max = this.cycles.reduce((m, c) => Math.max(m, Number(String(c.id).replace(/D/g, '')) || 0), 0)
      return 'CY' + String(max + 1).padStart(2, '0')
    },
    addCycle(payload) {
      const rec = { id: this.nextCycleId(), name: payload.name, days: [...(payload.days || [])] }
      this.cycles.push(rec)
      return rec
    },
    updateCycle(id, payload) {
      const c = this.cycles.find((x) => x.id === id)
      if (c) {
        if (payload.name != null) c.name = payload.name
        if (payload.days) c.days = [...payload.days]
      }
      return c
    },
    removeCycle(id) {
      this.groups.forEach((g) => { if (g.defaultCycleId === id) g.defaultCycleId = '' })
      this.cycles = this.cycles.filter((c) => c.id !== id)
    },
    setDefaultCycle(groupId, cycleId) {
      const g = this.groups.find((x) => x.id === groupId)
      if (g) g.defaultCycleId = cycleId
    },
    applyCycleToSchedules(groupId, cycle, from, empNos, dates) {
      const c = this.cycles.find((x) => x.id === cycle) || this.cycles[0]
      if (!c) return { count: 0, people: 0 }
      const use = new Set(empNos)
      const map = {}
      let count = 0
      dates.filter((d) => d >= from).forEach((d) => {
        use.forEach((no) => {
          const idx = dates.filter((x) => x >= from).indexOf(d)
          map[`${no}|${d}`] = c.days[idx % c.days.length]
          count++
        })
      })
      const useCount = use.size
      this.saveSchedule(map)
      return { count, people: useCount }
    },
    nextSwapId() {
      const max = this.swaps.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/D/g, '')) || 0), 0)
      const base = Math.max(max, 202612000)
      return 'DB' + String(base + 1)
    },
    addSwap(payload) {
      const rec = {
        id: this.nextSwapId(),
        applicant: payload.applicant, target: payload.target,
        applicantName: payload.applicantName || '', targetName: payload.targetName || '',
        date: payload.date, backDate: payload.backDate || '',
        aShift: payload.aShift || '', bShift: payload.bShift || '',
        reason: payload.reason || '', status: '待对方确认',
        createdAt: payload.createdAt || '2026-12-14 10:30',
        logs: [{ at: payload.createdAt || '2026-12-14 10:30', text: `${payload.applicantName || payload.applicant}发起调班申请，等待${payload.targetName || payload.target}确认` }]
      }
      this.swaps.unshift(rec)
      return rec
    },
    pushSwapLog(r, text) {
      if (!r) return
      r.logs = r.logs || []
      r.logs.push({ at: '2026-12-14 10:35', text })
    },
    confirmSwap(id) {
      const r = this.swaps.find((x) => x.id === id)
      if (!r || r.status !== '待对方确认') return null
      r.status = '待审批'
      this.pushSwapLog(r, `${r.targetName || r.target}已确认，等待排班负责人审批`)
      return r
    },
    approveSwap(id) {
      const r = this.swaps.find((x) => x.id === id)
      if (!r || r.status !== '待审批') return null
      const backDate = r.backDate || r.date
      const aKey = `${r.applicant}|${r.date}`
      const bKey = `${r.target}|${backDate}`
      const aNow = this.schedules[aKey] || ''
      const bNow = this.schedules[bKey] || ''
      const aShift = r.aShift || aNow
      const bShift = r.bShift || bNow
      this.saveSchedule({ [aKey]: bShift, [bKey]: aShift })
      r.aShift = aShift
      r.bShift = bShift
      r.status = '已通过'
      this.pushSwapLog(r, '排班负责人审批通过，班次已互换')
      return r
    },
    rejectSwap(id) {
      const r = this.swaps.find((x) => x.id === id)
      if (!r || r.status !== '待审批') return null
      r.status = '已驳回'
      this.pushSwapLog(r, '排班负责人驳回了调班申请')
      return r
    },
    cancelSwap(id) {
      const r = this.swaps.find((x) => x.id === id)
      if (!r || !['待对方确认', '待审批'].includes(r.status)) return null
      r.status = '已撤销'
      this.pushSwapLog(r, `${r.applicantName || r.applicant}撤销了调班申请`)
      return r
    },
    deleteSwap(id) {
      const r = this.swaps.find((x) => x.id === id)
      if (!r) return null
      if (r.status === '已通过') {
        const backDate = r.backDate || r.date
        this.saveSchedule({
          [`${r.applicant}|${r.date}`]: r.aShift || '',
          [`${r.target}|${backDate}`]: r.bShift || ''
        })
      }
      this.swaps = this.swaps.filter((x) => x.id !== id)
      return r
    },
    saveSchedule(map) {
      this.schedules = { ...this.schedules, ...map }
    },
    resetMonth(employees) {
      this.schedules = buildSchedules(employees)
    },
    shiftByCode(code) {
      return this.shifts.find((s) => s.code === code) || null
    },
    addShift(payload) {
      this.shifts.push({ ...payload, segTimes: (payload.segTimes || []).map((x) => [...x]) })
    },
    updateShift(code, payload) {
      const s = this.shifts.find((x) => x.code === code)
      if (s) Object.assign(s, payload)
    },
    toggleShift(code) {
      const s = this.shifts.find((x) => x.code === code)
      if (s) s.status = s.status === '启用' ? '停用' : '启用'
      return s
    },
    removeShift(code) {
      this.shifts = this.shifts.filter((s) => s.code !== code)
    },
    addGroup(payload) {
      const id = Math.max(0, ...this.groups.map((g) => g.id)) + 1
      this.groups.push({ ...payload, id })
      return id
    },
    updateGroup(id, payload) {
      const g = this.groups.find((x) => x.id === id)
      if (g) Object.assign(g, payload)
    },
    removeGroup(id) {
      this.groups = this.groups.filter((g) => g.id !== id)
    },
    addSource(payload) {
      const id = Math.max(0, ...this.sources.map((s) => s.id)) + 1
      this.sources.push({ ...payload, id })
    },
    toggleSource(id) {
      const s = this.sources.find((x) => x.id === id)
      if (s) s.status = s.status === '已启用' ? '停用' : '已启用'
      return s
    },
    syncSource(id) {
      const s = this.sources.find((x) => x.id === id)
      if (!s) return null
      if (s.status === '未授权') return { blocked: true, message: '该来源尚未授权，无法同步' }
      s.lastSync = '2026-12-14 10:26'
      s.today = '0 / 100%'
      return { blocked: false }
    },
    saveRecord(key, patch) {
      this.recordOverrides[key] = { ...(this.recordOverrides[key] || {}), ...patch }
    },
    addLeaveType(payload) {
      this.leaveTypes.push({ ...payload, tiers: payload.tiers || [] })
    },
    updateLeaveType(code, payload) {
      const t = this.leaveTypes.find((x) => x.code === code)
      if (t) Object.assign(t, payload)
    },
    toggleLeaveType(code) {
      const t = this.leaveTypes.find((x) => x.code === code)
      if (t) t.status = t.status === '启用' ? '停用' : '启用'
      return t
    },
    adjustLeave(empNo, field, amount, reason, employees) {
      const key = `${empNo}:${field}`
      this.leaveAdjust[key] = (this.leaveAdjust[key] || 0) + Number(amount || 0)
      const emp = (employees || []).find((e) => e.no === empNo)
      this.leaveTxns.unshift({
        id: `LV-${String(this.leaveTxns.length + 1).padStart(3, '0')}`,
        empNo,
        name: emp ? emp.name : empNo,
        type: field,
        amount: Number(amount || 0),
        reason: reason || '手工调整',
        date: '2026-12-14',
        balance: amount
      })
    },
    balances(employees) {
      const rows = leaveBalanceRows(employees)
      return rows.map((r) => ({
        ...r,
        annualTotal: r.annualTotal + (this.leaveAdjust[`${r.empNo}:年假`] || 0),
        compTotal: r.compTotal + (this.leaveAdjust[`${r.empNo}:调休`] || 0)
      }))
    }
  }
})
