import { defineStore } from 'pinia'
import { buildEmployees, SERVICE_PLANS } from '@/data/seed'

export const CONTRACT_ENTITIES = ['正华中天科技有限公司', '正华中天科技有限公司上海分公司']
export const CONTRACT_TYPES = ['固定期限劳动合同', '无固定期限劳动合同', '实习协议', '劳务协议', '变更协议', '商务合同', '服务合同', '框架协议', '补充协议']
export const BIZ_TYPES = ['劳务派遣', '人事代理', '外包服务', '招聘服务']
export const SIGN_WAYS = ['电子签', '纸质签']
export const STAGE_OPTIONS = ['待发起', '待法务审核', '审核驳回', '待员工签署', '待企业盖章', '待上传签署文件', '已归档']
export const TPL_TYPES = ['劳动合同', '实习协议', '变更协议', '劳务协议', '保密协议', '竞业限制协议', '商务合同', '服务合同', '框架协议', '补充协议']
export const TPL_SCOPES = [
  { key: 'labor', label: '劳动合同类' },
  { key: 'biz', label: '商务合同类' },
  { key: 'common', label: '通用' }
]
export const EFFECT_STATUS = ['未签', '生效中', '即将到期', '已到期', '已续签', '已终止']
export const SIGN_PLATFORMS = ['e签宝', '法大大', '契约锁']
export const SIGN_EXPIRES = ['7 天', '15 天', '30 天']
export const SEAL_ORDERS = ['先员工签后公司盖章', '先公司盖章后员工签', '仅员工签署']
export const TPL_SOURCES = ['在线编辑', '本地上传']

export const VARIABLE_LIB = [
  { group: '员工信息', items: [
    ['${员工姓名}', '员工姓名', '杨帆'],
    ['${员工工号}', '员工工号', 'E1002'],
    ['${身份证号}', '身份证号', '310104198703150019'],
    ['${性别}', '性别', '男'],
    ['${联系电话}', '手机号', '138****8765'],
    ['${户籍地址}', '户籍地址', '北京市朝阳区'],
    ['${现居住地址}', '现居住地址', '北京市海淀区中关村大街 1 号'],
    ['${紧急联系人}', '紧急联系人', '杨父'],
    ['${紧急联系人电话}', '紧急联系人电话', '138****1001'],
    ['${学历}', '最高学历', '本科'],
    ['${毕业院校}', '毕业院校', '北京理工大学'],
    ['${专业}', '所学专业', '计算机科学与技术']
  ] },
  { group: '任职信息', items: [
    ['${部门}', '所属部门', '销售部'],
    ['${岗位}', '岗位 / 职位', '销售经理'],
    ['${员工类型}', '员工类型', '正式员工'],
    ['${用工形式}', '用工形式', '全日制'],
    ['${入职日期}', '入职日期', '2019-07-01'],
    ['${工作地点}', '工作地点', '北京'],
    ['${人事负责人}', '人事负责人', '王芳']
  ] },
  { group: '合同与薪酬', items: [
    ['${合同编号}', '合同编号', 'HT-2019-1002'],
    ['${合同类型}', '合同类型', '固定期限劳动合同'],
    ['${合同开始日期}', '合同开始日期', '2025-07-01'],
    ['${合同结束日期}', '合同结束日期', '2028-07-01'],
    ['${签约主体}', '甲方签约主体', '正华中天科技有限公司'],
    ['${试用期开始日期}', '试用期开始日期', '2025-07-01'],
    ['${试用期结束日期}', '试用期结束日期', '2025-10-01'],
    ['${基本薪资}', '转正后月薪（元）', '28,000'],
    ['${试用期薪资}', '试用期月薪（元）', '22,400'],
    ['${社保缴纳基数}', '社保缴纳基数（元）', '8,000'],
    ['${发薪日}', '每月发薪日', '15'],
    ['${续签次数}', '历史续签次数', '2']
  ] },
  { group: '甲方与签署信息', items: [
    ['${公司名称}', '甲方公司全称', '正华中天科技有限公司'],
    ['${法定代表人}', '法定代表人', '陈明'],
    ['${公司注册地址}', '公司注册地址', '北京市朝阳区建国路 88 号'],
    ['${甲方联系人}', '甲方对接人', '王芳'],
    ['${签署日期}', '生成合同时自动填充', '2026-10-12'],
    ['${合同份数}', '合同份数（大写）', '贰']
  ] }
]

export function varList() {
  const out = []
  VARIABLE_LIB.forEach((g) => g.items.forEach((it) => out.push(it)))
  return out
}

export function bodyVars(body) {
  const out = []
  const re = /\$\{([^}]+)\}/g
  let m
  const s = String(body || '')
  while ((m = re.exec(s))) {
    if (!out.includes(m[0])) out.push(m[0])
  }
  return out
}

