/* 薪资模块数据种子与纯函数工具 */

export const CATS = [
  { id: 'hrm', name: '人事信息', builtin: true, desc: '同步自花名册，作为算薪入参' },
  { id: 'att', name: '考勤信息', builtin: true, desc: '同步自考勤月报，作为扣款与加班依据' },
  { id: 'fix', name: '固定薪资项', builtin: true, desc: '定薪调薪维护，每月固定引用' },
  { id: 'float', name: '浮动薪资项', builtin: true, desc: '每月手动导入或按公式计算' },
  { id: 'si', name: '社保公积金', builtin: true, desc: '系统自动取数，不可编辑' },
  { id: 'gross', name: '应发', builtin: true, desc: '税前应发合计' },
  { id: 'net', name: '实发与个税', builtin: true, desc: '代扣个税与实发金额' },
  { id: 'c1', name: '福利与补贴', builtin: false, desc: '自定义大类' }
]

export const ITEM_CATEGORIES = CATS.map((c) => ({ ...c }))

/* 薪资项字段：id / catId / category / name / code / type / source(同步|导入|公式|内置) / builtin / formula / used / taxable / tax / dec / remark */
const RAW_ITEMS = [
  { id: 'I01', cat: 'hrm', name: '工号', code: 'empNo', type: '文本', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 0, remark: '同步自花名册' },
  { id: 'I02', cat: 'hrm', name: '姓名', code: 'name', type: '文本', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 0, remark: '同步自花名册' },
  { id: 'I03', cat: 'hrm', name: '部门', code: 'dept', type: '文本', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 0, remark: '同步自花名册' },
  { id: 'I04', cat: 'hrm', name: '入职日期', code: 'joinDate', type: '日期', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 0, remark: '同步自花名册' },
  { id: 'I05', cat: 'hrm', name: '司龄', code: 'seniority', type: '数字', source: '公式', builtin: true, formula: 'ROUND((薪资月份 - 入职日期) / 365, 1)', used: true, taxable: false, dec: 1, remark: '按自然日折算' },

  { id: 'I10', cat: 'att', name: '应出勤天数', code: 'stdDays', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 1, remark: '取自考勤月报' },
  { id: 'I11', cat: 'att', name: '实际出勤天数', code: 'actualDays', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 1, remark: '取自考勤月报' },
  { id: 'I12', cat: 'att', name: '旷工天数', code: 'absent', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 1, remark: '取自考勤月报' },
  { id: 'I13', cat: 'att', name: '事假天数', code: 'personalLeave', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 1, remark: '取自考勤月报' },
  { id: 'I14', cat: 'att', name: '病假天数', code: 'sick', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 1, remark: '取自考勤月报' },
  { id: 'I15', cat: 'att', name: '迟到次数', code: 'late', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 0, remark: '取自考勤月报' },
  { id: 'I16', cat: 'att', name: '加班时长（小时）', code: 'overtime', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 1, remark: '工作日加班 1.5 倍' },
  { id: 'I17', cat: 'att', name: '缺勤差额天数', code: 'gapDays', type: '数字', source: '公式', builtin: true, formula: 'MAX(0, 应出勤天数 - 实际出勤天数 - 旷工天数 - 事假天数 - 病假天数)', used: true, taxable: false, dec: 1, remark: '考勤漏记的天数，按事假口径扣减' },

  { id: 'I20', cat: 'fix', name: '基本工资', code: 'base', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: true, dec: 2, remark: '定薪调薪维护' },
  { id: 'I21', cat: 'fix', name: '岗位工资', code: 'post', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: true, dec: 2, remark: '定薪调薪维护' },
  { id: 'I22', cat: 'fix', name: '固定补贴', code: 'allowance', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: true, dec: 2, remark: '交通、通讯等固定补贴' },
  { id: 'I23', cat: 'fix', name: '绩效基数', code: 'perfBase', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 2, remark: '绩效奖金按基数 × 系数计算' },

  { id: 'I30', cat: 'float', name: '绩效奖金', code: 'perf', type: '数字', source: '导入', builtin: true, formula: '绩效基数 * 绩效系数', used: true, taxable: true, dec: 2, remark: '绩效系数由绩效模块同步或手工导入' },
  { id: 'I31', cat: 'float', name: '加班费', code: 'otPay', type: '数字', source: '公式', builtin: true, formula: '基本工资 / 计薪天数 / 8 * 加班时长 * 1.5', used: true, taxable: true, dec: 2, remark: '工作日 1.5 倍、休息日 2 倍、法定 3 倍' },
  { id: 'I32', cat: 'float', name: '事假扣款', code: 'leaveDeduct', type: '数字', source: '公式', builtin: true, formula: 'ROUND((基本工资 + 岗位工资) / 计薪天数, 2) * (事假天数 + 缺勤差额天数)', used: true, taxable: false, dec: 2, remark: '事假按日工资全额扣减，含考勤漏记天数' },
  { id: 'I33', cat: 'float', name: '病假扣款', code: 'sickDeduct', type: '数字', source: '公式', builtin: true, formula: 'ROUND((基本工资 + 岗位工资) / 计薪天数, 2) * 病假天数 * 0.4', used: true, taxable: false, dec: 2, remark: '病假按日工资的 40% 扣减' },
  { id: 'I34', cat: 'float', name: '旷工扣款', code: 'absentDeduct', type: '数字', source: '公式', builtin: true, formula: 'ROUND((基本工资 + 岗位工资) / 计薪天数, 2) * 旷工天数 * 3', used: true, taxable: false, dec: 2, remark: '旷工按日工资 3 倍扣减' },
  { id: 'I35', cat: 'float', name: '迟到扣款', code: 'lateDeduct', type: '数字', source: '公式', builtin: true, formula: 'MIN(迟到次数 * 50, 500)', used: true, taxable: false, dec: 2, remark: '每次 50 元，单月封顶 500 元' },
  { id: 'I36', cat: 'float', name: '补发工资', code: 'backPay', type: '数字', source: '导入', builtin: false, formula: '', used: true, taxable: true, dec: 2, remark: '调薪追溯等补发，手工导入' },
  { id: 'I37', cat: 'float', name: '其他扣款', code: 'otherDeduct', type: '数字', source: '导入', builtin: false, formula: '', used: true, taxable: false, dec: 2, remark: '罚款、赔偿等，手工导入' },
  { id: 'I38', cat: 'float', name: '绩效系数', code: 'perfCoef', type: '数字', source: '导入', builtin: true, formula: '', used: true, taxable: false, dec: 2, remark: '绩效评定系数，1.0 为达标' },

  { id: 'I45', cat: 'si', name: '社保基数', code: 'siBase', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 2, remark: '取社保模块缴费基数' },
  { id: 'I46', cat: 'si', name: '公积金基数', code: 'fundBase', type: '数字', source: '同步', builtin: true, formula: '', used: true, taxable: false, dec: 2, remark: '取公积金模块缴费基数' },
  { id: 'I40', cat: 'si', name: '养老（个人）', code: 'siPension', type: '数字', source: '内置', builtin: true, formula: '社保基数 * 8%', used: true, taxable: false, dec: 2, remark: '取社保模块个人缴纳额' },
  { id: 'I41', cat: 'si', name: '医疗（个人）', code: 'siMedical', type: '数字', source: '内置', builtin: true, formula: 'IF(社保基数 > 0, 社保基数 * 2% + 3, 0)', used: true, taxable: false, dec: 2, remark: '取社保模块个人缴纳额' },
  { id: 'I42', cat: 'si', name: '失业（个人）', code: 'siUnemp', type: '数字', source: '内置', builtin: true, formula: '社保基数 * 0.5%', used: true, taxable: false, dec: 2, remark: '取社保模块个人缴纳额' },
  { id: 'I43', cat: 'si', name: '公积金（个人）', code: 'siFund', type: '数字', source: '内置', builtin: true, formula: '公积金基数 * 7%', used: true, taxable: false, dec: 2, remark: '取社保模块个人缴纳额' },
  { id: 'I44', cat: 'si', name: '社保公积金合计（个人）', code: 'siPersonal', type: '数字', source: '内置', builtin: true, formula: '养老（个人） + 医疗（个人） + 失业（个人） + 公积金（个人）', used: true, taxable: false, dec: 2, remark: '内置汇总，不可改' },

  { id: 'I50', cat: 'gross', name: '应发工资', code: 'gross', type: '数字', source: '公式', builtin: true, formula: '基本工资 + 岗位工资 + 固定补贴 + 绩效奖金 + 加班费 - 事假扣款 - 病假扣款 - 旷工扣款 - 迟到扣款', used: true, taxable: false, dec: 2, remark: '税前合计' },

  { id: 'I60', cat: 'net', name: '个人所得税', code: 'tax', type: '数字', source: '内置', builtin: true, formula: '按累计预扣法计算', used: true, taxable: false, dec: 2, remark: '系统内置，不可编辑' },
  { id: 'I61', cat: 'net', name: '实发工资', code: 'net', type: '数字', source: '内置', builtin: true, formula: '应发工资 - 社保公积金合计 - 个人所得税', used: true, taxable: false, dec: 2, remark: '系统内置，不可修改' },

  { id: 'I70', cat: 'c1', name: '高温补贴', code: 'heatAllow', type: '数字', source: '导入', builtin: false, formula: '', used: false, taxable: true, dec: 2, remark: '6-9 月按人发放' }
]

