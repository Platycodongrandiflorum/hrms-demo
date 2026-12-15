import { defineStore } from 'pinia'
import { buildEmployees } from '@/data/seed'

export const INDICATOR_CATS = [
  { id: 'c1', name: '业绩考核类', desc: '以目标达成、客户结果为主的量化指标' },
  { id: 'c2', name: '能力考核类', desc: '岗位专业能力与胜任度评价指标' },
  { id: 'c3', name: '态度考核类', desc: '出勤、责任心与协作表现指标' },
  { id: 'c4', name: '经营考核类', desc: '营收、利润与经营贡献相关指标' },
  { id: 'c5', name: '加分项类', desc: '超出岗位职责的额外贡献，计入加分' },
  { id: 'c6', name: '减分项类', desc: '重大失误、违规与合规扣分项' }
]

export const PERF_DEPTS = ['销售部', '销售一组', '销售二组', '技术部', '前端组', '后端组', '测试组', '产品部', '人力资源部', '财务部', '市场部', '客服部']

export const PERF_STEPS = ['绩效设置', '发起考核', '指标确认', '自评', '领导评分', '分数确认', '归档']

export function gradeOf(score) {
  if (score == null) return '—'
  if (score >= 95) return 'S'
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  return 'D'
}

export function gradeName(g) {
  return { S: '卓越', A: '优秀', B: '良好', C: '待改进', D: '不合格' }[g] || '—'
}

export function coefOf(g) {
  return { S: 1.3, A: 1.15, B: 1, C: 0.85, D: 0.6 }[g] || 1
}

function seedIndicators() {
  return [
    { id: 'i1', name: '销售目标达成率', cat: 'c1', type: '定量', mode: '数值', std: '实际销售额较上一周期同比提升≥20%计满分；每低5%减1分，最低0分。', wt: 30, note: '以系统订单为准', status: 1 },
    { id: 'i2', name: '客户满意度', cat: 'c1', type: '定性', mode: '等级', std: '客户回访/问卷评分≥90分计满分；80-89分计80%；70分及以下计50%。', wt: 20, note: '', status: 1 },
    { id: 'i3', name: '岗位专业能力', cat: 'c2', type: '定性', mode: '等级', std: '业务场景评审：能独立完成并输出解决方案为5分；基本胜任需指导为3-4分；难以胜任为0-1分。', wt: 20, note: '', status: 1 },
    { id: 'i4', name: '考勤与责任心', cat: 'c3', type: '定性', mode: '等级', std: '出勤率≥98%且无重大失误计满分；每出现1次重大失误减5分。', wt: 15, note: '', status: 1 },
    { id: 'i5', name: '项目营收贡献', cat: 'c4', type: '定量', mode: '数值', std: '达成季度营收目标计满分；超额每10%+1分（上限+3分）。', wt: 15, note: '', status: 1 },
    { id: 'i6', name: '主动承担额外任务', cat: 'c5', type: '加分项', mode: '数值', std: '超出岗位职责的额外贡献：每项+2分，单次考核上限+10分。', wt: 10, note: '加分', status: 1 },
    { id: 'i7', name: '重大失误/违规', cat: 'c6', type: '减分项', mode: '数值', std: '安全/合规事件：重大违规每项-5分，上限-10分；情节严重者按0分计当次。', wt: 10, note: '减分', status: 0 }
  ]
}

function defaultFlow() {
  return { target: '全员', selfOn: true, selfWt: 20, selfNote: '自评由员工本人填写，作为上级评分参考', supOn: true, supWt: 80, scoreOk: true }
}