export function unknownVars(body) {
  const known = varList().map((x) => x[0])
  return bodyVars(body).filter((v) => !known.includes(v))
}

export function sampleVarCtx() {
  const ctx = {}
  varList().forEach((it) => {
    ctx[it[0].replace(/^\$\{|\}$/g, '')] = it[2]
  })
  ctx['签署日期'] = todayStr()
  return ctx
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function renderTemplateHtml(body, ctx) {
  return escapeHtml(body || '').replace(/\$\{([^}]+)\}/g, (m, k) => {
    const v = ctx ? ctx[k] : undefined
    if (v === undefined || v === null || v === '') {
      return `<span class="ct-var-miss">${escapeHtml(m)}</span>`
    }
    return escapeHtml(String(v))
  })
}

export function contractVarCtx(c, sample = sampleVarCtx()) {
  if (!c) return sample
  const ctx = { ...sample }
  ctx['合同编号'] = c.code || ctx['合同编号']
  ctx['合同类型'] = c.type || ctx['合同类型']
  ctx['合同开始日期'] = c.start || ctx['合同开始日期']
  ctx['合同结束日期'] = c.end || ctx['合同结束日期']
  ctx['签约主体'] = c.entity || ctx['签约主体']
  ctx['公司名称'] = c.entity || ctx['公司名称']
  ctx['续签次数'] = String(c.renewCount || 0)
  ctx['员工姓名'] = c.empName || ctx['员工姓名']
  ctx['员工工号'] = c.empNo || ctx['员工工号']
  ctx['身份证号'] = c.idCard || ctx['身份证号']
  ctx['性别'] = c.gender || ctx['性别']
  ctx['部门'] = c.dept || ctx['部门']
  ctx['岗位'] = c.position || ctx['岗位']
  ctx['试用期开始日期'] = c.trialStart || c.start || ctx['试用期开始日期']
  ctx['试用期结束日期'] = c.trialEnd || ctx['试用期结束日期']
  if (c.salary) {
    ctx['基本薪资'] = Number(c.salary).toLocaleString('zh-CN')
    ctx['试用期薪资'] = Number(Math.round(Number(c.salary) * 0.8)).toLocaleString('zh-CN')
  }
  ctx['签署日期'] = todayStr()
  return ctx
}