export function buildItems() {
  const catName = {}
  CATS.forEach((c) => { catName[c.id] = c.name })
  return RAW_ITEMS.map((it) => ({
    ...it,
    category: catName[it.cat] || it.cat,
    tax: it.taxable ? '是' : '否',
    status: it.used ? '已使用' : '未使用'
  }))
}

export const SOURCES = ['同步', '导入', '公式', '内置']
export const SHEET_TPL = ['无绩效奖金版', '有绩效奖金版', '自定义算薪表-外包']
export const TAX_PERIODS = ['当月报税', '次月报税']
export const ADJUST_MODES = ['无', '按计薪日折算', '按工作日折算', '按排班日折算']
export const TAX_ENTITIES = ['上海华辰人力资源有限公司', '苏州华辰人力资源有限公司']

/* ---------------- 客户与服务方案 ---------------- */
export const CLIENTS = [
  {
    id: 'C01', code: 'KH-2026-0001', short: '星海科技', name: '星海科技（上海）有限公司', status: '合作中', city: '上海',
    depts: [{ name: '研发项目组', count: 18 }, { name: '测试项目组', count: 9 }, { name: '客服项目组', count: 12 }, { name: '行政外包组', count: 6 }]
  },
  {
    id: 'C02', code: 'KH-2026-0002', short: '恒隆商管', name: '恒隆商业管理（上海）有限公司', status: '合作中', city: '上海',
    depts: [{ name: '商场运营组', count: 22 }, { name: '保洁外包组', count: 31 }, { name: '安保外包组', count: 14 }]
  },
  {
    id: 'C03', code: 'KH-2026-0003', short: '明远医药', name: '明远医药集团股份有限公司', status: '合作中', city: '上海',
    depts: [{ name: '医药代表组', count: 16 }, { name: '仓储物流组', count: 11 }]
  },
  {
    id: 'C04', code: 'KH-2026-0004', short: '智联新能源', name: '智联新能源科技有限公司', status: '合作中', city: '深圳',
    depts: [{ name: '产线外包组', count: 28 }, { name: '品质检验组', count: 7 }]
  },
  {
    id: 'C05', code: 'KH-2026-0005', short: '云谷数据', name: '云谷数据服务（杭州）有限公司', status: '合作中', city: '杭州',
    depts: [{ name: '数据标注组', count: 20 }]
  },
  {
    id: 'C06', code: 'KH-2026-0006', short: '佳禾食品', name: '佳禾食品工业有限公司', status: '合作中', city: '成都',
    depts: [{ name: '生产外包组', count: 24 }, { name: '仓储配送组', count: 9 }]
  }
]

