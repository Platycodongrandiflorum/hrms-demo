import { defineStore } from 'pinia'
import { DEPARTMENTS, buildEmployees } from '@/data/seed'
import { allPageTokens, pageToken } from '@/data/menu'
import { ACCOUNTS } from '@/data/accounts'

export const SELF_ROLE_ID = 'r1'
export const OPERATOR_ROLE_ID = 'r_operator'

const ALL_PAGE_TOKENS = allPageTokens()

function tokensForModules(mods) {
  return ALL_PAGE_TOKENS.filter((t) => mods.includes(t.split('/')[0]))
}

const R5_PAGE_RULES = {
  approval: ['我的申请'],
  mywork: ['工作台'],
  todo: ['我创建的', '我执行的'],
  report: ['我的汇报'],
  perfself: ['绩效规则'],
  perfmy: ['我的绩效'],
  im: ['我的消息', '通讯录', '群聊'],
  learn: ['课程中心', '我的学习', '在线考试'],
  relation: ['员工自助服务', '电子公告~公告查询'],
  survey: ['问卷调查'],
  attendance: ['打卡记录', '出勤记录', '假期管理', '考勤报表'],
  salary: ['工资条管理'],
  social: ['社保档案'],
  perf: ['我的绩效', '绩效反馈'],
  notifyall: ['通知中心'],
  calc: ['智能算薪计算器', '购房贷款测算', '测算记录']
}

const R5_PAGE_TOKENS = Object.keys(R5_PAGE_RULES).flatMap((m) => R5_PAGE_RULES[m].map((k) => pageToken(m, k)))

export const OPERATOR_PAGE_RULES = {
  approval: ['我的申请'],
  mywork: ['工作台'],
  todo: ['我创建的', '我执行的'],
  report: ['我的汇报'],
  perfself: ['绩效规则'],
  perfmy: ['我的绩效'],
  im: ['我的消息', '通讯录', '群聊'],
  learn: ['课程中心', '我的学习', '在线考试'],
  relation: ['员工自助服务', '电子公告~公告查询'],
  survey: ['问卷调查'],
  attendance: ['打卡记录', '出勤记录', '假期管理', '考勤报表'],
  salary: ['工资条管理'],
  social: ['社保档案'],
  perf: ['我的绩效', '绩效反馈'],
  notifyall: ['通知中心'],
  calc: ['智能算薪计算器', '购房贷款测算', '测算记录']
}

export const OPERATOR_PAGE_TOKENS = Object.keys(OPERATOR_PAGE_RULES)
  .flatMap((m) => OPERATOR_PAGE_RULES[m].map((k) => pageToken(m, k)))
  .filter((t) => ALL_PAGE_TOKENS.includes(t))

export function defaultRolePages(role) {
  const id = role && role.id
  const name = (role && role.name) || ''
  if (id === SELF_ROLE_ID || name === '超级管理员') return [...ALL_PAGE_TOKENS]
  if (id === OPERATOR_ROLE_ID || name === '使用人') return [...OPERATOR_PAGE_TOKENS]
  if (id === 'r2' || name === '人事管理员') {
    return tokensForModules(['approval', 'mywork', 'todo', 'report', 'im', 'learn', 'relation', 'survey', 'notifyall', 'employee', 'attendance', 'contractcenter', 'recruit', 'talent', 'plan'])
  }
  if (id === 'r3' || name === '薪酬专员') {
    return tokensForModules(['approval', 'mywork', 'todo', 'im', 'relation', 'notifyall', 'salary', 'social', 'settle', 'finance', 'welfare', 'calc'])
  }
  if (id === 'r4' || name === '部门主管') {
    return tokensForModules(['approval', 'mywork', 'todo', 'report', 'im', 'learn', 'perf', 'perfself', 'perfmy', 'notifyall', 'employee'])
  }
  return [...R5_PAGE_TOKENS]
}

export const MENU_PERMS = [
  { id: 1, name: '账号设置' },
  { id: 2, name: '企业认证' },
  { id: 3, name: '组织架构管理' },
  { id: 7, name: '岗位管理' },
  { id: 4, name: '用户管理' },
  { id: 5, name: '角色管理' },
  { id: 6, name: '品牌设置' }
]

export const DP_SCOPES = [
  { k: 'all', n: '全部数据', d: '本租户全部法人、全部部门', w: 5 },
  { k: 'legal', n: '本法人', d: '仅当前所属法人，跨法人不可见', w: 4 },
  { k: 'sub', n: '本部门及下级', d: '含全部下级部门的成员', w: 3 },
  { k: 'dept', n: '本部门', d: '仅所在部门，不含下级', w: 2 },
  { k: 'under', n: '仅我的下属', d: '按汇报关系，含间接下属', w: 1 },
  { k: 'self', n: '仅本人', d: '仅与自己相关的记录', w: 0 },
  { k: 'none', n: '无权限', d: '不授予该资源，矩阵显示 —', w: -1 }
]

export const DP_SCOPE_WEIGHT = { none: -1, self: 0, under: 1, dept: 2, sub: 3, legal: 4, all: 5 }

export const DP_ACTS = [
  { k: 'view', n: '查看' },
  { k: 'edit', n: '编辑' },
  { k: 'export', n: '导出' },
  { k: 'delete', n: '删除' }
]

export const DP_DOMAINS = [
  { k: 'org', n: '组织人事', res: ['emp', 'job', 'labor', 'relation', 'talent', 'orgunit'] },
  { k: 'att', n: '考勤假期', res: ['attlog', 'leave'] },
  { k: 'pay', n: '薪酬福利', res: ['salary', 'social', 'welfare'] },
  { k: 'tal', n: '招聘培训', res: ['demand', 'resume', 'interview', 'course', 'learn'] },
  { k: 'perf', n: '绩效考核', res: ['perfgoal', 'perfresult'] },
  { k: 'oa', n: '协同办公', res: ['approval', 'report', 'task'] },
  { k: 'biz', n: '业务外包', res: ['customer', 'supplier', 'solution', 'outsource', 'bizcontract', 'settle', 'legalcase'] }
]

export const DP_RES = {
  emp: { n: '员工档案', dep: '', d: 'dept' },
  job: { n: '任职记录', dep: 'emp', d: 'dept' },
  labor: { n: '劳动合同', dep: 'emp', d: 'dept' },
  relation: { n: '员工关系事件', dep: 'emp', d: 'sub' },
  talent: { n: '人才库简历', dep: '', d: 'self' },
  orgunit: { n: '组织架构', dep: '', d: 'sub' },
  attlog: { n: '考勤明细', dep: 'emp', d: 'dept' },
  leave: { n: '假勤单据', dep: 'emp', d: 'dept' },
  salary: { n: '薪资单', dep: 'emp', d: 'self' },
  social: { n: '社保公积金', dep: 'emp', d: 'self' },
  welfare: { n: '福利发放', dep: 'emp', d: 'self' },
  demand: { n: '职位需求', dep: 'orgunit', d: 'dept' },
  resume: { n: '候选人简历', dep: 'demand', d: 'self' },
  interview: { n: '面试评价', dep: 'resume', d: 'self' },
  course: { n: '课程', dep: '', d: 'dept' },
  learn: { n: '培训记录', dep: 'course', d: 'dept' },
  perfgoal: { n: '绩效目标', dep: 'emp', d: 'dept' },
  perfresult: { n: '考核结果', dep: 'perfgoal', d: 'dept' },
  approval: { n: '审批单', dep: '', d: 'dept' },
  report: { n: '工作汇报', dep: '', d: 'sub' },
  task: { n: '任务待办', dep: '', d: 'dept' },
  customer: { n: '客户', dep: '', d: 'dept' },
  supplier: { n: '供应商', dep: '', d: 'dept' },
  solution: { n: '服务方案', dep: 'customer', d: 'dept' },
  outsource: { n: '外包人员', dep: 'supplier', d: 'dept' },
  bizcontract: { n: '商务合同', dep: 'customer', d: 'dept' },
  settle: { n: '结算单', dep: 'bizcontract', d: 'dept' },
  legalcase: { n: '法务案件', dep: 'bizcontract', d: 'self' }
}

