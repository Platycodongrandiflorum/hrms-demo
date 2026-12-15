/* 审批管理 · 配置元数据、流程/明细默认值、批量单据构造 */

export function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

/* 可被「明细表」绑定的业务对象：字段清单由业务侧注册 */
export const BIZ_OBJECTS = {
  emp_change_batch: {
    name: '批量人员异动明细', key: 'empNo', max: 5000,
    fields: [
      { id: 'empNo', label: '工号', ctrl: '单行文本' },
      { id: 'name', label: '姓名', ctrl: '人员选择' },
      { id: 'dept', label: '部门', ctrl: '部门选择' },
      { id: 'planName', label: '服务方案', ctrl: '单行文本' },
      { id: 'before', label: '变更前', ctrl: '单行文本' },
      { id: 'after', label: '变更后', ctrl: '单行文本' },
      { id: 'effectDate', label: '生效日期', ctrl: '日期时间' },
      { id: 'check', label: '校验结果', ctrl: '标签' },
      { id: 'costCenter', label: '成本中心', ctrl: '单行文本' }
    ]
  },
  salary_adjust_batch: {
    name: '批量调薪明细', key: 'empNo', max: 5000,
    fields: [
      { id: 'empNo', label: '工号', ctrl: '单行文本' },
      { id: 'name', label: '姓名', ctrl: '人员选择' },
      { id: 'dept', label: '部门', ctrl: '部门选择' },
      { id: 'salaryBefore', label: '调薪前', ctrl: '金额' },
      { id: 'salaryAfter', label: '调薪后', ctrl: '金额' },
      { id: 'ratio', label: '幅度', ctrl: '数字' },
      { id: 'effectDate', label: '生效日期', ctrl: '日期时间' }
    ]
  },
  expense_item: {
    name: '报销费用明细', key: 'rowNo', max: 200,
    fields: [
      { id: 'itemName', label: '费用项目', ctrl: '单行文本' },
      { id: 'amount', label: '金额', ctrl: '金额' },
      { id: 'happenDate', label: '发生日期', ctrl: '日期时间' },
      { id: 'remark', label: '备注', ctrl: '多行文本' }
    ]
  }
}

export const FLOW_FIELDS = [
  { id: 'type', label: '异动类型' },
  { id: 'entity', label: '用工主体' },
  { id: 'plan', label: '服务方案' },
  { id: 'count', label: '明细数' },
  { id: 'ratio', label: '调薪幅度' }
]
export const FLOW_OPS = [['in', '属于'], ['eq', '等于'], ['gte', '大于等于'], ['lte', '小于等于'], ['neq', '不等于']]
export const ROLE_POOL = ['人事主管', '人事经理', '运营总监', '财务经理', '客户成功经理', '本单客户经理', '客户 HR（外部）']
export const MEMBER_POOL = ['周敏', '李慧', '王强', '陈静', '赵敏', '林梅（星辰文化·外部）']

export const CTRL_TYPES = ['单行文本', '多行文本', '数字', '日期时间', '下拉选择', '单选框', '复选框',
  '人员选择', '部门选择', '附件上传', '金额', '明细表']
export const CTRL_ICONS = {
  单行文本: '─', 多行文本: '≡', 数字: '#', 日期时间: '▤', 下拉选择: '▼', 单选框: '◉',
  复选框: '☑', 人员选择: '◍', 部门选择: '▢', 附件上传: '⌸', 金额: '¥', 明细表: '▦'
}
export const SENS_OPTIONS = [['low', '低 · 全部可见'], ['mid', '中 · 审批人只读'], ['high', '高 · 默认隐藏']]
export const SENS_TAG = { mid: '中敏感', high: '高敏感' }
export const CTRL_SAMPLE = {
  单行文本: '示例文本', 多行文本: '说明文字', 数字: '3', 日期时间: '2026-11-15',
  下拉选择: '选项一', 单选框: '选项一', 复选框: '选项一、选项二', 人员选择: '杨帆',
  部门选择: '内容审核部', 附件上传: '附件.pdf', 金额: '¥ 8,500.00'
}