export const PLANS = [
  {
    id: 'FA01', code: 'FA-2026-0001', clientId: 'C01', name: '岗位外包服务方案（2026 版）', version: 'v3',
    status: '已生效', from: '2025-01-01', to: '2026-12-31', city: '上海', scope: '岗位外包 · 代发工资 · 社保公积金代办',
    items: [
      { name: '岗位外包', owner: '项目', mode: '打包价', price: 0 },
      { name: '工资代发', owner: '薪资', mode: '按人月', price: 30 },
      { name: '社保公积金代办', owner: '社保', mode: '按人月', price: 450 },
      { name: '个税申报', owner: '社保', mode: '按人月', price: 50 }
    ]
  },
  {
    id: 'FA02', code: 'FA-2026-0002', clientId: 'C01', name: '社保公积金代缴方案（2026 版）', version: 'v2',
    status: '已生效', from: '2026-01-01', to: '2026-12-31', city: '上海', scope: '社保公积金代缴 · 个税申报',
    items: [
      { name: '社保公积金代办', owner: '社保', mode: '按人月', price: 450 },
      { name: '个税申报', owner: '社保', mode: '按人月', price: 50 }
    ]
  },
  {
    id: 'FA03', code: 'FA-2026-0003', clientId: 'C02', name: '劳务派遣服务方案（2026 版）', version: 'v4',
    status: '已生效', from: '2026-01-01', to: '2027-06-30', city: '上海', scope: '劳务派遣 · 代发工资 · 工伤处理',
    items: [
      { name: '劳务派遣', owner: '项目', mode: '打包价', price: 0 },
      { name: '工资代发', owner: '薪资', mode: '按人月', price: 35 },
      { name: '社保公积金代办', owner: '社保', mode: '按人月', price: 420 },
      { name: '工伤处理', owner: '社保', mode: '按人月', price: 20 }
    ]
  },
  {
    id: 'FA04', code: 'FA-2026-0004', clientId: 'C02', name: 'RPO 招聘服务方案', version: 'v1',
    status: '已到期', from: '2025-07-01', to: '2026-06-30', city: '上海', scope: '招聘流程外包（不涉及算薪）',
    items: [{ name: '招聘流程外包', owner: '招聘', mode: '按入职人头', price: 8000 }]
  },
  {
    id: 'FA05', code: 'FA-2026-0005', clientId: 'C03', name: '医药代表岗位外包方案（2026 版）', version: 'v2',
    status: '已生效', from: '2026-03-01', to: '2026-12-31', city: '上海', scope: '岗位外包 · 提成核算 · 差旅报销',
    items: [
      { name: '岗位外包', owner: '项目', mode: '打包价', price: 0 },
      { name: '工资代发', owner: '薪资', mode: '按人月', price: 30 },
      { name: '提成核算', owner: '薪资', mode: '按人月', price: 20 },
      { name: '差旅报销', owner: '项目', mode: '按单据', price: 0 }
    ]
  },
  {
    id: 'FA06', code: 'FA-2026-0006', clientId: 'C04', name: '产线外包服务方案（2027 版）', version: 'v1',
    status: '待生效', from: '2027-01-01', to: '2027-12-31', city: '深圳', scope: '产线外包 · 计件工资',
    items: [
      { name: '产线外包', owner: '项目', mode: '打包价', price: 0 },
      { name: '工资代发', owner: '薪资', mode: '按人月', price: 25 }
    ]
  },
  {
    id: 'FA07', code: 'FA-2026-0007', clientId: 'C05', name: '数据标注岗位外包方案（2026 版）', version: 'v1',
    status: '已生效', from: '2026-02-01', to: '2026-12-31', city: '杭州', scope: '岗位外包 · 计件工资',
    items: [
      { name: '岗位外包', owner: '项目', mode: '打包价', price: 0 },
      { name: '工资代发', owner: '薪资', mode: '按人月', price: 28 }
    ]
  },
  {
    id: 'FA08', code: 'FA-2026-0008', clientId: 'C06', name: '生产外包服务方案（2026 版）', version: 'v2',
    status: '已生效', from: '2026-01-01', to: '2026-12-31', city: '成都', scope: '生产外包 · 计时工资 · 社保代办',
    items: [
      { name: '生产外包', owner: '项目', mode: '打包价', price: 0 },
      { name: '工资代发', owner: '薪资', mode: '按人月', price: 26 },
      { name: '社保公积金代办', owner: '社保', mode: '按人月', price: 380 }
    ]
  }
]

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}
export function clientById(id) {
  return CLIENTS.find((c) => c.id === id) || null
}
export function planById(id) {
  return PLANS.find((p) => p.id === id) || null
}
export function plansOf(clientId) {
  return PLANS.filter((p) => p.clientId === clientId)
}
export function planItemsOf(p, owner) {
  return ((p && p.items) || []).filter((x) => x.owner === owner)
}
export function planHeadFee(p, owner) {
  return round2(planItemsOf(p, owner).reduce((s, x) => s + (x.mode === '按人月' ? Number(x.price || 0) : 0), 0))
}
export function planHasItem(p, name) {
  return ((p && p.items) || []).some((x) => x.name === name)
}
export function billPlanBlock(planId) {
  const p = planById(planId)
  if (!p) return '未选择服务方案'
  if (!planHasItem(p, '工资代发')) {
    return `方案 ${p.code}「${p.name}」的服务项里没有「工资代发」`
  }
  return ''
}
export function billFeeRows(b) {
  const p = planById(b.planId)
  if (!p) return []
  return planItemsOf(p, '薪资').map((x) => ({
    name: x.name,
    mode: x.mode,
    price: x.price,
    amount: x.mode === '按人月' ? round2(Number(x.price || 0) * (b.people || 0)) : 0
  }))
}
export function billSvcFee(b) {
  const p = planById(b.planId)
  if (!p) return 0
  return round2(planHeadFee(p, '薪资') * (b.people || 0))
}