export const DP_F = {
  emp: [['姓名', '张伟', '张*', 'L1'], ['手机号', '138 0000 6621', '138****6621', 'L3'], ['身份证号', '110105199203120023', '110105********0023', 'L4'], ['银行卡号', '6222 0000 0000 1234', '6222 **** **** 1234', 'L4'], ['家庭住址', '北京市朝阳区建国路 88 号', '北京市朝阳区***', 'L3'], ['紧急联系人', '李静 139 0000 2233', '李* 139****2233', 'L3'], ['学历', '本科 · 北京理工大学', '本科 · 北京理工大学', 'L1'], ['入职日期', '2024-03-01', '2024-03-01', 'L1']],
  job: [['任职部门', '销售部', '销售部', 'L1'], ['岗位', '销售主管', '销售主管', 'L1'], ['职级', 'M1', 'M1', 'L1'], ['生效日期', '2025-04-01', '2025-04-01', 'L2'], ['调薪幅度', '+12%', '**%', 'L3'], ['新薪资', '24,000', '****', 'L4']],
  labor: [['合同编号', 'HT2026-0231', 'HT2026-0231', 'L1'], ['合同类型', '固定期限 · 3 年', '固定期限 · 3 年', 'L1'], ['起止日期', '2026-01-01 ~ 2028-12-31', '2026-01-01 ~ 2028-12-31', 'L2'], ['签约主体', '北京正华中天企业管理有限公司', '北京正华中天企业管理有限公司', 'L1'], ['合同金额', '¥ 420,000', '¥ ***,***', 'L4'], ['附件', '劳动合同.pdf · 2.4MB', '需申请查看', 'L4']],
  relation: [['事件类型', '协商解除', '协商解除', 'L2'], ['发生日期', '2026-11-18', '2026-11-18', 'L2'], ['处理状态', '已结案', '已结案', 'L2'], ['投诉内容', '绩效评定不公', '***', 'L3'], ['处分记录', '警告一次', '—', 'L4'], ['补偿金额', '¥ 48,000', '¥ **,***', 'L4']],
  talent: [['姓名', '陈晓', '陈*', 'L1'], ['岗位方向', '产品经理', '产品经理', 'L1'], ['工作年限', '6 年', '6 年', 'L1'], ['当前公司', '星河互联科技', '****', 'L3'], ['期望薪资', '25,000 - 30,000', '** ,***', 'L3'], ['手机号', '186 0000 1234', '186****1234', 'L4']],
  orgunit: [['部门名称', '销售部', '销售部', 'L1'], ['上级部门', '总公司', '总公司', 'L1'], ['负责人', '张伟', '张伟', 'L1'], ['编制数', '48', '48', 'L2'], ['在编人数', '42', '42', 'L2'], ['人力成本', '¥ 3,860,000', '¥ ***,***', 'L4']],
  attlog: [['日期', '2026-12-03', '2026-12-03', 'L1'], ['班次', '早班 09:00', '早班 09:00', 'L1'], ['打卡时间', '08:52 / 18:31', '08:52 / 18:31', 'L1'], ['工时', '8.0 h', '8.0 h', 'L2'], ['异常', '迟到 1 次', '迟到 1 次', 'L3'], ['定位', '建国路 88 号', '***', 'L3']],
  leave: [['单号', 'LV202612-0012', 'LV202612-0012', 'L1'], ['类型', '年假', '年假', 'L1'], ['起止时间', '12-08 ~ 12-10', '12-08 ~ 12-10', 'L2'], ['时长', '3 天', '3 天', 'L2'], ['事由', '家中有事', '***', 'L3'], ['附件', '病假证明.jpg', '需申请查看', 'L4']],
  salary: [['薪资月份', '2026-11', '2026-11', 'L1'], ['发放状态', '已发放', '已发放', 'L1'], ['应发合计', '28,600.00', '**,***.**', 'L4'], ['基本工资', '18,000.00', '**,***.**', 'L4'], ['绩效奖金', '6,400.00', '*,***.**', 'L3'], ['个税', '2,180.00', '***.**', 'L3'], ['银行卡号', '6222 0000 0000 1234', '6222 **** **** 1234', 'L4']],
  social: [['缴纳月份', '2026-11', '2026-11', 'L1'], ['参保地', '北京', '北京', 'L1'], ['险种', '五险一金', '五险一金', 'L2'], ['缴费基数', '18,000.00', '**,***.**', 'L3'], ['单位缴纳', '5,220.00', '*,***.**', 'L4'], ['公积金账号', '1102 3345 6678', '****', 'L4']],
  welfare: [['福利项目', '年度体检', '年度体检', 'L1'], ['发放批次', '2026-Q4', '2026-Q4', 'L1'], ['发放日期', '2026-11-30', '2026-11-30', 'L2'], ['领取状态', '已领取', '已领取', 'L2'], ['福利金额', '1,200.00', '*,***.**', 'L3']],
  demand: [['职位名称', '销售经理', '销售经理', 'L1'], ['招聘部门', '销售部', '销售部', 'L1'], ['招聘人数', '3', '3', 'L2'], ['优先级', '高', '高', 'L2'], ['薪资区间', '20,000 - 28,000', '**,***', 'L3'], ['用人成本', '¥ 1,080,000', '¥ ***,***', 'L4']],
  resume: [['姓名', '陈晓', '陈*', 'L1'], ['岗位方向', '产品经理', '产品经理', 'L1'], ['工作年限', '6 年', '6 年', 'L1'], ['学历', '本科', '本科', 'L1'], ['期望薪资', '25,000 - 30,000', '** ,***', 'L3'], ['手机号', '186 0000 1234', '186****1234', 'L4'], ['简历附件', '陈晓-产品经理.pdf', '需申请查看', 'L4']],
  interview: [['面试轮次', '二面', '二面', 'L1'], ['面试官', '李娜', '李娜', 'L1'], ['面试时间', '2026-12-02 14:00', '2026-12-02 14:00', 'L2'], ['面试结论', '通过', '通过', 'L2'], ['评分明细', '8.5 / 10', '*.* / 10', 'L3'], ['评语', '表达清晰，业务理解到位', '****', 'L3']],
  course: [['课程名称', '新任主管训练营', '新任主管训练营', 'L1'], ['课程类型', '管理类', '管理类', 'L1'], ['时长', '6 学时', '6 学时', 'L1'], ['讲师', '外部讲师', '外部讲师', 'L2'], ['采购成本', '¥ 36,000', '¥ **,***', 'L4']],
  learn: [['学习进度', '100%', '100%', 'L2'], ['完成时间', '2026-11-20', '2026-11-20', 'L2'], ['学时', '6.0', '6.0', 'L2'], ['考试分数', '92', '**', 'L3'], ['证书编号', 'CERT-2026-0871', 'CERT-2026-0871', 'L2'], ['补考记录', '无', '—', 'L3']],
  perfgoal: [['目标名称', 'Q4 销售目标', 'Q4 销售目标', 'L1'], ['权重', '40%', '40%', 'L2'], ['考核周期', '2026-Q4', '2026-Q4', 'L1'], ['完成进度', '86%', '86%', 'L2'], ['目标金额', '¥ 6,000,000', '¥ ***,***', 'L3']],
  perfresult: [['考核周期', '2026-Q3', '2026-Q3', 'L1'], ['绩效等级', 'B+', 'B+', 'L2'], ['排名区间', '前 30%', '前 **%', 'L3'], ['绩效得分', '86.5', '**.*', 'L3'], ['调薪建议', '+8%', '***', 'L4'], ['淘汰名单', '否', '—', 'L4']],
  approval: [['单号', 'APV202612-0087', 'APV202612-0087', 'L1'], ['类型', '转正申请', '转正申请', 'L1'], ['申请人', '张伟', '张*', 'L1'], ['状态', '审批中', '审批中', 'L2'], ['涉及金额', '¥ 12,000', '¥ **,***', 'L4'], ['审批意见', '同意，试用期考核通过', '同意', 'L3']],
  report: [['汇报类型', '周报', '周报', 'L1'], ['周期', '2026-W48', '2026-W48', 'L1'], ['提交时间', '12-01 18:20', '12-01 18:20', 'L2'], ['阅读状态', '已读', '已读', 'L2'], ['汇报正文', '本周完成 3 个客户拜访…', '***', 'L3']],
  task: [['任务标题', 'Q4 客户回访', 'Q4 客户回访', 'L1'], ['负责人', '张伟', '张*', 'L1'], ['截止时间', '2026-12-10', '2026-12-10', 'L2'], ['状态', '进行中', '进行中', 'L2'], ['优先级', '高', '高', 'L2'], ['任务描述', '覆盖 42 家存量客户', '***', 'L3']],
  customer: [['客户名称', '华宇电子有限公司', '华宇电子有限公司', 'L1'], ['行业', '制造业', '制造业', 'L1'], ['规模', '2000+ 人', '2000+ 人', 'L1'], ['所属销售', '张伟', '张*', 'L1'], ['联系人手机', '139 0000 1111', '139****1111', 'L3'], ['合同总额', '¥ 4,200,000', '¥ ***,***', 'L4'], ['回款情况', '已回款 60%', '**%', 'L4']],
  supplier: [['供应商名称', '北京恒信人力资源服务有限公司', '北京恒信人力资源服务有限公司', 'L1'], ['类别', '劳务派遣', '劳务派遣', 'L1'], ['合作状态', '合作中', '合作中', 'L2'], ['评级', 'A', 'A', 'L2'], ['合作单价', '¥ 380 / 人月', '¥ ***', 'L3'], ['结算账户', '6222 0000 0000 1111', '****', 'L4']],
  solution: [['方案名称', '制造业灵活用工方案', '制造业灵活用工方案', 'L1'], ['服务类型', '岗位外包', '岗位外包', 'L1'], ['适用客户', '华宇电子有限公司', '华宇电子有限公司', 'L1'], ['版本', 'V2.3', 'V2.3', 'L2'], ['报价明细', '¥ 420 / 人月', '¥ ***', 'L3'], ['毛利', '18.5%', '**.*%', 'L4']],
  outsource: [['姓名', '刘洋', '刘*', 'L1'], ['所属供应商', '北京恒信人力资源服务有限公司', '北京恒信人力资源服务有限公司', 'L1'], ['派驻客户', '华宇电子有限公司', '华宇电子有限公司', 'L1'], ['岗位', '装配工', '装配工', 'L1'], ['在场状态', '在场', '在场', 'L2'], ['结算单价', '¥ 420 / 人月', '¥ ***', 'L3'], ['身份证号', '110105199001010023', '****', 'L4']],
  bizcontract: [['合同编号', 'BC2026-0088', 'BC2026-0088', 'L1'], ['对方主体', '华宇电子有限公司', '华宇电子有限公司', 'L1'], ['类型', '服务外包', '服务外包', 'L1'], ['起止日期', '2026-01-01 ~ 2026-12-31', '2026-01-01 ~ 2026-12-31', 'L2'], ['合同金额', '¥ 4,200,000', '¥ ***,***', 'L4'], ['付款节点', '季度付 25%', '***', 'L3']],
  settle: [['结算周期', '2026-11', '2026-11', 'L1'], ['客户/供应商', '华宇电子有限公司', '华宇电子有限公司', 'L1'], ['结算状态', '待确认', '待确认', 'L2'], ['开票状态', '已开票', '已开票', 'L2'], ['结算金额', '¥ 1,050,000', '¥ ***,***', 'L4'], ['服务费', '¥ 63,000', '¥ **,***', 'L3']],
  legalcase: [['案件编号', 'LC2026-0031', 'LC2026-0031', 'L1'], ['类型', '劳动争议', '劳动争议', 'L1'], ['对方主体', '王某', '王*', 'L1'], ['阶段', '一审', '一审', 'L2'], ['涉案金额', '¥ 86,000', '¥ **,***', 'L4'], ['和解方案', '支付 45,000 结案', '***', 'L3']]
}

