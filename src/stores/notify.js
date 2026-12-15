import { defineStore } from 'pinia'

export const NOTIFY_CATEGORIES = [
  { key: '审批', module: 'approval', page: '我的申请' },
  { key: '合同', module: 'contractcenter', page: '劳动合同台账' },
  { key: '社保', module: 'social', page: '增减员清单' },
  { key: '薪酬', module: 'salary', page: '工资条管理' },
  { key: '任务', module: 'todo', page: '我执行的' },
  { key: '绩效', module: 'perf', page: '我的绩效' },
  { key: '公告', module: 'relation', page: '电子公告~公告查询' },
  { key: '考勤', module: 'attendance', page: '出勤记录' },
  { key: '系统', module: 'settings', page: '安全与审计' },
  { key: '汇报', module: 'report', page: '我的汇报' },
  { key: '学习', module: 'learn', page: '我的学习' },
  { key: '招聘', module: 'recruit', page: '招聘进度' },
  { key: '灵活用工', module: 'flex', page: '任务管理' }
]

function seedMessages() {
  return [
    { id: 'm1', cat: '公告', priority: 'P3', title: '关于 2027 年春节放假安排的通知', tag: '需回执', sub: '电子公告 · 行政部 · 需查看', time: '2026-12-14 09:40', day: '今天', read: false, action: '去公告查询', module: 'relation', page: '电子公告~公告查询' },
    { id: 'm2', cat: '审批', priority: 'P0', title: '张伟的转正审批待你处理', sub: '审批 · 张伟 / 销售部 · 单据 AP202612140001', time: '2026-12-14 09:30', day: '今天', read: false, action: '去业务审批', module: 'approval', page: '审批处理~业务审批' },
    { id: 'm3', cat: '任务', priority: 'P2', title: '陈晓把「季度述职材料」派给你', sub: '任务中心 · 任务派发 · 截止 12-16 18:00', time: '2026-12-14 09:12', day: '今天', read: false, action: '去我执行的', module: 'todo', page: '我执行的' },
    { id: 'm4', cat: '绩效', priority: 'P2', title: '孙悦已提交自评，待你评分', sub: '绩效自助 · 我的绩效 · 周期 2026Q4', time: '2026-12-14 09:02', day: '今天', read: false, action: '去我的绩效', module: 'perf', page: '我的绩效' },
    { id: 'm5', cat: '考勤', priority: 'P2', title: '你在 11-30 有一条缺卡记录', sub: '考勤 · 出勤记录 · 2026-11-30 下班卡', time: '2026-12-14 08:30', day: '今天', read: false, action: '去出勤记录', module: 'attendance', page: '出勤记录' },
    { id: 'm6', cat: '审批', priority: 'P1', title: '你的差旅报销单被驳回', sub: '审批 · 我的申请 · 单据 BX202612020008', time: '2026-12-14 08:20', day: '今天', read: false, action: '去我的申请', module: 'approval', page: '我的申请' },
    { id: 'm7', cat: '合同', priority: 'P0', title: '李娜的劳动合同 7 天后到期', sub: '合同 · 劳动合同台账 · 合同号 HT202512030007', time: '2026-12-14 08:12', day: '今天', read: false, action: '去劳动合同台账', module: 'contractcenter', page: '劳动合同台账' },
    { id: 'm8', cat: '社保', priority: 'P1', title: '11 月社保增减员今晚截止', sub: '社保 · 增减员清单 · 批次 SB202611', time: '2026-12-14 08:00', day: '今天', read: true, action: '去增减员清单', module: 'social', page: '增减员清单' },
    { id: 'm9', cat: '薪酬', priority: 'P1', title: '11 月工资条已发放，待你确认', sub: '薪酬 · 工资条管理 · 期间 2026-11', time: '2026-12-14 07:45', day: '今天', read: true, action: '去工资条管理', module: 'salary', page: '工资条管理' },
    { id: 'm10', cat: '系统', priority: 'P2', title: '系统将于 12-16 02:00 进行维护', sub: '系统 · 运维通知 · 预计 30 分钟', time: '2026-12-13 18:20', day: '昨天', read: false, action: '查看详情', module: 'settings', page: '安全与审计' },
    { id: 'm11', cat: '审批', priority: 'P1', title: '赵强的请假申请待审批', sub: '审批 · 假勤审批 · 请假 2 天', time: '2026-12-13 16:40', day: '昨天', read: true, action: '去假勤审批', module: 'approval', page: '审批处理~假勤审批' },
    { id: 'm12', cat: '招聘', priority: 'P2', title: '3 位候选人进入终面待安排', sub: '招聘 · 面试管理 · 岗位 前端工程师', time: '2026-12-13 15:10', day: '昨天', read: false, action: '去招聘进度', module: 'recruit', page: '招聘进度' },
    { id: 'm13', cat: '学习', priority: 'P3', title: '你的「信息安全必修课」将在 3 天后截止', sub: '学习 · 我的学习 · 完成度 60%', time: '2026-12-13 11:30', day: '昨天', read: false, action: '去我的学习', module: 'learn', page: '我的学习' },
    { id: 'm14', cat: '汇报', priority: 'P3', title: '本周周报尚未提交', sub: '汇报 · 我的汇报 · 截止 周五 18:00', time: '2026-12-13 10:00', day: '昨天', read: true, action: '去我的汇报', module: 'report', page: '我的汇报' },
    { id: 'm15', cat: '社保', priority: 'P2', title: '12 月公积金基数调整确认', sub: '社保 · 社保方案 · 需在 12-20 前确认', time: '2026-12-12 17:22', day: '12-12', read: true, action: '去社保方案', module: 'social', page: '社保方案' },
    { id: 'm16', cat: '薪酬', priority: 'P1', title: '薪资核算异常：2 人缺勤扣款待复核', sub: '薪酬 · 一键算薪 · 期间 2026-11', time: '2026-12-12 14:05', day: '12-12', read: true, action: '去一键算薪', module: 'salary', page: '一键算薪' },
    { id: 'm17', cat: '合同', priority: 'P2', title: '商务合同 HT-2026-0018 待归档', sub: '合同 · 商务合同台账 · 智谷软件', time: '2026-12-12 11:12', day: '12-12', read: true, action: '去商务合同台账', module: 'contractcenter', page: '商务合同台账' },
    { id: 'm18', cat: '灵活用工', priority: 'P2', title: '灵工任务「双十二客服支援」待验收', sub: '灵活用工 · 履约验收 · 截止 12-15', time: '2026-12-11 16:30', day: '12-11', read: true, action: '去任务管理', module: 'flex', page: '任务管理' },
    { id: 'm19', cat: '绩效', priority: 'P2', title: '2026Q3 绩效分数待确认', sub: '绩效 · 我的绩效 · 已提交异议，等待复核', time: '2026-12-11 10:20', day: '12-11', read: true, action: '去我的绩效', module: 'perf', page: '我的绩效' },
    { id: 'm20', cat: '系统', priority: 'P3', title: '你的登录密码将在 15 天后到期', sub: '系统 · 账号安全 · 建议提前修改', time: '2026-12-10 09:00', day: '12-10', read: true, action: '去账号设置', module: 'settings', page: '安全与审计' },
    { id: 'm21', cat: '审批', priority: 'P2', title: '你被抄送的采购申请', sub: '审批 · 财务审批 · 单据 CG202612090012', time: '2026-12-09 15:40', day: '12-09', read: true, action: '去财务审批', module: 'approval', page: '审批处理~财务审批' },
    { id: 'm22', cat: '公告', priority: 'P3', title: '年度体检预约开始啦', sub: '电子公告 · 人力资源部 · 预约截止 12-31', time: '2026-12-05 10:20', day: '12-05', read: true, action: '去公告查询', module: 'relation', page: '电子公告~公告查询' }
  ]
}