/* ---------------- 薪资组 ---------------- */
export const GROUP_SEED = [
  {
    id: 1, name: '实习与兼职', code: 'SG-INT-005', status: '停用', mode: '页面公式',
    taxCycle: '次月报税', cycle: '自然月', adjust: '无', sheet: '无绩效奖金版',
    dim: 'company', clientId: '', clientName: '', planId: '', planCode: '', planName: '', planVer: '', planCity: '', planTo: '',
    depts: ['实习生', '兼职'], people: [], exclude: [], count: 0,
    taxEntity: '上海华辰人力资源有限公司', createdAt: '2026-05-20 11:10', creator: '黄丽娜', runs: 2,
    company: '北京正华中天企业管理有限公司', memberRule: '本公司 · 实习生、兼职', taxMode: '次月报税',
    ruleMode: '页面公式', ruleDesc: '无绩效奖金版', customer: '', billingType: 'company', runCount: 2
  },
  {
    id: 2, name: '星海科技岗位外包组', code: 'SG-OUT-004', status: '启用', mode: 'Excel',
    taxCycle: '当月报税', cycle: '自然月', adjust: '无', sheet: '自定义算薪表-外包',
    dim: 'client', clientId: 'C01', clientName: '星海科技', planId: 'FA01', planCode: 'FA-2026-0001',
    planName: '岗位外包服务方案（2026 版）', planVer: 'v3', planCity: '上海', planTo: '2026-12-31',
    depts: ['研发项目组', '测试项目组'], people: [], exclude: ['钱伟'], count: 0,
    taxEntity: '上海华辰人力资源有限公司', createdAt: '2026-04-16 16:40', creator: '周敏', runs: 6,
    company: '北京正华中天企业管理有限公司', memberRule: '客户 · 星海科技 · FA-2026-0001', taxMode: '当月报税',
    ruleMode: 'Excel 配置', ruleDesc: '自定义算薪表-外包', customer: '星海科技', billingType: 'client', runCount: 6
  },
  {
    id: 3, name: '工厂时薪制', code: 'SG-FAC-003', status: '启用', mode: '页面公式',
    taxCycle: '当月报税', cycle: '自然月', adjust: '按排班日折算', sheet: '无绩效奖金版',
    dim: 'company', clientId: '', clientName: '', planId: '', planCode: '', planName: '', planVer: '', planCity: '', planTo: '',
    depts: ['生产一部', '生产二部'], people: [], exclude: [], count: 0,
    taxEntity: '苏州华辰人力资源有限公司', createdAt: '2026-03-02 09:30', creator: '周敏', runs: 7,
    company: '北京正华中天企业管理有限公司', memberRule: '本公司 · 生产一部、生产二部', taxMode: '当月报税',
    ruleMode: '页面公式', ruleDesc: '无绩效奖金版', customer: '', billingType: 'company', runCount: 7
  },
  {
    id: 4, name: '华东销售提成组', code: 'SG-SALE-002', status: '启用', mode: '页面公式',
    taxCycle: '次月报税', cycle: '自然月', adjust: '按工作日折算', sheet: '有绩效奖金版',
    dim: 'company', clientId: '', clientName: '', planId: '', planCode: '', planName: '', planVer: '', planCity: '', planTo: '',
    depts: ['销售部', '销售一组', '销售二组'], people: [], exclude: ['林晓'], count: 0,
    taxEntity: '上海华辰人力资源有限公司', createdAt: '2026-02-11 14:05', creator: '黄丽娜', runs: 8,
    company: '北京正华中天企业管理有限公司', memberRule: '本公司 · 销售部', taxMode: '次月报税',
    ruleMode: '页面公式', ruleDesc: '有绩效奖金版', customer: '', billingType: 'company', runCount: 8
  },
  {
    id: 5, name: '总部月薪制', code: 'SG-HQ-001', status: '启用', mode: '页面公式',
    taxCycle: '次月报税', cycle: '自然月', adjust: '按计薪日折算', sheet: '有绩效奖金版',
    dim: 'company', clientId: '', clientName: '', planId: '', planCode: '', planName: '', planVer: '', planCity: '', planTo: '',
    depts: ['技术部', '产品部', '财务部', '人力资源部', '前端组', '后端组', '测试组', '客服部', '市场部'], people: [], exclude: ['赵启明'], count: 0,
    taxEntity: '上海华辰人力资源有限公司', createdAt: '2026-01-08 10:20', creator: '黄丽娜', runs: 9,
    company: '北京正华中天企业管理有限公司', memberRule: '本公司 · 技术部、产品部、财务部、人力资源部', taxMode: '次月报税',
    ruleMode: '页面公式', ruleDesc: '有绩效奖金版', customer: '', billingType: 'company', runCount: 9
  }
].map((g) => ({ ...g }))

