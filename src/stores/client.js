import { defineStore } from 'pinia'
import {
  LEADS,
  OPPS,
  CUSTOMERS,
  CONTACTS,
  CONTRACTS,
  CPLANS,
  BILLS
} from '@/data/client'
import { now, today } from '@/utils/bizFormat'

let oppSeq = 100
let custSeq = 100
let contactSeq = 100
let contractSeq = 100
let planSeq = 100

export const useClientStore = defineStore('client', {
  state: () => ({
    leads: LEADS.map((x) => ({ ...x })),
    opps: OPPS.map((x) => ({ ...x, follows: (x.follows || []).map((f) => ({ ...f })) })),
    customers: CUSTOMERS.map((x) => ({ ...x })),
    contacts: CONTACTS.map((x) => ({ ...x })),
    contracts: CONTRACTS.map((x) => ({ ...x })),
    plans: CPLANS.map((x) => ({ ...x })),
    bills: BILLS.map((x) => ({ ...x }))
  }),
  getters: {
    customerById: (s) => (id) => s.customers.find((c) => c.id === id),
    contactsOf: (s) => (cid) => s.contacts.filter((c) => c.customerId === cid),
    contractsOf: (s) => (cid) => s.contracts.filter((c) => c.customerId === cid),
    plansOf: (s) => (cid) => s.plans.filter((c) => c.customerId === cid),
    billsOf: (s) => (cid) => s.bills.filter((c) => c.customerId === cid)
  },
  actions: {
    takeLead(id) {
      const lead = this.leads.find((l) => l.id === id)
      if (!lead) return { ok: false }
      if (this.opps.some((o) => o.company === lead.company)) {
        return { ok: false, dup: true }
      }
      const opp = {
        id: `O${++oppSeq}`,
        company: lead.company,
        industry: lead.industry,
        city: lead.city,
        scale: lead.scale,
        keywords: [...lead.keywords],
        source: lead.source,
        contact: '',
        phone: '',
        owner: '李静',
        creator: '李静',
        followCount: 0,
        followTime: '',
        status: '待跟进',
        created: now(),
        remark: '由客户公海捞取',
        follows: []
      }
      this.opps.unshift(opp)
      this.leads = this.leads.filter((l) => l.id !== id)
      return { ok: true, opp }
    },
    addOpp(payload) {
      const opp = {
        ...payload,
        id: `O${++oppSeq}`,
        owner: payload.owner || '李静',
        creator: '李静',
        followCount: 0,
        followTime: '',
        status: '待跟进',
        created: now(),
        follows: []
      }
      this.opps.unshift(opp)
      return opp
    },
    updateOpp(id, patch) {
      const idx = this.opps.findIndex((o) => o.id === id)
      if (idx >= 0) this.opps[idx] = { ...this.opps[idx], ...patch }
    },
    addFollow(id, follow) {
      const opp = this.opps.find((o) => o.id === id)
      if (!opp) return
      opp.follows = opp.follows || []
      opp.follows.unshift({ ...follow, by: '李静' })
      opp.followCount = opp.follows.length
      opp.followTime = follow.time || now()
      if (opp.status === '待跟进' || opp.status === '沉淀中') opp.status = '跟进中'
    },
    convertOpp(id) {
      const opp = this.opps.find((o) => o.id === id)
      if (!opp) return null
      return this.convertOppWithCustomer(id, {
        name: opp.company,
        shortName: opp.company.replace(/股份有限公司|有限公司|集团/g, ''),
        code: `91${String(Date.now()).slice(-16)}`,
        city: opp.city,
        industry: opp.industry,
        scale: opp.scale,
        contact: opp.contact || '—',
        phone: opp.phone || '',
        source: '商机转化',
        sourceNote: `由商机 ${opp.id} 转入`,
        credit: 'B',
        status: '合作中',
        owner: opp.owner || '李静',
        address: '',
        creditDays: 30,
        invoiceTitle: opp.company,
        invoiceBank: '',
        invoiceAcct: '',
        remark: opp.remark || ''
      })
    },
    convertToCustomer(opp, payload = {}) {
      return this.convertOppWithCustomer(opp.id, payload)
    },
    convertOppWithCustomer(oppId, payload = {}) {
      const opp = this.opps.find((o) => o.id === oppId)
      if (!opp) return null
      const existing = this.customers.find((c) => c.name === (payload.name || opp.company))
      if (existing) return { existing }
      const cust = this.addCustomer({
        ...payload,
        name: payload.name || opp.company,
        shortName: payload.shortName || opp.company.replace(/股份有限公司|有限公司|集团/g, '').slice(0, 6),
        code: payload.code || '',
        city: payload.city || opp.city,
        industry: payload.industry || opp.industry,
        scale: payload.scale || opp.scale,
        contact: payload.contact || opp.contact || '',
        phone: payload.phone || opp.phone || '',
        source: payload.source || '商机转化',
        sourceNote: payload.sourceNote || `由商机 ${opp.id} 转化`,
        owner: payload.owner || opp.owner || '李静',
        remark: payload.remark || opp.remark || ''
      })
      if (cust.contact && cust.contact !== '—') {
        this.addContact({
          customerId: cust.id,
          name: cust.contact,
          title: '',
          phone: cust.phone || '',
          email: '',
          isPrimary: true,
          status: '在职'
        })
      }
      opp.status = '已转客户'
      opp.followTime = now()
      opp.follows = opp.follows || []
      opp.follows.unshift({
        time: now(),
        way: '其他',
        result: '有意向',
        next: '',
        content: `已转为客户：${cust.name}（${cust.id}）`,
        by: '李静'
      })
      opp.followCount = opp.follows.length
      return cust
    },
    sinkOpp(id) {
      const opp = this.opps.find((o) => o.id === id)
      if (opp) opp.status = '沉淀中'
    },
    invalidOpp(id, reason) {
      const opp = this.opps.find((o) => o.id === id)
      if (opp) {
        opp.status = '无效'
        opp.invalidReason = reason
      }
    },
    restoreOpp(id) {
      const opp = this.opps.find((o) => o.id === id)
      if (opp) {
        opp.status = '待跟进'
        opp.followTime = now()
      }
    },
    addCustomer(payload) {
      const num = Math.max(0, ...this.customers.map((c) => Number(String(c.id).replace(/\D/g, '')) || 0))
      const cust = {
        ...payload,
        id: payload.id || `C${String(num + 1).padStart(3, '0')}`,
        created: payload.created || now(),
        source: payload.source || '自主开发',
        credit: payload.credit || 'B',
        status: payload.status || '合作中'
      }
      this.customers.unshift(cust)
      return cust
    },
    updateCustomer(id, patch) {
      const idx = this.customers.findIndex((c) => c.id === id)
      if (idx >= 0) this.customers[idx] = { ...this.customers[idx], ...patch }
    },
    removeCustomer(id) {
      this.customers = this.customers.filter((c) => c.id !== id)
      this.contacts = this.contacts.filter((c) => c.customerId !== id)
      this.contracts = this.contracts.filter((c) => c.customerId !== id)
      this.plans = this.plans.filter((c) => c.customerId !== id)
      this.bills = this.bills.filter((c) => c.customerId !== id)
    },
    syncCustomerPrimary(customerId) {
      const cust = this.customerById(customerId)
      if (!cust) return
      const primary = this.contactsOf(customerId).find((k) => k.isPrimary)
      cust.contact = primary ? primary.name : ''
      cust.phone = primary ? primary.phone : ''
    },
    addContact(payload) {
      const list = this.contactsOf(payload.customerId)
      const activeOthers = list.filter((k) => k.status === '在职')
      let isPrimary = !!payload.isPrimary && payload.status !== '离职'
      if (!list.length || !activeOthers.length) isPrimary = payload.status !== '离职'
      if (isPrimary) this.clearPrimary(payload.customerId)
      const contact = { ...payload, id: `LXR${++contactSeq}`, status: payload.status || '在职', isPrimary }
      this.contacts.unshift(contact)
      this.syncCustomerPrimary(contact.customerId)
      return contact
    },
    updateContact(id, patch) {
      const c = this.contacts.find((x) => x.id === id)
      if (!c) return
      const wasPrimary = c.isPrimary
      if (patch.isPrimary) this.clearPrimary(c.customerId)
      Object.assign(c, patch)
      if (c.status !== '在职' && c.isPrimary) c.isPrimary = false
      const list = this.contactsOf(c.customerId)
      if (!list.some((x) => x.isPrimary) && wasPrimary) {
        const next = list.find((x) => x.status === '在职') || list[0]
        if (next) next.isPrimary = true
      }
      this.syncCustomerPrimary(c.customerId)
    },
    removeContact(id) {
      const c = this.contacts.find((x) => x.id === id)
      if (!c) return
      const cid = c.customerId
      const wasPrimary = c.isPrimary
      this.contacts = this.contacts.filter((x) => x.id !== id)
      if (wasPrimary) {
        const rest = this.contactsOf(cid)
        const next = rest.find((x) => x.status === '在职') || rest[0] || null
        rest.forEach((x) => (x.isPrimary = next ? x.id === next.id : false))
      }
      this.syncCustomerPrimary(cid)
    },
    setPrimaryContact(id) {
      const c = this.contacts.find((x) => x.id === id)
      if (!c) return { ok: false, reason: '联系人不存在' }
      if (c.status !== '在职') return { ok: false, reason: '主联系人须为在职状态，请先恢复在职' }
      this.clearPrimary(c.customerId)
      c.isPrimary = true
      this.syncCustomerPrimary(c.customerId)
      return { ok: true }
    },
    toggleContactStatus(id) {
      const c = this.contacts.find((x) => x.id === id)
      if (!c) return { ok: false }
      if (c.status === '在职') {
        if (c.isPrimary) return { ok: false, reason: `「${c.name}」是主联系人，请先更换主联系人再标记离职` }
        c.status = '离职'
      } else {
        c.status = '在职'
      }
      return { ok: true }
    },
    clearPrimary(customerId) {
      this.contacts.forEach((c) => {
        if (c.customerId === customerId) c.isPrimary = false
      })
    },
    addContract(payload) {
      const num = Number(String(payload.code || '').replace(/\D/g, '').slice(-4)) || (this.contracts.length + 1)
      const ct = {
        ...payload,
        id: `HT${String(num).padStart(3, '0')}`,
        code: payload.code || `HT-2026-${String(num).padStart(4, '0')}`,
        status: '履行中'
      }
      this.contracts.unshift(ct)
      return ct
    },
    addPlan(payload) {
      const num = Number(String(payload.code || '').replace(/\D/g, '').slice(-4)) || (this.plans.length + 1)
      const plan = {
        ...payload,
        id: `FA${String(num).padStart(3, '0')}`,
        code: payload.code || `FA-2026-${String(num).padStart(4, '0')}`,
        version: 1,
        status: '生效中'
      }
      this.plans.unshift(plan)
      return plan
    }
  }
})

export { today }
