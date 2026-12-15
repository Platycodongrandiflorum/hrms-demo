export const SOCIAL_PLANS = [
  {
    id: 1, name: '上海市·第三方代缴方案', serviceFor: '星辰文化 · 内容审核外包（上海）',
    city: '上海', district: '浦东新区', code: '310000', level: '直辖市', type: '代理', payMode: '代缴', agency: '沪联人力资源服务有限公司', priority: 50,
    insurances: ['养老', '医疗', '失业', '工伤', '生育', '公积金'], personRate: 17.5, companyRate: 34.26,
    status: '启用', note: '第三方代缴，按实际申报基数缴纳'
  },
  {
    id: 2, name: '北京市·高管补充公积金方案', serviceFor: '华宇电子 · 派遣标准方案（北京）',
    city: '北京', district: '海淀区', code: '110000', level: '直辖市', type: '标准', payMode: '自缴', agency: '', priority: 10,
    insurances: ['养老', '医疗', '失业', '工伤', '生育', '公积金', '补充公积金'], personRate: 27.5, companyRate: 44.5,
    status: '启用', note: '高管及核心岗位适用'
  },
  {
    id: 3, name: '北京市·标准社保方案', serviceFor: '华宇电子 · 派遣标准方案（北京）',
    city: '北京', district: '朝阳区', code: '110000', level: '直辖市', type: '标准', payMode: '自缴', agency: '', priority: 90,
    insurances: ['养老', '医疗', '失业', '工伤', '生育', '公积金'], personRate: 17.5, companyRate: 34.35,
    status: '启用', note: ''
  },
  {
    id: 4, name: '杭州市·标准社保方案', serviceFor: '智谷软件 · 研发团队外包（杭州）',
    city: '杭州', district: '西湖区', code: '330100', level: '市本级', type: '标准', payMode: '自缴', agency: '', priority: 80,
    insurances: ['养老', '医疗', '失业', '工伤', '生育', '公积金'], personRate: 22.5, companyRate: 34,
    status: '启用', note: ''
  },
  {
    id: 5, name: '杭州市·兼职参保方案', serviceFor: '智谷软件 · 研发团队外包（杭州）',
    city: '杭州', district: '余杭区', code: '330100', level: '市本级', type: '兼职', payMode: '自缴', agency: '', priority: 200,
    insurances: ['工伤'], personRate: 0, companyRate: 0.4,
    status: '停用', note: '兼职人员单工伤参保'
  },
  {
    id: 6, name: '深圳市·基础社保方案', serviceFor: '星辰文化 · 内容审核外包（上海）',
    city: '深圳', district: '南山区', code: '440300', level: '市本级', type: '代理', payMode: '自缴', agency: '', priority: 60,
    insurances: ['养老', '医疗', '失业', '工伤', '生育'], personRate: 10.3, companyRate: 20.04,
    status: '启用', note: ''
  }
]

export const SOCIAL_CITIES = ['北京', '上海', '深圳', '杭州', '成都']
export const INSURANCES = ['养老', '医疗', '失业', '工伤', '生育', '公积金', '补充公积金']
export const INSURANCE_RATES = {
  养老: { person: 0.08, company: 0.16 },
  医疗: { person: 0.02, company: 0.098 },
  失业: { person: 0.005, company: 0.005 },
  工伤: { person: 0, company: 0.004 },
  生育: { person: 0, company: 0.008 },
  公积金: { person: 0.12, company: 0.12 },
  补充公积金: { person: 0.05, company: 0.05 }
}
export const ORGS = ['集团总部', '北京分公司', '上海分公司']

export function isInsurable(emp) {
  return ['正式员工', '岗位外包', '劳务派遣'].includes(emp.type)
}

export function planIdOf(emp) {
  if (!isInsurable(emp)) return null
  if (emp.location === '北京') return emp.salary >= 40000 ? 2 : 3
  if (emp.location === '上海') return 1
  if (emp.location === '深圳') return 6
  if (emp.location === '杭州') return 4
  if (emp.location === '成都') return null
  return 3
}

