import { defineStore } from 'pinia'
import { buildEmployees } from '@/data/seed'

function seedAnnouncements() {
  return [
    {
      id: 'n1', title: '关于 2027 年春节放假安排的通知', cat: '通知', publisher: '行政部', publishAt: '2026-12-12 09:40',
      status: '已发送', needConfirm: true, pinned: true, readCount: 96, total: 128, expiry: '2027-02-20',
      content: '根据国务院办公厅节假日安排，结合公司实际，2027 年春节放假时间为 2 月 6 日至 2 月 14 日，共 9 天。2 月 15 日（周一）正常上班。请各部门提前做好工作安排与值班排班，离岗前关闭电源、门窗，注意出行安全。'
    },
    {
      id: 'n2', title: '关于调整考勤打卡规则的通知', cat: '制度', publisher: '人力资源部', publishAt: '2026-12-08 14:10',
      status: '已发送', needConfirm: true, pinned: false, readCount: 118, total: 128, expiry: '',
      content: '自 2027 年 1 月 1 日起，全员统一使用移动端定位打卡，取消纸质补卡单。外勤人员须在客户现场 500 米范围内打卡并填写外勤说明。每月累计缺卡 2 次以上将影响当月考勤结果。'
    },
    {
      id: 'n3', title: '年度体检预约开始啦', cat: '活动', publisher: '人力资源部', publishAt: '2026-12-05 10:20',
      status: '已发送', needConfirm: false, pinned: false, readCount: 87, total: 128, expiry: '2026-12-31',
      content: '本年度员工体检已开放预约，体检机构为美年大健康（朝阳门店），预约截止 12 月 31 日。请在员工自助服务的「体检预约」入口选择日期，体检当天请空腹前往。'
    },
    {
      id: 'n4', title: '关于办公区消防演练的紧急通知', cat: '紧急', publisher: '行政部', publishAt: '2026-11-28 16:30',
      status: '已发送', needConfirm: true, pinned: true, readCount: 124, total: 128, expiry: '2026-12-05',
      content: '定于 12 月 3 日（周四）15:00 举行消防疏散演练，请全体同事务必参加。演练期间请听从楼层引导员指挥，沿安全通道有序撤离至园区东侧集合点。'
    },
    {
      id: 'n5', title: '员工关怀基金使用说明', cat: '制度', publisher: '人力资源部', publishAt: '2026-11-20 11:00',
      status: '已发送', needConfirm: false, pinned: false, readCount: 102, total: 128, expiry: '',
      content: '员工关怀基金用于员工本人及直系亲属重大疾病、意外事故等情况的一次性补助。申请须提交相关证明材料，经部门负责人、人力资源部审核后发放。'
    },
    {
      id: 'n6', title: '第四季度员工生日会通知', cat: '活动', publisher: '行政部', publishAt: '2026-11-15 09:30',
      status: '已发送', needConfirm: false, pinned: false, readCount: 110, total: 128, expiry: '2026-11-30',
      content: '第四季度员工生日会定于 11 月 28 日 16:30 在一层多功能厅举行，欢迎四季度生日同事参加，也欢迎其他同事到场祝福。'
    },
    {
      id: 'n7', title: '关于规范差旅报销流程的通知', cat: '通知', publisher: '财务部', publishAt: '2026-11-02 15:40',
      status: '已撤回', needConfirm: false, pinned: false, readCount: 43, total: 128, expiry: '',
      content: '自 11 月 1 日起差旅报销统一走线上审批，纸质发票需在出差结束后 15 个工作日内提交财务部。'
    },
    {
      id: 'n8', title: '2027 年校园招聘内推奖励方案', cat: '通知', publisher: '人力资源部', publishAt: '2026-10-25 10:00',
      status: '草稿', needConfirm: false, pinned: false, readCount: 0, total: 128, expiry: '2027-06-30',
      content: '鼓励全体员工参与 2027 届校园招聘内推，成功入职并转正的，按岗位类别给予 1000-3000 元内推奖励。'
    }
  ]
}

function seedPayroll() {
  return [
    { month: '2026-11', base: 16000, perf: 4200, allow: 1200, overtime: 800, social: 1786, fund: 797, tax: 1120, total: 22200, net: 18497, status: '已发放', payDate: '2026-12-10' },
    { month: '2026-10', base: 16000, perf: 4200, allow: 1200, overtime: 0, social: 1786, fund: 797, tax: 1200, total: 21400, net: 17617, status: '已发放', payDate: '2026-11-10' },
    { month: '2026-09', base: 16000, perf: 3900, allow: 1200, overtime: 0, social: 1786, fund: 797, tax: 986, total: 21100, net: 17531, status: '已发放', payDate: '2026-10-10' },
    { month: '2026-08', base: 16000, perf: 3900, allow: 1200, overtime: 0, social: 1786, fund: 797, tax: 986, total: 21100, net: 17531, status: '已发放', payDate: '2026-09-10' },
    { month: '2026-07', base: 16000, perf: 3900, allow: 1200, overtime: 0, social: 1786, fund: 797, tax: 986, total: 21100, net: 17531, status: '已发放', payDate: '2026-08-10' },
    { month: '2026-06', base: 16000, perf: 3900, allow: 1200, overtime: 0, social: 1786, fund: 797, tax: 986, total: 21100, net: 17531, status: '已发放', payDate: '2026-07-10' }
  ]
}

