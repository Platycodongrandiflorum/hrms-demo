import { defineStore } from 'pinia'
import { useFinanceStore } from './finance'

const ACCOUNTS = [
  { id: 'A01', customer: '华宇电子股份有限公司', no: 'KH-2024-0012', plan: '华宇电子-派遣标准方案（上海）', biz: '劳务派遣', contract: 'HT-2026-0012', city: '上海', entity: '上海华宇人力资源有限公司', selfOp: true },
  { id: 'A02', customer: '星辰文化传媒有限公司', no: 'KH-2024-0031', plan: '星辰文化-内容审核外包（按月）', biz: '外包服务', contract: 'HT-2026-0008', city: '北京', entity: '北京星辰人力资源服务有限公司', selfOp: true },
  { id: 'A04', customer: '明德医疗器械有限公司', no: 'KH-2024-0044', plan: '明德医疗-薪酬外包（按比例）', biz: '外包服务', contract: 'HT-2026-0003', city: '南京', entity: '南京明德人力资源有限公司', selfOp: true },
  { id: 'A05', customer: '智谷软件技术有限公司', no: 'KH-2025-0019', plan: '智谷软件-校招 RPO 项目包', biz: '招聘服务', contract: 'HT-2026-0018', city: '杭州', entity: '杭州智谷人力资源有限公司', selfOp: false },
  { id: 'A06', customer: '海纳国际贸易有限公司', no: 'KH-2023-0088', plan: '海纳国际-猎头方案（年薪 22%）', biz: '招聘服务', contract: 'HT-2026-0023', city: '上海', entity: '上海华宇人力资源有限公司', selfOp: false },
  { id: 'A07', customer: '恒通物流集团股份有限公司', no: 'KH-2025-0038', plan: '恒通物流-区域岗猎头（年薪 20%）', biz: '招聘服务', contract: 'HT-2025-0117', city: '济南', entity: '济南恒通人力资源有限公司', selfOp: false },
  { id: 'A08', customer: '启明新能源科技有限公司', no: 'KH-2024-0052', plan: '启明新能源-产线外包（整户保底）', biz: '外包服务', contract: 'HT-2026-0017', city: '苏州', entity: '苏州启明人力资源有限公司', selfOp: true },
  { id: 'A09', customer: '星辉精密制造有限公司', no: 'KH-2026-0014', plan: '星辉精密-产线外包（苏州）', biz: '外包服务', contract: 'HT-2026-0027', city: '苏州', entity: '苏州星辉人力资源有限公司', selfOp: true }
]

const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12']

const PLAN = {
  A01: [
    ['项目费用', '工资代发', 860000, '工资代发', '社保'],
    ['项目费用', '代收社保公积金', 1024000, '代收社保公积金', '社保'],
    ['服务费', '服务费', 15360, '服务费', '服务费'],
    ['其他费用', '服务费', 2140, '滞纳金（逾期 3 天）', '其他费用']
  ],
  A02: [
    ['项目费用', '全额开票', 312800, '内容审核外包服务', '服务费'],
    ['服务费', '服务费', 6800, '月度服务费', '服务费'],
    ['其他费用', '服务费', -3000, '内容审核返工减免', '其他费用', { attach: '内容审核返工减免说明.pdf', remark: '客户投诉返工，按合同约定减免 3,000 元' }]
  ],
  A04: [
    ['项目费用', '工资代发', 836000, '工资代发', '社保'],
    ['项目费用', '代收社保公积金', 1023600, '代收社保公积金', '社保'],
    ['服务费', '服务费', 27300, '薪酬外包服务费', '服务费']
  ],
  A05: [['项目费用', '服务费', 96000, '校招 RPO 里程碑服务费', '招聘']],
  A06: [['项目费用', '服务费', 82000, '猎头服务费', '招聘']],
  A07: [['项目费用', '服务费', 55000, '区域岗猎头服务费', '招聘']],
  A08: [
    ['项目费用', '工资代发', 1428000, '工资代发', '社保'],
    ['项目费用', '代收社保公积金', 1260000, '代收社保公积金', '社保'],
    ['服务费', '服务费', 151200, '产线外包服务费', '服务费']
  ],
  A09: [
    ['项目费用', '工资代发', 1242500, '工资代发', '社保'],
    ['服务费', '服务费', 119000, '产线外包服务费', '服务费']
  ]
}

const PREFIX = { 项目费用: 'SB', 服务费: 'SV', 其他费用: 'OT' }
const SOURCE = { 社保: '社保管理', 服务费: '社保管理', 招聘: '招聘管理', 其他费用: '手工上传' }

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

