import { defineStore } from 'pinia'
import {
  DEFAULT_POLICIES, DEFAULT_LOAN_POLICIES, DEFAULT_LOAN_RATES,
  clone, round2, seedRecords
} from '@/data/calc'

function pad(n, w = 2) { return String(n).padStart(w, '0') }
function nowStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const useCalcStore = defineStore('calc', {
  state: () => ({
    policies: clone(DEFAULT_POLICIES),
    loanPolicies: clone(DEFAULT_LOAN_POLICIES),
    loanRates: clone(DEFAULT_LOAN_RATES),
    threshold: 5000,
    records: seedRecords(),
    reuseSnapshot: null
  }),
  actions: {
    setThreshold(v) {
      this.threshold = round2(v)
    },
    updatePolicy(key, payload) {
      const p = this.policies[key]
      if (!p) return
      Object.assign(p, payload, { updated: nowStr().slice(0, 10) })
    },
    resetPolicy(key) {
      if (DEFAULT_POLICIES[key]) this.policies[key] = clone(DEFAULT_POLICIES[key])
    },
    updateLoanRates(patch) {
      Object.assign(this.loanRates.first, patch.first || {})
      Object.assign(this.loanRates.second, patch.second || {})
    },
    updateLoanPolicy(key, payload) {
      const p = this.loanPolicies[key]
      if (!p) return
      Object.assign(p, payload)
    },
    resetLoanPolicy(key) {
      if (DEFAULT_LOAN_POLICIES[key]) this.loanPolicies[key] = clone(DEFAULT_LOAN_POLICIES[key])
    },
    saveRecord(name, snapshot, result) {
      const nums = this.records
        .map((r) => Number(String(r.id).split('-').pop()) || 0)
      const seq = Math.max(0, ...nums) + 1
      this.records.unshift({
        id: `RC-2026-${pad(seq, 3)}`,
        name,
        at: nowStr(),
        snapshot: clone(snapshot),
        result: { ...result }
      })
    },
    removeRecord(id) {
      const i = this.records.findIndex((r) => r.id === id)
      if (i >= 0) this.records.splice(i, 1)
    },
    setReuse(snapshot) {
      this.reuseSnapshot = clone(snapshot)
    },
    clearReuse() {
      this.reuseSnapshot = null
    }
  }
})
