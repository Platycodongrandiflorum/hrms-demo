// 考勤模块只读字典与确定性示例数据生成器

export const SHIFT_TYPES = ['固定班', '弹性班', '自由班', '跨天班']
export const PERIODS = {
  '2026-12': { start: '2026-12-01', end: '2026-12-31' },
  '2026-11': { start: '2026-11-01', end: '2026-11-30' },
  '2026-10': { start: '2026-10-01', end: '2026-10-31' }
}
export const TODAY = '2026-12-14'

export const SHIFT_SEED = [
  { code: 'S01', name: '标准班', start: '09:00', end: '18:00', rest: 60, type: '固定班', flex: 0, cross: false, segs: 1, status: '启用', desc: '总部职能岗标准作息', segTimes: [['09:00', '18:00']] },
  { code: 'S02', name: '早班', start: '08:00', end: '17:00', rest: 60, type: '固定班', flex: 0, cross: false, segs: 1, status: '启用', desc: '研发早班', segTimes: [['08:00', '17:00']] },
  { code: 'S03', name: '晚班', start: '13:00', end: '22:00', rest: 60, type: '固定班', flex: 0, cross: false, segs: 1, status: '启用', desc: '研发晚班', segTimes: [['13:00', '22:00']] },
  { code: 'S04', name: '夜班', start: '22:00', end: '06:00', rest: 60, type: '跨天班', flex: 0, cross: true, segs: 1, status: '启用', desc: '跨天班，考勤日归属打卡开始日', segTimes: [['22:00', '06:00']] },
  { code: 'S05', name: '弹性班', start: '09:00', end: '18:00', rest: 60, type: '弹性班', flex: 60, cross: false, segs: 1, status: '启用', desc: '上下班各可弹性 60 分钟', segTimes: [['09:00', '18:00']] },
  { code: 'S06', name: '两段班', start: '08:30', end: '20:30', rest: 120, type: '固定班', flex: 0, cross: false, segs: 2, status: '停用', desc: '上午 08:30-12:00、下午 13:00-20:30', segTimes: [['08:30', '12:00'], ['13:00', '20:30']] },
  { code: 'S07', name: '自由班', start: '—', end: '—', rest: 0, type: '自由班', flex: 0, cross: false, segs: 0, status: '启用', desc: '自由工时，不做打卡约束', segTimes: [] }
]

export const SHIFT_CYCLES_SEED = [
  { id: 'CY01', name: '做五休二', days: ['S01', 'S01', 'S01', 'S01', 'S01', 'REST', 'REST'] },
  { id: 'CY02', name: '白夜休轮转', days: ['S02', 'S04', 'REST'] },
  { id: 'CY03', name: '大小周', days: ['S01', 'S01', 'S01', 'S01', 'S01', 'S01', 'REST', 'S01', 'S01', 'S01', 'S01', 'S01', 'REST', 'REST'] }
]

export const GROUP_SEED = [
  {
    id: 1, name: '总部固定班考勤组', type: '固定班制', shift: '标准班（09:00-18:00）',
    ways: ['考勤机人脸识别', 'App 人脸识别', 'GPS 定位'], needPunch: true,
    places: ['总部大厦 A 座（有效半径 300 米）'], wifi: ['HRMS-Office'], owner: '陈静', flexible: '否',
    dayStart: '00:00', cardTypes: ['缺卡', '迟到', '早退'],
    otRule: '工作日延时加班需提前申请；休息日加班按 1:1 折算调休，法定节假日按 3 倍工资计发。',
    annualRule: '按工龄档发放法定年假；当年未休完可结转 5 天，次年 3 月 31 日失效。',
    assistants: [], defaultCycleId: '',
    lateRule: '迟到 ≤ 30 分钟记「迟到」；> 30 分钟记「严重迟到」；> 120 分钟记「旷工半天」',
    cardLimit: '每自然月 3 次',
    desc: '总部职能岗，固定 09:00-18:00，午休 60 分钟', scheduleMode: 'manual', selfSelect: false, autoMatch: false, allowSwap: true
  },
  {
    id: 2, name: '研发排班制考勤组', type: '排班制', shift: '按排班表',
    ways: ['考勤机人脸识别', 'App 人脸识别'], needPunch: true,
    places: ['研发中心 3F'], wifi: ['HRMS-Office', 'HRMS-Dev'], owner: '周敏', flexible: '否',
    dayStart: '04:00', cardTypes: ['缺卡', '迟到'],
    otRule: '排班制按排班表计算加班；夜班跨天按考勤日开始时间归属，休息日加班 1:1 折算调休。',
    annualRule: '年假按工龄发放，排班岗可提前申请年假，按排班表扣除应出勤日。',
    assistants: ['王芳'], defaultCycleId: 'CY01',
    lateRule: '迟到 ≤ 30 分钟记「迟到」；> 30 分钟记「严重迟到」；> 120 分钟记「旷工半天」',
    cardLimit: '每自然月 2 次',
    desc: '研发与销售排班岗，按排班表打卡，支持早班 / 晚班 / 夜班', scheduleMode: 'cycle', selfSelect: true, autoMatch: true, allowSwap: true
  },
  {
    id: 3, name: '高管自由工时组', type: '自由工时', shift: '不打卡',
    ways: ['免打卡'], needPunch: false, places: [], wifi: [], owner: '陈静', flexible: '是',
    dayStart: '00:00', cardTypes: [], otRule: '不适用（自由工时按审批结果记录加班）。', annualRule: '年假按法定工龄档发放。',
    assistants: [], defaultCycleId: '',
    lateRule: '不适用（自由工时不做迟到早退判定）', cardLimit: '不适用',
    desc: '总监及以上管理岗，免打卡，出勤按审批与工作日历记录', scheduleMode: 'manual', selfSelect: false, autoMatch: false, allowSwap: true
  }
]