export const DETAIL_SOURCES = [
  ['form', '申请人逐行填写'],
  ['emp_change_batch', '批量人员异动明细（员工管理带出）'],
  ['salary_adjust_batch', '批量调薪明细（薪酬模块带出）'],
  ['expense_item', '报销费用明细'],
  ['custom', '自定义导入（Excel）']
]

export const DTL_PRESET = {
  'TPL-009': {
    source: 'emp_change_batch', split: 'plan', gran: 'detail', limit: 2000,
    block: ['用工主体为客户但未选服务方案', '生效日期早于入职日期', '合同到期日早于生效日'],
    warn: ['参保城市跨统筹区变更', '调薪幅度超 20%', '异动后部门无编制'],
    writeback: [
      ['花名册', '用工主体、所在项目、部门、岗位、薪酬标准', '审批通过即时'],
      ['异动流水', '异动单号、异动类型、变更前后值、审批人', '审批通过即时'],
      ['社保公积金', '参保城市、缴费基数、增员 / 减员', '次月账单生成前'],
      ['客户记录', '进场 / 退场日期、服务方案归属', '审批通过即时'],
      ['合同管理', '合同在岗人数、结算口径', '审批通过即时']
    ]
  }
}

export function defaultDetailCfg() {
  return {
    source: 'form', split: 'none', gran: 'detail', limit: 200,
    block: ['必填字段为空', '明细金额为 0 或负数'],
    warn: ['单条金额超过 5000 元', '明细合计与单据金额不一致'],
    writeback: [['业务单据', '明细归档、合计金额回填', '审批通过即时']]
  }
}

export function detailCfgFor(t) {
  if (t && t.detailCfg) return clone(t.detailCfg)
  if (t && DTL_PRESET[t.id]) return clone(DTL_PRESET[t.id])
  return defaultDetailCfg()
}

export function presetOf(id) {
  return DTL_PRESET[id] ? clone(DTL_PRESET[id]) : null
}

export const REG_WRITEBACK = [
  ['花名册', '用工主体、所在项目、部门、岗位', '审批通过即时'],
  ['异动流水', '状态、审批人、生效日期、变更前后值', '审批通过即时'],
  ['社保公积金', '参保城市变更 → 生成增减员任务', '次月账单生成前'],
  ['客户记录', '进场 / 退场日期、服务方案归属', '审批通过即时'],
  ['合同管理', '合同在岗人数、结算口径', '审批通过即时']
]

/* ---------------- 流程默认配置 ---------------- */
function defaultFlow(nodes) {
  return {
    nodes: nodes || [
      { kind: 'approval', name: '直属上级', assigner: 'manager', assignerValue: '', multi: 'any', conds: [] },
      { kind: 'approval', name: '人事主管', assigner: 'role', assignerValue: '人事主管', multi: 'any', conds: [] },
      { kind: 'approval', name: '人事经理', assigner: 'member', assignerValue: '周敏', multi: 'all', conds: [] },
      { kind: 'cc', name: '抄送', assigner: 'role', assignerValue: '财务部、客户成功部', multi: 'any', when: 'end', conds: [] }
    ],
    global: { noSelf: true, autoPass: false, ratio: 5, back: 'all', granular: 'item', remind: 24, escalate: 48 }
  }
}

export function defaultFlowBatch() {
  return defaultFlow([
    { kind: 'approval', name: '客户经理', assigner: 'role', assignerValue: '本单客户经理', multi: 'any', conds: [] },
    { kind: 'approval', name: '客户 HR', assigner: 'role', assignerValue: '客户 HR（外部）', multi: 'any', conds: [{ field: 'entity', op: 'eq', value: '客户' }] },
    { kind: 'approval', name: '人事主管', assigner: 'role', assignerValue: '人事主管', multi: 'any', conds: [] },
    { kind: 'approval', name: '人事经理', assigner: 'member', assignerValue: '周敏', multi: 'all', conds: [{ field: 'type', op: 'in', value: '主体变更, 调薪' }] },
    { kind: 'approval', name: '运营总监', assigner: 'role', assignerValue: '运营总监', multi: 'all', conds: [{ field: 'count', op: 'gte', value: '200' }] },
    { kind: 'cc', name: '抄送', assigner: 'role', assignerValue: '财务部、客户成功部、本单客户经理', multi: 'any', when: 'end', conds: [] }
  ])
}