function seedForms() {
  const flow = defaultFlow()
  return [
    {
      id: 'f1', name: '月度绩效考评表', cycle: '月度', range: '2026-09-01 ~ 2026-09-30', start: '2026-09-01', end: '2026-09-30',
      full: 100, mode: '加和', status: '生效', allIndWt: 100,
      people: { type: 'dept', depts: ['销售部', '销售一组', '销售二组'], names: [] },
      peopleNote: '销售部、销售一组、销售二组', peopleCount: 12,
      flow: { ...flow },
      dims: [
        { name: '业绩', items: [{ name: '销售目标达成率', std: '实际销售额较上一周期同比提升≥20%计满分；每低5%减1分。', wt: 35 }, { name: '客户满意度', std: '客户回访评分≥90分计满分。', wt: 25 }] },
        { name: '能力', items: [{ name: '岗位专业能力', std: '业务场景评审：独立完成并输出解决方案为5分。', wt: 25 }, { name: '主动承担额外任务', std: '每项+2分，单次考核上限+10分。', wt: 15 }] }
      ]
    },
    {
      id: 'f2', name: '季度绩效考评表', cycle: '季度', range: '2026-07-01 ~ 2026-09-30', start: '2026-07-01', end: '2026-09-30',
      full: 100, mode: '加权', status: '生效', allIndWt: 100,
      people: { type: 'dept', depts: ['技术部', '人力资源部', '财务部', '市场部'], names: [] },
      peopleNote: '技术部、人力资源部、财务部、市场部', peopleCount: 26,
      flow: { ...flow, selfWt: 30, supWt: 70 },
      dims: [
        { name: '经营', items: [{ name: '项目营收贡献', std: '达成季度营收目标计满分；超额每10%+1分。', wt: 30 }, { name: '销售目标达成率', std: '同比提升≥20%计满分。', wt: 20 }] },
        { name: '能力', items: [{ name: '岗位专业能力', std: '业务场景评审。', wt: 20 }, { name: '主动承担额外任务', std: '每项+2分。', wt: 10 }] },
        { name: '态度', items: [{ name: '考勤与责任心', std: '出勤率≥98%且无重大失误计满分。', wt: 20 }] }
      ]
    },
    {
      id: 'f3', name: '半年度绩效考评表', cycle: '半年度', range: '2026-01-01 ~ 2026-06-30', start: '2026-01-01', end: '2026-06-30',
      full: 100, mode: '加和', status: '生效', allIndWt: 100,
      people: { type: 'dept', depts: ['技术部', '前端组', '后端组', '测试组', '财务部'], names: [] },
      peopleNote: '技术部、前端组、后端组、测试组、财务部', peopleCount: 18,
      flow: { ...flow, scoreOk: false },
      dims: [
        { name: '业绩', items: [{ name: '销售目标达成率', std: '同比提升≥20%计满分。', wt: 35 }, { name: '客户满意度', std: '评分≥90分计满分。', wt: 20 }, { name: '项目营收贡献', std: '达成季度营收目标。', wt: 15 }] },
        { name: '态度', items: [{ name: '考勤与责任心', std: '出勤率≥98%。', wt: 30 }] }
      ]
    },
    {
      id: 'f4', name: '试用期转正考评表', cycle: '试用期', range: '2026-09-01 ~ 2026-11-30', start: '2026-09-01', end: '2026-11-30',
      full: 100, mode: '加权', status: '草稿', allIndWt: 100,
      people: { type: 'names', depts: [], names: ['周杰', '何静', '高鹏', '邓超', '罗晓敏', '卢婷', '陈涛'] },
      peopleNote: '试用期员工 7 人', peopleCount: 7,
      flow: { ...flow },
      dims: [
        { name: '能力', items: [{ name: '岗位专业能力', std: '独立完成岗位工作为满分。', wt: 35 }, { name: '考勤与责任心', std: '无迟到早退、无重大失误。', wt: 25 }] },
        { name: '态度', items: [{ name: '主动承担额外任务', std: '每项+2分。', wt: 15 }] }
      ]
    }
  ]
}