function seedAttRecords() {
  return [
    { date: '2026-12-14', on: '08:52', off: '', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-12-11', on: '08:48', off: '18:10', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-12-10', on: '09:12', off: '18:05', loc: '北京市 · 朝阳区 · 望京', status: '迟到', note: '迟到 12 分钟' },
    { date: '2026-12-09', on: '08:50', off: '18:02', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-12-08', on: '09:03', off: '17:40', loc: '北京市 · 朝阳区 · 望京', status: '早退', note: '早退 20 分钟' },
    { date: '2026-12-07', on: '08:45', off: '18:20', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-12-04', on: '09:30', off: '17:20', loc: '北京市 · 海淀区 · 中关村', status: '外勤', note: '客户现场拜访' },
    { date: '2026-12-03', on: '08:55', off: '18:06', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-12-02', on: '08:51', off: '18:01', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-12-01', on: '08:49', off: '18:09', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' },
    { date: '2026-11-30', on: '08:53', off: '', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '下班未打卡' },
    { date: '2026-11-27', on: '08:47', off: '18:15', loc: '北京市 · 朝阳区 · 望京', status: '正常', note: '' }
  ]
}

export const useRelationStore = defineStore('relation', {
  state: () => {
    const emp = buildEmployees()[0]
    return {
      announcements: seedAnnouncements(),
      myReadIds: ['n3', 'n5'],
      profile: {
        name: emp.name,
        no: emp.no,
        dept: emp.dept,
        position: emp.position,
        status: emp.status,
        hireDate: emp.hireDate,
        gender: emp.gender,
        idCard: '310104199203158816',
        birthDate: '1992-03-15',
        nation: '汉族',
        nativePlace: '江苏 · 南京',
        politics: '群众',
        marriage: '已婚',
        education: '本科',
        major: '计算机科学与技术',
        school: '南京理工大学',
        phone: '138****5612',
        emergency: '陈国强（配偶）138****9876',
        address: '北京市朝阳区望京西园三区 3 栋 502',
        bank: '6217 **** **** 5678 9',
        skills: 'Vue 3、TypeScript、前端工程化'
      },
      attachments: [
        { id: 'a1', name: '身份证', status: '已上传', date: '2026-05-11' },
        { id: 'a2', name: '学位证', status: '已上传', date: '2026-05-11' },
        { id: 'a3', name: '毕业证', status: '已上传', date: '2026-05-11' },
        { id: 'a4', name: '体检报告', status: '待补传', date: '' },
        { id: 'a5', name: '离职证明', status: '待补传', date: '' }
      ],
      otherFiles: [{ id: 'o1', name: '职称证书（中级）.pdf', size: '856 KB', date: '2026-05-11' }],
      payroll: seedPayroll(),
      attendance: {
        today: '2026-12-14',
        clockIn: '08:52',
        clockOut: '',
        summary: { attend: 10, late: 0, early: 0, missing: 1, leave: '1 天' },
        records: seedAttRecords(),
        location: '北京市 · 朝阳区 · 望京'
      }
    }
  },
  getters: {
    unreadAnnouncements(state) {
      return state.announcements.filter((a) => a.status === '已发送' && a.needConfirm && !state.myReadIds.includes(a.id))
    }
  },
  actions: {
    saveAnnouncement(a) {
      if (a.id) {
        const idx = this.announcements.findIndex((x) => x.id === a.id)
        if (idx >= 0) this.announcements[idx] = { ...this.announcements[idx], ...a }
      } else {
        this.announcements.unshift({ ...a, id: 'n' + Date.now(), readCount: 0, total: 128 })
      }
    },
    withdrawAnnouncement(id) {
      const a = this.announcements.find((x) => x.id === id)
      if (a) a.status = '已撤回'
    },
    removeAnnouncement(id) {
      this.announcements = this.announcements.filter((x) => x.id !== id)
    },
    markRead(id) {
      if (!this.myReadIds.includes(id)) this.myReadIds.push(id)
      const a = this.announcements.find((x) => x.id === id)
      if (a && a.readCount < a.total) a.readCount += 1
    },
    saveProfile(patch) {
      this.profile = { ...this.profile, ...patch }
    },
    clockIn() {
      const now = new Date()
      const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      if (!this.attendance.clockIn) this.attendance.clockIn = t
      const r = this.attendance.records?.find((x) => x.date === this.attendance.today)
      if (r && !r.on) r.on = t
    },
    clockOut() {
      const now = new Date()
      this.attendance.clockOut = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const r = this.attendance.records?.find((x) => x.date === this.attendance.today)
      if (r && !r.off) r.off = this.attendance.clockOut
    },
    uploadAttachment(id) {
      const a = this.attachments.find((x) => x.id === id)
      if (a) {
        a.status = '已上传'
        a.date = new Date().toISOString().slice(0, 10)
      }
    }
  }
})
