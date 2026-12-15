import { defineStore } from 'pinia'

const CUSTOMERS = [
  { id: 'C01', name: '华宇电子股份有限公司', no: 'KH-2024-0012', biz: '劳务派遣', contractNo: 'HT-2026-0012', city: '上海', owner: '李静', balance: 12300, entity: '上海华宇人力资源有限公司', taxNo: '91310115MA1K2X8L3T' },
  { id: 'C02', name: '星辰文化传媒有限公司', no: 'KH-2024-0031', biz: '外包服务', contractNo: 'HT-2026-0008', city: '北京', owner: '王强', balance: 5600, entity: '北京星辰人力资源服务有限公司', taxNo: '91110105MA01YQ7R2N' },
  { id: 'C03', name: '优联供应链服务有限公司', no: 'KH-2025-0007', biz: '劳务派遣', contractNo: 'HT-2026-0015', city: '广州', owner: '赵敏', balance: 0, entity: '广州优联人力资源有限公司', taxNo: '91440101MA5CX1234K' },
  { id: 'C04', name: '明德医疗器械有限公司', no: 'KH-2024-0044', biz: '外包服务', contractNo: 'HT-2026-0003', city: '南京', owner: '李静', balance: 18900, entity: '南京明德人力资源有限公司', taxNo: '91320115MA1W8T6P2Q' },
  { id: 'C05', name: '智谷软件技术有限公司', no: 'KH-2025-0019', biz: '招聘服务', contractNo: 'HT-2026-0018', city: '杭州', owner: '王强', balance: 0, entity: '杭州智谷人力资源有限公司', taxNo: '91330106MA2B7R5D8L' },
  { id: 'C06', name: '海纳国际贸易有限公司', no: 'KH-2023-0088', biz: '招聘服务', contractNo: 'HT-2026-0023', city: '上海', owner: '赵敏', balance: 3200, entity: '上海华宇人力资源有限公司', taxNo: '91310109MA1FL2X9N4' },
  { id: 'C07', name: '云图数据科技有限公司', no: 'KH-2025-0026', biz: '人事代理', contractNo: 'HT-2026-0011', city: '北京', owner: '李静', balance: 0, entity: '北京云图人力资源有限公司', taxNo: '91110108MA01C4H6T7' },
  { id: 'C08', name: '启明新能源科技有限公司', no: 'KH-2024-0052', biz: '外包服务', contractNo: 'HT-2026-0017', city: '苏州', owner: '赵敏', balance: 6800, entity: '苏州启明人力资源有限公司', taxNo: '91320505MA1N9K3M2P' },
  { id: 'C09', name: '瑞丰食品有限公司', no: 'KH-2026-0003', biz: '劳务派遣', contractNo: 'HT-2026-0021', city: '苏州', owner: '李静', balance: 0, entity: '苏州瑞丰人力资源有限公司', taxNo: '91320506MA1Q2W8E5R' },
  { id: 'C10', name: '恒通物流集团股份有限公司', no: 'KH-2025-0038', biz: '招聘服务', contractNo: 'HT-2025-0117', city: '济南', owner: '王强', balance: 1100, entity: '济南恒通人力资源有限公司', taxNo: '91370102MA3D6T7Y9H' },
  { id: 'C11', name: '智联教育科技有限公司', no: 'KH-2026-0009', biz: '人事代理', contractNo: 'HT-2026-0022', city: '武汉', owner: '赵敏', balance: 0, entity: '武汉智联人力资源有限公司', taxNo: '91420100MA4L8G2S6B' },
  { id: 'C12', name: '星辉精密制造有限公司', no: 'KH-2026-0014', biz: '外包服务', contractNo: 'HT-2026-0027', city: '苏州', owner: '李静', balance: 7400, entity: '苏州星辉人力资源有限公司', taxNo: '91320507MA1T5J8K3C' }
]