function seedAssessments() {
  return [
    { id: 'a1', form: '月度绩效考评表', cycle: '2026年9月', range: '2026-09-01 ~ 2026-09-30', status: '指标确认', total: 44, done: 44, launch: '2026-09-02', timeout: 3 },
    { id: 'a2', form: '季度绩效考评表', cycle: '2026年Q3', range: '2026-07-01 ~ 2026-09-30', status: '自评', total: 26, done: 26, launch: '2026-07-03', timeout: 5 },
    { id: 'a3', form: '半年度绩效考评表', cycle: '2026年上半年', range: '2026-01-01 ~ 2026-06-30', status: '领导评分', total: 18, done: 18, launch: '2026-07-02', timeout: 5 },
    { id: 'a4', form: '月度绩效考评表', cycle: '2026年8月', range: '2026-08-01 ~ 2026-08-31', status: '分数确认', total: 12, done: 12, launch: '2026-08-02', timeout: 3 },
    { id: 'a5', form: '月度绩效考评表', cycle: '2026年8月', range: '2026-08-01 ~ 2026-08-31', status: '已归档', total: 44, done: 44, launch: '2026-08-02', timeout: 3 },
    { id: 'a6', form: '年度绩效考评表', cycle: '2025年度', range: '2025-01-01 ~ 2025-12-31', status: '已归档', total: 150, done: 150, launch: '2025-01-06', timeout: 7 },
    { id: 'a7', form: '季度绩效考评表', cycle: '2026年Q2', range: '2026-04-01 ~ 2026-06-30', status: '已归档', total: 28, done: 28, launch: '2026-04-03', timeout: 5 }
  ]
}

function seedMyConfirm() {
  return [
    { id: 'mc1', form: '月度绩效考评表', cycle: '2026年9月', timeout: 3, assessor: '王芳', items: [{ name: '销售目标达成率', wt: 30, type: '定量' }, { name: '客户满意度', wt: 20, type: '定性' }, { name: '岗位专业能力', wt: 20, type: '定性' }, { name: '主动承担额外任务', wt: 10, type: '加分项' }], status: '待确认', fbState: '待反馈', fbText: '' },
    { id: 'mc2', form: '月度绩效考评表', cycle: '2026年8月', timeout: 3, assessor: '王芳', items: [{ name: '销售目标达成率', wt: 30, type: '定量' }, { name: '客户满意度', wt: 20, type: '定性' }, { name: '岗位专业能力', wt: 20, type: '定性' }], status: '待确认', fbState: '反馈中', fbText: '客户满意度权重偏高，建议由20%调整至15%，腾出权重给考核标准更可量化的指标。', fbTime: '2026-08-06 10:24', fbReply: '' },
    { id: 'mc3', form: '季度绩效考评表', cycle: '2026年Q2', timeout: 7, assessor: '陈静', items: [{ name: '项目营收贡献', wt: 15, type: '定量' }, { name: '重大失误/违规', wt: 10, type: '减分项' }], status: '待确认', fbState: '已处理', fbText: '“重大失误/违规”考核标准口径不够明确，建议补充量化判定条件。', fbTime: '2026-04-08 09:12', fbReply: '已补充量化口径并同步更新至考评表，请核对后确认。', fbReplyTime: '2026-04-09 11:30' },
    { id: 'mc4', form: '季度绩效考评表', cycle: '2026年Q3', timeout: 5, assessor: '王芳', items: [{ name: '项目营收贡献', wt: 15, type: '定量' }, { name: '重大失误/违规', wt: 10, type: '减分项' }], status: '已确认', fbState: '待反馈', fbText: '' }
  ]
}

function seedMyScores() {
  return [
    { id: 's1', cycle: '2026年9月', form: '月度绩效考评表', assessor: '王芳', status: '待确认', score: null, note: '自评与上级评分已完成，可确认归档', items: [{ name: '销售目标达成率', wt: 35, self: 92, leader: 90 }, { name: '客户满意度', wt: 25, self: 86, leader: 89 }, { name: '岗位专业能力', wt: 25, self: 88, leader: 90 }, { name: '主动承担额外任务', wt: 15, self: 94, leader: 91 }] },
    { id: 's2', cycle: '2026年Q3', form: '季度绩效考评表', assessor: '王芳', status: '待确认', score: null, note: '已提交分数异议，等待发起人处理', items: [{ name: '项目营收贡献', wt: 30, self: 90, leader: 88 }, { name: '销售目标达成率', wt: 20, self: 91, leader: 90 }, { name: '岗位专业能力', wt: 20, self: 86, leader: 87 }, { name: '主动承担额外任务', wt: 10, self: 88, leader: 86 }, { name: '考勤与责任心', wt: 20, self: 88, leader: 89 }] },
    { id: 's4', cycle: '2026年7月', form: '月度绩效考评表', assessor: '陈静', status: '待确认', score: null, note: '存在上级未评分指标，暂不可确认', items: [{ name: '销售目标达成率', wt: 35, self: 89, leader: null }, { name: '客户满意度', wt: 25, self: 86, leader: 88 }, { name: '岗位专业能力', wt: 25, self: 87, leader: 86 }, { name: '主动承担额外任务', wt: 15, self: 90, leader: null }] },
    { id: 's3', cycle: '2026年8月', form: '月度绩效考评表', assessor: '陈静', status: '已确认归档', score: 89, note: '已于 2026-09-01 归档', items: [{ name: '销售目标达成率', wt: 35, self: 91, leader: 89 }, { name: '客户满意度', wt: 25, self: 87, leader: 88 }, { name: '岗位专业能力', wt: 25, self: 88, leader: 89 }, { name: '主动承担额外任务', wt: 15, self: 90, leader: 90 }] }
  ]
}