export function defaultFlowSingle() {
  return defaultFlow([
    { kind: 'approval', name: '直属上级', assigner: 'manager', assignerValue: '', multi: 'any', conds: [] },
    { kind: 'approval', name: '人事主管', assigner: 'role', assignerValue: '人事主管', multi: 'any', conds: [] },
    { kind: 'approval', name: '人事经理', assigner: 'member', assignerValue: '周敏', multi: 'any', conds: [{ field: 'type', op: 'in', value: '调岗, 调薪, 主体变更, 离职' }] },
    { kind: 'cc', name: '抄送', assigner: 'role', assignerValue: '人事主管', multi: 'any', when: 'end', conds: [] }
  ])
}

export function flowDefaultFor(t) {
  if (!t) return defaultFlow()
  if (t.id === 'TPL-010') return defaultFlowSingle()
  return t.detail ? defaultFlowBatch() : defaultFlow()
}

/* ---------------- 表单设计器 ---------------- */
export function inferCtrlType(label) {
  const fn = String(label || '')
  if (/日期|时间|开始|结束/.test(fn)) return '日期时间'
  if (/数字|数量|天数/.test(fn)) return '数字'
  if (/金额|费用|单价|薪资/.test(fn)) return '金额'
  if (/备注|事由|说明/.test(fn)) return '多行文本'
  if (/部门/.test(fn)) return '部门选择'
  if (/人|申请人|姓名/.test(fn)) return '人员选择'
  if (/附件/.test(fn)) return '附件上传'
  if (/类型|方式/.test(fn)) return '下拉选择'
  return '单行文本'
}

export function defaultSens(label, ctrl) {
  if (/薪|工资|报酬|成本/.test(String(label || ''))) return 'high'
  if (ctrl === '金额') return 'mid'
  return 'low'
}

export function makeControl(label, ctrlType, id) {
  const ctrl = ctrlType || (CTRL_TYPES.includes(label) ? label : inferCtrlType(label))
  const node = {
    id,
    label,
    ctrl,
    required: ctrl !== '明细表',
    placeholder: '',
    sensitivity: defaultSens(label, ctrl),
    source: 'form',
    bizObject: 'emp_change_batch',
    bizKey: 'empNo',
    bizMax: 5000,
    columns: [],
    formCols: ctrl === '明细表' ? [{ label: '项目' }, { label: '数量' }, { label: '单价' }, { label: '金额' }] : []
  }
  return node
}

export function fieldsToControls(fields, detail, detailCols) {
  const list = []
  let seq = 0
  const names = String(fields || '').split('、').map((s) => s.trim()).filter(Boolean)
  names.forEach((fn) => {
    seq += 1
    list.push(makeControl(fn, inferCtrlType(fn), seq))
  })
  if (detail) {
    seq += 1
    const dn = makeControl('人员明细', '明细表', seq)
    dn.required = false
    dn.source = 'biz'
    dn.bizObject = 'emp_change_batch'
    dn.bizKey = 'empNo'
    dn.bizMax = 5000
    const allFields = BIZ_OBJECTS.emp_change_batch.fields
    if (detailCols && detailCols.length) {
      dn.columns = detailCols
        .map((label) => (allFields.find((f) => f.label === label) || {}).id)
        .filter(Boolean)
    }
    if (!dn.columns.length) dn.columns = allFields.slice(0, 7).map((f) => f.id)
    list.push(dn)
  }
  return list
}

export function controlsToFields(controls) {
  return (controls || []).filter((c) => c.ctrl !== '明细表').map((c) => c.label.trim()).filter(Boolean).join('、')
}

export function detailColsOfControl(n) {
  if (!n) return []
  if (n.source === 'biz') {
    const b = BIZ_OBJECTS[n.bizObject] || BIZ_OBJECTS.emp_change_batch
    return b.fields.filter((f) => (n.columns || []).includes(f.id))
  }
  return (n.formCols || []).map((c, i) => ({ id: `c${i}`, label: c.label, ctrl: '单行文本' }))
}

export function bizFieldLabel(objKey, fieldId) {
  const b = BIZ_OBJECTS[objKey]
  if (!b) return fieldId
  const hit = b.fields.find((f) => f.id === fieldId)
  return hit ? hit.label : fieldId
}

