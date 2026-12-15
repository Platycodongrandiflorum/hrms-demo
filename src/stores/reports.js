import { defineStore } from 'pinia'

function seedReports() {
  const list = [
    {
      id: 1, type: 'daily', title: '2026-12-12-日报', date: '2026-12-12', month: '2026-12',
      receiver: '陈静', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-12-12 18:30',
      main: '1. 完成招聘看板页面联调\n2. 修复排班日历显示问题\n3. 跟进考勤接口联调',
      next: '1. 启动员工异动模块设计\n2. 梳理审批异常场景',
      problem: '考勤接口超时配置默认值待确认',
      attachment: '排班问题清单.xlsx'
    },
    {
      id: 2, type: 'daily', title: '2026-12-11-日报', date: '2026-12-11', month: '2026-12',
      receiver: '陈静', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-12-11 17:50',
      main: '1. 完成花名册导入功能开发\n2. 修复批量异动状态更新\n3. 补充单元测试',
      next: '1. 继续审批流程联调\n2. 修复导入校验问题',
      problem: '无',
      attachment: ''
    },
    {
      id: 3, type: 'daily', title: '2026-12-10-日报', date: '2026-12-10', month: '2026-12',
      receiver: '陈静', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-12-10 18:10',
      main: '1. 完成薪酬接口联调\n2. 薪资账单分页优化\n3. 处理 2 个线上工单',
      next: '1. 处理待办任务\n2. 准备评审材料',
      problem: '联调环境偶发超时',
      attachment: ''
    },
    {
      id: 4, type: 'daily', title: '2026-12-09-日报', date: '2026-12-09', month: '2026-12',
      receiver: '陈静', submitter: '陈嘉宁', status: '草稿', submitAt: '',
      main: '1. 完成合同模板模块开发\n2. 编写接口文档',
      next: '1. 继续接口联调\n2. 修复测试问题',
      problem: '无',
      attachment: ''
    },
    {
      id: 5, type: 'weekly', title: '2026年第50周-周报', date: '2026-12-11', month: '2026-12',
      receiver: '陈静', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-12-11 17:00',
      main: '1. 完成招聘管理模块评审\n2. 修复考勤日历显示问题\n3. 完成 5 个接口联调',
      next: '1. 启动员工关系模块\n2. 准备技术评审',
      problem: '审批超时配置待确认',
      attachment: '本周进展汇报.pdf'
    },
    {
      id: 6, type: 'weekly', title: '2026年第49周-周报', date: '2026-12-04', month: '2026-12',
      receiver: '陈静', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-12-04 17:20',
      main: '1. 完成基础页面搭建\n2. 完成数据库表结构设计\n3. 输出接口文档初稿',
      next: '1. 继续审批模块开发\n2. 准备评审文档',
      problem: '无',
      attachment: ''
    },
    {
      id: 7, type: 'monthly', title: '2026年11月-月报', date: '2026-11-30', month: '2026-11',
      receiver: '王芳', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-11-30 11:00',
      main: '1. 完成审批管理模块开发\n2. 完成合同中心功能设计\n3. 修复 10+ 个前端问题\n4. 参与三次技术评审',
      next: '1. 启动 12 月迭代\n2. 持续优化性能',
      problem: '超时配置待确认',
      attachment: ''
    },
    {
      id: 8, type: 'monthly', title: '2026年10月-月报', date: '2026-10-31', month: '2026-10',
      receiver: '王芳', submitter: '陈嘉宁', status: '已提交', submitAt: '2026-10-31 10:30',
      main: '1. 完成需求分析\n2. 完成开发环境搭建\n3. 完成核心表结构设计\n4. 输出技术方案文档',
      next: '1. 进入正式开发\n2. 按迭代计划推进',
      problem: '无',
      attachment: ''
    },
    {
      id: 9, type: 'daily', title: '2026-12-12-日报', date: '2026-12-12', month: '2026-12',
      receiver: '王芳', submitter: '林小雨', status: '已提交', submitAt: '2026-12-12 17:40',
      main: '1. 处理客户反馈问题\n2. 更新项目进度表\n3. 参加部门周例会',
      next: '1. 继续跟进项目进度',
      problem: '无',
      attachment: ''
    },
    {
      id: 10, type: 'daily', title: '2026-12-11-日报', date: '2026-12-11', month: '2026-12',
      receiver: '王芳', submitter: '林小雨', status: '已提交', submitAt: '2026-12-11 18:00',
      main: '1. 完成活动数据报表\n2. 修复两个数据展示问题',
      next: '1. 继续报表优化\n2. 处理遗留问题',
      problem: '数据源连接不稳定',
      attachment: ''
    },
    {
      id: 11, type: 'weekly', title: '2026年第50周-周报', date: '2026-12-11', month: '2026-12',
      receiver: '王芳', submitter: '周杰', status: '已提交', submitAt: '2026-12-11 16:30',
      main: '1. 完成前端组件库升级\n2. 修复 6 个兼容性问题\n3. 输出组件使用说明',
      next: '1. 继续性能优化\n2. 支持业务联调',
      problem: '部分旧页面需要回归测试',
      attachment: ''
    },
    {
      id: 12, type: 'daily', title: '2026-12-12-日报', date: '2026-12-12', month: '2026-12',
      receiver: '陈静', submitter: '许文清', status: '已提交', submitAt: '2026-12-12 18:05',
      main: '1. 完成客户回访 8 家\n2. 整理续约意向清单',
      next: '1. 跟进重点客户续约',
      problem: '两家客户对服务价格有异议',
      attachment: '客户回访记录.xlsx'
    },
    {
      id: 13, type: 'monthly', title: '2026年11月-月报', date: '2026-11-30', month: '2026-11',
      receiver: '陈静', submitter: '卢婷', status: '已提交', submitAt: '2026-11-30 15:20',
      main: '1. 完成测试用例编写\n2. 执行三轮回归测试\n3. 跟踪缺陷修复',
      next: '1. 补充自动化用例\n2. 支持版本上线',
      problem: '部分缺陷修复周期偏长',
      attachment: ''
    }
  ]
  const ccMap = { 1: ['李静'], 5: ['王芳'], 7: ['李强', '李静'], 9: ['陈静'], 12: ['李静'] }
  list.forEach((r) => {
    r.cc = ccMap[r.id] ? [...ccMap[r.id]] : []
    r.attachments = r.attachment ? [{ name: r.attachment, size: '—' }] : []
  })
  return list
}

export const REPORT_TYPES = [
  { key: 'daily', label: '日报' },
  { key: 'weekly', label: '周报' },
  { key: 'monthly', label: '月报' }
]

export const REPORT_PEOPLE = [
  { id: 'u3', name: '陈静', title: '直属上级' },
  { id: 'u4', name: '李强', title: '部门负责人' },
  { id: 'u5', name: '李静', title: 'HRBP' },
  { id: 'u6', name: '王芳', title: 'HR 总监' }
]

export const RECEIVERS = REPORT_PEOPLE.map((p) => p.name)

export const useReportStore = defineStore('reports', {
  state: () => ({
    reports: seedReports(),
    seq: 13
  }),
  actions: {
    addReport(payload) {
      this.seq += 1
      const report = {
        id: this.seq,
        submitter: '我',
        attachment: '',
        cc: [],
        attachments: [],
        ...payload
      }
      this.reports.unshift(report)
      return report
    },
    updateReport(id, patch) {
      const r = this.reports.find((x) => x.id === id)
      if (r) Object.assign(r, patch)
    },
    removeReport(id) {
      this.reports = this.reports.filter((r) => r.id !== id)
    }
  }
})