export const DP_ORG = {
  r1: { all: 1204, legal: 860, sub: 1204, dept: 1204, under: 8, self: 1 },
  r2: { all: 1204, legal: 860, sub: 42, dept: 42, under: 12, self: 1 },
  r3: { all: 1204, legal: 860, sub: 9, dept: 9, under: 0, self: 1 },
  r4: { all: 1204, legal: 860, sub: 12, dept: 12, under: 3, self: 1 },
  r5: { all: 1204, legal: 860, sub: 1, dept: 1, under: 0, self: 1 }
}

const DP_SEED_MAP = {
  r1: { '*': 'all' },
  [OPERATOR_ROLE_ID]: { '*': 'all' },
  r2: {
    emp: 'sub', job: 'sub', labor: 'sub', relation: 'sub', orgunit: 'sub',
    attlog: 'sub', leave: 'sub', salary: 'dept', social: 'dept', welfare: 'dept',
    demand: 'dept', resume: 'dept', interview: 'dept', course: 'sub', learn: 'sub',
    perfgoal: 'sub', perfresult: 'sub'
  },
  r3: {
    salary: 'legal', social: 'legal', welfare: 'legal', settle: 'legal',
    bizcontract: 'dept', customer: 'dept', supplier: 'dept'
  },
  r4: {
    emp: 'sub', job: 'dept', orgunit: 'dept', customer: 'dept', supplier: 'dept',
    solution: 'dept', bizcontract: 'dept', settle: 'dept', approval: 'dept',
    report: 'sub', task: 'dept', course: 'sub', learn: 'sub'
  },
  r5: {
    emp: 'self', attlog: 'self', leave: 'self', salary: 'self', social: 'self',
    welfare: 'self', approval: 'self', report: 'self', task: 'self', course: 'self',
    learn: 'self', perfgoal: 'self', perfresult: 'self'
  }
}

export function dpActsFor(scope) {
  if (scope === 'none') return []
  if (scope === 'all') return ['view', 'edit', 'export', 'delete']
  if (scope === 'legal') return ['view', 'edit', 'export']
  if (scope === 'sub' || scope === 'dept') return ['view', 'edit']
  if (scope === 'under' || scope === 'self') return ['view']
  return []
}

export function dpDefaultFields(resKey, fullAccess) {
  const fields = DP_F[resKey] || []
  const out = {}
  fields.forEach((f) => {
    const level = f[3] || 'L1'
    if (fullAccess) out[f[0]] = 'view'
    else if (level === 'L4') out[f[0]] = 'hide'
    else if (level === 'L3') out[f[0]] = 'mask'
    else out[f[0]] = 'view'
  })
  return out
}

export function dpSeedFor(roleId) {
  const map = DP_SEED_MAP[roleId] || { emp: 'dept' }
  const out = {}
  Object.keys(DP_RES).forEach((k) => {
    const scope = map['*'] || map[k] || 'none'
    out[k] = {
      scope,
      acts: dpActsFor(scope),
      fields: scope === 'none' ? {} : dpDefaultFields(k, roleId === SELF_ROLE_ID)
    }
  })
  return out
}

function deptHeadcount(name, depts, employees) {
  const names = [name]
  let guard = 0
  while (guard++ < 10) {
    const before = names.length
    depts.forEach((d) => {
      if (names.includes(d.parent) && !names.includes(d.name)) names.push(d.name)
    })
    if (names.length === before) break
  }
  return employees.filter((e) => names.includes(e.dept)).length
}

function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function nowStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function nextId(list, prefix) {
  let max = 0
  list.forEach((x) => {
    const s = String(x.id || '')
    const m = s.match(new RegExp('^' + prefix + '(\\d+)$'))
    if (m) max = Math.max(max, Number(m[1]))
    else if (/^\d+$/.test(s)) max = Math.max(max, Number(s))
    else if (s.startsWith(prefix)) {
      const n = Number(s.slice(prefix.length))
      if (Number.isFinite(n)) max = Math.max(max, Math.trunc(n))
    }
  })
  return prefix + (max + 1)
}

function seedDepartments() {
  const employees = buildEmployees()
  const heads = { 总公司: '刘建国', 人力资源部: '王芳', 技术部: '陈静', 前端组: '陈嘉宁', 后端组: '吴磊', 测试组: '范志远', 销售部: '张伟', 销售一组: '孙丽', 销售二组: '曹俊', 财务部: '徐蕾', 市场部: '林小雨', 客服部: '陈涛' }
  const dates = ['2026-06-01', '2026-06-03', '2026-06-05', '2026-06-05', '2026-06-06', '2026-06-06', '2026-06-05', '2026-06-07', '2026-06-07', '2026-06-08', '2026-06-09', '2026-06-10']
  return DEPARTMENTS.map((d, i) => ({
    id: 'd' + (i + 1),
    name: d.name,
    parent: d.parent || '—',
    head: heads[d.name] || '—',
    count: deptHeadcount(d.name, DEPARTMENTS, employees),
    createdAt: dates[i] || '2026-06-01'
  }))
}

function seedPositions() {
  return [
    { id: '1', name: '总经理', remark: '负责公司整体经营管理与战略决策', createdAt: '2026-06-01' },
    { id: '2', name: '销售经理', remark: '负责销售团队管理与业绩达成', createdAt: '2026-06-05' },
    { id: '3', name: '开发工程师', remark: '负责软件产品研发与维护', createdAt: '2026-06-08' },
    { id: '4', name: '人事专员', remark: '负责招聘、考勤与员工关系管理', createdAt: '2026-06-12' },
    { id: '5', name: '财务专员', remark: '负责账务处理与财务报表编制', createdAt: '2026-06-15' },
    { id: '6', name: '前端工程师', remark: '负责前端页面开发与交互实现', createdAt: '2026-07-02' },
    { id: '7', name: '后端工程师', remark: '负责后端服务开发与接口维护', createdAt: '2026-07-05' },
    { id: '8', name: '测试工程师', remark: '负责产品质量保障与功能测试', createdAt: '2026-07-10' },
    { id: '9', name: '产品经理', remark: '负责产品规划与需求分析', createdAt: '2026-07-18' },
    { id: '10', name: '运营专员', remark: '负责活动运营与数据分析', createdAt: '2026-08-01' }
  ]
}

export function builtinRoleOf(acc) {
  return acc.role === 'admin'
    ? { id: SELF_ROLE_ID, name: '超级管理员' }
    : { id: OPERATOR_ROLE_ID, name: '使用人' }
}
export function builtinUserRow(acc, idx) {
  const role = builtinRoleOf(acc)
  const dept = DEPARTMENTS.find((d) => d.name === '人力资源部') || DEPARTMENTS[0] || { name: '人力资源部' }
  const deptId = DEPARTMENTS.findIndex((d) => d.name === dept.name) >= 0 ? 'd' + (DEPARTMENTS.findIndex((d) => d.name === dept.name) + 1) : 'd1'
  return {
    id: 'ub' + (idx + 1),
    name: acc.name,
    phone: acc.phone,
    password: acc.password,
    email: '',
    dept: dept.name,
    deptId,
    role: role.name,
    roleId: role.id,
    status: '启用',
    createdAt: '2026-06-01',
    lastLogin: '—',
    extraRoleIds: []
  }
}