const INVOICES = [
  {
    no: 'FP-202610-0001', batchNo: 'IN-202610-001', customerId: 'C01', month: '2026-10',
    type: '增值税专用发票', taxRate: 6, taxNo: '91310115MA1K2X8L3T', amount: 1901500,
    groups: [
      { taxItem: '工资代发', amount: 860000, count: 1, rate: 6 },
      { taxItem: '代收社保公积金', amount: 1024000, count: 1, rate: 0 },
      { taxItem: '服务费', amount: 17500, count: 2, rate: 6 }
    ],
    status: '已开票', invoiceNo: '04512041', invoiceDate: '2026-11-03', submitAt: '2026-11-02 09:40', submitter: '张敏',
    auditAt: '2026-11-02 14:10', auditor: '陈静', paid: 1200000, remark: '10 月代发、社保与服务费'
  },
  {
    no: 'FP-202610-0002', batchNo: 'IN-202610-002', customerId: 'C02', month: '2026-10',
    type: '增值税专用发票', taxRate: 6, taxNo: '91110105MA01YQ7R2N', amount: 319600,
    groups: [
      { taxItem: '全额开票', amount: 312800, count: 1, rate: 6 },
      { taxItem: '服务费', amount: 6800, count: 1, rate: 6 }
    ],
    status: '待审核', invoiceNo: '', invoiceDate: '', submitAt: '2026-12-11 10:20', submitter: '张敏',
    auditAt: '', auditor: '', paid: 0, remark: '10 月内容审核外包服务'
  },
  {
    no: 'FP-202609-0001', batchNo: 'IN-202609-001', customerId: 'C08', month: '2026-09',
    type: '增值税专用发票', taxRate: 6, taxNo: '91320505MA1N9K3M2P', amount: 2839200,
    groups: [
      { taxItem: '工资代发', amount: 1428000, count: 1, rate: 6 },
      { taxItem: '代收社保公积金', amount: 1260000, count: 1, rate: 0 },
      { taxItem: '服务费', amount: 151200, count: 1, rate: 6 }
    ],
    status: '已开票', invoiceNo: '04512035', invoiceDate: '2026-10-12', submitAt: '2026-10-10 09:20', submitter: '周敏',
    auditAt: '2026-10-10 15:30', auditor: '陈静', paid: 2839200, remark: '9 月产线外包整户账单'
  },
  {
    no: 'FP-202609-0002', batchNo: 'IN-202609-002', customerId: 'C04', month: '2026-09',
    type: '增值税普通发票', taxRate: 6, taxNo: '91320115MA1W8T6P2Q', amount: 1886900,
    groups: [
      { taxItem: '工资代发', amount: 836000, count: 1, rate: 6 },
      { taxItem: '代收社保公积金', amount: 1023600, count: 1, rate: 0 },
      { taxItem: '服务费', amount: 27300, count: 1, rate: 6 }
    ],
    status: '已退票', invoiceNo: '04512038', invoiceDate: '2026-10-15', submitAt: '2026-10-13 11:00', submitter: '李静',
    auditAt: '2026-10-13 16:20', auditor: '陈静', paid: 0, refundAt: '2026-10-20 09:10',
    remark: '购买方名称与合同主体不一致，退票后重新提交'
  },
  {
    no: 'FP-202611-0003', batchNo: 'IN-202611-001', customerId: 'C01', month: '2026-11',
    type: '增值税专用发票', taxRate: 6, taxNo: '91310115MA1K2X8L3T', amount: 1526800,
    groups: [
      { taxItem: '工资代发', amount: 880000, count: 1, rate: 6 },
      { taxItem: '代收社保公积金', amount: 1032000, count: 1, rate: 0 },
      { taxItem: '服务费', amount: 16000, count: 1, rate: 6 }
    ],
    status: '待回填票号', invoiceNo: '', invoiceDate: '', submitAt: '2026-12-10 09:05', submitter: '张敏',
    auditAt: '2026-12-10 14:00', auditor: '陈静', paid: 0, remark: '11 月派遣账单'
  },
  {
    no: 'FP-202611-0004', batchNo: 'IN-202611-002', customerId: 'C03', month: '2026-11',
    type: '增值税专用发票', taxRate: 6, taxNo: '91440101MA5CX1234K', amount: 1677320,
    groups: [{ taxItem: '全额开票', amount: 1677320, count: 1, rate: 6 }],
    status: '待审核', invoiceNo: '', invoiceDate: '', submitAt: '2026-12-11 11:30', submitter: '王芳',
    auditAt: '', auditor: '', paid: 0, remark: ''
  },
  {
    no: 'FP-202611-0005', batchNo: 'IN-202611-003', customerId: 'C08', month: '2026-11',
    type: '增值税专用发票', taxRate: 6, taxNo: '91320505MA1N9K3M2P', amount: 2255400,
    groups: [
      { taxItem: '工资代发', amount: 1428000, count: 1, rate: 6 },
      { taxItem: '代收社保公积金', amount: 676200, count: 1, rate: 0 },
      { taxItem: '服务费', amount: 151200, count: 1, rate: 6 }
    ],
    status: '已开票', invoiceNo: '04512048', invoiceDate: '2026-12-02', submitAt: '2026-11-30 10:00', submitter: '周敏',
    auditAt: '2026-11-30 15:20', auditor: '陈静', paid: 800000, remark: ''
  },
  {
    no: 'FP-202610-0004', batchNo: 'IN-202610-004', customerId: 'C09', month: '2026-10',
    type: '增值税专用发票', taxRate: 6, taxNo: '91320506MA1Q2W8E5R', amount: 1240000,
    groups: [{ taxItem: '全额开票', amount: 1240000, count: 1, rate: 6 }],
    status: '已开票', invoiceNo: '04512029', invoiceDate: '2026-11-06', submitAt: '2026-11-04 10:10', submitter: '张敏',
    auditAt: '2026-11-04 15:00', auditor: '陈静', paid: 0, remark: ''
  },
  {
    no: 'FP-202610-0005', batchNo: 'IN-202610-005', customerId: 'C10', month: '2026-10',
    type: '增值税专用发票', taxRate: 6, taxNo: '91370102MA3D6T7Y9H', amount: 1320000,
    groups: [{ taxItem: '服务费', amount: 1320000, count: 1, rate: 6 }],
    status: '已退票', invoiceNo: '04512025', invoiceDate: '2026-10-28', submitAt: '2026-10-26 09:30', submitter: '王芳',
    auditAt: '2026-10-26 14:10', auditor: '陈静', paid: 0, refundAt: '2026-11-02 09:30',
    remark: '客户税号变更，已退票重开'
  },
  {
    no: 'FP-202612-0001', batchNo: 'IN-202612-001', customerId: 'C12', month: '2026-12',
    type: '电子发票（专票）', taxRate: 6, taxNo: '91320507MA1T5J8K3C', amount: 986400,
    groups: [
      { taxItem: '工资代发', amount: 720000, count: 1, rate: 6 },
      { taxItem: '代收社保公积金', amount: 210000, count: 1, rate: 0 },
      { taxItem: '服务费', amount: 56400, count: 1, rate: 6 }
    ],
    status: '已开票', invoiceNo: '04512055', invoiceDate: '2026-12-08', submitAt: '2026-12-05 09:20', submitter: '周敏',
    auditAt: '2026-12-05 14:00', auditor: '陈静', paid: 0, remark: ''
  }
]

