import fs from 'node:fs'

function load(f) {
  return JSON.parse(fs.readFileSync(f, 'utf8'))
}

function emit(name, data) {
  let out = '/* 演示种子数据（沿用原型虚构数据） */\n'
  for (const [k, v] of Object.entries(data)) {
    out += `export const ${k} = ${JSON.stringify(v, null, 1)}\n\n`
  }
  fs.writeFileSync(`src/data/${name}.js`, out)
  console.log(name, Object.keys(data).join(','))
}

const client = load('.shots/x-data-client.json')
emit('client', {
  INDUSTRIES: client.INDUSTRIES,
  CITIES: client.CITIES,
  SCALES: client.SCALES,
  LEAD_SOURCES: client.LEAD_SOURCES,
  OWNERS: client.OWNERS,
  FOLLOW_WAYS: client.FOLLOW_WAYS,
  FOLLOW_RESULTS: client.FOLLOW_RESULTS,
  INVALID_REASONS: client.INVALID_REASONS,
  BIZ_LINES: client.BIZ_LINES,
  CUST_SOURCES: client.CUST_SOURCES,
  LEADS: client.LEADS,
  OPPS: client.OPPS,
  CUSTOMERS: client.CUSTOMERS,
  CONTACTS: client.CONTACTS,
  CONTRACTS: client.CONTRACTS,
  CPLANS: client.PLANS,
  BILLS: client.BILLS
})

const sup = load('.shots/x-data-supplier-full.json')
const supBase = load('.shots/x-data-supplier.json')
emit('supplier', {
  SUPPLIER_TYPES: sup.SUPPLIER_TYPES,
  SERVICE_ITEMS: sup.SERVICE_ITEMS,
  SETTLE_METHODS: sup.SETTLE_METHODS,
  SETTLE_CYCLES: sup.SETTLE_CYCLES,
  BILLING_MODES: sup.BILLING_MODES,
  INVOICE_TYPES: sup.INVOICE_TYPES,
  PAY_STATUS: sup.PAY_STATUS,
  SUPPLIERS: sup.SUPPLIERS,
  PAYABLES: sup.PAYABLES,
  PAYMENTS: sup.PAYMENTS,
  PROJECT_GROUPS: sup.PROJECT_GROUPS,
  GROUP_MEMBERS: sup.GROUP_MEMBERS,
  BIZ_UNITS: supBase.BIZ_UNITS || {}
})

const plan = load('.shots/x-data-plan.json')
emit('plan', {
  BIZ_TYPES: plan.BIZ_TYPES,
  OWNERS: plan.OWNERS,
  PRICE_MODES: plan.PRICE_MODES,
  CHARGE_ITEMS: plan.CHARGE_ITEMS,
  CYCLES: plan.CYCLES,
  BASE_TYPES: plan.BASE_TYPES,
  MAKEUP_MODES: plan.MAKEUP_MODES,
  CITIES: plan.CITIES,
  PLAN_STATUS: plan.PLAN_STATUS,
  PRICE_UNITS: plan.PRICE_UNITS,
  SETTLE_CYCLES: plan.SETTLE_CYCLES,
  INVOICE_ENTITIES: plan.INVOICE_ENTITIES,
  PLAN_PROJECTS: plan.PLAN_PROJECTS
})

const flex = load('.shots/x-flex/data.json')
emit('flex', {
  PROJECTS: flex.PROJECTS,
  TASKS: flex.TASKS,
  WORKERS: flex.WORKERS,
  AGREES: flex.AGREES,
  ORDERS: flex.ORDERS,
  DETAILS: flex.DETAILS,
  BILLS: flex.BILLS,
  BILL_META: flex.BILL_META,
  CUSTOMERS: flex.CUSTOMERS,
  CONTRACTS: flex.CONTRACTS,
  FPLANS: flex.PLANS,
  TPLS: flex.TPLS,
  POST_REQ: flex.POST_REQ
})

const rec = load('.shots/x-data-recruit.json')
const pick = ['CUSTOMERS', 'CONTRACTS', 'PLANS', 'BIZ_PROJECTS', 'PROJECTS', 'POSITIONS', 'CANDIDATES', 'RECOMMENDS', 'INTERVIEWS', 'OFFERS', 'CHECKS', 'ONBOARDS', 'GUARANTEES', 'REPLACEMENTS', 'CHANNELS', 'BEVENTS', 'PSETTLE', 'COSTS', 'SETTLEMENTS']
const recData = {}
for (const k of pick) recData[k] = rec[k]
emit('recruit', recData)