export function orgOf(city) {
  if (city === '上海') return '上海分公司'
  if (city === '深圳') return '深圳分公司'
  return '北京分公司'
}

export function buildArchives(employees) {
  return employees.map((emp) => {
    const planId = planIdOf(emp)
    const plan = SOCIAL_PLANS.find((p) => p.id === planId) || null
    let status = '未参保'
    if (!isInsurable(emp)) status = '不适用'
    else if (emp.status === '离职') status = '停保'
    else if (plan && emp.hireDate >= '2026-10-01') status = '待参保'
    else if (plan) status = '在保'
    return {
      empNo: emp.no, name: emp.name, dept: emp.dept, position: emp.position, type: emp.type,
      city: emp.location, planId: plan ? plan.id : null, planName: plan ? plan.name : '',
      org: plan ? orgOf(emp.location) : '—', base: plan ? emp.salary : 0,
      lastYearAvg: plan ? Math.round(emp.salary * 0.92) : 0,
      startMonth: plan ? (emp.hireDate >= '2026-10-01' ? '2026-11' : '2026-01') : '',
      endMonth: emp.status === '离职' ? '2026-10' : '',
      account: plan ? `SB${plan.code || '110000'}${emp.no.slice(-4)}` : '',
      note: '',
      status, joinDate: emp.hireDate, statusText: emp.status
    }
  })
}

const CHANGE_ROWS = [
  { empNo: 'E1024', type: '增员', content: '未参保 → 上海市·第三方代缴方案', startMonth: '2026-11', source: '入职', sourceDate: '2026-08-17', status: '待确认', remark: '试用期员工，入职次月起缴' },
  { empNo: 'E1010', type: '减员', content: '杭州市·标准社保方案 → 停缴（2026-10 为最后缴纳月）', startMonth: '2026-10', source: '离职', sourceDate: '2026-10-16', status: '待确认', remark: '10 月 16 日离职，10 月为最后缴费月' },
  { empNo: 'E1001', type: '变更', content: '基数调整 24,000 → 26,000', startMonth: '2026-10', source: '调薪', sourceDate: '2026-10-08', status: '待确认', remark: '调薪后基数上调，生效月早于当前月会产生补缴' },
  { empNo: 'E1014', type: '变更', content: '方案调整 上海市·第三方代缴方案 → 深圳市·基础社保方案', startMonth: '2026-11', source: '跨城市参保', sourceDate: '2026-10-09', status: '待确认', remark: '员工长期在深圳办公，11 月起转入深圳参保' },
  { empNo: 'E1017', type: '变更', content: '农村 → 城镇', startMonth: '2026-10', source: '手工新增', sourceDate: '2026-10-10', status: '待确认', remark: '户籍性质变更，失业保险个人不再享受农村户籍免缴' },
  { empNo: 'E1015', type: '增员', content: '未参保 → 杭州市·标准社保方案', startMonth: '2026-11', source: '入职', sourceDate: '2026-10-06', status: '待确认', remark: '10 月 6 日入职，次月起缴' },
  { empNo: 'E1025', type: '变更', content: '基数调整 13,000 → 14,500', startMonth: '2026-10', source: '调薪', sourceDate: '2026-09-28', status: '已变更', remark: '已写入社保档案' }
]

const FALLBACK_EMPS = [
  { no: 'E1040', name: '高鹏', dept: '销售部', type: '正式员工', location: '北京', salary: 23000 },
  { no: 'E1032', name: '陈志远', dept: '技术部', type: '正式员工', location: '北京', salary: 21500 }
]

function subtypeOf(row) {
  if (row.type === '增员') return '增员'
  if (row.type === '减员') return '减员'
  if (row.content.includes('基数调整')) return '基数调整'
  if (row.content.includes('方案调整')) return '方案调整'
  if (row.content.includes('跨城市') || row.content.includes('深圳市')) return '城市变更'
  if (row.content.includes('农村') || row.content.includes('户籍')) return '户籍变更'
  return '缴纳组织变更'
}

