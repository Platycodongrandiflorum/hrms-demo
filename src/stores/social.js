import { defineStore } from 'pinia'
import {
  SOCIAL_PLANS, buildArchives, buildChanges, MAKEUP_BATCHES, buildMakeupDetails,
  buildLedger, INSURANCES, INSURANCE_RATES, isInsurable, planIdOf, orgOf,
  POLICY_VERSIONS, PLAN_OVERRIDES
} from '@/views/social/seed'

export const useSocialStore = defineStore('social', {
  state: () => ({
    plans: SOCIAL_PLANS.map((p) => ({ ...p, insurances: [...p.insurances] })),
    policyVersions: POLICY_VERSIONS.map((v) => ({ ...v, base: [...v.base], hf: [...v.hf] })),
    overrides: PLAN_OVERRIDES.map((o) => ({ ...o })),
    archives: [],
    changes: [],
    makeupBatches: MAKEUP_BATCHES.map((b) => ({ ...b })),
    makeupDetails: [],
    ledger: [],
    seeded: false,
    seq: 100
  }),
  getters: {
    planCounts(state) {
      const map = {}
      state.plans.forEach((p) => { map[p.id] = state.archives.filter((a) => a.planId === p.id).length })
      return map
    },
    archiveStats(state) {
      return {
        total: state.archives.length,
        active: state.archives.filter((a) => a.status === '在保').length,
        pending: state.archives.filter((a) => a.status === '待参保').length,
        stopped: state.archives.filter((a) => a.status === '停保').length,
        na: state.archives.filter((a) => a.status === '不适用').length,
        unlinked: state.archives.filter((a) => a.status === '未参保').length
      }
    },
    changeStats(state) {
      const done = (c) => ['已参保', '已减员', '已变更'].includes(c.status)
      return {
        pending: state.changes.filter((c) => c.status === '待确认').length,
        delayed: state.changes.filter((c) => c.status === '已推迟').length,
        done: state.changes.filter(done).length,
        month: state.changes.filter((c) => c.startMonth === '2026-10').length
      }
    },
    makeupStats(state) {
      const batches = state.makeupBatches
      return {
        batches: batches.length,
        doneBatches: batches.filter((b) => b.status === '已完成').length,
        pendingPersons: state.makeupDetails.filter((d) => d.status === '待补缴').length,
        imported: state.makeupDetails.filter((d) => d.status === '已登记').length,
        failed: state.makeupDetails.filter((d) => d.status === '登记失败').length,
        amount: batches.reduce((n, b) => n + b.amount, 0)
      }
    }
  },
  actions: {
    ensureSeeded(employees) {
      if (this.seeded || !employees || !employees.length) return
      this.archives = buildArchives(employees)
      this.changes = buildChanges(employees)
      this.makeupDetails = buildMakeupDetails(employees)
      this.ledger = buildLedger()
      this.seeded = true
    },
    addPlan(payload) {
      const id = Math.max(0, ...this.plans.map((p) => p.id)) + 1
      this.plans.push({ ...payload, id, status: payload.status || '启用' })
      return id
    },
    updatePlan(id, payload) {
      const p = this.plans.find((x) => x.id === id)
      if (p) Object.assign(p, payload)
    },
    togglePlan(id) {
      const p = this.plans.find((x) => x.id === id)
      if (p) p.status = p.status === '启用' ? '停用' : '启用'
      return p
    },
    removePlan(id) {
      if (this.archives.some((a) => a.planId === id)) return false
      this.plans = this.plans.filter((p) => p.id !== id)
      return true
    },
    linkArchive(empNo, planId, extra = {}) {
      const a = this.archives.find((x) => x.empNo === empNo)
      const p = this.plans.find((x) => x.id === planId)
      if (!a || !p) return null
      a.planId = p.id
      a.planName = p.name
      a.city = p.city
      a.org = extra.org || orgOf(p.city)
      a.base = extra.base || a.base || 8000
      a.lastYearAvg = a.lastYearAvg || Math.round(a.base * 0.92)
      a.startMonth = extra.startMonth || a.startMonth || '2026-11'
      a.endMonth = extra.endMonth || ''
      a.account = extra.account || a.account || `SB${p.code || '110000'}${a.empNo.slice(-4)}`
      a.note = extra.note || a.note || ''
      a.status = a.statusText === '离职' ? '停保' : '在保'
      return a
    },
    unlinkArchive(empNo) {
      const a = this.archives.find((x) => x.empNo === empNo)
      if (!a) return
      a.planId = null
      a.planName = ''
      a.org = '—'
      a.status = '未参保'
    },
    updateArchive(empNo, patch) {
      const a = this.archives.find((x) => x.empNo === empNo)
      if (a) Object.assign(a, patch)
    },
    addArchive(payload) {
      const existing = this.archives.find((x) => x.empNo === payload.empNo)
      if (existing) {
        Object.assign(existing, payload)
        return existing
      }
      const p = this.plans.find((x) => x.id === payload.planId)
      const row = {
        empNo: payload.empNo, name: payload.name, dept: payload.dept || '—', position: payload.position || '—',
        type: payload.type || '正式员工', city: p ? p.city : payload.city, planId: p ? p.id : null,
        planName: p ? p.name : '', org: p ? orgOf(p.city) : '—',
        base: payload.base || 0, lastYearAvg: payload.lastYearAvg || payload.base || 0,
        status: p ? '在保' : '未参保', joinDate: payload.joinDate || '2026-12-01', statusText: '在职'
      }
      this.archives.push(row)
      return row
    },
    addChange(payload) {
      const id = Math.max(0, ...this.changes.map((c) => c.id)) + 1
      const row = { ...payload, id, selected: false, status: payload.status || '待确认' }
      this.changes.unshift(row)
      return row
    },
    confirmChange(id) {
      const c = this.changes.find((x) => x.id === id)
      if (!c) return
      c.handler = '陈静'
      c.handledAt = '2026-12-14 ' + String(9 + (c.id % 8)).padStart(2, '0') + ':30'
      const a = this.archives.find((x) => x.empNo === c.empNo)
      if (c.type === '增员') {
        c.status = '已参保'
        if (a) {
          if (c.planId) {
            const p = this.plans.find((x) => x.id === c.planId)
            a.planId = c.planId
            a.planName = p ? p.name : c.planName
            a.org = c.org || (p ? orgOf(p.city) : a.org)
            a.city = p ? p.city : a.city
          }
          a.status = '在保'
          a.base = c.base || a.base
          a.startMonth = c.startMonth || a.startMonth
          if (!a.account) a.account = `SB${a.empNo.slice(-4)}${String(c.id).padStart(3, '0')}`
        }
      } else if (c.type === '减员') {
        c.status = '已减员'
        if (a) {
          a.status = '停保'
          a.endMonth = c.startMonth || a.endMonth
        }
      } else {
        c.status = '已变更'
        if (a) {
          if (c.subtype === '基数调整') {
            a.base = Number(c.base) || a.base
          } else if (c.subtype === '方案调整' || c.subtype === '城市变更') {
            if (c.planId) {
              const p = this.plans.find((x) => x.id === c.planId)
              if (p) {
                a.planId = p.id
                a.planName = p.name
                a.city = p.city
                a.org = c.org || orgOf(p.city)
              }
            }
          } else if (c.subtype === '缴纳组织变更') {
            a.org = c.org || a.org
          }
          if (c.type === '变更' && c.content && c.content.startsWith('基数调整') && !c.subtype) {
            a.base = Number(c.base) || a.base
          }
        }
      }
    },
    postponeChange(id, month) {
      const c = this.changes.find((x) => x.id === id)
      if (!c) return
      c.status = '已推迟'
      c.startMonth = month || '2026-11'
    },
    removeChange(id) {
      this.changes = this.changes.filter((c) => c.id !== id)
    },
    updateChange(id, patch) {
      const c = this.changes.find((x) => x.id === id)
      if (c) Object.assign(c, patch)
    },
    registerMakeupDetail(id, ok) {
      const d = this.makeupDetails.find((x) => x.id === id)
      if (!d) return
      d.status = ok ? '已登记' : '登记失败'
      const batch = this.makeupBatches.find((b) => b.id === d.batchNo)
      if (batch) {
        batch.done = this.makeupDetails.filter((x) => x.batchNo === batch.id && x.status !== '待补缴').length
        batch.success = this.makeupDetails.filter((x) => x.batchNo === batch.id && x.status === '已登记').length
        batch.fail = this.makeupDetails.filter((x) => x.batchNo === batch.id && x.status === '登记失败').length
        batch.note = `${this.makeupDetails.filter((x) => x.batchNo === batch.id && x.status === '待补缴').length} 人待补缴`
        if (batch.done >= batch.total) batch.status = '已完成'
        else if (batch.done > 0) batch.status = '处理中'
        else batch.status = '待补缴'
      }
      return d
    },
    registerBatch(batchId, ok = true) {
      const details = this.makeupDetails.filter((d) => d.batchNo === batchId && d.status === '待补缴')
      details.forEach((d) => this.registerMakeupDetail(d.id, ok))
      return details.length
    },
    registerMakeupRows(ids, ok = true) {
      ids.forEach((id) => this.registerMakeupDetail(id, ok))
      return ids.length
    },
    importMakeup(payload) {
      const id = `BT-2026-${String(this.seq++).padStart(4, '0')}-01`
      const rows = payload.rows && payload.rows.length ? payload.rows : null
      const people = (payload.people || []).slice(0, payload.count || 1)
      const total = rows ? rows.length : (people.length || payload.count || 1)
      const amount = rows
        ? rows.reduce((n, r) => n + (Number(r.person) || 0) + (Number(r.company) || 0) + (Number(r.late) || 0), 0)
        : (payload.amount || 0)
      this.makeupBatches.unshift({
        id, importer: '陈静', importTime: '2026-12-14 11:20', city: payload.city || '北京',
        file: payload.file || '补缴名单_1214.xlsx', amount, total, done: 0, success: 0, fail: 0,
        status: '待补缴', note: `${total} 人待补缴`
      })
      const baseId = Math.max(0, ...this.makeupDetails.map((d) => d.id))
      if (rows) {
        rows.forEach((r, i) => {
          this.makeupDetails.unshift({
            id: baseId + i + 1, batchNo: id, empNo: r.empNo, name: r.name, dept: r.dept,
            idCard: r.idCard || ('310104********' + String(2000 + i * 137).slice(-4)),
            insurance: r.insurance || '养老', period: r.period || '2026-08', base: r.base || 15000,
            person: r.person || 0, company: r.company || 0, late: r.late || 0,
            status: '待补缴'
          })
        })
        return id
      }
      people.forEach((p, i) => {
        this.makeupDetails.unshift({
          id: baseId + i + 1, batchNo: id, empNo: p.empNo, name: p.name, dept: p.dept,
          idCard: '310104********' + String(2000 + i * 137).slice(-4),
          insurance: i % 2 === 0 ? '养老' : '医疗', period: '2026-08', base: 15000,
          person: i % 2 === 0 ? 1200 : 300, company: i % 2 === 0 ? 2400 : 1470, late: i % 2 === 0 ? 24 : 6,
          status: '待补缴'
        })
      })
      return id
    },
    addPolicyVersion(payload) {
      const row = { ...payload, base: [...payload.base], hf: [...payload.hf], status: payload.status || '草稿' }
      this.policyVersions.push(row)
      return row
    },
    activatePolicyVersion(id) {
      const v = this.policyVersions.find((x) => x.id === id)
      if (!v) return
      this.policyVersions.forEach((x) => {
        if (x.city === v.city && x.status === '生效中') x.status = '已替代'
      })
      v.status = '生效中'
      return v
    },
    copyPolicyVersion(id) {
      const src = this.policyVersions.find((x) => x.id === id)
      if (!src) return null
      const nextYear = src.year + 1
      const row = {
        ...src, id: `${src.city === '北京' ? 'BJ' : src.city === '上海' ? 'SH' : src.city === '深圳' ? 'SZ' : src.city === '杭州' ? 'HZ' : 'CD'}-${nextYear}`,
        year: nextYear, from: `${nextYear}-07-01`, to: `${nextYear + 1}-06-30`, status: '草稿',
        source: `${src.city}市人社局 ${nextYear} 年度通知（草案）`, note: `由 ${src.id} 复制生成`,
        base: [...src.base], hf: [...src.hf]
      }
      this.policyVersions.push(row)
      return row
    },
    addOverride(payload) {
      const next = `OV-${String(this.overrides.length + 1).padStart(2, '0')}`
      const row = { ...payload, id: next, status: payload.status || '生效中', at: '2026-12-14', by: '陈静' }
      this.overrides.unshift(row)
      return row
    },
    revokeOverride(id) {
      const o = this.overrides.find((x) => x.id === id)
      if (o) o.status = '已失效'
    },
    ledgerPay(ids, info = {}) {
      this.ledger.forEach((r) => {
        if (ids.includes(r.id)) {
          r.status = '已缴费'
          r.confirmDate = info.date || '2026-12-14'
          r.payMethod = info.method || r.payMethod || '银行托收'
          r.payVoucher = info.voucher || r.payVoucher || ''
        }
      })
    },
    ledgerConfirm(ids) {
      this.ledger.forEach((r) => {
        if (ids.includes(r.id) && r.status === '草稿') {
          r.status = '已确认'
          r.confirmDate = '2026-12-14'
        }
      })
    },
    ledgerDelete(ids) {
      this.ledger = this.ledger.filter((r) => !ids.includes(r.id) || r.status !== '草稿')
    },
    ledgerGenerate(period = '2026-12') {
      if (this.ledger.some((r) => r.period === period)) return 0
      const rows = INSURANCES.map((name, idx) => {
        const rate = INSURANCE_RATES[name]
        const base = 500000 + idx * 18000
        const personAmt = Math.round(base * rate.person * 100) / 100
        const companyAmt = Math.round(base * rate.company * 100) / 100
        return {
          id: Math.max(0, ...this.ledger.map((r) => r.id)) + idx + 1,
          insurance: name, period, base, personAmt, companyAmt,
          amount: personAmt + companyAmt, delta: 0, lateFee: 0, count: 12,
          status: '草稿', confirmDate: '', note: ''
        }
      })
      this.ledger = [...rows, ...this.ledger]
      return rows.length
    }
  }
})