export const SOURCE_SEED = [
  { id: 1, name: 'HRMS 移动端 App', type: '自有 App', status: '已启用', auth: '自有渠道，无需授权', scope: '总部固定班 等 2 个组', strategy: '实时上报', lastSync: '2026-12-14 09:12', today: '186 / 99.8%', evidence: '可取证', desc: '定位、WiFi、活体、设备指纹、照片全部由本地采集，判定权在我们' },
  { id: 2, name: '钉钉', type: '钉钉', status: '已启用', auth: '已授权 · 陈静 · 2027-01-31', scope: '总部固定班', strategy: '15 分钟增量', lastSync: '2026-12-14 09:15', today: '42 / 98.6%', evidence: '仅结果', desc: '多数情况只拿到「几点打了卡」，照片与定位精度不回传' },
  { id: 3, name: '企业微信', type: '企业微信', status: '即将过期', auth: '已授权（30 天后到期）· 周敏 · 2027-01-13', scope: '研发排班制', strategy: '30 分钟增量', lastSync: '2026-12-14 09:00', today: '— / —', evidence: '仅结果', desc: '授权到期后增量拉取中断，需提前续期' },
  { id: 4, name: '飞书', type: '飞书', status: '未授权', auth: '未授权', scope: '未映射', strategy: '未配置', lastSync: '—', today: '— / —', evidence: '仅结果', desc: '接入前需先完成人员映射，否则流水会全部落入「未吸收」' },
  { id: 5, name: '考勤机（中控 ZKTeco）', type: '考勤机', status: '已启用', auth: '设备密钥已配置 · 周敏', scope: '总部固定班 等 2 个组', strategy: '5 分钟轮询', lastSync: '2026-12-14 09:14', today: '63 / 100%', evidence: '可取证', desc: '4 台设备，其中 1 台离线且积压 126 条待补传' },
  { id: 6, name: '园区闸机 / 门禁', type: '闸机/门禁', status: '已启用', auth: '接口已开通 · 行政部', scope: '未映射', strategy: '事件推送', lastSync: '2026-12-14 09:13', today: '58 / 99.9%', evidence: '仅事件', desc: '门口「出」不等于下班，必须经方向归一后才能参与判定' },
  { id: 7, name: '手工补录 / 补卡', type: '手工补录', status: '已启用', auth: '系统内置，按权限开放', scope: '总部固定班 等 2 个组', strategy: '随审批通过写入', lastSync: '2026-12-14 09:20', today: '3 / 100%', evidence: '可取证', desc: '只有补卡 / 管理员修正才会写入；必须留痕：谁补、凭什么补、关联哪张单' }
]