function seedFeedbacks() {
  return [
    { id: 'fb1', kind: '指标确认', form: '月度绩效考评表', cycle: '2026年8月', assessor: '王芳', target: '张伟', text: '客户满意度权重偏高，建议由20%调整至15%，腾出权重给考核标准更可量化的指标。', time: '2026-08-06 10:24', status: '反馈中', reply: '待发起人处理', replyTime: '' },
    { id: 'fb2', kind: '指标确认', form: '季度绩效考评表', cycle: '2026年Q2', assessor: '陈静', target: '李娜', text: '“重大失误/违规”考核标准口径不够明确，建议补充量化判定条件。', time: '2026-04-08 09:12', status: '已处理', reply: '已补充量化口径并同步更新至考评表。', replyTime: '2026-04-09 11:30' },
    { id: 'fb3', kind: '分数确认', form: '季度绩效考评表', cycle: '2026年Q3', assessor: '王芳', target: '张伟', text: '客户满意度的自评与最终核算口径存在异议，请复核加权得分。', time: '2026-09-15 10:05', status: '反馈中', reply: '已收到异议，正在重新核对计算口径。', replyTime: '2026-09-15 14:20' }
  ]
}

const GRADE_CYCLE = ['2026年9月', '2026年8月', '2026年7月', '2026年Q2']

function seedResults() {
  const emps = buildEmployees()
  return emps.map((e, i) => {
    const skipped = i === 8
    const score = skipped ? null : Math.round((68 + ((i * 37) % 31) + (i % 3) * 0.7) * 10) / 10
    const grade = skipped ? '—' : gradeOf(score)
    let status = '已发布'
    if (skipped) status = '无结果'
    else if (i === 0 || i === 2 || i === 3) status = '已冻结'
    return {
      id: `PR-2026-09-${String(i + 1).padStart(4, '0')}`,
      no: e.no,
      name: e.name,
      dept: e.dept,
      score,
      grade,
      coef: skipped ? 1 : coefOf(grade),
      status,
      period: '2026年9月',
      batch: 'PB-2026-09-M',
      rule: 'v2026.3'
    }
  })
}

const CYCLE_RANGE = {
  '2026年9月': '2026-09-01 ~ 2026-09-30',
  '2026年8月': '2026-08-01 ~ 2026-08-31',
  '2026年7月': '2026-07-01 ~ 2026-07-31',
  '2026年Q2': '2026-04-01 ~ 2026-06-30'
}

function fillArchiveDims(form, score, seed) {
  const flat = []
  ;(form.dims || []).forEach((d) => d.items.forEach((it) => flat.push({ dim: d.name, name: it.name, std: it.std, wt: it.wt })))
  let used = 0
  flat.forEach((it, idx) => {
    const last = idx === flat.length - 1
    let weighted
    let leader
    if (last) {
      weighted = Math.round((score - used) * 10) / 10
      leader = it.wt ? Math.round((weighted / it.wt) * 1000) / 10 : score
    } else {
      leader = Math.max(0, Math.min(100, Math.round((score + ((seed + idx * 7) % 9) - 4) * 10) / 10))
      weighted = Math.round(leader * it.wt) / 100
    }
    used = Math.round((used + weighted) * 10) / 10
    const self = Math.max(0, Math.min(100, Math.round((leader + ((seed + idx * 5) % 7) - 3) * 10) / 10))
    it.leader = leader
    it.self = self
    it.weighted = weighted
  })
  const dims = []
  flat.forEach((it) => {
    let d = dims.find((x) => x.name === it.dim)
    if (!d) {
      d = { name: it.dim, items: [] }
      dims.push(d)
    }
    d.items.push({ name: it.name, std: it.std, wt: it.wt, self: it.self, leader: it.leader, weighted: it.weighted })
  })
  return dims
}