function buildSeed() {
  const bills = []
  const batches = []
  const seq = {}
  MONTHS.forEach((month) => {
    ACCOUNTS.forEach((a) => {
      if (!PLAN[a.id]) return
      if (month === '2026-09' && !['A04', 'A08'].includes(a.id)) return
      if (month === '2026-12' && !['A01', 'A02'].includes(a.id)) return
      PLAN[a.id].forEach((row, i) => {
        const [feeType, taxItem, amount, item, kind, extra = {}] = row
        const key = `${PREFIX[feeType] || 'SB'}-${month.replace('-', '')}`
        seq[key] = (seq[key] || 0) + 1
        const id = `${key}-${String(seq[key]).padStart(3, '0')}`
        const source = extra.source || (kind === '其他费用' ? '手工上传' : SOURCE[kind] || '社保管理')
        const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
        bills.push({
          id,
          accountId: a.id,
          month,
          feeType,
          taxItem,
          taxRate: taxItem === '代收社保公积金' ? 0 : 6,
          amount,
          kind: amount < 0 ? '红字' : '正数',
          nature: ['代收社保公积金', '工资代发'].includes(taxItem) ? '代收代付' : '自营收入',
          source,
          bizNo: extra.bizNo || `${kind === '招聘' ? 'RC' : 'SI'}-${month.replace('-', '')}-${String(i + 1).padStart(3, '0')}`,
          periodStart: `${month}-01`,
          periodEnd: `${month}-${String(lastDay).padStart(2, '0')}`,
          pushedAt: `${month}-28 10:00`,
          pushBy: source === '手工上传' ? '李静' : '系统',
          createdAt: `${month}-28 10:00`,
          lines: [{ item, qty: 1, price: amount, amount }],
          attach: extra.attach || (feeType === '其他费用' ? `${Number(month.slice(5, 7))}月社保滞纳金通知.pdf` : ''),
          remark: extra.remark || (feeType === '其他费用' ? '社保局按实际到账日核算，客户确认后补收' : ''),
          status: '待组合',
          batchNo: ''
        })
      })
    })
  })

  const makeBatch = (no, accountId, month, status, createdAt, filter) => {
    const picked = bills.filter((b) => b.accountId === accountId && b.month === month && (!filter || filter(b)))
    const amount = round2(picked.reduce((s, b) => s + b.amount, 0))
    const groups = []
    picked.forEach((b) => {
      const g = groups.find((x) => x.taxItem === b.taxItem)
      if (g) {
        g.amount = round2(g.amount + b.amount)
        g.count += 1
      } else {
        groups.push({
          taxItem: b.taxItem,
          amount: b.amount,
          count: 1,
          rate: b.taxItem === '代收社保公积金' ? 0 : 6
        })
      }
    })
    picked.forEach((b) => {
      b.status = status
      b.batchNo = no
    })
    batches.push({ no, accountId, month, status, createdAt, amount, kind: picked.every((b) => b.amount < 0) ? '红字' : '正数', createdBy: '李静', groups, count: picked.length, billIds: picked.map((b) => b.id), invoiceNo: '', remark: '' })
  }

  makeBatch('IN-202609-001', 'A08', '2026-09', '已开票', '2026-10-09 10:20')
  makeBatch('IN-202609-002', 'A04', '2026-09', '已发起开票', '2026-10-10 09:40')
  makeBatch('IN-202610-001', 'A01', '2026-10', '已开票', '2026-11-02 09:30')
  makeBatch('IN-202610-002', 'A02', '2026-10', '已发起开票', '2026-11-02 10:10')
  makeBatch('IN-202610-003', 'A04', '2026-10', '待开票', '2026-11-02 11:00')

  return { bills, batches }
}

const seed = buildSeed()