function seedTemplates() {
  return [
    { id: 'APV_PENDING', name: '审批待处理提醒', mod: '审批', level: 'P0', ch: { site: true, mail: true, sms: true, im: true, app: false }, on: true, upd: '2026-11-28 14:20', by: '王芳', event: '审批节点流转至某审批人时触发', cond: '无附加条件；同一单据同一审批人 10 分钟内合并', roles: ['当前审批人'], entity: '本单据所属法人', content: '你的{单据类型}已于 {提交时间} 提交，当前节点：{当前节点}。 请于 {剩余时长} 内处理，逾期将自动升级。' },
    { id: 'APV_RESULT', name: '审批结果通知', mod: '审批', level: 'P1', ch: { site: true, mail: false, sms: false, im: true, app: false }, on: true, upd: '2026-11-28 14:22', by: '王芳', event: '审批流程结束（通过 / 驳回 / 撤回）', cond: '仅通知发起人与抄送人', roles: ['发起人', '抄送人'], entity: '本单据所属法人', content: '你的「{申请类型}」已{审批结果}，审批人 {审批人}，查看详情请前往审批管理。' },
    { id: 'CON_EXPIRE_30D', name: '合同到期提醒（30 天）', mod: '合同', level: 'P0', ch: { site: true, mail: true, sms: false, im: true, app: false }, on: true, upd: '2026-11-26 09:10', by: '李静', event: '劳动合同剩余天数 = 30 / 7 / 1 天（每日 02:00 扫描）', cond: '同一合同在 7 天内不重复发送；已续签则终止', roles: ['HRBP', '法人负责人'], entity: '本单据所属法人', content: '{员工姓名} 的劳动合同将于 {到期日期} 到期，请及时发起续签流程。' },
    { id: 'CON_SIGN', name: '电子签待签署', mod: '合同', level: 'P1', ch: { site: true, mail: true, sms: false, im: true, app: false }, on: true, upd: '2026-11-25 16:40', by: '李静', event: '电子签流程发起，当事人待签署', cond: '48 小时未签署追加一次提醒', roles: ['签署人'], entity: '本单据所属法人', content: '您有一份合同待签署，请于 {截止时间} 前完成电子签。' },
    { id: 'PAY_SLIP', name: '薪资条发放通知', mod: '薪酬', level: 'P0', ch: { site: true, mail: true, sms: false, im: true, app: false }, on: true, upd: '2026-12-01 10:05', by: '王芳', event: '薪资条批量发放成功', cond: '按发放批次合并；同一员工同一批次仅 1 条', roles: ['员工本人'], entity: '按发放主体解析', content: '{期间} 工资条已发放，实发金额 {实发金额} 元，请登录系统查看明细。' },
    { id: 'PAY_FAIL', name: '薪资发放失败告警', mod: '薪酬', level: 'P0', ch: { site: true, mail: true, sms: true, im: true, app: false }, on: true, upd: '2026-12-01 10:06', by: '王芳', event: '银行发放回执失败', cond: '立即发送，不受免打扰限制', roles: ['薪酬专员', '法人负责人'], entity: '按发放主体解析', content: '{期间} 薪资发放失败 {笔数} 笔，请登录系统查看失败原因并处理。' },
    { id: 'SOC_DEADLINE', name: '社保增减员截止提醒', mod: '社保', level: 'P0', ch: { site: true, mail: true, sms: false, im: true, app: false }, on: true, upd: '2026-11-20 17:30', by: '李静', event: '距当地社保申报截止日 T-1 / T 日', cond: '无未办事项时不发送', roles: ['社保专员'], entity: '按参保城市 + 法人解析', content: '{批次} 社保增减员将于 {截止时间} 截止，当前待提交 {人数} 人。' },
    { id: 'ATT_ABNORMAL', name: '考勤异常提醒', mod: '考勤', level: 'P1', ch: { site: true, mail: false, sms: false, im: true, app: false }, on: true, upd: '2026-11-18 11:12', by: '周敏', event: '缺卡 / 迟到 / 早退记录生成', cond: '每日 18:00 汇总当日异常，一人一条', roles: ['员工本人', '直属主管'], entity: '本单据所属法人', content: '你在 {日期} 有一条考勤异常记录，请及时核实处理。' },
    { id: 'PERF_CONFIRM', name: '绩效待确认提醒', mod: '绩效', level: 'P1', ch: { site: true, mail: false, sms: false, im: true, app: false }, on: true, upd: '2026-11-16 15:00', by: '陈晓', event: '指标 / 分数下发至员工或主管', cond: '截止前 1 天追加一次提醒', roles: ['员工本人', '直属主管'], entity: '按考核主体解析', content: '{周期} 绩效分数已生成，请于 {截止时间} 前完成确认。' },
    { id: 'ANN_MUST', name: '公告（需阅读回执）', mod: '公告', level: 'P1', ch: { site: true, mail: true, sms: false, im: false, app: false }, on: true, upd: '2026-11-12 09:00', by: '人力资源部', event: '电子公告发布并勾选「要求已读回执」', cond: '未回执者每 3 天提醒一次，最多 3 次', roles: ['全体员工'], entity: '本租户', content: '新公告「{公告标题}」已发布，请前往公告查询查看并确认已读。' },
    { id: 'ANN_NORMAL', name: '公告（普通）', mod: '公告', level: 'P3', ch: { site: true, mail: false, sms: false, im: false, app: false }, on: true, upd: '2026-11-12 09:02', by: '人力资源部', event: '电子公告发布，未勾选回执', cond: '仅进通知中心，不推送', roles: ['全体员工'], entity: '本租户', content: '新公告「{公告标题}」已发布，请前往公告查询查看。' },
    { id: 'SYS_NOTICE', name: '系统运维通知', mod: '系统', level: 'P3', ch: { site: true, mail: false, sms: false, im: false, app: false }, on: false, upd: '2026-10-30 20:15', by: '平台运维', event: '平台发布维护窗口 / 版本更新', cond: '仅通知管理员角色', roles: ['租户管理员'], entity: '本租户', content: '系统将于 {维护时间} 进行维护，预计 {时长} 分钟。' }
  ]
}