function seedUsers() {
  return [
    ...ACCOUNTS.map((acc, i) => builtinUserRow(acc, i)),
    { id: 'u1', name: '王芳', phone: '138****2210', email: 'wangfang@zhenghua.com.cn', dept: '人力资源部', deptId: 'd2', role: '超级管理员', roleId: 'r1', status: '启用', createdAt: '2026-07-18', lastLogin: '2026-12-04 09:41', extraRoleIds: [] },
    { id: 'u2', name: '陈静', phone: '139****3312', email: 'chenjing@zhenghua.com.cn', dept: '人力资源部', deptId: 'd2', role: '人事管理员', roleId: 'r2', status: '启用', createdAt: '2026-08-02', lastLogin: '2026-12-04 08:31', extraRoleIds: [] },
    { id: 'u3', name: '刘洋', phone: '137****4518', email: 'liuyang@zhenghua.com.cn', dept: '人力资源部', deptId: 'd2', role: '人事管理员', roleId: 'r2', status: '启用', createdAt: '2026-08-06', lastLogin: '2026-12-03 18:20', extraRoleIds: [] },
    { id: 'u4', name: '李慧', phone: '136****6721', email: 'lihui@zhenghua.com.cn', dept: '财务部', deptId: 'd10', role: '薪酬专员', roleId: 'r3', status: '启用', createdAt: '2026-08-12', lastLogin: '2026-12-04 09:05', extraRoleIds: ['r5'] },
    { id: 'u5', name: '周敏', phone: '135****8913', email: 'zhoumin@zhenghua.com.cn', dept: '财务部', deptId: 'd10', role: '薪酬专员', roleId: 'r3', status: '禁用', createdAt: '2026-08-15', lastLogin: '2026-11-28 16:40', extraRoleIds: [] },
    { id: 'u6', name: '赵鹏', phone: '134****1120', email: 'zhaopeng@zhenghua.com.cn', dept: '销售部', deptId: 'd7', role: '部门主管', roleId: 'r4', status: '启用', createdAt: '2026-09-01', lastLogin: '2026-12-03 10:12', extraRoleIds: [] },
    { id: 'u7', name: '张伟', phone: '133****2231', email: 'zhangwei@zhenghua.com.cn', dept: '销售部', deptId: 'd7', role: '部门主管', roleId: 'r4', status: '启用', createdAt: '2026-09-03', lastLogin: '2026-12-04 08:55', extraRoleIds: [] },
    { id: 'u8', name: '杨帆', phone: '132****5566', email: 'yangfan@zhenghua.com.cn', dept: '市场部', deptId: 'd11', role: '普通员工', roleId: 'r5', status: '启用', createdAt: '2026-09-10', lastLogin: '2026-12-03 17:02', extraRoleIds: [] }
  ]
}

function seedRoles() {
  const all = MENU_PERMS.map((m) => m.id)
  return [
    { id: 'r1', name: '超级管理员', desc: '拥有系统全部菜单与数据权限', perms: [...all], pages: [...ALL_PAGE_TOKENS], status: '启用' },
    { id: 'r2', name: '人事管理员', desc: '负责人事、考勤、合同与招聘管理', perms: [1, 2, 3, 7, 4], pages: defaultRolePages({ id: 'r2', name: '人事管理员' }), status: '启用' },
    { id: 'r3', name: '薪酬专员', desc: '负责薪资、社保与结算管理', perms: [1, 2, 3, 7, 6], pages: defaultRolePages({ id: 'r3', name: '薪酬专员' }), status: '启用' },
    { id: 'r4', name: '部门主管', desc: '查看本部门员工与审批事项', perms: [1, 3, 4, 7], pages: defaultRolePages({ id: 'r4', name: '部门主管' }), status: '启用' },
    { id: 'r5', name: '普通员工', desc: '自助服务、审批申请与查看本人数据', perms: [1], pages: defaultRolePages({ id: 'r5', name: '普通员工' }), status: '启用' },
    { id: OPERATOR_ROLE_ID, name: '使用人', desc: '使用系统日常自助与协同办公功能', perms: [1], pages: defaultRolePages({ id: OPERATOR_ROLE_ID, name: '使用人' }), status: '启用' }
  ]
}

function seedDpLogs() {
  return [
    { id: 'dl1', ts: '2026-12-04 09:12', roleId: 'r4', resK: 'emp', from: 'dept', to: 'sub', act: '', text: '', by: '王芳', reason: '招聘旺季' },
    { id: 'dl2', ts: '2026-12-03 14:20', roleId: 'r2', resK: 'salary', from: 'self', to: 'dept', act: '', text: '', by: '李静', reason: '—' },
    { id: 'dl3', ts: '2026-12-02 10:05', roleId: 'r3', resK: 'bizcontract', from: 'none', to: 'dept', act: '', text: '', by: '系统', reason: '新增授权' },
    { id: 'dl4', ts: '2026-12-01 16:40', roleId: 'r4', resK: 'emp', from: 'view', to: 'mask', act: 'field', text: '手机号：可见 → 脱敏', by: '王芳', reason: '敏感字段收紧' }
  ]
}

function seedBackups() {
  return [
    { id: 'b1', time: '2026-12-04 02:00:00', type: '自动', size: '256 MB', status: '成功' },
    { id: 'b2', time: '2026-12-03 16:42:00', type: '手动', size: '255 MB', status: '成功' },
    { id: 'b3', time: '2026-12-03 02:00:00', type: '自动', size: '255 MB', status: '成功' },
    { id: 'b4', time: '2026-12-02 02:00:00', type: '自动', size: '254 MB', status: '成功' },
    { id: 'b5', time: '2026-12-01 02:00:00', type: '自动', size: '253 MB', status: '成功' },
    { id: 'b6', time: '2026-11-30 02:00:00', type: '自动', size: '253 MB', status: '成功' },
    { id: 'b7', time: '2026-11-29 02:00:00', type: '自动', size: '252 MB', status: '成功' },
    { id: 'b8', time: '2026-11-28 02:00:00', type: '自动', size: '252 MB', status: '成功' },
    { id: 'b9', time: '2026-11-27 02:00:00', type: '自动', size: '251 MB', status: '成功' },
    { id: 'b10', time: '2026-11-26 02:00:00', type: '自动', size: '251 MB', status: '成功' },
    { id: 'b11', time: '2026-11-25 02:00:00', type: '自动', size: '250 MB', status: '成功' },
    { id: 'b12', time: '2026-11-24 02:00:00', type: '自动', size: '250 MB', status: '成功' }
  ]
}