function pad(n, w = 2) {
  return String(n).padStart(w, '0')
}
function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function nowStamp() {
  const d = new Date()
  return `${todayStr()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function addMonths(dateStr, months) {
  const d = new Date(`${dateStr}T00:00:00`)
  const day = d.getDate()
  d.setMonth(d.getMonth() + months)
  if (d.getDate() < day) d.setDate(0)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function daysLeft(end) {
  const t = new Date(`${todayStr()}T00:00:00`).getTime()
  const e = new Date(`${end}T00:00:00`).getTime()
  return Math.round((e - t) / 86400000)
}

export function effectOf(c) {
  if (!c) return ''
  if (c.stage !== '已归档') return '未签'
  if (c.terminated) return '已终止'
  if (c.supersededBy) return '已续签'
  const d = daysLeft(c.end)
  if (d < 0) return '已到期'
  if (d <= 30) return '即将到期'
  return '生效中'
}

export function stageText(c) {
  if (!c) return ''
  if (c.bizType === 'biz') {
    if (c.stage === '待员工签署') return '待客户签署'
    if (c.stage === '待企业盖章') return '待我方盖章'
    if (c.stage === '待上传签署文件') return '待上传签署件'
  }
  return c.stage
}

export function stageTone(stage) {
  if (stage === '已归档') return 'success'
  if (stage === '审核驳回' || stage === '已到期') return 'error'
  if (stage === '待发起') return 'primary'
  if (stage === '待法务审核' || stage === '待员工签署' || stage === '待企业盖章' || stage === '待上传签署文件') return 'warning'
  return ''
}

export function effectTone(effect) {
  return { 生效中: 'success', 即将到期: 'warning', 已到期: 'error', 已终止: 'error', 已续签: 'default', 未签: 'default' }[effect] || ''
}

export function templateScopeOf(t) {
  return TPL_SCOPES.find((s) => s.key === t.scope)?.label || '通用'
}

export function templateBody(name, type) {
  return [
    '甲方（用人单位）：${公司名称}',
    '统一社会信用代码：91110000000000000X',
    '法定代表人或委托代理人：${法定代表人}',
    '注册地址：${公司注册地址}',
    '联系电话：010-8888 8888',
    '',
    '乙方（员工）：${员工姓名}　　性别：${性别}',
    '身份证号：${身份证号}',
    '联系电话：${联系电话}',
    '户籍地址：${户籍地址}',
    '现居住地址：${现居住地址}',
    '紧急联系人：${紧急联系人}　　联系电话：${紧急联系人电话}',
    '',
    `根据《中华人民共和国劳动法》《中华人民共和国劳动合同法》及有关法律法规，甲乙双方本着平等自愿、协商一致的原则，就${type}相关事项达成如下约定：`,
    '',
    '第一条　合同期限',
    '本合同编号为 ${合同编号}，自 ${合同开始日期} 起至 ${合同结束日期} 止。其中试用期自 ${试用期开始日期} 起至 ${试用期结束日期} 止。',
    '第二条　工作内容与工作地点',
    '乙方同意根据甲方工作需要，在 ${部门} 担任 ${岗位}，工作地点为 ${工作地点}。乙方应按甲方要求履行岗位职责，完成规定的工作任务。',
    '第三条　劳动报酬',
    '乙方试用期月工资为 ${试用期薪资} 元，试用期满后月工资为 ${基本薪资} 元。甲方于每月 ${发薪日} 日前以货币形式足额支付上月工资。',
    '第四条　社会保险与福利',
    '甲乙双方按国家和地方规定参加社会保险，甲方以 ${社保缴纳基数} 元为基数办理社会保险手续，个人应缴部分由甲方代扣代缴。',
    '第五条　劳动保护与劳动条件',
    '甲方为乙方提供符合国家规定的劳动安全卫生条件和必要的劳动保护用品，依法保障乙方的休息休假权利。',
    '第六条　保密与知识产权',
    '乙方对甲方的商业秘密、技术秘密及其他保密信息负有保密义务，未经甲方书面同意不得向任何第三方披露。',
    '第七条　合同的变更、解除与终止',
    '本合同的变更、解除与终止，依照法律法规及甲方依法制定的规章制度执行。',
    '第八条　其他约定',
    '本合同一式 ${合同份数} 份，甲乙双方各执一份，具有同等法律效力。未尽事宜由双方协商解决。',
    '',
    '甲方（盖章）：${公司名称}　　　　　　乙方（签字）：${员工姓名}',
    '甲方联系人：${甲方联系人}　　　　　　　乙方联系电话：${联系电话}',
    '签订日期：${签署日期}　　　　　　　　　签订日期：${签署日期}'
  ].join('\n')
}

function seedTemplates() {
  const rows = [
    ['标准劳动合同模板（3 年固定期限）', '劳动合同', 'labor', '适用于正式员工的 3 年固定期限劳动合同，含试用期、薪酬与保密条款', '审核通过', '启用', '王芳', '在线编辑', true, 'v2.1', ''],
    ['无固定期限劳动合同模板', '劳动合同', 'labor', '适用于已连续订立两次固定期限合同、需转无固定期限的员工', '审核通过', '启用', '王芳', '在线编辑', true, 'v1.3', ''],
    ['劳动合同续签协议模板', '劳动合同', 'labor', '到期续签专用，仅变更合同期限与其他必要条款', '审核通过', '启用', '王芳', '在线编辑', true, 'v1.0', ''],
    ['实习生实习协议模板', '实习协议', 'labor', '适用于在校实习生，含实习期限、实习补贴与三方责任约定', '审核通过', '启用', '陈静', '在线编辑', false, 'v1.0', ''],
    ['劳动合同变更协议模板', '变更协议', 'labor', '用于调岗、调薪、工作地点变更等场景的合同变更', '审核通过', '启用', '王芳', '在线编辑', true, 'v1.2', ''],
    ['劳务协议模板（非全日制）', '劳务协议', 'labor', '适用于非全日制与劳务外包人员，按小时或按单结算', '审核通过', '停用', '陈静', '本地上传', false, 'v1.1', ''],
    ['保密协议模板', '保密协议', 'common', '入职时一并签署的保密义务约定，也可独立签署', '待法务审核', '停用', '刘洋', '在线编辑', false, 'v0.9', ''],
    ['竞业限制协议模板', '竞业限制协议', 'common', '适用于核心技术岗位，约定离职后 12 个月竞业限制与补偿', '待法务审核', '停用', '刘洋', '本地上传', true, 'v0.5', ''],
    ['商务服务合同模板', '服务合同', 'biz', '适用于人事代理、外包服务等商务合作，含服务内容与结算条款', '审核通过', '启用', '王芳', '在线编辑', true, 'v1.4', ''],
    ['劳务派遣服务合同模板', '商务合同', 'biz', '适用于劳务派遣业务，含人员规模、服务费与用工责任约定', '审核通过', '启用', '陈静', '在线编辑', true, 'v2.0', ''],
    ['招聘服务合同模板', '商务合同', 'biz', '适用于招聘服务与 RPO 项目，按岗位或项目包干结算', '审核通过', '启用', '刘洋', '在线编辑', true, 'v1.1', ''],
    ['返聘人员劳务协议模板', '劳务协议', 'labor', '适用于退休返聘人员，明确不建立劳动关系', '审核驳回', '停用', '陈静', '本地上传', false, 'v0.3', '第三条「工伤责任」表述与法务最新口径不一致，请按指导意见修订后重新提交']
  ]
  return rows.map((r, i) => {
    const body = templateBody(r[0], r[1])
    return {
      id: i + 1,
      name: r[0],
      type: r[1],
      scope: r[2],
      summary: r[3],
      auditStatus: r[4],
      enableStatus: r[5],
      creator: r[6],
      source: r[7],
      needSeal: r[8],
      sealOrder: r[8] ? '先员工签后公司盖章' : '仅员工签署',
      entity: CONTRACT_ENTITIES[0],
      version: r[9],
      rejectReason: r[10],
      remark: '',
      fileName: r[7] === '本地上传' ? `${r[0]}.docx` : '',
      varsUsed: bodyVars(body),
      createdAt: `2026-${pad(1 + (i % 6))}-${pad(2 + ((i * 3) % 26))} 10:00`,
      createTime: `2026-${pad(1 + (i % 6))}-${pad(2 + ((i * 3) % 26))} 10:00`,
      auditor: r[4] === '待法务审核' || r[4] === '审核驳回' ? '' : '孙倩（法务）',
      auditedAt: r[4] === '审核通过' ? `2026-${pad(1 + (i % 6))}-${pad(3 + ((i * 3) % 26))} 15:20` : '',
      body
    }
  })
}

function seedLabor() {
  const emps = buildEmployees()
  const overrides = {
    王芳: { start: '2023-12-26', end: '2026-12-25', renew: 1 },
    曹俊: { start: '2023-12-31', end: '2026-12-30', renew: 1 },
    范志远: { start: '2023-11-06', end: '2026-11-05', renew: 0 },
    吴磊: { start: '2024-12-01', end: '2026-11-30', renew: 0 },
    林涛: { start: '2024-11-09', end: '2027-11-08', renew: 1 }
  }
  const stagePlan = {
    高鹏: { stage: '待发起', way: '', useTpl: true },
    周杰: { stage: '待发起', way: '', useTpl: true },
    罗晓敏: { stage: '待法务审核', way: '纸质签', useTpl: false, file: '劳动合同（罗晓敏）_线下.pdf' },
    何静: { stage: '审核驳回', way: '纸质签', useTpl: false, file: '劳动合同（何静）_线下.pdf', reject: '合同缺少岗位说明书与薪资确认页，请补充材料后重新提交' },
    邓超: { stage: '待员工签署', way: '电子签', useTpl: true, platform: 'e签宝', task: 'ESIGN-20261006-0036', signState: '已通知' },
    陈涛: { stage: '待企业盖章', way: '电子签', useTpl: true, platform: '法大大', task: 'ESIGN-20260818-0039', signState: '已回调' },
    卢婷: { stage: '待上传签署文件', way: '纸质签', useTpl: true, scan: '纸质合同扫描件_卢婷.pdf' }
  }
  const list = emps.map((e, i) => {
    const id = i + 1
    const ov = overrides[e.name]
    const start = ov?.start || e.contractStart
    const end = ov?.end || e.contractEnd
    const renewCount = ov?.renew || 0
    let type = '固定期限劳动合同'
    let tplName = '标准劳动合同模板（3 年固定期限）'
    if (e.type === '实习生') {
      type = '实习协议'
      tplName = '实习生实习协议模板'
    } else if (['兼职', '临时工', '返聘'].includes(e.type)) {
      type = '劳务协议'
      tplName = '劳务协议模板（非全日制）'
    }
    const plan = stagePlan[e.name] || {}
    const stage = plan.stage || '已归档'
    const c = {
      id,
      code: `HT-${start.slice(0, 4)}-${pad(1000 + id, 4)}`,
      bizType: 'labor',
      kind: '入职新签',
      name: `${type}（${e.name}）`,
      type,
      empName: e.name,
      empNo: e.no,
      idCard: e.idCard,
      gender: e.gender,
      dept: e.dept,
      position: e.position,
      entity: e.dept === '财务部' ? CONTRACT_ENTITIES[1] : CONTRACT_ENTITIES[0],
      start,
      end,
      renewCount,
      stage,
      way: plan.stage ? plan.way : '电子签',
      useTpl: plan.stage ? plan.useTpl : true,
      tplName: plan.stage ? (plan.useTpl === false ? '' : tplName) : tplName,
      file: plan.file || '',
      scan: plan.scan || '',
      rejectReason: plan.reject || '',
      signPlatform: plan.platform || (stage === '已归档' ? 'e签宝' : ''),
      signTaskId: plan.task || (stage === '已归档' ? `ESIGN-${start.replace(/-/g, '')}-${pad(1000 + id, 4)}` : ''),
      signState: plan.signState || (stage === '已归档' ? '已回调' : ''),
      signSentAt: plan.platform ? '2026-12-05 09:35' : '',
      archiveAt: stage === '已归档' ? `${start} 16:40` : '',
      archiveType: stage === '已归档' ? '线上归档' : '',
      terminated:
        e.status === '离职'
          ? { date: '2026-09-30', type: '个人原因解除', reason: '个人原因主动离职' }
          : null,
      supersededBy: null,
      changes: [],
      logs: [],
      createTime: plan.stage ? '2026-12-05 09:10' : `${start} 09:10`
    }
    c.logs.push({ time: `${start} 09:10`, action: '入职单进入待签约，同步生成签署任务', operator: '王芳', note: '来源：员工管理 - 待入职' })
    if (stage === '已归档') {
      c.logs.push({ time: `${start} 10:20`, action: '员工完成电子签署', operator: e.name, note: '' })
      c.logs.push({ time: `${start} 15:30`, action: '企业盖章完成', operator: '王芳', note: '' })
      c.logs.push({ time: `${start} 16:40`, action: '合同归档', operator: '王芳', note: '' })
    } else if (plan.reject) {
      c.logs.push({ time: '2026-12-05 10:20', action: '法务审核驳回', operator: '孙倩（法务）', note: plan.reject })
    } else if (plan.task) {
      c.logs.push({ time: '2026-12-05 09:35', action: `发起签署（${plan.way}）`, operator: '王芳', note: plan.platform ? `已调用 ${plan.platform} 创建签署任务（${plan.task}）` : '' })
    }
    return c
  })
  // 续签：范志远到期后续签，新合同待发起
  const fan = list.find((c) => c.empName === '范志远')
  if (fan) {
    const newId = list.length + 1
    list.push({
      id: newId,
      code: `HT-2026-${pad(2000 + newId, 4)}`,
      bizType: 'labor',
      kind: '续签',
      name: `固定期限劳动合同（范志远）`,
      type: '固定期限劳动合同',
      empName: fan.empName,
      empNo: fan.empNo,
      idCard: fan.idCard,
      gender: fan.gender,
      dept: fan.dept,
      position: fan.position,
      entity: fan.entity,
      start: '2026-11-06',
      end: '2029-11-05',
      renewCount: 1,
      stage: '待发起',
      way: '',
      useTpl: true,
      tplName: '劳动合同续签协议模板',
      file: '',
      scan: '',
      rejectReason: '',
      signPlatform: '',
      signTaskId: '',
      signState: '',
      signSentAt: '',
      archiveAt: '',
      archiveType: '',
      terminated: null,
      supersededBy: null,
      renewFrom: fan.id,
      changes: [],
      logs: [{ time: '2026-11-06 09:30', action: '发起续签', operator: '王芳', note: `原合同 ${fan.code} 于 ${fan.end} 到期` }],
      createTime: '2026-11-06 09:30'
    })
    fan.supersededBy = newId
  }
  // 变更：苏晴兼职转全日制，变更协议待员工签署
  const su = list.find((c) => c.empName === '苏晴')
  if (su) {
    const newId = list.length + 1
    list.push({
      id: newId,
      code: `HT-2026-${pad(2000 + newId, 4)}`,
      bizType: 'labor',
      kind: '变更',
      name: `劳动合同变更协议（苏晴）`,
      type: '变更协议',
      empName: su.empName,
      empNo: su.empNo,
      idCard: su.idCard,
      gender: su.gender,
      dept: su.dept,
      position: su.position,
      entity: su.entity,
      start: '2027-01-01',
      end: su.end,
      renewCount: su.renewCount,
      stage: '待员工签署',
      way: '电子签',
      useTpl: true,
      tplName: '劳动合同变更协议模板',
      file: '',
      scan: '',
      rejectReason: '',
      signPlatform: '法大大',
      signTaskId: 'ESIGN-20261211-0041',
      signState: '已通知',
      signSentAt: '2026-12-11 10:12',
      archiveAt: '',
      archiveType: '',
      terminated: null,
      supersededBy: null,
      changeFrom: su.id,
      changeNote: '兼职转全日制：基本薪资由 9,000 元调整为 12,000 元，用工形式由非全日制调整为全日制',
      changes: [],
      logs: [
        { time: '2026-12-11 10:05', action: '发起合同变更', operator: '王芳', note: '兼职转全日制：基本薪资由 9,000 元调整为 12,000 元' },
        { time: '2026-12-11 10:12', action: '发起签署（电子签）', operator: '王芳', note: '已调用法大大创建签署任务' }
      ],
      createTime: '2026-12-11 10:05'
    })
    su.inFlightChange = newId
  }
  return list
}

function seedBiz() {
  const rows = [
    ['华宇电子股份有限公司', '劳务派遣', 1680000, '李静', '2026-01-01', '2026-12-31', '已归档', '电子签', '劳务派遣服务合同模板', '华宇电子劳务派遣服务合同'],
    ['星辰文化传媒有限公司', '外包服务', 960000, '王强', '2026-03-01', '2027-02-28', '已归档', '电子签', '商务服务合同模板', '星辰文化内容审核外包服务合同'],
    ['优联供应链服务有限公司', '劳务派遣', 720000, '赵敏', '2026-01-15', '2027-01-14', '已归档', '电子签', '劳务派遣服务合同模板', '优联供应链劳务派遣服务合同'],
    ['明德医疗器械有限公司', '外包服务', 1200000, '李静', '2025-10-01', '2026-09-30', '已归档', '纸质签', '商务服务合同模板', '明德医疗薪酬外包服务合同'],
    ['智谷软件技术有限公司', '招聘服务', 480000, '王强', '2026-06-01', '2027-05-31', '待企业盖章', '电子签', '招聘服务合同模板', '智谷软件校园招聘 RPO 服务合同'],
    ['海纳国际贸易有限公司', '劳务派遣', 890000, '赵敏', '2026-02-01', '2027-01-31', '待法务审核', '纸质签', '劳务派遣服务合同模板', '海纳国际劳务派遣服务合同'],
    ['云图数据科技有限公司', '人事代理', 360000, '李静', '2026-04-01', '2027-03-31', '已归档', '电子签', '商务服务合同模板', '云图数据人事代理服务合同'],
    ['启明新能源科技有限公司', '外包服务', 1500000, '赵敏', '2026-05-01', '2027-04-30', '待发起', '', '商务服务合同模板', '启明新能源产线外包服务合同'],
    ['恒通物流有限公司', '招聘服务', 300000, '王强', '2026-08-01', '2027-07-31', '审核驳回', '纸质签', '招聘服务合同模板', '恒通物流招聘服务合同'],
    ['宏远制造有限公司', '劳务派遣', 640000, '赵敏', '2026-09-01', '2027-08-31', '待员工签署', '电子签', '劳务派遣服务合同模板', '宏远制造劳务派遣服务合同']
  ]
  return rows.map((r, i) => {
    const [customer, business, amount, owner, start, end, stage, way, tplName, name] = r
    const plan = SERVICE_PLANS[i]
    const id = 1001 + i
    return {
      id,
      code: plan?.contractNo || `HT-2026-${pad(2000 + i, 4)}`,
      bizType: 'biz',
      kind: '新签',
      name,
      type: '商务合同',
      customer,
      business,
      amount,
      settle: business === '招聘服务' ? '按项目节点结算' : '按月结算',
      owner,
      customerSigner: `${customer.slice(0, 2)}项目负责人`,
      customerPhone: '138****' + pad(3200 + i),
      customerEmail: `contact${i + 1}@example.com`,
      entity: CONTRACT_ENTITIES[0],
      start,
      end,
      stage,
      way,
      useTpl: true,
      tplName,
      file: '',
      scan: stage === '已归档' ? `${name}_签署件.pdf` : '',
      rejectReason: stage === '审核驳回' ? '服务费率与结算周期表述不清晰，请补充报价明细后重新提交' : '',
      signPlatform: way === '电子签' && stage !== '待发起' ? 'e签宝' : '',
      signTaskId: way === '电子签' && stage !== '待发起' && stage !== '待法务审核' && stage !== '审核驳回' ? `ESIGN-2026${pad(i + 1, 4)}-B${pad(i, 3)}` : '',
      signState: stage === '待企业盖章' || stage === '待上传签署文件' || stage === '已归档' ? '已回调' : stage === '待员工签署' ? '已通知' : '',
      archiveAt: stage === '已归档' ? `${start} 17:20` : '',
      archiveType: stage === '已归档' ? (way === '纸质签' ? '纸质扫描归档' : '线上归档') : '',
      terminated:
        customer.startsWith('明德')
          ? { date: '2026-09-28', type: '提前终止', reason: '客户业务调整，双方协商提前终止' }
          : null,
      supersededBy: null,
      changes: [],
      logs: [
        { time: `${start} 09:00`, action: '商务合同进入签署流程', operator: owner, note: '' },
        ...(stage === '已归档'
          ? [
              { time: `${start} 11:20`, action: '客户完成签署', operator: `${customer.slice(0, 2)}项目负责人`, note: '' },
              { time: `${start} 17:20`, action: '合同归档', operator: owner, note: '' }
            ]
          : [])
      ],
      createTime: stage === '已归档' ? `${start} 09:00` : `2026-12-${pad(4 + (i % 10))} 09:00`
    }
  })
}

export const useContractStore = defineStore('contracts', {
  state: () => ({
    labor: seedLabor(),
    biz: seedBiz(),
    templates: seedTemplates(),
    seqLabor: 100,
    seqBiz: 100,
    seqTpl: 12
  }),
  getters: {
    allContracts(state) {
      return [...state.labor, ...state.biz]
    },
    templateUsed: (state) => (name) =>
      [...state.labor, ...state.biz].filter((c) => c.tplName === name).length
  },
  actions: {
    find(id) {
      return this.allContracts.find((c) => c.id === Number(id))
    },
    pushLog(c, action, note = '', operator = '我') {
      c.logs = c.logs || []
      c.logs.push({ time: nowStamp(), action, note, operator })
    },
    startSign(id, payload = {}) {
      const c = this.find(id)
      if (!c) return
      const {
        way, useTpl, tplName, tplId = '', type, entity, start, end,
        trialStart, trialEnd, salary, remark = '', signPlatform = 'e签宝',
        signExpire = '7 天', sealOrder = SEAL_ORDERS[0], fileName = '',
        business, amount, settle, owner, customerSigner, customerPhone, customerEmail
      } = payload
      c.way = way
      c.useTpl = !!useTpl
      c.tplName = useTpl ? tplName : ''
      c.tplId = useTpl ? tplId : ''
      c.rejectReason = ''
      if (type) c.type = type
      if (entity) c.entity = entity
      if (start) c.start = start
      if (end) c.end = end
      if (remark) c.remark = remark
      if (sealOrder) c.sealOrder = sealOrder
      if (trialStart) c.trialStart = trialStart
      if (trialEnd) c.trialEnd = trialEnd
      if (salary !== undefined && salary !== '') c.salary = salary
      if (c.bizType === 'biz') {
        if (business) c.business = business
        if (amount !== undefined && amount !== '') c.amount = Number(amount)
        if (settle) c.settle = settle
        if (owner) c.owner = owner
        if (customerSigner !== undefined) c.customerSigner = customerSigner
        if (customerPhone !== undefined) c.customerPhone = customerPhone
        if (customerEmail !== undefined) c.customerEmail = customerEmail
      }
      c.fileName = useTpl ? '' : (fileName || c.fileName || '')
      c.file = c.fileName
      if (way === '电子签' && useTpl) {
        c.stage = '待员工签署'
        c.signPlatform = signPlatform || 'e签宝'
        c.signExpire = Number(String(signExpire).replace(/\D/g, '')) || 7
        c.signTaskId = `ESIGN-${todayStr().replace(/-/g, '')}-${pad(this.seqLabor + this.seqBiz, 4)}`
        c.signState = '已发起'
        c.signSentAt = nowStamp()
        this.pushLog(
          c,
          `发起签署（${way} · 使用模板）`,
          `模板：${tplName}；已调用 ${c.signPlatform} 创建签署任务（${c.signTaskId}），有效期 ${c.signExpire} 天`
        )
      } else {
        c.stage = '待法务审核'
        c.signPlatform = ''
        c.signTaskId = ''
        c.signState = way === '电子签' ? '' : '纸质签'
        this.pushLog(
          c,
          `发起签署（${way || '纸质签'} · 上传线下合同）`,
          `文件：${c.fileName || '—'}，未使用模板 → 需法务审核`
        )
      }
      return c
    },
    auditContract(id, pass, reason = '') {
      const c = this.find(id)
      if (!c) return
      if (pass) {
        c.stage = '待员工签署'
        c.rejectReason = ''
        this.pushLog(c, '法务审核通过', '可进入对手方签署')
      } else {
        c.stage = '审核驳回'
        c.rejectReason = reason
        this.pushLog(c, '法务审核驳回', reason)
      }
    },
    createSignTask(id) {
      const c = this.find(id)
      if (!c) return
      c.signPlatform = 'e签宝'
      c.signTaskId = `ESIGN-2026${pad(Date.now() % 1000000, 6)}`
      c.signState = '已通知'
      c.signSentAt = nowStamp()
      this.pushLog(c, '发起电子签署', `签署任务 ${c.signTaskId}`)
    },
    partySigned(id) {
      const c = this.find(id)
      if (!c) return
      c.stage = '待企业盖章'
      c.signState = '已回调'
      this.pushLog(c, c.bizType === 'biz' ? '客户完成签署' : '员工完成签署')
    },
    seal(id) {
      const c = this.find(id)
      if (!c) return
      c.stage = '待上传签署文件'
      c.sealDate = todayStr()
      this.pushLog(c, c.bizType === 'biz' ? '我方盖章完成' : '企业盖章完成')
    },
    archive(id, scan = '') {
      const c = this.find(id)
      if (!c) return
      c.stage = '已归档'
      c.archiveAt = nowStamp()
      c.archiveType = scan ? '纸质扫描归档' : '线上归档'
      if (scan) c.scan = scan
      this.pushLog(c, '合同归档', scan ? `签署件：${scan}` : '电子签署件已归档')
    },
    renewContract(id) {
      const c = this.find(id)
      if (!c) return null
      this.seqLabor += 1
      const isBiz = c.bizType === 'biz'
      const newId = isBiz ? 2000 + this.seqBiz++ : this.seqLabor
      const base = {
        ...c,
        id: newId,
        code: isBiz ? `HT-2026-${pad(3000 + this.seqBiz, 4)}` : `HT-2026-${pad(3000 + this.seqLabor, 4)}`,
        kind: '续签',
        stage: '待发起',
        way: '',
        signPlatform: '',
        signTaskId: '',
        signState: '',
        signSentAt: '',
        archiveAt: '',
        archiveType: '',
        terminated: null,
        supersededBy: null,
        renewFrom: c.id,
        changes: [],
        rejectReason: '',
        start: c.end,
        end: isBiz ? addMonths(c.end, 12) : addMonths(c.end, 36),
        createTime: nowStamp(),
        logs: [{ time: nowStamp(), action: '发起续签', operator: '我', note: `原合同 ${c.code} 于 ${c.end} 到期` }]
      }
      base.renewCount = (c.renewCount || 0) + 1
      if (isBiz) this.biz.push(base)
      else this.labor.push(base)
      c.supersededBy = newId
      return base
    },
    changeContract(id, note) {
      const c = this.find(id)
      if (!c) return null
      this.seqLabor += 1
      const newId = this.seqLabor
      const nc = {
        ...c,
        id: newId,
        code: `HT-2026-${pad(3000 + this.seqLabor, 4)}`,
        kind: '变更',
        type: '变更协议',
        name: `劳动合同变更协议（${c.empName}）`,
        stage: '待发起',
        way: '',
        signPlatform: '',
        signTaskId: '',
        signState: '',
        signSentAt: '',
        archiveAt: '',
        archiveType: '',
        terminated: null,
        supersededBy: null,
        tplName: '劳动合同变更协议模板',
        useTpl: true,
        changeFrom: c.id,
        changeNote: note,
        changes: [],
        rejectReason: '',
        createTime: nowStamp(),
        logs: [{ time: nowStamp(), action: '发起合同变更', operator: '我', note }]
      }
      this.labor.push(nc)
      c.inFlightChange = newId
      return nc
    },
    terminateContract(id, reason) {
      const c = this.find(id)
      if (!c) return
      c.terminated = { date: todayStr(), type: '提前终止', reason }
      this.pushLog(c, '终止合同', reason)
    },
    updateContract(id, patch) {
      const c = this.find(id)
      if (c) Object.assign(c, patch)
    },
    addTemplate(payload) {
      this.seqTpl += 1
      const body = payload.body || templateBody(payload.name, payload.type)
      const t = {
        id: this.seqTpl,
        name: '',
        type: '',
        scope: 'labor',
        summary: '',
        auditStatus: '待法务审核',
        enableStatus: '停用',
        creator: '王芳',
        source: '在线编辑',
        needSeal: true,
        sealOrder: '先员工签后公司盖章',
        entity: CONTRACT_ENTITIES[0],
        version: 'v1.0',
        rejectReason: '',
        remark: '',
        fileName: '',
        auditor: '',
        auditedAt: '',
        createdAt: nowStamp(),
        createTime: nowStamp(),
        ...payload,
        body,
        varsUsed: bodyVars(body)
      }
      this.templates.unshift(t)
      return t
    },
    updateTemplate(id, patch) {
      const t = this.templates.find((x) => x.id === id)
      if (!t) return
      const body = patch.body !== undefined ? patch.body : t.body
      const curVer = parseFloat(String(t.version || 'v1.0').replace(/[^\d.]/g, '')) || 1
      Object.assign(t, patch, {
        body,
        varsUsed: bodyVars(body),
        version: `v${(curVer + 0.1).toFixed(1)}`,
        auditStatus: '待法务审核',
        enableStatus: '停用',
        rejectReason: '',
        auditor: '',
        auditedAt: ''
      })
    },
    auditTemplate(id, pass, reason = '') {
      const t = this.templates.find((x) => x.id === id)
      if (!t) return
      t.auditStatus = pass ? '审核通过' : '审核驳回'
      t.rejectReason = pass ? '' : reason
      t.auditor = '孙倩（法务）'
      t.auditedAt = nowStamp()
      if (!pass) t.enableStatus = '停用'
    },
    toggleTemplate(id) {
      const t = this.templates.find((x) => x.id === id)
      if (t && t.auditStatus === '审核通过') {
        t.enableStatus = t.enableStatus === '启用' ? '停用' : '启用'
      }
    },
    removeTemplate(id) {
      this.templates = this.templates.filter((t) => t.id !== id)
    }
  }
})