function seedSendRecords() {
  return [
    { id: 'sr1', time: '2026-12-14 09:30:12', template: '审批待处理提醒', receiver: '李静 · AP202612140001', role: '直属主管', channel: 'IM', status: '已读', note: '已读 09:32，已跳转审批处理', retry: 0 },
    { id: 'sr2', time: '2026-12-14 09:30:10', template: '审批待处理提醒', receiver: '李静 · AP202612140001', role: '直属主管', channel: '站内信', status: '已送达', note: '—', retry: 0 },
    { id: 'sr3', time: '2026-12-14 08:12:04', template: '合同到期提醒（30 天）', receiver: '王芳 · HT202512030007', role: 'HRBP', channel: '邮件', status: '失败', note: '邮箱退信：recipient not found', retry: 2 },
    { id: 'sr4', time: '2026-12-14 08:12:03', template: '合同到期提醒（30 天）', receiver: '王芳 · HT202512030007', role: 'HRBP', channel: '站内信', status: '已读', note: '已读 08:40', retry: 0 },
    { id: 'sr5', time: '2026-12-14 08:00:02', template: '社保增减员截止提醒', receiver: '周敏 · SB202611', role: '社保专员', channel: 'IM', status: '已送达', note: '—', retry: 0 },
    { id: 'sr6', time: '2026-12-14 07:45:20', template: '薪资条发放通知', receiver: '陈晓 · PAY202611', role: '员工本人', channel: '邮件', status: '已送达', note: '—', retry: 0 },
    { id: 'sr7', time: '2026-12-14 07:45:18', template: '薪资条发放通知', receiver: '陈晓 · PAY202611', role: '员工本人', channel: '站内信', status: '已读', note: '已读 08:02', retry: 0 },
    { id: 'sr8', time: '2026-12-14 07:00:00', template: '系统运维通知', receiver: '李静', role: '租户管理员', channel: '站内信', status: '已送达', note: '—', retry: 0 },
    { id: 'sr9', time: '2026-12-13 16:20:33', template: '合同到期提醒（30 天）', receiver: '赵敏 · HT20241202115', role: '法人负责人', channel: '短信', status: '失败', note: '运营商返回：号码空号（E1003）', retry: 3 },
    { id: 'sr10', time: '2026-12-13 15:10:08', template: '绩效待确认提醒', receiver: '孙悦 · PF202604-006', role: '员工本人', channel: 'IM', status: '已送达', note: '—', retry: 0 },
    { id: 'sr11', time: '2026-12-13 09:15:41', template: '薪资发放失败告警', receiver: '王芳 · PAY202611-FAIL', role: '薪酬专员', channel: '短信', status: '已送达', note: '—', retry: 0 },
    { id: 'sr12', time: '2026-12-13 09:15:40', template: '薪资发放失败告警', receiver: '王芳 · PAY202611-FAIL', role: '薪酬专员', channel: 'IM', status: '已读', note: '已读 09:16，已处理 2 笔', retry: 0 },
    { id: 'sr13', time: '2026-12-12 10:00:00', template: '公告（需阅读回执）', receiver: '全体员工（128 人）· AN2026121201', role: '全体员工', channel: '站内信', status: '处理中', note: '已送达 121 / 128，待回执 96', retry: 0 },
    { id: 'sr14', time: '2026-12-12 09:40:00', template: '公告发布提醒', receiver: '全体员工（128 人）', role: '全体员工', channel: '站内信', status: '已送达', note: '—', retry: 0 }
  ]
}