export function buildChanges(employees) {
  const list = employees.length ? employees : FALLBACK_EMPS
  const findEmp = (no, i) => list.find((e) => e.no === no) || list[i % list.length] || FALLBACK_EMPS[i % 2]
  return CHANGE_ROWS.map((row, i) => {
    const emp = findEmp(row.empNo, i + 2)
    const planId = planIdOf(emp)
    const plan = SOCIAL_PLANS.find((p) => p.id === planId)
    return {
      id: i + 1,
      ...row,
      subtype: subtypeOf(row),
      empNo: emp.no,
      name: emp.name,
      dept: emp.dept,
      city: emp.location,
      district: plan ? plan.district : '',
      base: emp.salary,
      org: plan ? orgOf(emp.location) : '—',
      planId,
      planName: plan ? plan.name : '',
      archiveNo: plan ? `W${String(100 + i).padStart(3, '0')}` : '无档案',
      selected: false
    }
  })
}

export const MAKEUP_BATCHES = [
  {
    id: 'BT-2026-1109-01', importer: '陈静', importTime: '2026-11-09 10:12', city: '北京',
    file: '补缴名单_1109.xlsx', amount: 30923.76, total: 5, done: 3, success: 2, fail: 1,
    status: '处理中', note: '2 人待补缴'
  },
  {
    id: 'BT-2026-1102-02', importer: '陈静', importTime: '2026-11-02 16:40', city: '北京',
    file: '手工添加', amount: 2470.92, total: 1, done: 0, success: 0, fail: 0,
    status: '待补缴', note: '1 人待补缴'
  },
  {
    id: 'BT-2026-1028-01', importer: '王文', importTime: '2026-10-28 09:15', city: '北京',
    file: '补缴名单_1028.xlsx', amount: 23072.74, total: 2, done: 2, success: 2, fail: 0,
    status: '已完成', note: '已全部登记'
  }
]

const MAKEUP_DETAIL_ROWS = [
  { empNo: 'E1001', insurance: '养老', period: '2026-08', base: 24000, person: 1920, company: 3840, late: 38.4, status: '已登记' },
  { empNo: 'E1001', insurance: '医疗', period: '2026-08', base: 24000, person: 480, company: 2352, late: 9.6, status: '已登记' },
  { empNo: 'E1006', insurance: '养老', period: '2026-08', base: 15000, person: 1200, company: 2400, late: 24, status: '登记失败' },
  { empNo: 'E1006', insurance: '失业', period: '2026-08', base: 15000, person: 75, company: 75, late: 1.5, status: '待补缴' },
  { empNo: 'E1016', insurance: '养老', period: '2026-09', base: 20000, person: 1600, company: 3200, late: 32, status: '已登记' },
  { empNo: 'E1017', insurance: '养老', period: '2026-09', base: 14000, person: 1120, company: 2240, late: 22.4, status: '待补缴' },
  { empNo: 'E1017', insurance: '医疗', period: '2026-09', base: 14000, person: 280, company: 1372, late: 5.6, status: '待补缴' },
  { empNo: 'E1006', insurance: '医疗', period: '2026-08', base: 15000, person: 300, company: 1470, late: 6, status: '待补缴' }
]

export function buildMakeupDetails(employees) {
  const list = employees.length ? employees : FALLBACK_EMPS
  return MAKEUP_DETAIL_ROWS.map((row, i) => {
    const emp = list.find((e) => e.no === row.empNo) || list[i % list.length]
    const batch = i < 5 ? MAKEUP_BATCHES[0].id : MAKEUP_BATCHES[1].id
    return {
      id: i + 1, batchNo: batch,
      empNo: emp.no, name: emp.name, dept: emp.dept, idCard: `${emp.idCard.slice(0, 6)}********${String(1000 + i * 137).slice(-4)}`,
      ...row
    }
  })
}