export function groupById(id) {
  return GROUP_SEED.find((g) => g.id === id) || null
}
export function groupDim(g) {
  return g && g.dim === 'client' ? 'client' : 'company'
}
export function groupDepts(g) {
  if (groupDim(g) === 'client') {
    const c = clientById(g.clientId)
    return c ? c.depts : []
  }
  return [
    { name: '技术部', count: 2 }, { name: '产品部', count: 1 }, { name: '财务部', count: 2 },
    { name: '人力资源部', count: 2 }, { name: '前端组', count: 3 }, { name: '后端组', count: 3 },
    { name: '测试组', count: 2 }, { name: '客服部', count: 1 }, { name: '市场部', count: 1 }
  ]
}
export function dimText(g) {
  if (!g) return '—'
  return groupDim(g) === 'client'
    ? `客户 · ${g.clientName || '—'} · ${g.planCode || '未选方案'}`
    : `本公司 · ${(g.depts || []).join('、') || '按人员'}`
}

// 员工 → 薪资组（保持与现有花名册一致的分组口径）
export function groupIdOfEmp(emp) {
  if (['实习生', '兼职'].includes(emp.type)) return 1
  if (['岗位外包', '劳务派遣'].includes(emp.type)) return 2
  if (['临时工', '返聘'].includes(emp.type)) return 3
  if (emp.dept.includes('销售')) return 4
  return 5
}

export function runIdOf(period, groupId) {
  return `RUN-${period.replace('-', '')}-${String(groupId).padStart(2, '0')}`
}