/* ---------------- 发起方配置 ---------------- */
export const INIT_TAG = { biz: '仅 HR 发起', self: '仅员工自助', both: '两者均可' }
export const SELF_SCENE_ORDER = ['离职', '转正', '调岗']
export const SELF_SCENE_META = {
  离职: { icon: '🚪', desc: '本人发起 · 需交接', open: true },
  转正: { icon: '⏳', desc: '试用期到期前申请', open: false },
  调岗: { icon: '🔄', desc: '内部岗位申请', open: false }
}
export const HR_ONLY_ENTRIES = [
  { name: '入职', icon: '✅', desc: '建档 / 签约 / 材料' },
  { name: '调动', icon: '🔁', desc: '客户与项目间调动' },
  { name: '调薪', icon: '📈', desc: '薪酬标准调整' },
  { name: '主体变更', icon: '🏢', desc: '用工主体切换' }
]

/* ---------------- 批量审批单据 ---------------- */
const BATCH_NAMES = ['杨帆', '高鹏', '韩雪', '熊磊', '卢婷', '许文清', '陈涛', '林小雨', '胡明轩',
  '马超', '范志远', '苏晴', '林涛', '曹俊', '徐蕾', '周杰', '吴磊', '邓超', '罗晓敏', '何静']
const BATCH_DEPTS = ['客服部', '销售部', '技术部', '测试组', '财务部', '市场部']

export function buildBatchItems(count = 213) {
  const out = []
  for (let i = 0; i < count; i++) {
    const warn = i % 18 === 0
    const plan = i < 180 ? 'P002 内容审核外包' : 'P005 客服外包'
    out.push({
      key: `EMP${1024 + i}`,
      name: BATCH_NAMES[i % BATCH_NAMES.length] + (i >= BATCH_NAMES.length ? `·${Math.floor(i / BATCH_NAMES.length) + 1}` : ''),
      dept: BATCH_DEPTS[i % BATCH_DEPTS.length],
      plan,
      from: '客户用工',
      to: '本公司用工',
      effect: '2026-11-15',
      level: warn ? 'warn' : 'ok',
      msg: warn ? '参保城市由北京变更为上海，需次月重新申报' : '',
      result: 'pending'
    })
  }
  return out
}

export function splitByPlan(items, field = 'plan', appId = 'AP-2026-0907') {
  const map = {}
  const order = []
  ;(items || []).forEach((it) => {
    const k = it[field] || '未指定'
    if (!map[k]) { map[k] = { plan: k, items: [] }; order.push(k) }
    map[k].items.push(it)
  })
  return order.map((k, i) => {
    const g = map[k]
    const passed = g.items.filter((x) => x.result === 'approved').length
    return {
      code: `${appId}-0${i + 1}`,
      plan: g.plan,
      count: g.items.length,
      passed,
      rejected: g.items.length - passed,
      items: g.items
    }
  })
}

export function subOrderStatus(sub, app) {
  if (!app || !app.status || app.status === '审批中') return '审批中'
  if (sub.passed === 0) return '已驳回'
  if (sub.rejected === 0) return '已通过'
  return '部分通过'
}

export const BATCH_SUMMARY = [
  ['异动单号', 'YD-2026-0087'], ['异动类型', '主体变更（客户 → 本公司）'],
  ['关联客户', '星辰文化传媒有限公司'], ['服务方案', 'P002 内容审核外包 / P005 客服外包'],
  ['合同编号', 'HT-2026-0008'], ['业务负责人', '王强'],
  ['生效日期', '2026-11-15'], ['生效方式', '指定日期生效'],
  ['涉及人数', '213 人'], ['月度影响', '人力成本转出 68.4 万'],
  ['异动原因', '客户合同到期不续'], ['拆单规则', '按服务方案拆单']
]

export const DONE_BATCH_SUMMARY = [
  ['异动单号', 'YD-2026-0071'], ['异动类型', '调薪（阶梯价换签）'],
  ['关联客户', '优联供应链管理有限公司'], ['服务方案', 'P004 仓储物流外包'],
  ['合同编号', 'HT-2026-0011'], ['业务负责人', '刘敏'],
  ['生效日期', '2026-11-01'], ['生效方式', '次月生效'],
  ['涉及人数', '68 人'], ['月度影响', '人力成本 +4.2 万'],
  ['异动原因', '客户年度价格重签'], ['拆单规则', '按服务方案拆单']
]