export function buildLedger() {
  const rows = []
  const monthFactors = [0.92, 0.93, 0.94, 0.92, 0.95, 0.96, 1, 0.97, 0.98, 1, 1, 1.02]
  const periods = [
    '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04',
    '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'
  ]
  let id = 1
  periods.forEach((period, m) => {
    INSURANCES.forEach((name, idx) => {
      const rate = INSURANCE_RATES[name]
      const base = Math.round((480000 + idx * 17500) * monthFactors[m])
      const personAmt = Math.round(base * rate.person * 100) / 100
      const companyAmt = Math.round(base * rate.company * 100) / 100
      const isDraft = period === '2026-10'
      const delta = isDraft && idx === 0 ? 4644.48 : isDraft && idx === 1 ? 1315.72 : 0
      rows.push({
        id: id++,
        insurance: name,
        period,
        base,
        personAmt,
        companyAmt,
        amount: personAmt + companyAmt + delta,
        delta,
        lateFee: 0,
        count: period >= '2026-07' ? 12 : 11,
        status: isDraft ? '草稿' : '已确认',
        confirmDate: isDraft ? '' : `${period}-05`,
        note: ''
      })
    })
  })
  return rows.sort((a, b) => (b.period === a.period ? INSURANCES.indexOf(a.insurance) - INSURANCES.indexOf(b.insurance) : b.period.localeCompare(a.period)))
}

export function socialMoney(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}


/* ---------- 城市政策参数与版本 ---------- */
export const CITY_POLICY_BASE = {
  北京: {
    养老: [0.16, 0.08], 医疗: [0.098, 0.02], 失业: [0.005, 0.005], 工伤: [0.004, 0],
    生育: [0.008, 0], 公积金: [0.12, 0.12], 补充公积金: [0.05, 0.05],
    sb: [6821, 35283], hf: [2420, 35283], avg: 11761, province: '北京市', areaType: '直辖市'
  },
  上海: {
    养老: [0.16, 0.08], 医疗: [0.095, 0.02], 失业: [0.005, 0.005], 工伤: [0.0026, 0],
    生育: [0.01, 0], 公积金: [0.07, 0.07], 补充公积金: [0.05, 0.05],
    sb: [7384, 36921], hf: [2690, 36921], avg: 12183, province: '上海市', areaType: '直辖市'
  },
  深圳: {
    养老: [0.14, 0.08], 医疗: [0.052, 0.02], 失业: [0.007, 0.003], 工伤: [0.0014, 0],
    生育: [0, 0], 公积金: [0.05, 0.05], 补充公积金: [0.05, 0.05],
    sb: [2360, 27927], hf: [2360, 34860], avg: 13730, province: '广东省', areaType: '市本级'
  },
  杭州: {
    养老: [0.14, 0.08], 医疗: [0.099, 0.02], 失业: [0.005, 0.005], 工伤: [0.004, 0],
    生育: [0.012, 0], 公积金: [0.12, 0.12], 补充公积金: [0.05, 0.05],
    sb: [2490, 24930], hf: [2490, 24930], avg: 9973, province: '浙江省', areaType: '市本级'
  },
  成都: {
    养老: [0.16, 0.08], 医疗: [0.069, 0.02], 失业: [0.006, 0.004], 工伤: [0.002, 0],
    生育: [0.008, 0], 公积金: [0.06, 0.06], 补充公积金: [0.05, 0.05],
    sb: [4246, 21228], hf: [2100, 21228], avg: 7822, province: '四川省', areaType: '市本级'
  }
}