const DEFAULT_MATRIX = {
  审批: [
    { name: '审批待我处理', level: 'P0', forced: true, site: true, email: true, sms: false, im: true, app: false },
    { name: '审批结果（通过 / 驳回）', level: 'P1', forced: false, site: true, email: false, sms: false, im: true, app: false },
    { name: '抄送我的', level: 'P2', forced: false, site: true, email: false, sms: false, im: false, app: false }
  ],
  合同: [
    { name: '合同到期提醒（30 / 7 / 1 天）', level: 'P0', forced: true, site: true, email: true, sms: false, im: true, app: false },
    { name: '电子签待签署', level: 'P1', forced: false, site: true, email: true, sms: false, im: true, app: false },
    { name: '合同变更 / 归档', level: 'P2', forced: false, site: true, email: false, sms: false, im: false, app: false }
  ],
  '薪酬 / 社保': [
    { name: '薪资条发放', level: 'P0', forced: true, site: true, email: true, sms: false, im: true, app: false },
    { name: '薪资发放失败', level: 'P0', forced: true, site: true, email: true, sms: true, im: true, app: false },
    { name: '社保增减员截止', level: 'P0', forced: true, site: true, email: true, sms: false, im: true, app: false },
    { name: '社保账单待确认', level: 'P1', forced: false, site: true, email: true, sms: false, im: true, app: false }
  ],
  '考勤 / 绩效': [
    { name: '考勤异常提醒', level: 'P1', forced: false, site: true, email: false, sms: false, im: true, app: false },
    { name: '绩效指标 / 分数待确认', level: 'P1', forced: false, site: true, email: false, sms: false, im: true, app: false },
    { name: '绩效结果发布', level: 'P2', forced: false, site: true, email: false, sms: false, im: false, app: false }
  ],
  '协作 / 公告 / 系统': [
    { name: '任务派发 / 被退回', level: 'P2', forced: false, site: true, email: false, sms: false, im: true, app: false },
    { name: '任务即将逾期', level: 'P1', forced: false, site: true, email: false, sms: false, im: true, app: false },
    { name: '公告（需阅读回执）', level: 'P1', forced: false, site: true, email: true, sms: false, im: false, app: false },
    { name: '公告（普通）', level: 'P3', forced: false, site: true, email: false, sms: false, im: false, app: false },
    { name: '系统运维 / 版本更新', level: 'P3', forced: false, site: true, email: false, sms: false, im: false, app: false }
  ]
}