export function makePendingBatchApp() {
  const items = buildBatchItems(213)
  const app = {
    id: 'AP-2026-0907', cat: '人事审批', sub: '批量异动',
    title: '星辰文化-内容审核项目退场（213 人）',
    applicant: '王芳', dept: '人力资源部', date: '2026-11-06',
    mode: 'batch', status: '审批中', node: '人事经理 · 李慧',
    detailCount: 213, value: '213 人', items, summary: clone(BATCH_SUMMARY),
    nodes: [
      { name: '王芳 发起', time: '2026-11-06 10:12', state: 'done' },
      { name: '李慧 · 人事主管', time: '2026-11-06 14:30', state: 'current' },
      { name: '周敏 · 人事经理', time: '待到达', state: 'wait' },
      { name: '结束', time: '', state: 'wait' }
    ]
  }
  app.subOrders = splitByPlan(items, 'plan', app.id)
  return app
}

export function makeDoneBatchApp() {
  const items = buildBatchItems(68).map((it, i) => {
    it.plan = 'P004 仓储物流外包'
    it.from = '客户用工'
    it.to = '本公司用工'
    it.result = i % 6 === 3 ? 'rejected' : 'approved'
    return it
  })
  const passed = items.filter((i) => i.result === 'approved').length
  const rejected = items.length - passed
  const app = {
    id: 'AP-2026-0899', cat: '人事审批', sub: '批量异动',
    title: '优联供应链-派遣阶梯价换签（68 人）',
    applicant: '王芳', dept: '人力资源部', date: '2026-10-30',
    mode: 'batch', status: '部分通过', node: '已完成', decidedAt: '2026-10-30 16:10',
    handledAt: '2026-10-30 16:10', detailCount: 68, passed, rejected,
    value: '68 人', items, summary: clone(DONE_BATCH_SUMMARY),
    nodes: [
      { name: '王芳 发起', time: '2026-10-28 09:40', state: 'done' },
      { name: '李慧 · 人事主管', time: '2026-10-29 10:05', state: 'done' },
      { name: '周敏 · 人事经理', time: '2026-10-30 16:10', state: 'done' },
      { name: '结束', time: '2026-10-30 16:10', state: 'done' }
    ]
  }
  app.subOrders = splitByPlan(items, 'plan', app.id)
  return app
}

export function makeCcBatchApp() {
  const items = buildBatchItems(24).map((it) => {
    it.plan = 'P003 客户服务外包'
    it.from = '客户用工'
    it.to = '本公司用工'
    it.effect = '2026-11-01'
    return it
  })
  const app = {
    id: 'AP-2026-0896', cat: '人事审批', sub: '批量异动',
    title: '蓝海数据-客服项目调薪（24 人）',
    applicant: '陈静', dept: '人力资源部', date: '2026-10-26',
    mode: 'batch', status: '审批中', node: '财务经理 · 赵敏',
    detailCount: 24, value: '24 人', items,
    summary: [
      ['异动单号', 'YD-2026-0079'], ['异动类型', '调薪（年度普调）'],
      ['关联客户', '蓝海数据科技有限公司'], ['服务方案', 'P003 客户服务外包'],
      ['合同编号', 'HT-2026-0015'], ['业务负责人', '周涛'],
      ['生效日期', '2026-11-01'], ['生效方式', '次月生效'],
      ['涉及人数', '24 人'], ['月度影响', '人力成本 +1.6 万'],
      ['异动原因', '客户年度调价'], ['拆单规则', '不拆单']
    ],
    nodes: [
      { name: '陈静 发起', time: '2026-10-26 09:00', state: 'done' },
      { name: '李慧 · 人事主管', time: '2026-10-26 15:20', state: 'done' },
      { name: '赵敏 · 财务经理', time: '待到达', state: 'current' },
      { name: '结束', time: '', state: 'wait' }
    ]
  }
  app.subOrders = splitByPlan(items, 'plan', app.id)
  return app
}
