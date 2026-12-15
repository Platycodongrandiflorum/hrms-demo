export const CURRENT_USER = '李静'

export const CUSTOMERS = [
  '华宇电子股份有限公司', '星辰文化传媒有限公司', '优联供应链服务有限公司',
  '明德医疗器械有限公司', '智谷软件技术有限公司', '海纳国际贸易有限公司',
  '云图数据科技有限公司', '瑞丰食品有限公司', '启明新能源科技有限公司', '恒通物流有限公司'
]

export const BIZ_TYPES = [
  '劳务派遣',
  '人事代理',
  '外包服务',
  '招聘服务',
  '灵活用工',
  '员工福利',
  '人才测评',
  '培训服务'
]

export const OWNERS = [
  '李静',
  '王强',
  '赵敏',
  '陈静'
]

export const PRICE_MODES = [
  '单价',
  '比例',
  '综合报价'
]

export const CHARGE_ITEMS = [
  { code: 'CH-01', name: '量表测评', unit: '人次', trigger: '完成人次', defPrice: 0, taxRate: 6, costAcc: '量表采购', inGP: '是', source: '订单' },
  { code: 'CH-02', name: '个人报告', unit: '份', trigger: '报告回传', defPrice: 0, taxRate: 6, costAcc: '—', inGP: '否', source: '订单' },
  { code: 'CH-03', name: '深度/发展报告', unit: '份', trigger: '报告交付', defPrice: 380, taxRate: 6, costAcc: '量表采购', inGP: '是', source: '交付物' },
  { code: 'CH-04', name: '汇总/团队报告', unit: '份', trigger: '客户确认', defPrice: 3000, taxRate: 6, costAcc: '顾问工时', inGP: '是', source: '交付物' },
  { code: 'CH-05', name: '常模/标杆对比报告', unit: '份', trigger: '客户确认', defPrice: 2000, taxRate: 6, costAcc: '顾问工时', inGP: '是', source: '交付物' },
  { code: 'CH-06', name: '解读会·本地', unit: '场', trigger: '客户确认', defPrice: 2500, taxRate: 6, costAcc: '讲师费', inGP: '是', source: '交付物' },
  { code: 'CH-07', name: '解读会·异地', unit: '场', trigger: '客户确认', defPrice: 4000, taxRate: 6, costAcc: '讲师费+差旅', inGP: '是', source: '交付物' },
  { code: 'CH-08', name: '一对一反馈', unit: '人次', trigger: '客户确认', defPrice: 800, taxRate: 6, costAcc: '顾问工时', inGP: '是', source: '交付物' },
  { code: 'CH-09', name: '方案设计/建模', unit: '项目', trigger: '立项即计', defPrice: 20000, taxRate: 6, costAcc: '顾问工时', inGP: '是', source: '项目' },
  { code: 'CH-10', name: '项目管理费', unit: '%合同额', trigger: '按账期', defPrice: 8, taxRate: 6, costAcc: '—', inGP: '是', source: '账期' },
  { code: 'CH-11', name: '平台使用费', unit: '年', trigger: '按账期', defPrice: 60000, taxRate: 6, costAcc: '—', inGP: '是', source: '账期' },
  { code: 'CH-12', name: '加急费', unit: '项目', trigger: '变更触发', defPrice: 5000, taxRate: 6, costAcc: '—', inGP: '是', source: '变更' },
  { code: 'CH-13', name: '差旅费', unit: '次', trigger: '实报实销', defPrice: 0, taxRate: 0, costAcc: '差旅', inGP: '否', source: '报销' },
  { code: 'CH-14', name: '复测/重测', unit: '人次', trigger: '订单', defPrice: 80, taxRate: 6, costAcc: '量表采购', inGP: '是', source: '订单' }
]

export function chargeItemOf(code) {
  if (!code) {
    return { code: '—', name: '其他费用', unit: '项', trigger: '按实际', defPrice: 0, taxRate: 6, costAcc: '—', inGP: '是', source: '手工' }
  }
  return CHARGE_ITEMS.find((c) => c.code === code) || { code, name: code, unit: '项', trigger: '按实际', taxRate: 6, costAcc: '—', inGP: '是', source: '手工' }
}

export function guessChargeCode(name) {
  const s = String(name || '')
  if (s.includes('汇总') || s.includes('团队报告')) return 'CH-04'
  if (s.includes('解读会') && s.includes('异地')) return 'CH-07'
  if (s.includes('解读会')) return 'CH-06'
  if (s.includes('深度') || s.includes('发展报告')) return 'CH-03'
  if (s.includes('常模') || s.includes('标杆')) return 'CH-05'
  if (s.includes('反馈')) return 'CH-08'
  if (s.includes('项目管理')) return 'CH-10'
  if (s.includes('差旅')) return 'CH-13'
  return ''
}

export const CYCLES = [
  '一次性',
  '每月',
  '每年',
  '按批次',
  '按里程碑'
]

export const BASE_TYPES = [
  '社保缴费基数',
  '工资总额',
  '服务人数',
  '代收代付金额',
  '入职实际年薪'
]