export const POLICY_VERSIONS = [
  { id: 'BJ-2025', city: '北京', year: 2025, from: '2025-07-01', to: '2026-06-30', base: [6326, 33891], hf: [2420, 33891], avg: 11297, status: '已替代', source: '北京市人社局 2025 年度通知', note: '已由 2026 年度版本替代。' },
  { id: 'BJ-2026', city: '北京', year: 2026, from: '2026-07-01', to: '2027-06-30', base: [6821, 35283], hf: [2420, 35283], avg: 11761, status: '生效中', source: '北京市人社局 2026 年度通知', note: '当前生效版本，引用本城市的方案按此计算。' },
  { id: 'BJ-2027', city: '北京', year: 2027, from: '2027-07-01', to: '2028-06-30', base: [7012, 36204], hf: [2486, 36204], avg: 12003, status: '草稿', source: '北京市人社局 2027 年度通知（征求意见稿）', note: '草案未生效；生效前仍按 BJ-2026 计算。' },
  { id: 'SH-2025', city: '上海', year: 2025, from: '2025-07-01', to: '2026-06-30', base: [7384, 36921], hf: [2690, 36921], avg: 12183, status: '已替代', source: '上海市人社局 2025 年度通知', note: '' },
  { id: 'SH-2026', city: '上海', year: 2026, from: '2026-07-01', to: '2027-06-30', base: [7384, 36921], hf: [2690, 36921], avg: 12414, status: '生效中', source: '上海市人社局 2026 年度通知', note: '' },
  { id: 'SZ-2026', city: '深圳', year: 2026, from: '2026-07-01', to: '2027-06-30', base: [2360, 27927], hf: [2360, 34860], avg: 13730, status: '生效中', source: '深圳市人社局 2026 年度通知', note: '' },
  { id: 'HZ-2026', city: '杭州', year: 2026, from: '2026-07-01', to: '2027-06-30', base: [2490, 24930], hf: [2490, 24930], avg: 9973, status: '生效中', source: '杭州市人社局 2026 年度通知', note: '' },
  { id: 'CD-2026', city: '成都', year: 2026, from: '2026-07-01', to: '2027-06-30', base: [4246, 21228], hf: [2100, 21228], avg: 7822, status: '生效中', source: '成都市人社局 2026 年度通知', note: '' }
]

export const PLAN_OVERRIDES = [
  { id: 'OV-01', planId: 2, ins: '公积金', key: 'cRate', label: '企业比例', val: 0.08, from: '2026-01-01', to: '2026-12-31', evidence: '客户确认函 CF-2026-018', status: '生效中', at: '2025-12-28', by: '陈静', reason: '高管补充福利，企业公积金比例上浮至 8%' },
  { id: 'OV-02', planId: 2, ins: '公积金', key: 'pRate', label: '个人比例', val: 0.08, from: '2026-01-01', to: '2026-12-31', evidence: '客户确认函 CF-2026-018', status: '生效中', at: '2025-12-28', by: '陈静', reason: '与客户确认个人同步按 8% 缴纳' },
  { id: 'OV-03', planId: 1, ins: '工伤', key: 'cRate', label: '企业比例', val: 0.0026, from: '2026-01-01', to: '2026-12-31', evidence: '服务合同附件 C-2025-112', status: '生效中', at: '2025-12-30', by: '陈静', reason: '上海地区行业费率按 0.26% 执行' }
]

export const OVERRIDE_LABELS = {
  公积金: [{ key: 'cRate', label: '企业比例' }, { key: 'pRate', label: '个人比例' }],
  工伤: [{ key: 'cRate', label: '企业比例' }]
}
export const OVERRIDE_LIMITS = {
  公积金: { min: 0.05, max: 0.12, fmt: '5% ~ 12%' },
  工伤: { min: 0.0001, max: 0.02, fmt: '0.01% ~ 2%' }
}

export function defaultPolicyOf(plan) {
  const city = CITY_POLICY_BASE[plan.city] || CITY_POLICY_BASE.北京
  return (plan.insurances || []).map((ins) => {
    const raw = city[ins] || (INSURANCE_RATES[ins] ? [INSURANCE_RATES[ins].company, INSURANCE_RATES[ins].person] : [0, 0])
    const lim = ins.includes('公积金') ? city.hf : city.sb
    return {
      ins, cRate: raw[0], pRate: raw[1],
      cMin: lim[0], cMax: lim[1], pMin: lim[0], pMax: lim[1],
      cMinFee: 0, cMaxFee: 0, pMinFee: 0, pMaxFee: 0
    }
  })
}

export function planPolicy(plan) {
  if (plan.policy && plan.policy.length) {
    return plan.policy.map((r) => ({ ...r }))
  }
  return defaultPolicyOf(plan)
}
