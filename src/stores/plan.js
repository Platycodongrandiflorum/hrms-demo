import { defineStore } from 'pinia'
import { usePeopleStore } from '@/stores/people'
import { CHARGE_ITEMS, CURRENT_USER, PLANS, PLAN_PROJECTS, guessChargeCode } from '@/data/plan'
import { now } from '@/utils/bizFormat'

function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

export const usePlanStore = defineStore('plan', {
  state: () => ({
    plans: clone(PLANS),
    charges: clone(CHARGE_ITEMS),
    projects: clone(PLAN_PROJECTS)
  }),
  getters: {
    planById: (s) => (id) => s.plans.find((p) => p.id === id),
    chargeUsage: (s) => {
      const used = {}
      s.plans.forEach((p) => {
        ;(p.extras || []).forEach((e) => {
          const c = e.code || guessChargeCode(e.name)
          if (c) used[c] = (used[c] || 0) + 1
        })
        if (p.bizType === '人才测评') {
          if ((p.assessGuide || []).length) used['CH-01'] = (used['CH-01'] || 0) + 1
          used['CH-02'] = (used['CH-02'] || 0) + 1
        }
      })
      return used
    }
  },
  actions: {
    addPlan(payload) {
      const nums = this.plans.map((p) => Number(String(p.id).replace(/^P/, '')) || 0)
      const next = Math.max(0, ...nums) + 1
      const id = `P${String(next).padStart(3, '0')}`
      const ts = now()
      this.plans.push({
        ...payload,
        id,
        status: '启用',
        bills: 0,
        createdAt: ts,
        updatedAt: ts,
        creator: CURRENT_USER
      })
      return id
    },
    updatePlan(id, patch) {
      const idx = this.plans.findIndex((p) => p.id === id)
      if (idx < 0) return false
      this.plans[idx] = { ...this.plans[idx], ...patch, id, updatedAt: now() }
      return true
    },
    togglePlan(id) {
      const p = this.plans.find((x) => x.id === id)
      if (!p) return null
      p.status = p.status === '启用' ? '停用' : '启用'
      p.updatedAt = now()
      return p.status
    },
    removePlan(id) {
      const idx = this.plans.findIndex((p) => p.id === id)
      if (idx < 0) return { ok: false, reason: 'missing' }
      const p = this.plans[idx]
      if (Number(p.bills) > 0) return { ok: false, reason: 'bills', bills: Number(p.bills) }
      const people = usePeopleStore()
      const usedByEmployee = (people.employees || []).some((e) => e.projectId === id)
      const usedByProject = this.projects.some((x) => x.planId === id)
      if (usedByEmployee || usedByProject) return { ok: false, reason: 'used' }
      this.plans.splice(idx, 1)
      return { ok: true }
    }
  }
})