export const BASE_TYPES_OF = {
  招聘服务: { 比例: ['入职实际年薪'], 单价: ['服务人数'], 综合报价: [] },
  灵活用工: { 比例: ['代收代付金额'], 单价: ['服务人数'], 综合报价: [] },
  培训服务: { 比例: [], 单价: ['服务人数'], 综合报价: [] }
}

export const CYCLE_OF = {
  招聘服务: ['一次性', '按批次', '按里程碑'],
  灵活用工: ['一次性', '每月'],
  培训服务: ['一次性', '按批次', '按里程碑']
}

export const MAKEUP_MODES = [
  '人',
  '人月'
]

export const CITIES = [
  '上海',
  '北京',
  '广州',
  '深圳',
  '杭州',
  '苏州',
  '南京',
  '成都',
  '武汉',
  '石家庄'
]

export const PLAN_STATUS = [
  '启用',
  '停用'
]

export const PRICE_UNITS = [
  '元/人次',
  '元/人',
  '元/人月',
  '元/份',
  '元/场'
]

export const SETTLE_CYCLES = [
  '月结 30 天',
  '月结 15 天',
  '按项目节点结算',
  '预付 50%'
]

export const INVOICE_ENTITIES = [
  '上海外服',
  '北京外服',
  '广东南服'
]

export const SCALE_VENDORS = [
  'SHL',
  '倍智',
  '北森',
  'ATA',
  '其他'
]

export const TRAIN_DIRECTIONS = [
  '客户付费',
  '含在服务费',
  '内部承担'
]

export const MS_RULES = [
  { v: 'onboard', t: '到岗确认日', a: 'A' },
  { v: 'projectStart', t: '项目启动日', a: 'A' },
  { v: 'guardEnd', t: '保证期届满', a: 'A' },
  { v: 'afterOnboard', t: '到岗后 N 天', a: 'A' },
  { v: 'onboardCount', t: '累计到岗 ≥ N 人', a: 'A' },
  { v: 'projectClose', t: '项目结项（需举证）', a: 'B' }
]

export const CONTRACTS = [
  { no: 'HT-2026-0012', customer: '华宇电子股份有限公司', business: '劳务派遣', owner: '李静', status: '履约中', start: '2026-01-01', end: '2026-12-31' },
  { no: 'HT-2026-0008', customer: '星辰文化传媒有限公司', business: '外包服务', owner: '王强', status: '履约中', start: '2026-03-01', end: '2027-02-28' },
  { no: 'HT-2026-0015', customer: '优联供应链服务有限公司', business: '劳务派遣', owner: '赵敏', status: '待生效', start: '2026-11-01', end: '2027-10-31' },
  { no: 'HT-2026-0003', customer: '明德医疗器械有限公司', business: '外包服务', owner: '李静', status: '履约中', start: '2026-02-01', end: '2027-01-31' },
  { no: 'HT-2026-0018', customer: '智谷软件技术有限公司', business: '招聘服务', owner: '王强', status: '履约中', start: '2026-10-15', end: '2027-10-14' },
  { no: 'HT-2026-0006', customer: '海纳国际贸易有限公司', business: '劳务派遣', owner: '赵敏', status: '履约中', start: '2026-04-01', end: '2027-03-31' },
  { no: 'HT-2026-0011', customer: '云图数据科技有限公司', business: '人事代理', owner: '李静', status: '履约中', start: '2026-06-01', end: '2026-11-10' },
  { no: 'HT-2026-0017', customer: '启明新能源科技有限公司', business: '外包服务', owner: '赵敏', status: '履约中', start: '2026-09-01', end: '2027-08-31' },
  { no: 'HT-2026-0020', customer: '恒通物流有限公司', business: '劳务派遣', owner: '李静', status: '待生效', start: '2026-12-01', end: '2027-11-30' },
  { no: 'HT-2026-0014', customer: '华宇电子股份有限公司', business: '招聘服务', owner: '李静', status: '履约中', start: '2026-07-01', end: '2027-06-30' },
  { no: 'HT-2026-0026', customer: '华宇电子股份有限公司', business: '灵活用工', owner: '李静', status: '履约中', start: '2026-01-01', end: '2026-12-31' },
  { no: 'HT-2026-0033', customer: '优联供应链服务有限公司', business: '灵活用工', owner: '王强', status: '履约中', start: '2026-09-01', end: '2027-08-31' },
  { no: 'HT-2026-0038', customer: '星辰文化传媒有限公司', business: '灵活用工', owner: '赵敏', status: '履约中', start: '2026-10-01', end: '2027-09-30' },
  { no: 'HT-2026-0041', customer: '华宇电子股份有限公司', business: '员工福利', owner: '李静', status: '履约中', start: '2026-01-01', end: '2026-12-31' },
  { no: 'HT-2026-0042', customer: '星辰文化传媒有限公司', business: '员工福利', owner: '王强', status: '履约中', start: '2026-03-01', end: '2027-02-28' },
  { no: 'HT-2026-0043', customer: '明德医疗器械有限公司', business: '员工福利', owner: '李静', status: '履约中', start: '2026-01-01', end: '2026-12-31' },
  { no: 'HT-2026-0044', customer: '优联供应链服务有限公司', business: '员工福利', owner: '王强', status: '待生效', start: '2027-01-01', end: '2027-12-31' },
  { no: 'HT-2026-0051', customerId: 'C001', customer: '华宇电子股份有限公司', business: '人才测评', owner: '李静', status: '履约中', start: '2026-01-01', end: '2026-12-31' },
  { no: 'HT-2026-0052', customerId: 'C002', customer: '星辰文化传媒有限公司', business: '人才测评', owner: '王强', status: '履约中', start: '2026-03-01', end: '2027-02-28' },
  { no: 'HT-2026-0053', customerId: 'C004', customer: '明德医疗器械有限公司', business: '人才测评', owner: '李静', status: '履约中', start: '2026-02-01', end: '2027-01-31' },
  { no: 'HT-2026-0054', customerId: 'C003', customer: '优联供应链服务有限公司', business: '人才测评', owner: '王强', status: '履约中', start: '2026-09-01', end: '2027-08-31' },
  { no: 'HT-2026-0055', customerId: 'C005', customer: '智谷软件技术有限公司', business: '人才测评', owner: '王强', status: '履约中', start: '2026-10-15', end: '2027-10-14' },
  { no: 'HT-2026-0056', customerId: 'C001', customer: '华宇电子股份有限公司', business: '员工福利', owner: '李静', status: '待生效', start: '2027-01-01', end: '2027-12-31' },
  { no: 'HT-2026-0061', customerId: 'C001', customer: '华宇电子股份有限公司', business: '培训服务', owner: '陈静', status: '履约中', start: '2026-01-01', end: '2026-12-31' },
  { no: 'HT-2026-0062', customerId: 'C002', customer: '星辰文化传媒有限公司', business: '培训服务', owner: '陈静', status: '履约中', start: '2026-03-01', end: '2027-02-28' },
  { no: 'HT-2026-0063', customerId: 'C006', customer: '海纳国际贸易有限公司', business: '培训服务', owner: '赵敏', status: '履约中', start: '2026-05-01', end: '2027-04-30' }
]