function seedArchives() {
  const emps = buildEmployees().slice(0, 19)
  const results = seedResults()
  const forms = seedForms()
  return emps.map((e, i) => {
    const res = results.find((r) => r.no === e.no)
    const skipped = res && res.score == null
    let cycle = GRADE_CYCLE[i % 4]
    if (cycle === '2026年9月' && skipped) cycle = '2026年8月'
    const fromResult = cycle === '2026年9月' && res && res.score != null
    const score = fromResult ? res.score : Math.round((70 + ((i * 29) % 26) + (i % 2) * 0.5) * 10) / 10
    const g = gradeOf(score)
    const quarterly = cycle === '2026年Q2'
    const formName = quarterly ? '季度绩效考评表' : '月度绩效考评表'
    const form = forms.find((f) => f.name === formName) || forms[0]
    return {
      id: `AR-2026-09-${String(i + 1).padStart(4, '0')}`,
      cycle,
      form: formName,
      type: quarterly ? '季度' : '月度',
      range: CYCLE_RANGE[cycle],
      no: e.no,
      name: e.name,
      dept: e.dept,
      score,
      grade: g,
      gradeName: gradeName(g),
      coef: coefOf(g),
      assessor: ['王芳', '陈静', '刘洋'][i % 3],
      archiveTime: quarterly ? '2026-07-05' : '2026-09-30',
      status: '已归档',
      ruleVer: 'v2026.3',
      resultId: fromResult ? res.id : '',
      dims: fillArchiveDims(form, score, i + 3)
    }
  })
}

const BASE_GRADES = [
  { g: 'S', name: '卓越', min: 95, max: 100, coef: 1.3, ratioMax: 10, ratioMin: 0, note: '超额达成目标，标杆示范' },
  { g: 'A', name: '优秀', min: 90, max: 95, coef: 1.15, ratioMax: 20, ratioMin: 0, note: '全面达成并有突出表现' },
  { g: 'B', name: '良好', min: 80, max: 90, coef: 1, ratioMax: 45, ratioMin: 0, note: '达成岗位要求' },
  { g: 'C', name: '待改进', min: 70, max: 80, coef: 0.85, ratioMax: 20, ratioMin: 0, note: '部分未达成，需辅导改进' },
  { g: 'D', name: '不合格', min: 0, max: 70, coef: 0.6, ratioMax: 10, ratioMin: 0, note: '未达成基本要求' }
]

function makeGrades() {
  return BASE_GRADES.map((g) => ({ ...g }))
}

function makeRule(over) {
  return {
    scopeType: 'global', formName: '', effectiveFrom: '2026-10-01', effectiveTo: '',
    coefMode: 'grade', scoreCenter: 85, scoreSens: 0.03, coefCap: 1.5, coefFloor: 0.5,
    dist: { enabled: true, mode: 'batch', tolerance: 2, minSample: 10, action: 'warn' },
    special: {
      newHireDays: 30, longLeaveDays: 30, longLeaveCoef: 0.8, transfer: '按新岗位考评',
      leave: '不参与本期考核', twoD: false, twoDCoef: 0.5
    },
    ...over,
    grades: over.grades || makeGrades()
  }
}