const PAYMENTS = [
  {
    no: 'PMT-202612-001', customerId: 'C01', date: '2026-12-08', amount: 1500000, claimed: 1200000,
    bank: '招商银行上海分行 · 1219****3021', source: '银行流水导入', summary: '10 月代发与社保款',
    importedAt: '2026-12-08 16:20', importer: '陈静', fileName: '招行流水_20261208.xlsx',
    claims: [{ payNo: 'PMT-202612-001', invNo: 'FP-202610-0001', amount: 1200000, at: '2026-12-09 10:12', by: '李静' }]
  },
  {
    no: 'PMT-202612-002', customerId: 'C08', date: '2026-12-05', amount: 2839200, claimed: 2839200,
    bank: '中国建设银行苏州分行 · 3205****210', source: '银行流水导入', summary: '9 月外包整户回款',
    importedAt: '2026-12-05 10:05', importer: '陈静', fileName: '建行流水_20261205.xlsx',
    claims: [{ payNo: 'PMT-202612-002', invNo: 'FP-202609-0001', amount: 2839200, at: '2026-12-05 14:20', by: '周敏' }]
  },
  {
    no: 'PMT-202612-003', customerId: 'C02', date: '2026-12-10', amount: 500000, claimed: 0,
    bank: '中国银行北京分行 · 3410****220', source: '银行流水导入', summary: '预付款',
    importedAt: '2026-12-10 09:40', importer: '陈静', fileName: '中行流水_20261210.xlsx', claims: []
  },
  {
    no: 'PMT-202612-004', customerId: 'C04', date: '2026-12-11', amount: 300000, claimed: 0,
    bank: '中国工商银行南京分行 · 4301****776', source: '银行流水导入', summary: '',
    importedAt: '2026-12-11 15:10', importer: '陈静', fileName: '工行流水_20261211.xlsx', claims: []
  },
  {
    no: 'PMT-202612-005', customerId: 'C01', date: '2026-12-12', amount: 701500, claimed: 0,
    bank: '交通银行上海分行 · 3105****6620', source: '手工录入', summary: '10 月尾款',
    importedAt: '2026-12-12 11:00', importer: '陈静', fileName: '', claims: []
  },
  {
    no: 'PMT-202612-006', customerId: 'C12', date: '2026-12-09', amount: 986400, claimed: 0,
    bank: '中国农业银行苏州分行 · 5502****330', source: '银行流水导入', summary: '',
    importedAt: '2026-12-09 09:30', importer: '陈静', fileName: '农行流水_20261209.xlsx', claims: []
  },
  {
    no: 'PMT-202611-003', customerId: 'C08', date: '2026-11-28', amount: 800000, claimed: 800000,
    bank: '中国建设银行苏州分行 · 3205****210', source: '银行流水导入', summary: '11 月部分回款',
    importedAt: '2026-11-28 09:30', importer: '陈静', fileName: '建行流水_20261128.xlsx',
    claims: [{ payNo: 'PMT-202611-003', invNo: 'FP-202611-0005', amount: 800000, at: '2026-11-29 10:00', by: '周敏' }]
  },
  {
    no: 'PMT-202610-002', customerId: 'C09', date: '2026-10-25', amount: 500000, claimed: 0,
    bank: '中国农业银行苏州分行 · 5502****330', source: '银行流水导入', summary: '疑似重复到款，待核实',
    importedAt: '2026-10-25 16:40', importer: '陈静', fileName: '农行流水_20261025.xlsx',
    flag: '已退款', flagAt: '2026-10-26 09:20', flagNote: '银行重复推送，已原路退回', claims: []
  },
  {
    no: 'PMT-202610-001', customerId: 'C10', date: '2026-10-20', amount: 300000, claimed: 0,
    bank: '中国建设银行成都分行 · 7801****515', source: '手工录入', summary: '客户主体变更，暂停认领',
    importedAt: '2026-10-20 10:10', importer: '陈静', fileName: '',
    flag: '禁止认领', flagAt: '2026-10-21 11:00', flagNote: '客户主体信息变更中，暂不认领', claims: []
  }
]

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export const useFinanceStore = defineStore('finance', {
  state: () => ({
    customers: CUSTOMERS.map((c) => ({ ...c })),
    invoices: INVOICES.map((v) => ({ ...v, groups: v.groups.map((g) => ({ ...g })), claims: [] })),
    payments: PAYMENTS.map((p) => ({ ...p, currency: 'CNY', claims: p.claims.map((c) => ({ ...c })) }))
  }),
  getters: {
    customerById: (state) => (id) => state.customers.find((c) => c.id === id),
    customerByName: (state) => (name) => state.customers.find((c) => c.name === name),
    invoiceByNo: (state) => (no) => state.invoices.find((v) => v.no === no),
    paymentByNo: (state) => (no) => state.payments.find((p) => p.no === no),
    invoiceOfBatch: (state) => (batchNo) => state.invoices.find((v) => v.batchNo === batchNo),
    netOf: () => (inv) => round2(inv.amount / (1 + (inv.taxRate ?? 6) / 100)),
    taxOf: () => (inv) => round2(inv.amount - inv.amount / (1 + (inv.taxRate ?? 6) / 100)),
    paidStatus: () => (inv) => {
      if (!inv || inv.status !== '已开票') return '—'
      const paid = round2(inv.paid || 0)
      if (paid <= 0) return '未回款'
      return paid >= inv.amount - 0.01 ? '已回款' : '部分回款'
    },
    payStatus: (state) => (p) => {
      if (!p) return '—'
      if (p.flag === '已退款') return '已退款'
      if (p.flag === '禁止认领') return '禁止认领'
      const claimed = round2((p.claims || []).reduce((s, c) => s + c.amount, 0))
      if (claimed <= 0) return '待认领'
      return claimed >= p.amount - 0.01 ? '已认领' : '部分认领'
    },
    claimedOfPay: () => (p) => round2((p?.claims || []).reduce((s, c) => s + c.amount, 0)),
    claimsOfInvoice: (state) => (invNo) =>
      state.payments
        .flatMap((p) =>
          (p.claims || [])
            .filter((c) => c.invNo === invNo)
            .map((c) => ({
              ...c,
              payNo: c.payNo || p.no,
              payDate: p.date,
              bank: p.bank,
              paySummary: p.summary
            }))
        )
        .sort((a, b) => (a.at < b.at ? 1 : -1)),
    claimFeeType: (state) => (c) => {
      if (c?.feeType) return c.feeType
      const inv = state.invoices.find((v) => v.no === c?.invNo)
      if (!inv || !inv.groups?.length) return '—'
      return inv.groups.length === 1 ? inv.groups[0].taxItem : `${inv.groups.length} 个开票项目`
    },
    customerStats: (state) => (id) => {
      const invs = state.invoices.filter(
        (v) => v.customerId === id && v.status !== '已退票' && v.status !== '已驳回'
      )
      const amount = round2(invs.reduce((s, v) => s + v.amount, 0))
      const paid = round2(invs.reduce((s, v) => s + (v.paid || 0), 0))
      const customer = state.customers.find((c) => c.id === id)
      const lastClaim = state.payments
        .flatMap((p) => (p.claims || []).filter((c) => invs.some((v) => v.no === c.invNo)))
        .sort((a, b) => (a.at < b.at ? 1 : -1))[0]
      return {
        count: invs.length,
        amount,
        paid,
        unpaid: round2(amount - paid),
        balance: customer?.balance || 0,
        lastPayAt: lastClaim?.at || ''
      }
    }
  },
  actions: {
    submitInvoice(data) {
      const month = String(data.month || '').replace('-', '')
      const max = this.invoices
        .filter((v) => v.no.startsWith(`FP-${month}-`))
        .reduce((m, v) => Math.max(m, Number(v.no.split('-').pop()) || 0), 0)
      const no = `FP-${month}-${String(max + 1).padStart(4, '0')}`
      const invoice = {
        no,
        batchNo: data.batchNo,
        customerId: data.customerId,
        month: data.month,
        type: data.type || '增值税专用发票',
        taxRate: data.taxRate ?? 6,
        taxNo: data.taxNo || this.customerById(data.customerId)?.taxNo || '',
        amount: round2(data.amount),
        groups: (data.groups || []).map((g) => ({ ...g })),
        status: '待审核',
        invoiceNo: '',
        invoiceDate: '',
        submitAt: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-'),
        submitter: '张敏',
        auditAt: '',
        auditor: '',
        paid: 0,
        remark: data.remark || '',
        refundAt: ''
      }
      this.invoices.unshift(invoice)
      return invoice
    },
    approveInvoice(no, note) {
      const inv = this.invoiceByNo(no)
      if (!inv) return null
      inv.status = '待回填票号'
      inv.auditAt = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      inv.auditor = '陈静'
      if (note) inv.auditNote = note
      return inv
    },
    rejectInvoice(no, note) {
      const inv = this.invoiceByNo(no)
      if (!inv) return null
      inv.status = '已驳回'
      inv.auditAt = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      inv.auditor = '陈静'
      inv.rejectReason = note
      if (note) inv.auditNote = note
      return inv
    },
    fillInvoice(no, invoiceNo, invoiceDate, remark) {
      const inv = this.invoiceByNo(no)
      if (!inv) return null
      inv.invoiceNo = invoiceNo
      inv.invoiceDate = invoiceDate
      inv.status = '已开票'
      if (remark) inv.remark = remark
      return inv
    },
    refundInvoice(no, note) {
      const inv = this.invoiceByNo(no)
      if (!inv) return null
      inv.status = '已退票'
      inv.refundAt = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      inv.refundReason = note
      return inv
    },
    withdrawInvoice(no) {
      const inv = this.invoiceByNo(no)
      if (!inv) return null
      if (!['待审核', '待回填票号'].includes(inv.status)) return null
      if ((inv.paid || 0) > 0.005) return null
      this.invoices = this.invoices.filter((v) => v.no !== no)
      return inv
    },
    addPayment(data) {
      const month = String(data.date || '').slice(0, 7).replace('-', '') || '202612'
      const maxSeq = this.payments
        .filter((p) => p.no.startsWith(`PMT-${month}-`))
        .reduce((m, p) => Math.max(m, Number(p.no.split('-').pop()) || 0), 0)
      const paymentSeq = maxSeq + 1
      const payment = {
        no: `PMT-${month}-${String(paymentSeq).padStart(3, '0')}`,
        customerId: data.customerId,
        date: data.date,
        amount: round2(data.amount),
        currency: data.currency || 'CNY',
        claimed: 0,
        bank: data.bank || '',
        source: data.source || '手工录入',
        summary: data.summary || '',
        importedAt: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-'),
        importer: '陈静',
        fileName: data.fileName || '',
        claims: []
      }
      this.payments.unshift(payment)
      return payment
    },
    removePayment(no) {
      const p = this.paymentByNo(no)
      if (!p || p.flag || this.claimedOfPay(p) > 0.005) return false
      this.payments = this.payments.filter((x) => x.no !== no)
      return true
    },
    refundPayment(no, note) {
      const p = this.paymentByNo(no)
      if (!p || p.flag) return null
      p.flag = '已退款'
      p.flagAt = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      p.flagNote = note
      return p
    },
    freezePayment(no, note) {
      const p = this.paymentByNo(no)
      if (!p || p.flag) return null
      p.flag = '禁止认领'
      p.flagAt = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      p.flagNote = note
      return p
    },
    claimableInvoices(customerId) {
      return this.invoices
        .filter(
          (v) =>
            v.customerId === customerId &&
            v.status === '已开票' &&
            round2(v.amount - (v.paid || 0)) > 0.005
        )
        .sort((a, b) => (a.no < b.no ? -1 : 1))
    },
    claimPayment(no, allocations) {
      const p = this.paymentByNo(no)
      if (!p || p.flag) return null
      const remainPay = round2(p.amount - this.claimedOfPay(p))
      if (remainPay <= 0.005) return null
      const rows = (allocations || [])
        .filter((a) => Number(a.amount) > 0)
        .map((a) => ({ invoiceNo: a.invoiceNo, amount: round2(a.amount) }))
      if (!rows.length) return null
      const total = round2(rows.reduce((s, a) => s + a.amount, 0))
      if (total > remainPay + 0.005) return null
      const byInv = new Map()
      rows.forEach((a) => byInv.set(a.invoiceNo, round2((byInv.get(a.invoiceNo) || 0) + a.amount)))
      for (const [invNo, amt] of byInv) {
        const inv = this.invoiceByNo(invNo)
        if (!inv || inv.customerId !== p.customerId || inv.status !== '已开票') return null
        if (amt > round2(inv.amount - (inv.paid || 0)) + 0.005) return null
      }
      const at = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
      rows.forEach((a) => {
        const inv = this.invoiceByNo(a.invoiceNo)
        inv.paid = round2((inv.paid || 0) + a.amount)
        p.claims.push({
          payNo: p.no,
          invNo: inv.no,
          amount: a.amount,
          at,
          by: '李静',
          feeType: inv.groups?.length === 1 ? inv.groups[0].taxItem : `${inv.groups?.length || 0} 个开票项目`
        })
      })
      p.claimed = round2((p.claimed || 0) + total)
      return { payment: p, total: p.claimed, count: rows.length }
    }
  }
})