export function periodLabel(period) {
  if (!period) return '—'
  return `${period.slice(0, 4)} 年 ${period.slice(5)} 月`
}
export function monthLastDay(period) {
  const [y, m] = period.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

/* ---------------- 算薪计算 ---------------- */
export function payslipIssues(p) {
  const out = []
  if (p.joinDate && p.joinDate >= `${p.period}-01`) out.push('本月入职')
  if (!(Number(p.base) > 0)) out.push('未定薪')
  if (!(Number(p.siBase) > 0)) out.push('未缴社保')
  return out
}

export function recalcPayslipRow(p) {
  const base = Number(p.base) || 0
  const post = Number(p.post) || 0
  const allowance = Number(p.allowance) || 0
  const std = Number(p.stdDays) || 21.75
  const overtime = Number(p.overtime) || 0
  const perfBase = Number(p.perfBase) || 0
  const perfCoef = p.perfCoef === '' || p.perfCoef == null || isNaN(Number(p.perfCoef)) ? 1 : Number(p.perfCoef)
  p.perfCoef = perfCoef
  const salesBonus = Number(p.salesBonus) || 0
  const other = Number(p.other) || 0
  p.perf = round2(perfBase * perfCoef)
  p.otPay = round2(((base + post) / std / 8) * overtime * 1.5)
  const gap = Number(p.gapDays) || 0
  p.leaveDeduct = round2(((base + post) / std) * ((Number(p.personalLeave) || 0) + gap))
  p.sickDeduct = round2(((base + post) / std) * (Number(p.sick) || 0) * 0.4)
  p.absentDeduct = round2(((base + post) / std) * (Number(p.absent) || 0) * 3)
  p.lateDeduct = round2(Math.min((Number(p.late) || 0) * 50, 500))
  p.gross = round2(base + post + allowance + p.perf + salesBonus + p.otPay + other - p.leaveDeduct - p.sickDeduct - p.absentDeduct - p.lateDeduct)
  const siBase = Number(p.siBase) || 0
  const fundBase = Number(p.fundBase != null ? p.fundBase : siBase) || 0
  p.pension = round2(siBase * 0.08)
  p.medical = siBase > 0 ? round2(siBase * 0.02 + 3) : 0
  p.unemploy = round2(siBase * 0.005)
  p.hf = round2(fundBase * 0.12)
  p.social = round2(p.pension + p.medical + p.unemploy + p.hf)
  p.socialCompany = round2(siBase * 0.25 + fundBase * 0.12)
  p.taxable = round2(Math.max(0, p.gross - p.social - 5000))
  let tax = 0
  if (p.taxable > 0) {
    if (p.taxable <= 3000) tax = p.taxable * 0.03
    else if (p.taxable <= 12000) tax = p.taxable * 0.1 - 210
    else if (p.taxable <= 25000) tax = p.taxable * 0.2 - 1410
    else if (p.taxable <= 35000) tax = p.taxable * 0.25 - 2660
    else tax = p.taxable * 0.3 - 4410
  }
  p.tax = round2(Math.max(0, tax))
  p.net = round2(p.gross - p.social - p.tax)
  return p
}

export function calcPayslip(emp, period, group) {
  const seed = (emp.id * 37 + Number(period.slice(-2)) * 11) % 97
  const isHour = group.id === 3
  const isIntern = group.id === 1
  let base = Number(emp.salary || 0)
  if (isHour) base = Math.round(base * 0.72)
  if (isIntern) base = Math.round(base * 0.55)
  const post = isHour || isIntern ? 0 : Math.round(base * 0.2)
  const allowance = isHour || isIntern ? 0 : 800
  const perfBase = isHour || isIntern ? 0 : Math.round(base * 0.12)
  const perfCoef = isHour || isIntern ? 1 : [0.8, 0.9, 1.0, 1.1][seed % 4]
  const stdDays = 21.75
  const actualDays = seed % 9 === 0 ? 20.75 : 21.75
  const personalLeave = seed % 7 === 0 ? 1 : 0
  const sick = seed % 11 === 0 ? 1 : 0
  const late = seed % 5 === 0 ? 1 : 0
  const overtime = isHour ? (seed % 5) * 4 : (seed % 3) * 4
  const salesBonus = group.id === 4 ? Math.round(base * (0.15 + (seed % 9) / 100)) : 0
  const other = seed % 13 === 0 ? 500 : 0
  const noSi = isIntern || emp.id === 21
  const siBase = noSi ? 0 : Math.min(42000, Math.max(6821, base + post))
  const p = {
    empNo: emp.no,
    empId: emp.id,
    name: emp.name,
    dept: emp.dept,
    position: emp.position,
    empType: emp.type,
    empStatus: emp.status,
    joinDate: emp.hireDate,
    period,
    groupId: group.id,
    groupName: group.name,
    base,
    post,
    allowance,
    perfBase,
    perfCoef,
    perfCoefSource: 'perf',
    perfCoefGrade: '',
    perfCoefScore: null,
    perfCoefManual: false,
    stdDays,
    actualDays,
    absent: 0,
    personalLeave,
    sick,
    late,
    overtime,
    gapDays: 0,
    salesBonus,
    other,
    siBase,
    fundBase: siBase,
    perf: 0,
    otPay: 0,
    leaveDeduct: 0,
    sickDeduct: 0,
    absentDeduct: 0,
    lateDeduct: 0,
    gross: 0,
    pension: 0,
    medical: 0,
    unemploy: 0,
    hf: 0,
    social: 0,
    socialCompany: 0,
    taxable: 0,
    tax: 0,
    net: 0,
    bank: emp.bankCard ? `${emp.bankCard.slice(0, 4)} **** ${emp.bankCard.slice(-4)}` : '招商银行 **** 0000'
  }
  return recalcPayslipRow(p)
}

export function recalcRun(run) {
  const totals = run.payslips.reduce((acc, p) => {
    acc.gross += p.gross
    acc.social += p.social
    acc.tax += p.tax
    acc.net += p.net
    return acc
  }, { gross: 0, social: 0, tax: 0, net: 0 })
  run.count = run.payslips.length
  run.people = run.payslips.length
  run.gross = round2(totals.gross)
  run.social = round2(totals.social)
  run.si = run.social
  run.tax = round2(totals.tax)
  run.net = round2(totals.net)
  return run
}

export function buildRun(period, group, employees, createdAt, creator = '黄丽娜') {
  const members = employees.filter((e) => groupIdOfEmp(e) === group.id)
  const payslips = members.map((e) => calcPayslip(e, period, group))
  const run = {
    id: runIdOf(period, group.id),
    period,
    groupId: group.id,
    groupName: group.name,
    count: payslips.length,
    people: payslips.length,
    gross: 0,
    social: 0,
    si: 0,
    tax: 0,
    net: 0,
    status: '已计算',
    createdAt: createdAt || '2026-12-14 10:30',
    creator,
    lockedAt: '',
    operator: creator,
    payslips
  }
  return recalcRun(run)
}

/* ---------------- 绩效结果快照（用于算薪工作区同步绩效系数） ---------------- */
export const PERF_BATCH = {
  id: 'PB-2026-09-M', name: '2026年9月月度绩效', period: '2026-09', ruleVer: 'v2026.3', payPeriod: '2026-10'
}
const GRADE_DEFS = [
  { grade: 'S', coef: 1.3, min: 95 },
  { grade: 'A', coef: 1.15, min: 90 },
  { grade: 'B', coef: 1.0, min: 80 },
  { grade: 'C', coef: 0.85, min: 70 },
  { grade: 'D', coef: 0.6, min: 0 }
]
export const PERF_SNAPSHOT = Array.from({ length: 26 }, (_, i) => {
  const id = i + 1
  const empNo = 'E' + (1000 + id)
  const mod = id % 9
  if (mod === 4) return { empNo, score: null, grade: '—', coef: 1.0, status: 'none' }
  if (mod === 7) return { empNo, score: null, grade: '—', coef: 1.0, status: 'pending' }
  const score = 72 + ((id * 13) % 26)
  const g = GRADE_DEFS.find((x) => score >= x.min) || GRADE_DEFS[GRADE_DEFS.length - 1]
  return { empNo, score, grade: g.grade, coef: g.coef, status: mod === 3 ? 'pending' : (mod === 6 ? 'frozen' : 'published') }
})
export function perfResultOf(empNo) {
  return PERF_SNAPSHOT.find((x) => x.empNo === empNo) || null
}
export function perfPayPeriod(period) {
  const y = Number(String(period).slice(0, 4))
  let mo = Number(String(period).slice(5, 7))
  if (!y || !mo) return period
  mo += 1
  if (mo > 12) { mo = 1; return `${y + 1}-01` }
  return `${y}-${String(mo).padStart(2, '0')}`
}

/* ---------------- 外部计提 ---------------- */
export const EXT_PAY_SEED = [
  { id: 'PS-001', src: '招聘服务', empNo: 'E1001', person: '王婷', name: '王婷', group: '总部月薪制', period: '2026-12', item: '招聘提成', basis: '已回款 × 8%', amount: 5280, tax: 528, status: '待导入', prNo: '' },
  { id: 'PS-006', src: '招聘服务', empNo: 'E1001', person: '王婷', name: '王婷', group: '总部月薪制', period: '2026-11', item: '招聘提成', basis: '已回款 × 8%', amount: 7392, tax: 739, status: '待导入', prNo: '' },
  { id: 'PS-002', src: '招聘服务', empNo: 'E2099', person: '张倩', name: '张倩', group: '工厂时薪制', period: '2026-12', item: '驻场补贴', basis: '到岗 126 人 × 30 元', amount: 3780, tax: 113, status: '已导入', prNo: 'PR-202612-001' },
  { id: 'PS-005', src: '招聘服务', empNo: 'E3105', person: '赵磊', name: '赵磊', group: '工厂时薪制', period: '2026-12', item: '驻场补贴', basis: '到岗 20 人 × 30 元', amount: 600, tax: 18, status: '已导入', prNo: 'PR-202612-001' }
].map((x) => ({ ...x }))

export function extNextNo(list, period) {
  const ym = String(period || '').replace('-', '')
  let max = 0
  list.forEach((x) => {
    const m = String(x.prNo || '').match(new RegExp(`^PR-${ym}-(\\d+)$`))
    if (m) max = Math.max(max, Number(m[1]))
  })
  return `PR-${ym}-${String(max + 1).padStart(3, '0')}`
}

/* ---------------- 工资条批次 ---------------- */
export const SLIP_BATCH_SEED = [
  { id: 1, period: '2026-11', groupId: 5, groupName: '总部月薪制', count: 0, sent: 0, read: 0, status: '已发送', sendTime: '2026-12-10 09:20', channel: '钉钉工作通知' },
  { id: 2, period: '2026-11', groupId: 4, groupName: '华东销售提成组', count: 0, sent: 0, read: 0, status: '已发送', sendTime: '2026-12-10 09:24', channel: '钉钉工作通知' },
  { id: 3, period: '2026-11', groupId: 3, groupName: '工厂时薪制', count: 0, sent: 0, read: 0, status: '草稿', sendTime: '', channel: '' },
  { id: 4, period: '2026-10', groupId: 5, groupName: '总部月薪制', count: 0, sent: 0, read: 0, status: '已发送', sendTime: '2026-11-10 18:05', channel: '钉钉工作通知' },
  { id: 5, period: '2026-10', groupId: 4, groupName: '华东销售提成组', count: 0, sent: 0, read: 0, status: '已发送', sendTime: '2026-11-10 18:08', channel: '短信' }
].map((s) => ({ ...s }))

export function salaryItemByCode(items, code) {
  return items.find((x) => x.code === code)
}

/* ---------------- 账单工具 ---------------- */
export function billSourceRows(b, runs) {
  return (b.groupIds || []).map((gid) => runs.find((r) => r.period === b.period && r.groupId === gid)).filter(Boolean)
}
export function recomputeBill(b, runs) {
  const rows = billSourceRows(b, runs)
  b.people = rows.reduce((s, r) => s + (r.people != null ? r.people : r.count), 0)
  b.gross = round2(rows.reduce((s, r) => s + r.gross, 0))
  b.amount = b.gross
  b.count = b.people
  b.runIds = rows.map((r) => r.id)
  return b
}
export function billIssues(b, runs) {
  if (!b || b.status === '已作废') return []
  const rows = billSourceRows(b, runs)
  if (!rows.length) return ['来源算薪记录已不存在，请重新生成']
  const out = []
  rows.forEach((r) => {
    if (r.status !== '已锁定') out.push(`${r.groupName} 已被反锁定`)
  })
  const t = recomputeBill(JSON.parse(JSON.stringify(b)), runs)
  if (t.people !== b.people || Math.abs(t.amount - b.amount) > 0.01) {
    out.push(`来源金额已变更：账单 ¥${billMoney(b.amount)}，当前算薪结果 ¥${billMoney(t.amount)}`)
  }
  return out
}
function billMoney(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
export function billOfRun(period, groupId, bills) {
  return (bills || []).find((b) => b.period === period && b.status !== '已作废' && (b.groupIds || []).includes(groupId)) || null
}
export function billedGroups(period, bills) {
  const seen = {}
  ;(bills || []).forEach((b) => {
    if (b.period === period && b.status !== '已作废') (b.groupIds || []).forEach((g) => { seen[g] = 1 })
  })
  return seen
}
export function billOpenRuns(period, runs, bills) {
  if (!period) return []
  const cov = billedGroups(period, bills)
  return (runs || []).filter((r) => r.period === period && r.status === '已锁定' && !cov[r.groupId])
}
export function billRunNames(b, runs) {
  const rows = b && runs ? billSourceRows(b, runs) : []
  if (rows.length) return rows.map((r) => r.groupName).join('、')
  return (b && (b.groupName || '')) || '—'
}
export function billTypeName(b) {
  return b.type === 'company' ? '本公司成本账单' : `${b.clientName || '客户'} 薪资账单`
}
export function billSettleText(b) {
  return b.status === '已推送' ? `已推送·${b.settleStatus || '待开票'}` : b.status
}
export function billPushable(b) {
  return b.type === 'client' && b.status === '已确认'
}
export function billCanRevert(b) {
  if (b.type !== 'client' || b.status !== '已推送') return { ok: false, reason: '—' }
  if (b.settleStatus && b.settleStatus !== '待开票') {
    return { ok: false, reason: `结算单已${b.settleStatus}，不能删除；要改金额请走「下期差额调整」` }
  }
  if (b.batchAt) {
    return { ok: false, reason: `工资已代发（${b.batchNo || '代发批次'} · ${b.batchAt}），不能撤回；差异请走下月补差` }
  }
  return { ok: true, reason: '' }
}
export function nextBillCode(period, bills, floor = 0) {
  let max = Number(floor) || 0
  ;(bills || []).forEach((b) => {
    if (b.period !== period) return
    const n = Number(String(b.code || '').slice(-3)) || 0
    if (n > max) max = n
  })
  return `CB-${period}-${String(max + 1).padStart(3, '0')}`
}
export function billWatchRows(b, runs, employees) {
  const rows = billSourceRows(b, runs)
  const out = []
  rows.forEach((r) => {
    r.payslips.forEach((p) => {
      const issues = payslipIssues(p).filter((x) => x !== '本月入职')
      if (issues.length) out.push({ name: p.name, empNo: p.empNo, dept: p.dept, issues })
    })
  })
  return out.slice(0, 8)
}