export const useSettleStore = defineStore('settle', {
  state: () => ({
    accounts: ACCOUNTS.map((a) => ({ ...a })),
    bills: seed.bills.map((b) => ({ ...b, lines: b.lines.map((l) => ({ ...l })) })),
    batches: seed.batches.map((b) => ({ ...b, groups: b.groups.map((g) => ({ ...g })) }))
  }),
  getters: {
    accountById: (state) => (id) => state.accounts.find((a) => a.id === id),
    billById: (state) => (id) => state.bills.find((b) => b.id === id),
    batchByNo: (state) => (no) => state.batches.find((b) => b.no === no),
    pendingBills: (state) => state.bills.filter((b) => b.status === '待组合'),
    selfRows: (state) => {
      const rows = []
      state.accounts
        .filter((a) => a.selfOp)
        .forEach((a) => {
          const months = [...new Set(state.bills.filter((b) => b.accountId === a.id).map((b) => b.month))].sort().reverse()
          months.forEach((month) => rows.push({ accountId: a.id, month }))
        })
      return rows
    },
    batchAmount: () => (batch) => round2((batch.groups || []).reduce((s, g) => s + g.amount, 0))
  },
  actions: {
    addBill(data) {
      const month = data.month || '2026-12'
      const feeType = data.feeType || '其他费用'
      const key = `${PREFIX[feeType] || 'SB'}-${month.replace('-', '')}`
      const max = this.bills
        .filter((b) => b.id.startsWith(key))
        .reduce((m, b) => Math.max(m, Number(b.id.split('-').pop()) || 0), 0)
      const id = `${key}-${String(max + 1).padStart(3, '0')}`
      const taxItem = data.taxItem || (feeType === '其他费用' ? '服务费' : feeType === '服务费' ? '服务费' : '工资代发')
      const amount = round2(data.amount)
      const now = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
      const bill = {
        id,
        accountId: data.accountId,
        month,
        feeType,
        taxItem,
        taxRate: data.taxRate ?? (taxItem === '代收社保公积金' ? 0 : 6),
        amount,
        kind: data.kind || (amount < 0 ? '红字' : '正数'),
        nature: data.nature || (['代收社保公积金', '工资代发'].includes(taxItem) ? '代收代付' : '自营收入'),
        source: data.source || '手工上传',
        bizNo: data.bizNo || '',
        periodStart: data.periodStart || `${month}-01`,
        periodEnd: data.periodEnd || `${month}-${String(lastDay).padStart(2, '0')}`,
        pushedAt: now,
        pushBy: data.pushBy || '李静',
        createdAt: now,
        lines: [{ item: data.item || data.remark || '手工补录', qty: 1, price: amount, amount }],
        attach: data.attach || '手工补录凭证.pdf',
        remark: data.remark || '',
        status: '待组合',
        batchNo: ''
      }
      this.bills.unshift(bill)
      return bill
    },
    findDuplicateBill(query) {
      const { accountId, feeType, bizNo, month, sameMonth = false } = query || {}
      if (!accountId || !feeType || !bizNo) return null
      return (
        this.bills.find(
          (b) =>
            b.accountId === accountId &&
            b.feeType === feeType &&
            b.bizNo === bizNo &&
            (!sameMonth || b.month === month)
        ) || null
      )
    },
    removeBill(id) {
      const bill = this.billById(id)
      if (!bill || bill.status !== '待组合') return false
      this.bills = this.bills.filter((b) => b.id !== id)
      return true
    },
    combineBills(ids) {
      const picked = this.bills.filter((b) => ids.includes(b.id) && b.status === '待组合')
      if (!picked.length) return null
      const first = picked[0]
      if (picked.some((b) => b.accountId !== first.accountId || b.month !== first.month)) return null
      const hasRed = picked.some((b) => b.amount < 0)
      const hasPositive = picked.some((b) => b.amount > 0)
      if (hasRed && hasPositive) return null
      const month = first.month.replace('-', '')
      const financeStore = useFinanceStore()
      const usedNos = [
        ...this.batches.map((b) => b.no),
        ...financeStore.invoices.map((v) => v.batchNo)
      ].filter((no) => no && no.startsWith(`IN-${month}-`))
      const max = usedNos.reduce((m, no) => Math.max(m, Number(no.split('-').pop()) || 0), 0)
      const no = `IN-${month}-${String(max + 1).padStart(3, '0')}`
      const groups = []
      picked.forEach((b) => {
        const g = groups.find((x) => x.taxItem === b.taxItem)
        if (g) {
          g.amount = round2(g.amount + b.amount)
          g.count += 1
        } else {
          groups.push({
            taxItem: b.taxItem,
            amount: b.amount,
            count: 1,
            rate: b.taxItem === '代收社保公积金' ? 0 : 6
          })
        }
      })
      const batch = {
        no,
        accountId: first.accountId,
        month: first.month,
        status: '待开票',
        createdAt: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-'),
        amount: round2(picked.reduce((s, b) => s + b.amount, 0)),
        kind: hasRed ? '红字' : '正数',
        createdBy: '李静',
        groups,
        count: picked.length,
        billIds: picked.map((b) => b.id),
        invoiceNo: '',
        remark: ''
      }
      picked.forEach((b) => {
        b.status = '待开票'
        b.batchNo = no
      })
      this.batches.unshift(batch)
      return batch
    },
    splitBatch(no) {
      const batch = this.batchByNo(no)
      if (!batch) return false
      this.bills.forEach((b) => {
        if (b.batchNo === no) {
          b.status = '待组合'
          b.batchNo = ''
        }
      })
      this.batches = this.batches.filter((b) => b.no !== no)
      return true
    },
    requestInvoice(batchNo, form) {
      const batch = this.batchByNo(batchNo)
      if (!batch) return null
      const account = this.accountById(batch.accountId)
      const finance = useFinanceStore()
      const customer = finance.customerByName(account?.customer)
      if (!customer) return null
      const invoice = finance.submitInvoice({
        batchNo,
        customerId: customer.id,
        month: batch.month,
        amount: batch.amount,
        groups: batch.groups,
        type: form.type,
        taxRate: form.taxRate,
        taxNo: form.taxNo,
        remark: form.remark
      })
      batch.status = '已发起开票'
      batch.invoiceNo = invoice.no
      return invoice
    }
  }
})