export const PLANS = [
  {
    id: 'P001', name: '华宇电子-派遣标准方案（上海）', contractNo: 'HT-2026-0012',
    customer: '华宇电子股份有限公司', bizType: '劳务派遣', owner: '李静',
    priceMode: '单价', unitPrice: 120, ratio: 0, baseType: '社保缴费基数', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [{ from: 1, to: 100, price: 120 }, { from: 101, to: 200, price: 110 }, { from: 201, to: 9999, price: 100 }],
    cities: [{ city: '上海', price: 120 }, { city: '苏州', price: 110 }],
    extras: [{ name: '入职体检费', amount: 180, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 30, archive: true, archiveFee: 20, taxRate: 6,
    status: '启用', bills: 9, createdAt: '2026-01-05 10:20', updatedAt: '2026-09-12 14:10', creator: '李静'
  },
  {
    id: 'P002', name: '星辰文化-内容审核外包（按月）', contractNo: 'HT-2026-0008',
    customer: '星辰文化传媒有限公司', bizType: '外包服务', owner: '王强',
    priceMode: '单价', unitPrice: 6800, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [{ from: 1, to: 50, price: 6800 }, { from: 51, to: 100, price: 6500 }],
    cities: [{ city: '北京', price: 6800 }],
    extras: [],
    makeupMode: '人月', makeupFee: 50, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 7, createdAt: '2026-02-10 09:40', updatedAt: '2026-08-20 11:30', creator: '王强'
  },
  {
    id: 'P003', name: '优联供应链-派遣（阶梯价）', contractNo: 'HT-2026-0015',
    customer: '优联供应链服务有限公司', bizType: '劳务派遣', owner: '赵敏',
    priceMode: '单价', unitPrice: 105, ratio: 0, baseType: '社保缴费基数', packagePrice: 0,
    cycle: '每月', wholeFee: 30000,
    tiers: [{ from: 1, to: 150, price: 105 }, { from: 151, to: 300, price: 95 }],
    cities: [{ city: '广州', price: 105 }, { city: '深圳', price: 115 }],
    extras: [{ name: '工装与门禁', amount: 120, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 30, archive: true, archiveFee: 20, taxRate: 6,
    status: '启用', bills: 0, createdAt: '2026-10-09 15:20', updatedAt: '2026-10-09 15:20', creator: '赵敏'
  },
  {
    id: 'P004', name: '明德医疗-薪酬外包（按比例）', contractNo: 'HT-2026-0003',
    customer: '明德医疗器械有限公司', bizType: '外包服务', owner: '李静',
    priceMode: '比例', unitPrice: 0, ratio: 3.5, baseType: '工资总额', packagePrice: 0,
    cycle: '每月', wholeFee: 20000,
    tiers: [],
    cities: [{ city: '南京', price: 0 }],
    extras: [{ name: '个税申报', amount: 500, cycle: '每月' }],
    makeupMode: '人月', makeupFee: 40, archive: true, archiveFee: 20, taxRate: 6,
    status: '启用', bills: 8, createdAt: '2026-01-20 10:10', updatedAt: '2026-10-08 10:00', creator: '李静'
  },
  {
    id: 'P005', name: '智谷软件-校招 RPO 项目包', contractNo: 'HT-2026-0018',
    customer: '智谷软件技术有限公司', bizType: '招聘服务', owner: '王强',
    priceMode: '综合报价', unitPrice: 0, ratio: 0, baseType: '服务人数', packagePrice: 480000,
    cycle: '按里程碑', wholeFee: 0, settleCycle: '按里程碑 30 天', invoiceEntity: '杭州智谷人力资源有限公司',
    floor: 0, milestones: [
      { name: '启动', pct: 30, rule: 'projectStart' },
      { name: '首批到岗', pct: 40, rule: 'onboardCount', n: 4 },
      { name: '结项', pct: 30, rule: 'projectClose', evidence: '结项报告' }
    ], guaranteeDays: 30,
    tiers: [],
    cities: [{ city: '杭州', price: 480000 }],
    extras: [{ name: '笔面试场地', amount: 12000, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-10-11 09:00', updatedAt: '2026-10-20 17:40', creator: '王强'
  },
  {
    id: 'P006', name: '海纳国际-派遣标准方案（广州）', contractNo: 'HT-2026-0006',
    customer: '海纳国际贸易有限公司', bizType: '劳务派遣', owner: '赵敏',
    priceMode: '单价', unitPrice: 98, ratio: 0, baseType: '社保缴费基数', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [{ from: 1, to: 80, price: 98 }],
    cities: [{ city: '广州', price: 98 }],
    extras: [],
    makeupMode: '人', makeupFee: 30, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 6, createdAt: '2026-03-21 16:10', updatedAt: '2026-09-15 09:20', creator: '赵敏'
  },
  {
    id: 'P007', name: '云图数据-人事代理（社保+公积金）', contractNo: 'HT-2026-0011',
    customer: '云图数据科技有限公司', bizType: '人事代理', owner: '李静',
    priceMode: '单价', unitPrice: 65, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '北京', price: 65 }],
    extras: [{ name: '公积金开户', amount: 800, cycle: '一次性' }],
    makeupMode: '人月', makeupFee: 25, archive: true, archiveFee: 15, taxRate: 6,
    status: '停用', bills: 5, createdAt: '2026-05-22 14:20', updatedAt: '2026-10-09 11:30', creator: '李静'
  },
  {
    id: 'P008', name: '启明新能源-产线外包（整户保底）', contractNo: 'HT-2026-0017',
    customer: '启明新能源科技有限公司', bizType: '外包服务', owner: '赵敏',
    priceMode: '单价', unitPrice: 7200, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '每月', wholeFee: 400000,
    tiers: [{ from: 1, to: 60, price: 7200 }, { from: 61, to: 120, price: 7000 }],
    cities: [{ city: '成都', price: 7200 }],
    extras: [{ name: '安全培训', amount: 300, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 50, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 2, createdAt: '2026-08-25 16:00', updatedAt: '2026-10-18 10:15', creator: '赵敏'
  },
  {
    id: 'P009', name: '华宇电子-灵工标准方案（客服/包装）', contractNo: 'HT-2026-0026',
    customer: '华宇电子股份有限公司', bizType: '灵活用工', owner: '李静',
    priceMode: '比例', unitPrice: 0, ratio: 8, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '苏州', price: 0 }, { city: '上海', price: 0 }, { city: '石家庄', price: 0 }],
    extras: [{ name: '意外险（按人次）', amount: 30, cycle: '每月' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    lmGuide: [
      { city: '苏州', shift: 480, piece: 1.2, unit: '件' },
      { city: '上海', shift: 520, piece: 1.35, unit: '件' },
      { city: '石家庄', shift: 420, piece: 1.0, unit: '件' }
    ],
    status: '启用', bills: 2, createdAt: '2026-01-06 09:20', updatedAt: '2026-09-12 14:10', creator: '李静'
  },
  {
    id: 'P010', name: '优联供应链-仓储分拣灵工方案', contractNo: 'HT-2026-0033',
    customer: '优联供应链服务有限公司', bizType: '灵活用工', owner: '王强',
    priceMode: '单价', unitPrice: 120, priceUnit: '元/人月', ratio: 0, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '广州', price: 0 }, { city: '深圳', price: 0 }],
    extras: [{ name: '意外险（按人次）', amount: 30, cycle: '每月' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    lmGuide: [
      { city: '广州', shift: 0, piece: 1.2, unit: '件' },
      { city: '深圳', shift: 0, piece: 1.35, unit: '件' }
    ],
    status: '启用', bills: 1, createdAt: '2026-09-02 10:40', updatedAt: '2026-10-20 16:00', creator: '王强'
  },
  {
    id: 'P011', name: '星辰文化-内容审核众包方案', contractNo: 'HT-2026-0038',
    customer: '星辰文化传媒有限公司', bizType: '灵活用工', owner: '赵敏',
    priceMode: '综合报价', unitPrice: 0, priceUnit: '元/人月', ratio: 0, baseType: '代收代付金额', packagePrice: 96000,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '北京', price: 0 }],
    extras: [{ name: '意外险（按人次）', amount: 30, cycle: '每月' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    lmGuide: [{ city: '北京', shift: 600, piece: 0, unit: '件' }],
    status: '启用', bills: 0, createdAt: '2026-10-08 14:30', updatedAt: '2026-10-08 14:30', creator: '赵敏'
  },
  {
    id: 'P012', name: '华宇电子-员工福利（商保+弹性+健康）', contractNo: 'HT-2026-0041',
    customerId: 'C001', customer: '华宇电子股份有限公司', bizType: '员工福利', owner: '李静',
    version: 'v2', priceUnit: '元/人月', code: 'SP-2026-0031',
    priceMode: '比例', unitPrice: 0, ratio: 3.5, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '上海', price: 0 }],
    extras: [{ name: '入职体检（代付）', amount: 180, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    welfarePkgs: [
      { line: '商业险', name: '补充医疗 A 款', unit: '人·年', price: 1520, wait: 90 },
      { line: '商业险', name: '意外险 20 万', unit: '人·年', price: 180, wait: 0 },
      { line: '弹性福利', name: '中秋礼品包', unit: '人·份', price: 300, settle: '发放包干不退' },
      { line: '弹性福利', name: '春节年货包', unit: '人·份', price: 800, settle: '按实际核销' },
      { line: '健康服务', name: '年度体检套餐 B', unit: '人·次', price: 450, wait: 0 }
    ],
    status: '启用', bills: 3, createdAt: '2026-01-05 09:30', updatedAt: '2026-09-20 15:10', creator: '李静'
  },
  {
    id: 'P013', name: '星辰文化-弹性福利（节日+生日）', contractNo: 'HT-2026-0042',
    customer: '星辰文化传媒有限公司', bizType: '员工福利', owner: '王强',
    version: 'v1', priceUnit: '元/人月', code: 'SP-2026-0037',
    priceMode: '比例', unitPrice: 0, ratio: 3.5, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '北京', price: 0 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    welfarePkgs: [
      { line: '弹性福利', name: '生日礼遇', unit: '人·份', price: 200, settle: '按实际核销' },
      { line: '弹性福利', name: '中秋礼品包', unit: '人·份', price: 300, settle: '发放包干不退' },
      { line: '弹性福利', name: '春节年货包', unit: '人·份', price: 800, settle: '按实际核销' }
    ],
    status: '启用', bills: 2, createdAt: '2026-02-28 11:20', updatedAt: '2026-10-20 17:40', creator: '王强'
  },
  {
    id: 'P014', name: '明德医疗-员工福利（体检+补充医疗）', contractNo: 'HT-2026-0043',
    customer: '明德医疗器械有限公司', bizType: '员工福利', owner: '李静',
    version: 'v1', priceUnit: '元/人月', code: 'SP-2026-0043',
    priceMode: '比例', unitPrice: 0, ratio: 3.5, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '南京', price: 0 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    welfarePkgs: [
      { line: '商业险', name: '补充医疗 B 款', unit: '人·年', price: 1200, wait: 30 },
      { line: '健康服务', name: '年度体检套餐 B', unit: '人·次', price: 450, wait: 0 }
    ],
    status: '启用', bills: 1, createdAt: '2025-12-26 10:00', updatedAt: '2026-10-08 09:15', creator: '李静'
  },
  {
    id: 'P015', name: '优联供应链-员工福利（商保筹建）', contractNo: 'HT-2026-0044',
    customer: '优联供应链服务有限公司', bizType: '员工福利', owner: '王强',
    version: 'v1', priceUnit: '元/人月', code: 'SP-2026-0048',
    priceMode: '比例', unitPrice: 0, ratio: 3.5, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0,
    tiers: [],
    cities: [{ city: '广州', price: 0 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    welfarePkgs: [
      { line: '商业险', name: '补充医疗 B 款', unit: '人·年', price: 1200, wait: 30 },
      { line: '商业险', name: '意外险 20 万', unit: '人·年', price: 180, wait: 0 }
    ],
    status: '启用', bills: 0, createdAt: '2026-11-02 14:05', updatedAt: '2026-11-02 14:05', creator: '王强'
  },
  {
    id: 'P016', name: '华宇电子-校招测评包（2027 届）', contractNo: 'HT-2026-0051',
    customerId: 'C001', customer: '华宇电子股份有限公司', bizType: '人才测评', owner: '李静',
    version: 'v1.0', priceUnit: '元/人次', minQty: 100,
    priceMode: '单价', unitPrice: 160, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '每月', wholeFee: 20000, settleCycle: '月结 30 天', invoiceEntity: '上海外服',
    tiers: [{ from: 1, to: 99, price: 180 }, { from: 100, to: 499, price: 160 }, { from: 500, to: 99999, price: 140 }],
    cities: [{ city: '上海', price: 160 }],
    extras: [
      { name: '汇总报告', amount: 3000, cycle: '一次性' },
      { name: '解读会·本地', amount: 2500, cycle: '一次性' },
      { name: '解读会·异地', amount: 2500, cycle: '一次性' }
    ],
    assessGuide: [
      { code: 'OPQ32r', name: '职业性格问卷', vendor: 'SHL', level: 'Manager Report', vendPrice: 90, salePrice: 160, includeReport: true },
      { code: 'Verify G+', name: '通用认知能力', vendor: 'SHL', level: 'Standard Report', vendPrice: 120, salePrice: 190, includeReport: true }
    ],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 3, createdAt: '2026-09-18 10:20', updatedAt: '2026-10-30 14:05', creator: '李静'
  },
  {
    id: 'P017', name: '星辰文化-管理干部盘点包', contractNo: 'HT-2026-0052',
    customerId: 'C002', customer: '星辰文化传媒有限公司', bizType: '人才测评', owner: '王强',
    version: 'v2.0', priceUnit: '元/人次', minQty: 20,
    priceMode: '单价', unitPrice: 300, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '一次性', wholeFee: 0, settleCycle: '月结 15 天', invoiceEntity: '上海外服',
    tiers: [],
    cities: [{ city: '北京', price: 300 }],
    extras: [
      { name: '汇总报告', amount: 2400, cycle: '一次性' },
      { name: '解读会·本地', amount: 2500, cycle: '一次性' }
    ],
    assessGuide: [
      { code: 'LP-360', name: '领导力素质测评', vendor: '倍智', level: '发展报告', vendPrice: 200, salePrice: 300, includeReport: true }
    ],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-06-12 09:00', updatedAt: '2026-09-28 11:30', creator: '王强'
  },
  {
    id: 'P018', name: '明德医疗-人才盘点包', contractNo: 'HT-2026-0053',
    customerId: 'C004', customer: '明德医疗器械有限公司', bizType: '人才测评', owner: '李静',
    version: 'v1.0', priceUnit: '元/人次', minQty: 50,
    priceMode: '单价', unitPrice: 150, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '一次性', wholeFee: 0, settleCycle: '月结 30 天', invoiceEntity: '上海外服',
    tiers: [],
    cities: [{ city: '南京', price: 150 }],
    extras: [{ name: '解读会·本地', amount: 2500, cycle: '一次性' }],
    assessGuide: [
      { code: 'JC-01', name: '岗位胜任力测评', vendor: '北森', level: '匹配度报告', vendPrice: 100, salePrice: 150, includeReport: true }
    ],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-05-08 15:40', updatedAt: '2026-08-18 10:10', creator: '李静'
  },
  {
    id: 'P019', name: '优联供应链-蓝领入职测评包', contractNo: 'HT-2026-0054',
    customerId: 'C003', customer: '优联供应链服务有限公司', bizType: '人才测评', owner: '王强',
    version: 'v1.0', priceUnit: '元/人次', minQty: 20,
    priceMode: '单价', unitPrice: 160, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '每月', wholeFee: 8000, settleCycle: '月结 30 天', invoiceEntity: '上海外服',
    tiers: [{ from: 1, to: 49, price: 180 }, { from: 50, to: 99999, price: 160 }],
    cities: [{ city: '广州', price: 160 }],
    extras: [
      { name: '汇总报告', amount: 1600, cycle: '一次性' },
      { name: '解读会·本地', amount: 2500, cycle: '一次性' }
    ],
    assessGuide: [
      { code: 'OPQ32r', name: '职业性格问卷', vendor: 'SHL', level: 'Manager Report', vendPrice: 90, salePrice: 160, includeReport: true },
      { code: 'Verify G+', name: '通用认知能力', vendor: 'SHL', level: 'Standard Report', vendPrice: 120, salePrice: 190, includeReport: true }
    ],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-08-20 14:00', updatedAt: '2026-10-26 16:20', creator: '王强'
  },
  {
    id: 'P020', name: '智谷软件-社招胜任力测评（框架）', contractNo: 'HT-2026-0055',
    customerId: 'C005', customer: '智谷软件技术有限公司', bizType: '人才测评', owner: '王强',
    version: 'v1.0', priceUnit: '元/人次', minQty: 30,
    priceMode: '单价', unitPrice: 180, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '一次性', wholeFee: 0, settleCycle: '按项目节点结算', invoiceEntity: '上海外服',
    tiers: [],
    cities: [{ city: '杭州', price: 180 }],
    extras: [{ name: '汇总报告', amount: 1800, cycle: '一次性' }],
    assessGuide: [
      { code: 'JC-01', name: '岗位胜任力测评', vendor: '北森', level: '匹配度报告', vendPrice: 110, salePrice: 180, includeReport: true }
    ],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 0, createdAt: '2026-10-16 09:30', updatedAt: '2026-10-16 09:30', creator: '王强'
  },
  {
    id: 'P021', name: '华宇电子-2027 年度员工福利方案', contractNo: 'HT-2026-0056',
    customerId: 'C001', customer: '华宇电子股份有限公司', bizType: '员工福利', owner: '李静',
    version: 'v1.0', priceUnit: '元/人月', minQty: 0,
    priceMode: '比例', unitPrice: 0, ratio: 3.5, baseType: '代收代付金额', packagePrice: 0,
    cycle: '每月', wholeFee: 0, settleCycle: '月结 30 天', invoiceEntity: '上海外服',
    tiers: [],
    cities: [{ city: '上海', price: 0 }],
    extras: [{ name: '入职体检（代付）', amount: 180, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6, welfareRate: 3.5,
    welfarePkgs: [
      { line: '商业险', name: '补充医疗 A 款', unit: '人·年', price: 1520, wait: 90 },
      { line: '商业险', name: '意外险 20 万', unit: '人·年', price: 180, wait: 0 },
      { line: '弹性福利', name: '中秋礼品包', unit: '人·份', price: 300, settle: '发放包干不退' },
      { line: '健康服务', name: '年度体检套餐 B', unit: '人·次', price: 450, wait: 0 }
    ],
    status: '启用', bills: 0, createdAt: '2026-10-20 11:00', updatedAt: '2026-10-20 11:00', creator: '李静'
  },
  {
    id: 'P022', name: '华宇电子-猎头方案（年薪 20%·保底 6 万）', contractNo: 'HT-2026-0014',
    customerId: 'C001', customer: '华宇电子股份有限公司', bizType: '招聘服务', owner: '王婷',
    version: 'v1.0', priceUnit: '元/人', minQty: 0,
    priceMode: '比例', unitPrice: 0, ratio: 20, baseType: '入职实际年薪', packagePrice: 0,
    cycle: '按里程碑', wholeFee: 0, settleCycle: '到岗后 30 天', invoiceEntity: '上海外服',
    floor: 60000, milestones: [{ name: '入职', pct: 50, rule: 'onboard' }, { name: '过保', pct: 50, rule: 'guardEnd' }], guaranteeDays: 90,
    tiers: [],
    cities: [{ city: '苏州', price: 0 }],
    extras: [{ name: '背调（第三方）', amount: 280, cycle: '一次性', nature: '代收代付' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-07-02 10:20', updatedAt: '2026-09-12 14:00', creator: '王婷'
  },
  {
    id: 'P023', name: '海纳国际-猎头方案（年薪 22%·保底 8 万）', contractNo: 'HT-2026-0023',
    customer: '海纳国际贸易有限公司', bizType: '招聘服务', owner: '王婷',
    version: 'v1.0', priceUnit: '元/人', minQty: 0,
    priceMode: '比例', unitPrice: 0, ratio: 22, baseType: '入职实际年薪', packagePrice: 0,
    cycle: '按里程碑', wholeFee: 0, settleCycle: '到岗后 30 天', invoiceEntity: '上海外服',
    floor: 80000, milestones: [{ name: '入职', pct: 50, rule: 'onboard' }, { name: '过保', pct: 50, rule: 'guardEnd' }], guaranteeDays: 90,
    tiers: [],
    cities: [{ city: '广州', price: 0 }],
    extras: [{ name: '背调（第三方）', amount: 420, cycle: '一次性', nature: '代收代付' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-05-08 09:30', updatedAt: '2026-08-18 16:20', creator: '王婷'
  },
  {
    id: 'P024', name: '明德医疗-技术岗猎头（年薪 18%·保底 5 万）', contractNo: 'HT-2026-0024',
    customerId: 'C004', customer: '明德医疗器械有限公司', bizType: '招聘服务', owner: '王婷',
    version: 'v1.0', priceUnit: '元/人', minQty: 0,
    priceMode: '比例', unitPrice: 0, ratio: 18, baseType: '入职实际年薪', packagePrice: 0,
    cycle: '按里程碑', wholeFee: 0, settleCycle: '到岗后 30 天', invoiceEntity: '上海外服',
    floor: 50000, milestones: [{ name: '入职', pct: 50, rule: 'onboard' }, { name: '过保', pct: 50, rule: 'guardEnd' }], guaranteeDays: 90,
    tiers: [],
    cities: [{ city: '南京', price: 0 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 0, createdAt: '2026-03-12 15:10', updatedAt: '2026-05-20 11:00', creator: '王婷'
  },
  {
    id: 'P025', name: '星辰文化-RPO（按人到岗 6,000 元/人）', contractNo: 'HT-2026-0008',
    customerId: 'C002', customer: '星辰文化传媒有限公司', bizType: '招聘服务', owner: '陈晨',
    version: 'v1.0', priceUnit: '元/人', minQty: 0,
    priceMode: '单价', unitPrice: 6000, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '按批次', wholeFee: 0, settleCycle: '到岗后 15 天', invoiceEntity: '北京星辰人力资源服务有限公司',
    floor: 0, milestones: [{ name: '到岗', pct: 100, rule: 'onboard' }], guaranteeDays: 30,
    tiers: [],
    cities: [{ city: '北京', price: 6000 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-08-20 10:00', updatedAt: '2026-08-20 10:00', creator: '陈晨'
  },
  {
    id: 'P026', name: '恒通物流-区域岗猎头（年薪 20%·保底 5.5 万）', contractNo: 'HT-2025-0117',
    customer: '恒通物流集团股份有限公司', bizType: '招聘服务', owner: '赵敏',
    version: 'v1.0', priceUnit: '元/人', minQty: 0,
    priceMode: '比例', unitPrice: 0, ratio: 20, baseType: '入职实际年薪', packagePrice: 0,
    cycle: '按里程碑', wholeFee: 0, settleCycle: '到岗后 30 天', invoiceEntity: '上海外服',
    floor: 55000, milestones: [{ name: '入职', pct: 50, rule: 'onboard' }, { name: '过保', pct: 50, rule: 'guardEnd' }], guaranteeDays: 60,
    tiers: [],
    cities: [{ city: '武汉', price: 0 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '停用', bills: 1, createdAt: '2026-04-30 14:00', updatedAt: '2026-04-30 14:00', creator: '赵敏'
  },
  {
    id: 'P027', name: '华宇电子-培训服务年度包（2026）', contractNo: 'HT-2026-0061',
    customerId: 'C001', customer: '华宇电子股份有限公司', bizType: '培训服务', owner: '陈静',
    version: 'v2.0', priceUnit: '元/人', minQty: 0,
    priceMode: '单价', unitPrice: 380, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '按批次', wholeFee: 0, settleCycle: '月结 30 天', invoiceEntity: '上海外服',
    trainItems: [
      { code: 'T-01', name: '客服岗前培训', hours: 6, price: 380, include: 0, overPrice: 420, direct: '客户付费' },
      { code: 'T-02', name: '分拣上岗培训', hours: 6, price: 400, include: 50, overPrice: 440, direct: '客户付费' },
      { code: 'T-03', name: '叉车证复审', hours: 4, price: 520, include: 0, overPrice: 560, direct: '客户付费' },
      { code: 'T-04', name: '新员工合规培训', hours: 4, price: 0, include: 0, overPrice: 0, direct: '含在服务费' }
    ],
    tiers: [],
    cities: [{ city: '上海', price: 380 }, { city: '苏州', price: 380 }],
    extras: [{ name: '教材费', amount: 30, cycle: '一次性' }],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 2, createdAt: '2026-01-08 09:20', updatedAt: '2026-10-18 15:40', creator: '陈静'
  },
  {
    id: 'P028', name: '星辰文化-内容审核岗前培训（420 元/人·一次性）', contractNo: 'HT-2026-0062',
    customerId: 'C002', customer: '星辰文化传媒有限公司', bizType: '培训服务', owner: '陈静',
    version: 'v1.0', priceUnit: '元/人', minQty: 0,
    priceMode: '单价', unitPrice: 420, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '一次性', wholeFee: 0, settleCycle: '月结 15 天', invoiceEntity: '北京星辰人力资源服务有限公司',
    trainItems: [
      { code: 'T-11', name: '内容审核岗前培训', hours: 5, price: 420, include: 0, overPrice: 460, direct: '客户付费' }
    ],
    tiers: [],
    cities: [{ city: '北京', price: 420 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 1, createdAt: '2026-03-05 14:10', updatedAt: '2026-09-26 10:00', creator: '陈静'
  },
  {
    id: 'P029', name: '海纳国际-岗前培训年度包（含 30 人·超额 390）', contractNo: 'HT-2026-0063',
    customerId: 'C006', customer: '海纳国际贸易有限公司', bizType: '培训服务', owner: '赵敏',
    version: 'v1.0', priceUnit: '元/人', minQty: 30,
    priceMode: '单价', unitPrice: 350, ratio: 0, baseType: '服务人数', packagePrice: 0,
    cycle: '按批次', wholeFee: 0, settleCycle: '月结 30 天', invoiceEntity: '广东南服',
    trainItems: [
      { code: 'T-21', name: '仓储作业安全培训', hours: 4, price: 350, include: 30, overPrice: 390, direct: '客户付费' },
      { code: 'T-22', name: '叉车持证培训', hours: 8, price: 680, include: 0, overPrice: 720, direct: '客户付费' },
      { code: 'T-23', name: '管理层内训', hours: 12, price: 0, include: 0, overPrice: 0, direct: '内部承担' }
    ],
    tiers: [],
    cities: [{ city: '广州', price: 350 }],
    extras: [],
    makeupMode: '人', makeupFee: 0, archive: false, archiveFee: 0, taxRate: 6,
    status: '启用', bills: 0, createdAt: '2026-05-12 11:30', updatedAt: '2026-08-04 16:20', creator: '赵敏'
  }
]

export const PLAN_PROJECTS = [
  { planId: 'P016', no: 'AS-2026-001', customer: '华宇电子', name: '2027 届校招筛选', status: '待结算', amount: 79050 },
  { planId: 'P016', no: 'AS-2026-006', customer: '华宇电子', name: '管理培训训前测评', status: '进行中', amount: 0 },
  { planId: 'P017', no: 'AS-2026-002', customer: '星辰文化', name: '区域经理晋升选拔', status: '已结算', amount: 12100 },
  { planId: 'P018', no: 'AS-2026-003', customer: '明德医疗', name: '中层管理者人才盘点', status: '已结算', amount: 15700 },
  { planId: 'P019', no: 'AS-2026-004', customer: '优联供应链', name: '蓝领入职测评', status: '待结算', amount: 11100 },
  { planId: 'P020', no: 'AS-2026-005', customer: '智谷软件', name: '社招胜任力测评', status: '进行中', amount: 0 }
]