const DEFAULT_PREFS = { dnd: true, dndStart: '22:00', dndEnd: '08:00', digest: true, digestTime: '每天 09:00', merge: true }

export const useNotifyStore = defineStore('notify', {
  state: () => ({
    messages: seedMessages(),
    archivedIds: ['m20', 'm21'],
    preset: 'key',
    matrix: JSON.parse(JSON.stringify(DEFAULT_MATRIX)),
    prefs: { ...DEFAULT_PREFS },
    templates: seedTemplates(),
    sendRecords: seedSendRecords()
  }),
  getters: {
    inboxMessages(state) {
      return state.messages.filter((m) => !state.archivedIds.includes(m.id))
    },
    unreadCount() {
      return this.inboxMessages.filter((m) => !m.read).length
    }
  },
  actions: {
    markRead(id) {
      const m = this.messages.find((x) => x.id === id)
      if (m) m.read = true
    },
    markUnread(id) {
      const m = this.messages.find((x) => x.id === id)
      if (m) m.read = false
    },
    markManyRead(ids) {
      ids.forEach((id) => {
        const m = this.messages.find((x) => x.id === id)
        if (m) m.read = true
      })
    },
    markAllRead() {
      this.inboxMessages.forEach((m) => { m.read = true })
    },
    archiveMessage(id) {
      if (!this.archivedIds.includes(id)) this.archivedIds.push(id)
    },
    restoreMessage(id) {
      this.archivedIds = this.archivedIds.filter((x) => x !== id)
    },
    saveSettings(preset, matrix, prefs) {
      this.preset = preset
      this.matrix = JSON.parse(JSON.stringify(matrix))
      if (prefs) this.prefs = { ...this.prefs, ...prefs }
    },
    resetSettings() {
      this.preset = 'key'
      this.matrix = JSON.parse(JSON.stringify(DEFAULT_MATRIX))
      this.prefs = { ...DEFAULT_PREFS }
    },
    saveTemplate(t) {
      const nowText = new Date().toISOString().slice(0, 16).replace('T', ' ')
      if (t.id) {
        const idx = this.templates.findIndex((x) => x.id === t.id)
        if (idx >= 0) this.templates[idx] = { ...this.templates[idx], ...t, upd: nowText }
        else this.templates.unshift({ ...t, upd: nowText })
      } else {
        const nid = 'NT_' + Date.now()
        this.templates.unshift({ ...t, id: nid, upd: nowText })
      }
    },
    addTemplateCopy(id) {
      const src = this.templates.find((x) => x.id === id)
      if (!src) return
      this.templates.unshift({ ...src, id: src.id + '_COPY' + (this.templates.length + 1), name: src.name + '（副本）', on: false, upd: new Date().toISOString().slice(0, 16).replace('T', ' '), ch: { ...src.ch }, roles: [...src.roles] })
    },
    toggleTemplate(id) {
      const t = this.templates.find((x) => x.id === id)
      if (t) t.on = !t.on
    },
    setTemplatesOn(ids, on) {
      this.templates.forEach((t) => { if (ids.includes(t.id)) t.on = on })
    },
    retryRecord(id) {
      const r = this.sendRecords.find((x) => x.id === id)
      if (r) {
        r.status = '已送达'
        r.note = '重试成功 · 已送达'
        r.retry += 1
      }
    },
    retryAllFailed() {
      this.sendRecords.filter((r) => r.status === '失败').forEach((r) => {
        r.status = '已送达'
        r.note = '重试成功 · 已送达'
        r.retry += 1
      })
    }
  }
})