function seedRuleVersions() {
  return [
    makeRule({
      id: 'rv4', ver: 'v2026.4', scope: '指定考评表：月度绩效考评表', scopeType: 'form', formName: '月度绩效考评表',
      range: '2026-12-01 起（未发布）', effectiveFrom: '2026-12-01', status: '草稿', people: 0, publisher: '王芳', publishTime: '—'
    }),
    makeRule({
      id: 'rv3', ver: 'v2026.3', scope: '全局默认', range: '2026-10-01 ~ 至今', effectiveFrom: '2026-10-01',
      status: '生效中', people: 17, publisher: '王芳', publishTime: '2026-09-28 10:12',
      dist: { enabled: true, mode: 'batch', tolerance: 2, minSample: 10, action: 'warn' },
      special: { newHireDays: 30, longLeaveDays: 30, longLeaveCoef: 0.8, transfer: '按新岗位考评', leave: '不参与本期考核', twoD: false, twoDCoef: 0.5 }
    }),
    makeRule({
      id: 'rv2', ver: 'v2026.2', scope: '全局默认', range: '2026-07-01 ~ 2026-09-30', effectiveFrom: '2026-07-01', effectiveTo: '2026-09-30',
      status: '已失效', people: 22, publisher: '陈静', publishTime: '2026-06-25 16:40'
    }),
    makeRule({
      id: 'rv1', ver: 'v2026.1', scope: '全局默认', range: '2026-04-01 ~ 2026-06-30', effectiveFrom: '2026-04-01', effectiveTo: '2026-06-30',
      status: '已失效', people: 19, publisher: '陈静', publishTime: '2026-03-26 09:05'
    })
  ]
}