export const LEAVE_TYPE_SEED = [
  {
    code: 'ANNUAL', name: '年假', unit: '天', minUnit: 0.5, paid: '带薪', attach: '不需要', negative: '不允许', scope: '正式员工', status: '启用',
    grantBasis: '按工龄档发放（法定口径）', grantTime: '每年 1 月 1 日一次性发放', convertRule: '按在职月数折算，最小 0.5 天',
    clearRule: '每年 1 月 1 日清零', expireRule: '可结转，上限 5 天，次年 3 月 31 日失效',
    desc: '法定年假 + 福利年假，按工龄与司龄发放',
    tiers: [['满 1 年不满 10 年', '5 天', '《职工带薪年休假条例》第三条'], ['满 10 年不满 20 年', '10 天', '同上'], ['满 20 年以上', '15 天', '同上']]
  },
  {
    code: 'COMP', name: '调休', unit: '小时', minUnit: 1, paid: '带薪', attach: '不需要', negative: '不允许', scope: '正式员工', status: '启用',
    grantBasis: '按加班时长 1:1 发放', grantTime: '加班审批通过后发放', convertRule: '按实际加班小时折算',
    clearRule: '每年 12 月 31 日清零', expireRule: '可结转，上限 40 小时，次年 3 月 31 日失效',
    desc: '加班产生的调休额度，按小时请休', tiers: []
  },
  {
    code: 'SICK', name: '病假', unit: '天', minUnit: 0.5, paid: '带薪', attach: '需要', negative: '不允许', scope: '全员', status: '启用',
    grantBasis: '不限额，按证明材料核定', grantTime: '随申请核定', convertRule: '按自然日折算',
    clearRule: '不自动清零', expireRule: '当年有效', desc: '需提供医院证明，按工龄计发工资',
    tiers: []
  },
  {
    code: 'PERSONAL', name: '事假', unit: '天', minUnit: 0.5, paid: '不带薪', attach: '不需要', negative: '不允许', scope: '全员', status: '启用',
    grantBasis: '不限额，按审批结果核定', grantTime: '随申请核定', convertRule: '按工作日折算',
    clearRule: '不结转', expireRule: '当年有效', desc: '无薪事假，从当月工资中扣除', tiers: []
  },
  {
    code: 'MARRIAGE', name: '婚假', unit: '天', minUnit: 1, paid: '带薪', attach: '需要', negative: '不允许', scope: '正式员工', status: '启用',
    grantBasis: '法定 3 天 + 地方奖励假', grantTime: '登记结婚后一年内使用', convertRule: '按自然日折算',
    clearRule: '不结转', expireRule: '登记后一年内有效', desc: '需提供结婚证', tiers: []
  },
  {
    code: 'MATERNITY', name: '产假', unit: '天', minUnit: 1, paid: '带薪', attach: '需要', negative: '不允许', scope: '女性员工', status: '启用',
    grantBasis: '法定 158 天（含奖励假）', grantTime: '预产期前 15 天起可申请', convertRule: '按自然日折算',
    clearRule: '不结转', expireRule: '生育后一年内有效', desc: '需提供生育服务单与出生医学证明', tiers: []
  },
  {
    code: 'BEREAVE', name: '丧假', unit: '天', minUnit: 1, paid: '带薪', attach: '需要', negative: '不允许', scope: '全员', status: '停用',
    grantBasis: '法定 1-3 天', grantTime: '事发后申请', convertRule: '按自然日折算',
    clearRule: '不结转', expireRule: '事发后一个月内有效', desc: '直系亲属去世可申请', tiers: []
  }
]

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function fmtDate(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function parseDate(s) {
  return new Date(`${s}T00:00:00`)
}

export function addDays(s, n) {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return fmtDate(d)
}

export function weekdayOf(s) {
  return WEEK[parseDate(s).getDay()]
}

export function isWeekend(s) {
  const wd = parseDate(s).getDay()
  return wd === 0 || wd === 6
}

export function periodDates(period) {
  const p = PERIODS[period]
  if (!p) return []
  const out = []
  let d = p.start
  while (d <= p.end) {
    out.push(d)
    d = addDays(d, 1)
  }
  return out
}

export function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function shiftHours(s) {
  if (!s || !s.segs) return 0
  const toMin = (t) => {
    const [h, m] = String(t).split(':').map(Number)
    return h * 60 + m
  }
  let total = 0
  const segs = s.segTimes && s.segTimes.length ? s.segTimes : [[s.start, s.end]]
  segs.forEach(([a, b]) => {
    let v = toMin(b) - toMin(a)
    if (v < 0) v += 1440
    total += v
  })
  total -= Number(s.rest || 0)
  return Math.max(0, Math.round((total / 60) * 10) / 10)
}

// 员工归属考勤组：管理岗进自由工时，技术部进排班组，其余固定班
export function groupIdOf(emp) {
  if (emp && emp.groupId) return Number(emp.groupId)
  if (/总监|经理|主管/.test(emp.position) || ['人力资源部', '财务部'].includes(emp.dept)) return 3
  if (['技术部', '前端组', '后端组', '测试组'].includes(emp.dept)) return 2
  return 1
}

export function buildSchedules(employees) {
  const out = {}
  for (const emp of employees) {
    const gid = groupIdOf(emp)
    const dates = periodDates('2026-12')
    for (const date of dates) {
      if (gid === 3) {
        out[`${emp.no}|${date}`] = ''
        continue
      }
      if (isWeekend(date)) {
        out[`${emp.no}|${date}`] = 'REST'
        continue
      }
      let code = 'S01'
      if (gid === 2) {
        const pool = ['S01', 'S02', 'S03', 'S04']
        code = pool[(hash(emp.no) + Number(date.slice(-2))) % pool.length]
      }
      out[`${emp.no}|${date}`] = code
    }
  }
  return out
}

export function cycleSchedule(employees, mode = 'five', offset = 0) {
  const out = {}
  const cycles = {
    five: ['S01', 'S01', 'S01', 'S01', 'S01', 'REST', 'REST'],
    dayNight: ['S02', 'S04', 'REST'],
    bigSmall: ['S01', 'S01', 'S01', 'S01', 'S01', 'S01', 'REST']
  }
  const cycle = cycles[mode] || cycles.five
  const dates = periodDates('2026-12')
  employees.forEach((emp, idx) => {
    dates.forEach((date, di) => {
      out[`${emp.no}|${date}`] = cycle[(di + offset + idx) % cycle.length]
    })
  })
  return out
}

const CHANNELS = ['考勤机 · 人脸识别', 'App · 定位围栏', '钉钉 · 定位围栏', '企业微信 · WiFi']
const RESULTS = ['正常', '正常', '正常', '正常', '正常', '正常', '迟到', '早退', '缺卡']

export function recordFor(emp, date, store) {
  const key = `${emp.no}|${date}`
  const override = store.recordOverrides[key]
  const gid = groupIdOf(emp)
  const group = store.groups.find((g) => g.id === gid) || store.groups[0]
  const code = store.schedules[key]
  const shift = store.shifts.find((s) => s.code === code)
  const weekend = isWeekend(date)

  if (override) {
    return { key, emp, date, weekday: weekdayOf(date), group, shift, ...override }
  }
  if (gid === 3) {
    return {
      key, emp, date, weekday: weekdayOf(date), group, shift: null, scheduleCode: '',
      inTime: '—', outTime: '—', channel: '免打卡', hours: 8, abnormal: '', overtime: '—', result: '免打卡', status: '无需处理', punches: []
    }
  }
  if (!code) {
    return {
      key, emp, date, weekday: weekdayOf(date), group, shift: null, scheduleCode: '',
      inTime: '—', outTime: '—', channel: '—', hours: '—', abnormal: '', overtime: '—', result: '未排班', status: '待处理', punches: []
    }
  }
  if (code === 'REST') {
    return {
      key, emp, date, weekday: weekdayOf(date), group, shift: null, scheduleCode: 'REST',
      inTime: '—', outTime: '—', channel: '—', hours: '—', abnormal: '', overtime: '—', result: '休息', status: '无需处理', punches: []
    }
  }
  const seed = hash(`${emp.no}-${date}`)
  let result = weekend ? '休息' : RESULTS[seed % RESULTS.length]
  if (weekend) result = seed % 5 === 0 ? '加班' : '休息'
  let inTime = '—'
  let outTime = '—'
  let channel = '—'
  let abnormal = ''
  let overtime = '—'
  let hours = '—'
  if (result === '正常' || result === '迟到' || result === '早退' || result === '加班') {
    const base = shift && shift.start !== '—' ? shift.start : '09:00'
    const end = shift && shift.end !== '—' ? shift.end : '18:00'
    const inMin = (parseInt(base.slice(0, 2), 10) * 60 + parseInt(base.slice(3), 10) + (result === '迟到' ? 12 + (seed % 26) : (seed % 9) - 6))
    const outMin = parseInt(end.slice(0, 2), 10) * 60 + parseInt(end.slice(3), 10) + (result === '早退' ? -(8 + (seed % 15)) : (seed % 21) + 4)
    const f = (m) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`
    inTime = f(inMin)
    outTime = f(outMin)
    channel = CHANNELS[seed % CHANNELS.length]
    hours = String(shiftHours(shift) || 8)
    if (result === '迟到') abnormal = '迟到'
    if (result === '早退') abnormal = '早退'
    if (result === '加班') overtime = `${1 + (seed % 3)} 小时`
  } else if (result === '缺卡') {
    inTime = seed % 2 ? '—' : '08:5' + (seed % 9)
    outTime = seed % 2 ? '18:2' + (seed % 9) : '—'
    channel = CHANNELS[seed % CHANNELS.length]
    abnormal = '缺卡'
  } else if (result === '未排班') {
    channel = '—'
  }
  const status = ['正常', '休息', '加班', '免打卡'].includes(result) ? '无需处理' : '待处理'
  const punches = []
  if (inTime !== '—') punches.push({ time: `${date} ${inTime}:${String(seed % 60).padStart(2, '0')}`, type: '上班', channel })
  if (outTime !== '—') punches.push({ time: `${date} ${outTime}:${String((seed + 17) % 60).padStart(2, '0')}`, type: '下班', channel })
  return { key, emp, date, weekday: weekdayOf(date), group, shift, scheduleCode: code, inTime, outTime, channel, hours, abnormal, overtime, result, status, punches }
}

export function buildPunchLog(employees, store, days = 3) {
  const rows = []
  let date = '2026-12-14'
  for (let d = 0; d < days; d++) {
    for (const emp of employees) {
      const rec = recordFor(emp, date, store)
      rec.punches.forEach((p, i) => {
        rows.push({
          id: `${date}-${emp.no}-${i}`,
          time: p.time,
          empNo: emp.no,
          name: emp.name,
          dept: emp.dept,
          group: rec.group.name,
          channel: p.channel,
          verify: p.channel.includes('人脸') ? '人脸' : '定位',
          device: p.channel.includes('考勤机') ? 'ZK-8812-003 · 研发中心 3F' : '总部大厦 A 座 · 距考勤点 42 米',
          externalId: p.channel.includes('钉钉') ? `dd-${emp.no.toLowerCase()}-${date.slice(5).replace('-', '')}` : '—',
          absorbed: '已吸收',
          type: p.type
        })
      })
    }
    date = addDays(date, -1)
  }
  return rows
}

export function leaveBalanceRows(employees) {
  return employees.map((emp) => {
    const seed = hash(emp.name)
    return {
      empNo: emp.no,
      name: emp.name,
      dept: emp.dept,
      annualTotal: 5 + (seed % 3) * 5,
      annualUsed: seed % 4,
      compTotal: (seed % 4) * 8,
      compUsed: seed % 3,
      sickUsed: seed % 2
    }
  })
}

export function csvDownload(filename, lines) {
  const blob = new Blob([`﻿${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

/* 调班申请：种子数据在初始化时抓取当日班次；已通过单会真实互换班次 */
export function buildSwapSeed(employees, schedules) {
  const find = (no) => employees.find((e) => e.no === no) || {}
  const mk = (id, applicantNo, targetNo, date, backDate, reason, status, createdAt, logTexts) => {
    const a = find(applicantNo)
    const b = find(targetNo)
    const aShift = schedules[`${applicantNo}|${date}`] || ''
    const bShift = schedules[`${targetNo}|${backDate || date}`] || ''
    return {
      id, applicant: applicantNo, applicantName: a.name || applicantNo,
      target: targetNo, targetName: b.name || targetNo,
      date, backDate, aShift, bShift, reason, status, createdAt,
      logs: logTexts.map(([at, text]) => ({ at, text }))
    }
  }
  const done = mk('DB202612001', 'E1008', 'E1015', '2026-12-16', '2026-12-19', '项目上线值班，与同事互换班次', '已通过', '2026-12-12 16:20', [
    ['2026-12-12 16:20', '吴磊发起调班申请'],
    ['2026-12-12 17:05', '邓超已确认'],
    ['2026-12-12 17:40', '排班负责人周敏审批通过，班次已互换']
  ])
  if (done.aShift && done.bShift) {
    schedules[`${done.applicant}|${done.date}`] = done.bShift
    schedules[`${done.target}|${done.backDate}`] = done.aShift
  }
  const r1 = mk('DB202612002', 'E1007', 'E1016', '2026-12-18', '', '与同事互换一天', '待对方确认', '2026-12-14 08:42', [
    ['2026-12-14 08:42', '周杰发起调班申请，等待罗晓敏确认']
  ])
  const r2 = mk('DB202612003', 'E1020', 'E1021', '2026-12-22', '2026-12-23', '家中有事，互换两天班次', '待审批', '2026-12-14 09:10', [
    ['2026-12-14 09:10', '范志远发起调班申请'],
    ['2026-12-14 09:25', '杨帆已确认，等待排班负责人审批']
  ])
  return [r2, r1, done]
}