function seedOpLogs() {
  let seq = 0
  const mk = (t, user, acct, role, mod, type, obj, objSub, st, ip, term, opts = {}) => {
    seq += 1
    return {
      id: 'o' + seq,
      t,
      time: t,
      user,
      acct,
      role,
      ent: '北京正华中天企业管理有限公司',
      mod,
      type,
      obj,
      objSub,
      st,
      status: st,
      ip,
      term,
      req: opts.req || `req_${(0x8f3a2c00 + seq * 7919).toString(16)}`,
      sensitive: !!opts.sensitive,
      affected: opts.affected || '',
      diff: opts.diff || null,
      note: opts.note || ''
    }
  }
  return [
    mk('2026-12-04 09:41:08', '王芳', 'wangfang', '超级管理员', '薪酬', '导出', '11月工资表.xlsx', '批量导出 128 人 · 含银行卡号与应发金额', '成功', '10.20.3.18', 'Web · Chrome 132 / Windows', { sensitive: true, affected: '128 人', note: '导出文件已自动加密，解压密码通过短信发送至操作人手机。' }),
    mk('2026-12-04 09:12:44', '李静', 'lijing', '系统管理员', '权限', '授权', '角色「部门主管」', '授予 王芳 · 生效范围 本部门及下级', '成功', '10.20.3.9', 'Web · Chrome 132 / Windows', { note: '数据权限调整需二次确认，变更已记入数据权限变更记录。' }),
    mk('2026-12-04 08:55:12', '王芳', 'wangfang', '超级管理员', '薪酬', '查看', '员工 张伟（E10023）· 2026-11 薪资条', '查看了薪资明细与银行卡尾号', '成功', '10.20.3.18', 'Web · Chrome 132 / Windows', { sensitive: true }),
    mk('2026-12-04 08:47:31', '陈晓', 'chenxiao', '部门负责人', '审批', '审批', '差旅报销 BX20261203011', '节点：部门审批 → 通过', '成功', '10.20.6.21', 'Web · Edge 131 / Windows'),
    mk('2026-12-04 08:30:05', '未知账号', 'zhanglei', '—', '登录', '登录', '账号 zhanglei', '连续失败 3 次，第 4 次成功', '失败', '113.88.204.71', 'Web · Edge 131 / Windows', { note: '来源 IP 与常用登录地不一致，已触发异地登录提醒。' }),
    mk('2026-12-03 18:22:40', '李静', 'lijing', '系统管理员', '员工', '导入', '花名册批量导入.xlsx', '成功 124 条 · 失败 4 条（身份证号重复）', '成功', '10.20.3.9', 'Web · Chrome 132 / Windows', { affected: '128 条', note: '失败明细已生成，可在导入结果中下载。' }),
    mk('2026-12-03 17:05:19', '周敏', 'zhoumin', '薪酬专员', '社保', '修改', '员工 张伟 · 社保参保基数', '参保方案：北京-五险一金标准', '成功', '10.20.4.11', 'Web · Chrome 132 / Windows', { diff: [['参保方案', '北京-五险一金标准（2025）', '北京-五险一金标准（2026）'], ['参保基数', '¥ 18,000', '¥ 19,500'], ['生效月份', '2026-07', '2026-12']] }),
    mk('2026-12-03 16:40:02', '何静', 'hejing', '法务专员', '合同', '查看', '商务合同 HT2026112802', '查看了合同附件与用印记录', '成功', '10.20.8.16', 'Web · Chrome 132 / macOS', { sensitive: true }),
    mk('2026-12-03 15:12:57', '王芳', 'wangfang', '超级管理员', '薪酬', '修改', '薪资项「岗位津贴」', '适用于全部在职员工', '成功', '10.20.3.18', 'Web · Chrome 132 / Windows', { diff: [['津贴标准', '¥ 800 / 月', '¥ 1,000 / 月'], ['生效日期', '2026-12-01', '2026-12-01'], ['适用范围', '正式员工', '全部在职员工']] }),
    mk('2026-12-03 14:30:26', '赵敏', 'zhaomin', '薪酬专员', '薪酬', '查看', '员工 李娜 · 银行卡号', '查看了完整卡号（已脱敏展示）', '成功', '10.20.4.15', 'Web · Chrome 132 / Windows', { sensitive: true }),
    mk('2026-12-03 11:20:33', '李静', 'lijing', '系统管理员', '系统', '修改', '通知模板 APV_PENDING', '审批待处理提醒 · v3', '成功', '10.20.3.9', 'Web · Chrome 132 / Windows', { diff: [['模板名称', '审批待处理提醒', '审批待处理提醒（v3）'], ['提醒时机', '提交后 24 小时', '提交后 4 小时 / 超时每日'], ['通知渠道', '站内信', '站内信 + 企业微信']] }),
    mk('2026-12-03 10:05:11', '林菲', 'linfei', '招聘专员', '招聘', '导出', 'Offer 台账.xlsx', '导出范围超出数据权限（跨法人）', '失败', '10.20.7.33', 'Web · Edge 131 / Windows', { note: '无权限：当前角色仅可导出本法人数据。' }),
    mk('2026-12-02 17:30:48', '李静', 'lijing', '系统管理员', '员工', '删除', '员工 王强（E09912）· 档案', '离职档案清理 · 逻辑删除，可在回收站恢复 30 天', '成功', '10.20.3.9', 'Web · Chrome 132 / Windows'),
    mk('2026-12-02 16:12:05', '周敏', 'zhoumin', '薪酬专员', '社保', '新增', '11 月社保增减员申报', '批次 SB202611 · 增员 3 人 / 减员 1 人', '成功', '10.20.4.11', 'Web · Chrome 132 / Windows', { affected: '4 人' }),
    mk('2026-12-02 15:40:22', '王芳', 'wangfang', '超级管理员', '薪酬', '导出', '银行代发盘_202611.txt', '批量导出 128 人 · 含完整银行卡号', '成功', '10.20.3.18', 'Web · Chrome 132 / Windows', { sensitive: true, affected: '128 人' }),
    mk('2026-12-02 11:02:16', '陈晓', 'chenxiao', '部门负责人', '绩效', '修改', '2026Q4 考核方案', '运营部 · 6 名被考核人', '成功', '10.20.6.21', 'Web · Edge 131 / Windows', { diff: [['方案名称', '2026Q4 考核方案', '2026Q4 考核方案（修订）'], ['指标权重', '业绩 70% / 价值观 30%', '业绩 60% / 价值观 40%'], ['适用范围', '运营部 · 5 人', '运营部 · 6 人']] }),
    mk('2026-12-01 17:33:41', '张磊', 'zhanglei', '普通员工', '员工', '查看', '本人档案', '查看个人基本信息', '成功', '10.20.6.45', 'Web · Chrome 132 / Windows', { sensitive: true }),
    mk('2026-12-01 15:20:08', '李静', 'lijing', '系统管理员', '系统', '修改', '品牌设置', '系统名称与 Logo 更新', '成功', '10.20.3.9', 'Web · Chrome 132 / Windows', { diff: [['系统名称', '正华中天 · 人力资源管理系统', '正华中天 · 人力资源管理系统'], ['Logo', '默认标识', '企业自定义 Logo'], ['主题色', '#1677ff', '#003eb3']] }),
    mk('2026-11-30 10:18:45', '王芳', 'wangfang', '超级管理员', '权限', '授权', '角色「薪酬专员」', '调整 3 类资源的数据范围', '成功', '10.20.3.18', 'Web · Chrome 132 / Windows'),
    mk('2026-11-28 09:02:31', '李静', 'lijing', '系统管理员', '系统', '导出', '操作日志', '近 30 天操作日志', '成功', '10.20.3.9', 'Web · Chrome 132 / Windows', { affected: '120 条' })
  ]
}

function seedLoginLogs() {
  const mk = (id, t, name, acct, st, risk, reason, way, ip, place, dev, extra = {}) => ({
    id,
    t,
    time: t,
    name,
    user: name,
    acct,
    st,
    status: st,
    result: st,
    risk,
    reason,
    way,
    ip,
    place,
    dev,
    terminal: dev,
    sess: extra.sess || '',
    dur: extra.dur || '',
    out: extra.out || '—'
  })
  return [
    mk('l1', '2026-12-04 09:41:22', '王芳', 'wangfang', '成功', '', '—', '密码', '10.20.3.18', '北京 · 办公网', 'Web · Chrome 132 / Windows', { sess: 'ses_9a1f', dur: '1 小时 12 分', out: '进行中' }),
    mk('l2', '2026-12-04 09:38:05', '张磊', 'zhanglei', '失败', '异地登录', '密码错误（当日第 3 次）', '密码', '113.88.204.71', '广东 · 深圳 · 电信', 'Web · Edge 131 / Windows'),
    mk('l3', '2026-12-04 09:20:33', '李静', 'lijing', '成功', '', '—', '扫码', '10.20.3.9', '北京 · 办公网', 'Web · Chrome 132 / Windows', { sess: 'ses_1c77', dur: '41 分钟', out: '已退出' }),
    mk('l4', '2026-12-04 08:58:16', '李娜', 'lina', '成功', '异地登录', '—', '扫码', '223.104.6.55', '广东 · 广州 · 移动', 'App · iOS 18.2 / iPhone 15', { sess: 'ses_7d20', dur: '—', out: '进行中' }),
    mk('l5', '2026-12-04 08:44:02', '张磊', 'zhanglei', '失败', '疑似撞库', '密码错误（连续第 2 次）', '密码', '113.88.204.71', '广东 · 深圳 · 电信', 'Web · Edge 131 / Windows'),
    mk('l6', '2026-12-04 08:41:40', '张磊', 'zhanglei', '失败', '疑似撞库', '密码错误（连续第 1 次）', '密码', '113.88.204.71', '广东 · 深圳 · 电信', 'Web · Edge 131 / Windows'),
    mk('l7', '2026-12-04 08:38:12', '张磊', 'zhanglei', '失败', '疑似撞库', '密码错误（连续第 3 次）', '密码', '113.88.204.71', '广东 · 深圳 · 电信', 'Web · Edge 131 / Windows'),
    mk('l8', '2026-12-03 21:14:27', '赵敏', 'zhaomin', '失败', '账号未回收', '账号已停用，无法登录', '密码', '10.20.4.15', '北京 · 办公网', 'Web · Chrome 132 / Windows'),
    mk('l9', '2026-12-03 18:20:37', '陈晓', 'chenxiao', '成功', '', '—', '密码', '10.20.6.21', '北京 · 办公网', 'Web · Edge 131 / Windows', { sess: 'ses_6b8d', dur: '—', out: '已退出' }),
    mk('l10', '2026-12-03 17:58:02', '刘洋', 'liuyang', '成功', '异地登录', '—', '短信验证码', '117.136.88.20', '上海 · 家庭宽带', 'Web · Chrome 132 / macOS', { sess: 'ses_2f4e', dur: '25 分钟', out: '已退出' }),
    mk('l11', '2026-12-03 16:22:51', '李静', 'lijing', '成功', '', '—', '密码', '10.20.3.9', '北京 · 办公网', 'Web · Chrome 132 / Windows', { sess: 'ses_8c19', dur: '1 小时 05 分', out: '已退出' }),
    mk('l12', '2026-12-03 10:12:55', '周敏', 'zhoumin', '成功', '', '—', '密码', '10.20.4.11', '北京 · 办公网', 'Web · Chrome 132 / Windows', { sess: 'ses_4a73', dur: '18 分钟', out: '已退出' }),
    mk('l13', '2026-12-03 09:47:19', '林菲', 'linfei', '失败', '', '验证码错误（3 次后失效）', '短信验证码', '10.20.7.33', '北京 · 办公网', 'Web · Edge 131 / Windows'),
    mk('l14', '2026-12-02 19:10:44', '何静', 'hejing', '成功', '异地登录', '—', 'SSO 单点登录', '10.20.8.16', '北京 · 办公网', 'Web · Chrome 132 / macOS', { sess: 'ses_3e5b', dur: '32 分钟', out: '已退出' }),
    mk('l15', '2026-12-02 15:05:08', '李静', 'lijing', '成功', '', '—', '密码', '10.20.3.9', '北京 · 办公网', 'Web · Chrome 132 / Windows', { sess: 'ses_5d11', dur: '52 分钟', out: '已退出' }),
    mk('l16', '2026-12-02 03:22:17', '未知账号', 'admin_test', '失败', '疑似代理', '账号不存在', '密码', '45.132.77.9', '境外 · 新加坡', 'Web · Chrome 120 / Linux'),
    mk('l17', '2026-12-02 03:21:40', '未知账号', 'test01', '失败', '疑似代理', '账号不存在', '密码', '45.132.77.9', '境外 · 新加坡', 'Web · Chrome 120 / Linux'),
    mk('l18', '2026-12-01 21:40:05', '王芳', 'wangfang', '成功', '', '—', '密码', '10.20.3.18', '北京 · 办公网', 'Web · Chrome 132 / Windows', { sess: 'ses_9a1f', dur: '2 小时 08 分', out: '已强制下线' })
  ]
}