export const usePerfStore = defineStore('perf', {
  state: () => ({
    categories: INDICATOR_CATS.map((c) => ({ ...c, builtin: true })),
    indicators: seedIndicators(),
    forms: seedForms(),
    assessments: seedAssessments(),
    results: seedResults(),
    myConfirm: seedMyConfirm(),
    myScores: seedMyScores(),
    feedbacks: seedFeedbacks(),
    archives: seedArchives(),
    ruleVersions: seedRuleVersions(),
    selfScores: { '月度绩效考评表|2026年9月': { 销售目标达成率: 0, 客户满意度: 0, 岗位专业能力: 0, 主动承担额外任务: 0, 考勤与责任心: 0 } },
    selfDone: {}
  }),
  getters: {
    activeRule(state) {
      return state.ruleVersions.find((v) => v.status === '生效中') || state.ruleVersions[0]
    },
    pendingConfirmCount(state) {
      return state.myConfirm.filter((x) => x.status === '待确认').length
    }
  },
  actions: {
    saveIndicator(row) {
      if (row.id) {
        const idx = this.indicators.findIndex((x) => x.id === row.id)
        if (idx >= 0) this.indicators[idx] = { ...this.indicators[idx], ...row }
      } else {
        this.indicators.push({ ...row, id: 'i' + Date.now(), status: 1 })
      }
    },
    toggleIndicator(id) {
      const row = this.indicators.find((x) => x.id === id)
      if (row) row.status = row.status ? 0 : 1
    },
    removeIndicator(id) {
      this.indicators = this.indicators.filter((x) => x.id !== id)
    },
    addCategory(name, desc = '') {
      this.categories.push({ id: 'c' + Date.now(), name, desc })
    },
    updateCategory(id, patch) {
      const row = this.categories.find((x) => x.id === id)
      if (row) Object.assign(row, patch)
    },
    removeCategory(id) {
      this.categories = this.categories.filter((x) => x.id !== id)
    },
    saveForm(form) {
      if (form.id) {
        const idx = this.forms.findIndex((x) => x.id === form.id)
        if (idx >= 0) this.forms[idx] = { ...this.forms[idx], ...form }
      } else {
        this.forms.push({ ...form, id: 'f' + Date.now() })
      }
    },
    removeForm(id) {
      this.forms = this.forms.filter((x) => x.id !== id)
    },
    launchAssessment(a) {
      this.assessments.unshift({
        ...a,
        id: 'a' + Date.now(),
        status: '指标确认',
        done: 0,
        launch: new Date().toISOString().slice(0, 10)
      })
    },
    advanceAssessment(id) {
      const a = this.assessments.find((x) => x.id === id)
      if (!a) return
      const order = ['指标确认', '自评', '领导评分', '分数确认', '已归档']
      const i = order.indexOf(a.status)
      if (i >= 0 && i < order.length - 1) a.status = order[i + 1]
    },
    recalcResults() {
      this.results.forEach((r) => {
        if (r.score == null) return
        r.grade = gradeOf(r.score)
        r.coef = coefOf(r.grade)
      })
    },
    publishResults(ids) {
      this.results.forEach((r) => {
        if (ids.includes(r.id) && r.status === '待发布') r.status = '已发布'
      })
    },
    publishAllResults() {
      this.results.forEach((r) => {
        if (r.status !== '无结果' && r.status !== '已冻结') r.status = '已发布'
      })
    },
    withdrawResult(id) {
      const r = this.results.find((x) => x.id === id)
      if (r && r.status === '已发布') r.status = '已撤回'
    },
    confirmMyIndicator(id) {
      const row = this.myConfirm.find((x) => x.id === id)
      if (row) row.status = '已确认'
    },
    submitIndicatorFeedback(id, text) {
      const row = this.myConfirm.find((x) => x.id === id)
      if (row) {
        row.fbState = '反馈中'
        row.fbText = text
        row.fbTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
      }
    },
    saveSelfScore(form, cycle, name, val) {
      const key = `${form}|${cycle}`
      if (!this.selfScores[key]) this.selfScores[key] = {}
      this.selfScores[key][name] = Number(val) || 0
    },
    markSelfDone(form, cycle) {
      this.selfDone[`${form}|${cycle}`] = true
    },
    confirmMyScore(id) {
      const row = this.myScores.find((x) => x.id === id)
      if (row) {
        const items = row.items.filter((i) => i.leader != null)
        const total = items.reduce((s, i) => s + i.leader * i.wt, 0) / (items.reduce((s, i) => s + i.wt, 0) || 1)
        row.score = Math.round(total * 10) / 10
        row.status = '已确认归档'
        row.note = '已确认并归档'
      }
    },
    disputeMyScore(id, text) {
      const row = this.myScores.find((x) => x.id === id)
      if (row) {
        row.note = '已提交分数异议：' + text
        this.feedbacks.unshift({
          id: 'fb' + Date.now(), kind: '分数确认', form: row.form, cycle: row.cycle, assessor: row.assessor,
          text, time: new Date().toISOString().slice(0, 16).replace('T', ' '), status: '反馈中', reply: '待发起人处理'
        })
      }
    },
    handleFeedback(id, reply = '') {
      const row = this.feedbacks.find((x) => x.id === id)
      if (row) {
        row.status = '已处理'
        if (reply) {
          row.reply = reply
          row.replyTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
        }
      }
    },
    replyFeedback(id, text) {
      const row = this.feedbacks.find((x) => x.id === id)
      if (row) {
        row.reply = text
        row.replyTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
        if (row.status !== '已处理') row.status = '反馈中'
      }
    },
    addRuleVersion(v) {
      this.ruleVersions.unshift(makeRule({
        ...v,
        id: 'rv' + Date.now(), status: '草稿', people: 0, publisher: '王芳', publishTime: '—'
      }))
    },
    publishRule(id, effectiveDate) {
      const v = this.ruleVersions.find((x) => x.id === id)
      if (!v) return
      const from = effectiveDate || v.effectiveFrom || new Date().toISOString().slice(0, 10)
      const prev = new Date(from + 'T00:00:00')
      prev.setDate(prev.getDate() - 1)
      const prevDay = prev.toISOString().slice(0, 10)
      this.ruleVersions.forEach((r) => {
        if (r.id === v.id) return
        if (r.status === '生效中' && ((r.scopeType === v.scopeType && (v.scopeType === 'global' || r.formName === v.formName)) || v.scopeType === 'global')) {
          r.status = '已失效'
          r.effectiveTo = prevDay
          r.range = `${r.effectiveFrom || '—'} ~ ${prevDay}`
        }
      })
      v.status = '生效中'
      v.effectiveFrom = from
      v.effectiveTo = ''
      v.range = `${from} ~ 至今`
      v.people = this.results.filter((r) => r.score != null).length
      v.publishTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
    },
    updateRule(id, patch) {
      const v = this.ruleVersions.find((x) => x.id === id)
      if (v) Object.assign(v, patch)
    }
  }
})