export const useSettingsStore = defineStore('settings', {
  state: () => {
    const roles = seedRoles()
    const dpData = {}
    roles.forEach((r) => {
      dpData[r.id] = dpSeedFor(r.id)
    })
    return {
      company: {
        name: '北京正华中天企业管理有限公司',
        creditCode: '91110108MA01XX8X9K',
        legalPerson: '刘建国',
        phone: '010-88886666',
        type: '有限责任公司',
        address: '北京市海淀区中关村大街1号',
        verified: true,
        verifyTime: '2026-08-20',
        verifySubject: '北京正华中天企业管理有限公司'
      },
      brand: {
        systemName: '正华中天 · 人力资源管理系统',
        shortName: '正华中天',
        slogan: '让组织管理更高效',
        companyName: '北京正华中天企业管理有限公司',
        logoInitial: '正',
        logo: '',
        footer: '© 2026 北京正华中天企业管理有限公司 版权所有',
        theme: '#003eb3'
      },
      departments: seedDepartments(),
      positions: seedPositions(),
      users: seedUsers(),
      roles,
      builtinSeeded: false,
      dp: { data: dpData, logs: seedDpLogs() },
      backups: seedBackups(),
      backupSettings: { enabled: true, freq: '每天', time: '02:00', keep: 30 },
      backupRunning: false,
      opLogs: seedOpLogs(),
      loginLogs: seedLoginLogs()
    }
  },
  actions: {
    ensureShape() {
      const brandDefaults = {
        systemName: '正华中天 · 人力资源管理系统',
        shortName: '正华中天',
        slogan: '让组织管理更高效',
        companyName: '北京正华中天企业管理有限公司',
        logoInitial: '正',
        logo: '',
        footer: '© 2026 北京正华中天企业管理有限公司 版权所有',
        theme: '#003eb3'
      }
      this.brand = { ...brandDefaults, ...(this.brand || {}) }
      Object.keys(brandDefaults).forEach((k) => {
        if (this.brand[k] === undefined || this.brand[k] === null) this.brand[k] = brandDefaults[k]
      })

      if (!Array.isArray(this.departments) || !this.departments.length) this.departments = seedDepartments()
      this.departments = this.departments.map((d, i) => ({
        ...d,
        id: d.id || 'd' + (i + 1),
        name: d.name || '未命名部门',
        parent: d.parent || '—',
        head: d.head || '—',
        count: Number.isFinite(Number(d.count)) ? Number(d.count) : 0,
        createdAt: d.createdAt || '2026-06-01'
      }))

      if (!Array.isArray(this.positions) || !this.positions.length) this.positions = seedPositions()
      this.positions = this.positions.map((p, i) => ({
        ...p,
        id: p.id || String(i + 1),
        name: p.name || '未命名岗位',
        remark: p.remark || '',
        createdAt: p.createdAt || '2026-06-01'
      }))

      if (!Array.isArray(this.roles) || !this.roles.length) this.roles = seedRoles()
      const menuIds = MENU_PERMS.map((m) => m.id)
      const permByName = {
        超级管理员: [1, 2, 3, 7, 4, 5, 6],
        人事管理员: [1, 2, 3, 7, 4],
        薪酬专员: [1, 2, 3, 7, 6],
        部门主管: [1, 3, 4, 7],
        普通员工: [1]
      }
      this.roles = this.roles.map((r, i) => {
        let perms = r.perms
        if (!Array.isArray(perms)) perms = permByName[r.name] || [1]
        perms = [...new Set(perms.map(Number).filter((n) => menuIds.includes(n)))]
        if (r.id === SELF_ROLE_ID || r.name === '超级管理员') perms = [...menuIds]
        if (!['启用', '停用'].includes(r.status)) r.status = '启用'
        const roleId = r.id || 'r' + (i + 1)
        const roleName = r.name || '未命名角色'
        let pages = Array.isArray(r.pages)
          ? [...new Set(r.pages.filter((t) => ALL_PAGE_TOKENS.includes(t)))]
          : defaultRolePages({ id: roleId, name: roleName })
        if (roleId === SELF_ROLE_ID || roleName === '超级管理员') pages = [...ALL_PAGE_TOKENS]
        return {
          ...r,
          id: roleId,
          name: roleName,
          desc: r.desc || '',
          perms,
          pages,
          status: r.status || '启用'
        }
      })
      if (!this.roles.some((r) => r.id === SELF_ROLE_ID)) {
        this.roles.unshift({ id: SELF_ROLE_ID, name: '超级管理员', desc: '拥有系统全部菜单与数据权限', perms: [...menuIds], pages: [...ALL_PAGE_TOKENS], status: '启用' })
      }
      if (!this.roles.some((r) => r.id === OPERATOR_ROLE_ID)) {
        this.roles.push({ id: OPERATOR_ROLE_ID, name: '使用人', desc: '使用系统日常自助与协同办公功能', perms: [1], pages: [...OPERATOR_PAGE_TOKENS], status: '启用' })
      }

      if (!Array.isArray(this.users)) this.users = seedUsers()
      this.users = this.users.map((u, i) => {
        const dept = this.departments.find((d) => d.name === u.dept) || this.departments.find((d) => d.id === u.deptId)
        const role = this.roles.find((r) => r.name === u.role) || this.roles.find((r) => r.id === u.roleId)
        if (u.status === '停用' || !u.status) u.status = '禁用'
        if (!['启用', '禁用'].includes(u.status)) u.status = '启用'
        return {
          ...u,
          id: u.id || 'u' + (i + 1),
          name: u.name || '未命名用户',
          phone: u.phone || '—',
          email: u.email || '',
          dept: dept ? dept.name : (u.dept || '—'),
          deptId: dept ? dept.id : (u.deptId || ''),
          role: role ? role.name : (u.role || '普通员工'),
          roleId: role ? role.id : (u.roleId || 'r5'),
          status: u.status || '启用',
          createdAt: u.createdAt || '2026-09-01',
          lastLogin: u.lastLogin || '—',
          extraRoleIds: Array.isArray(u.extraRoleIds) ? u.extraRoleIds.filter((rid) => this.roles.some((r) => r.id === rid)) : []
        }
      })
      if (!this.builtinSeeded) {
        ACCOUNTS.forEach((acc, i) => {
          const phone = String(acc.phone || '').trim()
          if (this.users.some((u) => String(u.phone || '').trim() === phone)) return
          this.users.push(builtinUserRow(acc, i))
        })
        this.builtinSeeded = true
      }

      if (!this.dp || typeof this.dp !== 'object') this.dp = { data: {}, logs: seedDpLogs() }
      if (!this.dp.data || typeof this.dp.data !== 'object') this.dp.data = {}
      if (!Array.isArray(this.dp.logs)) this.dp.logs = seedDpLogs()
      this.ensureDp()

      if (!Array.isArray(this.backups)) this.backups = seedBackups()
      const bs = this.backupSettings || {}
      const keep = Number(bs.keep)
      this.backupSettings = {
        enabled: bs.enabled !== false,
        freq: bs.freq || '每天',
        time: /^\d{2}:\d{2}$/.test(bs.time || '') ? bs.time : '02:00',
        keep: Number.isFinite(keep) && keep >= 1 && keep <= 90 ? Math.trunc(keep) : 30
      }
      if (this.backups.length > this.backupSettings.keep) {
        this.backups = this.backups.slice(0, this.backupSettings.keep)
      }
      this.backupRunning = false

      const modMap = { 员工管理: '员工', 合同管理: '合同', 薪资管理: '薪酬', 系统设置: '系统', 招聘服务: '招聘', 社保管理: '社保', 审批管理: '审批', 员工关系: '员工' }
      if (!Array.isArray(this.opLogs)) this.opLogs = seedOpLogs()
      this.opLogs = this.opLogs.map((l, i) => {
        if (!l) return null
        const mod0 = l.mod || l.module || '系统'
        const action = String(l.action || '')
        let type = l.type
        if (!type) {
          if (action.includes('导出')) type = '导出'
          else if (action.includes('新增')) type = '新增'
          else if (action.includes('修改')) type = '修改'
          else if (action.includes('删除')) type = '删除'
          else if (action.includes('审批')) type = '审批'
          else type = '查看'
        }
        const st = l.st || l.status || (l.result === '成功' ? '成功' : (l.result || '成功'))
        return {
          ...l,
          id: l.id || 'o' + (i + 1),
          t: l.t || l.time || '',
          time: l.t || l.time || '',
          user: l.user || '未知账号',
          acct: l.acct || '',
          role: l.role || '',
          ent: l.ent || '北京正华中天企业管理有限公司',
          mod: l.mod || modMap[mod0] || mod0,
          type,
          obj: l.obj || l.action || '—',
          objSub: l.objSub || '',
          st,
          status: st,
          ip: l.ip || '—',
          term: l.term || 'Web · Chrome',
          req: l.req || '—',
          sensitive: !!l.sensitive,
          affected: l.affected || '',
          diff: Array.isArray(l.diff) && l.diff.length ? l.diff : null,
          note: l.note || ''
        }
      }).filter(Boolean)

      if (!Array.isArray(this.loginLogs)) this.loginLogs = seedLoginLogs()
      this.loginLogs = this.loginLogs.map((l, i) => {
        if (!l) return null
        const st = l.st || l.status || (l.result === '成功' ? '成功' : (l.result ? '失败' : '成功'))
        let reason = l.reason
        if (!reason) {
          if (st === '成功') reason = '—'
          else if (l.result && l.result !== '失败') reason = l.result
          else reason = '账号或密码错误'
        }
        const name = l.name || l.user || '未知账号'
        const dev = l.dev || l.terminal || 'Web'
        return {
          ...l,
          id: l.id || 'l' + (i + 1),
          t: l.t || l.time || '',
          time: l.t || l.time || '',
          name,
          user: name,
          acct: l.acct || '',
          st,
          status: st,
          result: st,
          risk: l.risk || '',
          riskTone: l.riskTone || '',
          reason,
          way: l.way || '密码',
          ip: l.ip || '—',
          place: l.place || '—',
          dev,
          terminal: dev,
          sess: l.sess || '',
          dur: l.dur || '',
          out: l.out || '—'
        }
      }).filter(Boolean)
    },

    saveCompany(patch) {
      this.company = { ...this.company, ...patch }
    },
    verifyCompany(legalPerson) {
      this.company.verified = true
      this.company.legalPerson = legalPerson || this.company.legalPerson
      this.company.verifyTime = new Date().toISOString().slice(0, 10)
    },
    saveBrand(patch) {
      this.brand = { ...this.brand, ...patch }
    },

    saveDepartment(d) {
      if (d.id) {
        const idx = this.departments.findIndex((x) => x.id === d.id)
        if (idx >= 0) {
          const before = this.departments[idx]
          const next = {
            ...before,
            ...d,
            name: (d.name !== undefined ? String(d.name).trim() : before.name) || before.name,
            parent: d.parent || before.parent || '—',
            head: d.head !== undefined ? (String(d.head).trim() || '—') : before.head
          }
          this.departments[idx] = next
          if (before.name !== next.name) {
            this.departments.forEach((x) => {
              if (x.parent === before.name) x.parent = next.name
            })
            this.users.forEach((u) => {
              if (u.deptId === next.id || u.dept === before.name) {
                u.dept = next.name
                u.deptId = next.id
              }
            })
          }
          return next.id
        }
        return null
      }
      const id = nextId(this.departments, 'd')
      this.departments.push({
        id,
        name: String(d.name || '').trim(),
        parent: d.parent || '—',
        head: String(d.head || '').trim() || '—',
        count: 0,
        createdAt: todayStr()
      })
      return id
    },
    removeDepartment(id) {
      const d = this.departments.find((x) => x.id === id)
      if (!d) return false
      const hasChild = this.departments.some((x) => x.parent === d.name)
      const hasUser = this.users.some((u) => u.deptId === d.id || u.dept === d.name)
      if (hasChild || hasUser || Number(d.count) > 0) return false
      this.departments = this.departments.filter((x) => x.id !== id)
      return true
    },
    batchUpdateDepartments(ids, patch) {
      let changed = 0
      ids.forEach((id) => {
        const d = this.departments.find((x) => x.id === id)
        if (!d) return
        if (patch.head !== undefined) d.head = String(patch.head).trim() || '—'
        if (patch.parent !== undefined) d.parent = patch.parent || '—'
        changed += 1
      })
      return changed
    },
    batchRemoveDepartments(ids) {
      const pending = new Set(ids)
      let deleted = 0
      let guard = 0
      let progress = true
      while (progress && guard++ < 20) {
        progress = false
        Array.from(pending).forEach((id) => {
          const d = this.departments.find((x) => x.id === id)
          if (!d) {
            pending.delete(id)
            return
          }
          const hasChild = this.departments.some((x) => x.parent === d.name && x.id !== id) || this.departments.some((x) => pending.has(x.id) && x.parent === d.name)
          const hasUser = this.users.some((u) => u.deptId === d.id || u.dept === d.name)
          if (!hasChild && !hasUser && !(Number(d.count) > 0)) {
            this.departments = this.departments.filter((x) => x.id !== id)
            pending.delete(id)
            deleted += 1
            progress = true
          }
        })
      }
      return { deleted, skipped: ids.length - deleted }
    },

    savePosition(p) {
      if (p.id) {
        const idx = this.positions.findIndex((x) => x.id === p.id)
        if (idx >= 0) {
          this.positions[idx] = {
            ...this.positions[idx],
            ...p,
            name: String(p.name || this.positions[idx].name).trim(),
            remark: p.remark !== undefined ? String(p.remark).trim() : this.positions[idx].remark
          }
          return p.id
        }
        return null
      }
      const id = nextId(this.positions, 'p')
      this.positions.push({
        id,
        name: String(p.name || '').trim(),
        remark: String(p.remark || '').trim(),
        createdAt: todayStr()
      })
      return id
    },
    removePosition(id) {
      this.positions = this.positions.filter((x) => x.id !== id)
      return true
    },

    roleMemberIds(roleId) {
      return this.users.filter((u) => u.roleId === roleId || (u.extraRoleIds || []).includes(roleId)).map((u) => u.id)
    },
    roleMemberCount(roleId) {
      return this.roleMemberIds(roleId).length
    },
    findLoginUser(phone) {
      const p = String(phone || '').trim()
      if (!/^1\d{10}$/.test(p)) return null
      return this.users.find((u) => String(u.phone || '').trim() === p) || null
    },
    setUserPassword(id, pwd) {
      const u = this.users.find((x) => x.id === id)
      if (!u) return false
      const p = String(pwd || '').trim()
      if (!p) return false
      u.password = p
      return true
    },
    batchSetUserPassword(ids, pwd) {
      const p = String(pwd || '').trim()
      if (!p) return 0
      let n = 0
      ids.forEach((id) => {
        const u = this.users.find((x) => x.id === id)
        if (!u) return
        u.password = p
        n += 1
      })
      return n
    },
    batchSetRandomPasswords(ids) {
      const list = []
      ids.forEach((id) => {
        const u = this.users.find((x) => x.id === id)
        if (!u) return
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz'
        const digits = '23456789'
        let p = ''
        for (let i = 0; i < 4; i++) p += chars[Math.floor(Math.random() * chars.length)]
        for (let i = 0; i < 4; i++) p += digits[Math.floor(Math.random() * digits.length)]
        u.password = p
        list.push({ name: u.name, phone: u.phone, password: p })
      })
      return list
    },
    touchLogin(id) {
      const u = this.users.find((x) => x.id === id)
      if (u) u.lastLogin = nowStr()
    },
    saveUser(u) {
      const dept = this.departments.find((d) => d.name === u.dept) || this.departments.find((d) => d.id === u.deptId)
      const role = this.roles.find((r) => r.name === u.role) || this.roles.find((r) => r.id === u.roleId)
      const extra = Array.isArray(u.extraRoleIds)
        ? [...new Set(u.extraRoleIds.filter((rid) => rid !== (role ? role.id : u.roleId) && this.roles.some((r) => r.id === rid)))]
        : []
      const base = {
        ...u,
        name: String(u.name || '').trim(),
        phone: String(u.phone || '').trim(),
        dept: dept ? dept.name : (u.dept || '—'),
        deptId: dept ? dept.id : (u.deptId || ''),
        role: role ? role.name : (u.role || '普通员工'),
        roleId: role ? role.id : (u.roleId || 'r5'),
        email: String(u.email || '').trim(),
        status: u.status === '启用' ? '启用' : '禁用',
        extraRoleIds: extra
      }
      if (u.id) {
        const idx = this.users.findIndex((x) => x.id === u.id)
        if (idx >= 0) {
          const before = this.users[idx]
          const next = {
            ...before,
            ...base,
            id: before.id,
            createdAt: before.createdAt || base.createdAt || todayStr(),
            lastLogin: before.lastLogin || '—',
            status: u.status || before.status || '启用',
            password: String(u.password || '').trim() ? String(u.password).trim() : before.password
          }
          if (!next.password) delete next.password
          this.users[idx] = next
          return before.id
        }
        return null
      }
      const id = nextId(this.users, 'u')
      const row = {
        ...base,
        id,
        status: u.status || '启用',
        createdAt: todayStr(),
        lastLogin: '—'
      }
      const pwd = String(u.password || '').trim()
      if (pwd) row.password = pwd
      this.users.push(row)
      return id
    },
    setUserStatus(id, status) {
      const u = this.users.find((x) => x.id === id)
      if (!u) return false
      u.status = status === '启用' ? '启用' : '禁用'
      return true
    },
    batchAssignRole(ids, roleId) {
      const role = this.roles.find((r) => r.id === roleId)
      if (!role) return 0
      let n = 0
      ids.forEach((id) => {
        const u = this.users.find((x) => x.id === id)
        if (!u) return
        u.roleId = role.id
        u.role = role.name
        n += 1
      })
      return n
    },
    batchSetUserStatus(ids, status) {
      ids.forEach((id) => this.setUserStatus(id, status))
    },
    batchRemoveUsers(ids) {
      const set = new Set(ids)
      const before = this.users.length
      this.users = this.users.filter((x) => !set.has(x.id))
      return before - this.users.length
    },
    removeUser(id) {
      this.users = this.users.filter((x) => x.id !== id)
      return true
    },

    saveRole(r) {
      const menuIds = MENU_PERMS.map((m) => m.id)
      const all = r.id === SELF_ROLE_ID
      const isSuperName = String(r.name || '').trim() === '超级管理员'
      let perms = Array.isArray(r.perms) ? r.perms.map(Number).filter((n) => menuIds.includes(n)) : []
      if (all) perms = [...menuIds]
      let pages = Array.isArray(r.pages) ? [...new Set(r.pages.filter((t) => ALL_PAGE_TOKENS.includes(t)))] : null
      if (all || isSuperName) pages = [...ALL_PAGE_TOKENS]
      if (!pages) pages = r.id ? [...(this.roles.find((x) => x.id === r.id)?.pages || defaultRolePages(r))] : defaultRolePages(r)
      if (r.id) {
        const idx = this.roles.findIndex((x) => x.id === r.id)
        if (idx >= 0) {
          const before = this.roles[idx]
          const next = {
            ...before,
            ...r,
            name: String(r.name || before.name).trim() || before.name,
            desc: r.desc !== undefined ? String(r.desc).trim() : before.desc,
            perms: [...new Set(perms)],
            pages,
            status: r.id === SELF_ROLE_ID ? '启用' : (r.status || before.status || '启用')
          }
          this.roles[idx] = next
          if (before.name !== next.name) {
            this.users.forEach((u) => {
              if (u.roleId === next.id) u.role = next.name
            })
          }
          return next.id
        }
        return null
      }
      const id = nextId(this.roles, 'r')
      this.roles.push({
        id,
        name: String(r.name || '').trim() || '未命名角色',
        desc: String(r.desc || '').trim(),
        perms: [...new Set(perms)],
        pages,
        status: r.status === '停用' ? '停用' : '启用'
      })
      this.ensureDp()
      return id
    },
    setRoleStatus(id, enabled, reason = '') {
      const role = this.roles.find((r) => r.id === id)
      if (!role) return false
      if (id === SELF_ROLE_ID && !enabled) return false
      role.status = enabled ? '启用' : '停用'
      if (!this.dp) this.dp = { data: {}, logs: [] }
      if (!Array.isArray(this.dp.logs)) this.dp.logs = []
      this.dp.logs.unshift({
        id: 'dl' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        ts: nowStr(),
        roleId: id,
        resK: 'status',
        act: 'status',
        from: enabled ? '0' : '1',
        to: enabled ? '1' : '0',
        text: '',
        by: '管理员',
        reason: reason || (enabled ? '启用角色' : '停用角色')
      })
      return true
    },
    removeRole(id) {
      if (id === SELF_ROLE_ID) return false
      if (this.roleMemberCount(id) > 0) return false
      this.roles = this.roles.filter((x) => x.id !== id)
      if (this.dp && this.dp.data) delete this.dp.data[id]
      return true
    },

    ensureDp() {
      if (!this.dp) this.dp = { data: {}, logs: [] }
      if (!this.dp.data || typeof this.dp.data !== 'object') this.dp.data = {}
      if (!Array.isArray(this.dp.logs)) this.dp.logs = []
      this.roles.forEach((r) => {
        if (!this.dp.data[r.id]) {
          this.dp.data[r.id] = dpSeedFor(r.id)
          return
        }
        const cfg = this.dp.data[r.id]
        Object.keys(DP_RES).forEach((k) => {
          if (!cfg[k] || typeof cfg[k] !== 'object') {
            cfg[k] = { scope: 'none', acts: [], fields: {} }
            return
          }
          const c = cfg[k]
          if (!DP_SCOPES.some((s) => s.k === c.scope)) c.scope = 'none'
          const allowed = dpActsFor(c.scope)
          if (!Array.isArray(c.acts)) c.acts = allowed
          c.acts = c.acts.filter((a) => allowed.includes(a))
          if (!c.fields || typeof c.fields !== 'object') c.fields = {}
          if (c.scope !== 'none') {
            const defs = dpDefaultFields(k, r.id === SELF_ROLE_ID)
            Object.keys(defs).forEach((f) => {
              if (!['view', 'mask', 'hide'].includes(c.fields[f])) c.fields[f] = defs[f]
            })
          }
        })
      })
      Object.keys(this.dp.data).forEach((rid) => {
        if (!this.roles.some((r) => r.id === rid)) delete this.dp.data[rid]
      })
    },
    dpGet(roleId) {
      this.ensureDp()
      return this.dp.data[roleId]
    },
    dpSave(roleId, data, changes = [], reason = '') {
      this.ensureDp()
      if (!this.roles.some((r) => r.id === roleId)) return false
      const clone = JSON.parse(JSON.stringify(data))
      Object.keys(DP_RES).forEach((k) => {
        if (!clone[k]) clone[k] = { scope: 'none', acts: [], fields: {} }
        const c = clone[k]
        const allowed = dpActsFor(c.scope)
        c.acts = Array.isArray(c.acts) ? c.acts.filter((a) => allowed.includes(a)) : allowed
        if (!c.fields || typeof c.fields !== 'object') c.fields = {}
        if (c.scope === 'none') c.fields = {}
      })
      this.dp.data[roleId] = clone
      const ts = nowStr()
      const by = '管理员'
      const stamp = Date.now()
      const entries = []
      changes.forEach((c, i) => {
        const base = { id: `dl${stamp}_${i}_${Math.floor(Math.random() * 1000)}`, ts, roleId, resK: c.k, by, reason: reason || '调整数据权限' }
        if (c.type === 'scope') {
          entries.push({ ...base, from: c.from, to: c.to, act: '', text: '' })
        } else if (c.type === 'acts') {
          entries.push({ ...base, from: 'view', to: 'view', act: 'acts', text: c.text })
        } else if (c.type === 'field') {
          entries.push({ ...base, from: c.from || 'view', to: c.to || 'view', act: 'field', text: c.text })
        }
      })
      if (entries.length) this.dp.logs.unshift(...entries)
      return true
    },
    dpResetRole(roleId) {
      this.ensureDp()
      if (!this.roles.some((r) => r.id === roleId)) return false
      this.dp.data[roleId] = dpSeedFor(roleId)
      this.dp.logs.unshift({
        id: 'dl' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        ts: nowStr(),
        roleId,
        resK: 'all',
        act: 'reset',
        from: '',
        to: '',
        text: '恢复默认权限配置',
        by: '管理员',
        reason: '恢复默认'
      })
      return true
    },
    dpCopyRole(sourceId, targetId) {
      this.ensureDp()
      const src = this.roles.find((r) => r.id === sourceId)
      const dst = this.roles.find((r) => r.id === targetId)
      if (!src || !dst || sourceId === targetId) return false
      this.dp.data[targetId] = JSON.parse(JSON.stringify(this.dp.data[sourceId]))
      this.dp.logs.unshift({
        id: 'dl' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        ts: nowStr(),
        roleId: targetId,
        resK: 'all',
        act: 'copy',
        from: '',
        to: '',
        text: `复制权限配置（来源：${src.name}）`,
        by: '管理员',
        reason: `复制自「${src.name}」`
      })
      return true
    },

    saveBackupSettings(patch) {
      const next = { ...this.backupSettings, ...patch }
      if (patch.keep !== undefined) {
        const n = Number(patch.keep)
        if (!Number.isFinite(n) || n < 1 || n > 90 || Math.trunc(n) !== n) return false
        next.keep = Math.trunc(n)
      }
      if (!['每天', '每周', '每月'].includes(next.freq)) next.freq = '每天'
      if (!/^\d{2}:\d{2}$/.test(next.time || '')) next.time = '02:00'
      next.enabled = next.enabled !== false
      this.backupSettings = next
      if (this.backups.length > next.keep) {
        this.backups = this.backups.slice(0, next.keep)
      }
      return true
    },
    async startBackup() {
      if (this.backupRunning) return null
      this.backupRunning = true
      await new Promise((resolve) => setTimeout(resolve, 1800))
      const prev = this.backups[0]
      const prevSize = prev ? parseFloat(String(prev.size)) : 249
      const size = `${(Number.isFinite(prevSize) ? Math.round(prevSize) : 249) + 1} MB`
      const record = {
        id: nextId(this.backups, 'b'),
        time: nowStr() + ':00',
        type: '手动',
        size,
        status: '成功'
      }
      this.backups.unshift(record)
      const keep = Number(this.backupSettings.keep) || 30
      if (this.backups.length > keep) this.backups = this.backups.slice(0, keep)
      this.backupRunning = false
      return record
    },
    backupNow() {
      return this.startBackup()
    },
    removeBackup(id) {
      this.backups = this.backups.filter((x) => x.id !== id)
      return true
    }
  }
})
