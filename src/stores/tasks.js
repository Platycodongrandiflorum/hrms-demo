import { defineStore } from 'pinia'

function seedTasks() {
  return [
    {
      id: 'LXA-20261210-001', title: 'Q4 季度绩效考核数据复核',
      desc: '复核各部门 Q4 绩效评分并汇总成表，输出给 HR 总监。',
      assignee: '陈嘉宁', creator: '王芳', imp: true, urg: true,
      deadline: '2026-12-15T18:00', status: 'patched', note: '', history: [], progress: 0,
      created: '2026-12-10 10:22'
    },
    {
      id: 'LXA-20261210-002', title: '新员工入职培训材料更新',
      desc: '更新 2026 版入职培训 PPT，补充企业文化与制度模块。',
      assignee: '周杰', creator: '王芳', imp: true, urg: false,
      deadline: '2026-12-18T12:00', status: 'doing', note: '', history: [], progress: 60,
      created: '2026-12-10 14:05'
    },
    {
      id: 'LXA-20261211-003', title: '企业文化墙内容策划',
      desc: '策划公司文化墙主题与内容，输出初版文案方案。',
      assignee: '林小雨', creator: '陈静', imp: false, urg: false,
      deadline: '2026-12-20T18:00', status: 'patched', note: '', history: [], progress: 0,
      created: '2026-12-11 09:40'
    },
    {
      id: 'LXA-20261211-004', title: '办公区饮水机保养合同续签',
      desc: '联系供应商续签保养合同，确认费用与周期。',
      assignee: '马超', creator: '刘洋', imp: true, urg: true,
      deadline: '2026-12-12T18:00', status: 'patched', note: '', history: [], progress: 0,
      created: '2026-12-11 16:30'
    },
    {
      id: 'LXA-20261208-005', title: '季度团建活动地点踩点',
      desc: '实地考察 3 家团建场地，输出对比与推荐。',
      assignee: '许文清', creator: '王芳', imp: false, urg: true,
      deadline: '2026-12-16T18:00', status: 'returned',
      note: '希望补充预算上限再安排踩点', history: [], progress: 0, created: '2026-12-08 11:10'
    },
    {
      id: 'LXA-20261205-006', title: '月度考勤异常数据导出',
      desc: '导出 11 月考勤异常名单并逐条核对。',
      assignee: '卢婷', creator: '陈静', imp: true, urg: true,
      deadline: '2026-12-13T18:00', status: 'done',
      note: '已导出并核对 32 条异常，明细见附件。', history: [], progress: 100, created: '2026-12-05 09:00'
    },
    {
      id: 'LXA-20261209-007', title: '办公用品季度盘点',
      desc: '盘点行政仓库存量，提交补货清单。',
      assignee: '林涛', creator: '刘洋', imp: false, urg: true,
      deadline: '2026-12-17T17:00', status: 'doing', note: '', history: [], progress: 35,
      created: '2026-12-09 15:20'
    },
    {
      id: 'LXA-20261207-008', title: '供应商年度评估资料收集',
      desc: '收集三家外包供应商的年度服务数据与评价。',
      assignee: '范志远', creator: '王芳', imp: true, urg: false,
      deadline: '2026-12-22T18:00', status: 'patched', note: '', history: [], progress: 0,
      created: '2026-12-07 13:50'
    }
  ]
}

function nowStamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export const useTaskStore = defineStore('tasks', {
  state: () => ({
    tasks: seedTasks(),
    seq: 8
  }),
  actions: {
    createTask({ title, desc, assignee, deadline, imp, urg }) {
      this.seq += 1
      const d = new Date()
      const p = (n) => String(n).padStart(2, '0')
      this.tasks.unshift({
        id: `LXA-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${String(this.seq).padStart(3, '0')}`,
        title,
        desc,
        assignee,
        creator: '我',
        imp: !!imp,
        urg: !!urg,
        deadline,
        status: 'patched',
        note: '',
        history: [],
        progress: 0,
        created: nowStamp()
      })
    },
    addHistory(id, text) {
      const t = this.tasks.find((x) => x.id === id)
      if (!t || !text) return
      if (!Array.isArray(t.history)) t.history = []
      t.history.push(text)
    },
    start(id) {
      const t = this.tasks.find((x) => x.id === id)
      if (t && t.status === 'patched') {
        t.status = 'doing'
        if (!t.progress) t.progress = 10
        this.addHistory(id, '执行人点击执行')
      }
    },
    updateTask(id, patch) {
      const t = this.tasks.find((x) => x.id === id)
      if (t) Object.assign(t, patch)
    },
    returnTask(id, reason) {
      const t = this.tasks.find((x) => x.id === id)
      if (t) {
        t.status = 'returned'
        t.note = reason
        this.addHistory(id, `执行人退回：${reason}`)
      }
    },
    complete(id, note) {
      const t = this.tasks.find((x) => x.id === id)
      if (t) {
        t.status = 'done'
        t.note = note
        t.progress = 100
        this.addHistory(id, `执行人反馈完成：${note}`)
      }
    },
    cancel(id) {
      const t = this.tasks.find((x) => x.id === id)
      if (t) t.status = 'cancelled'
    },
    reissue(id) {
      const t = this.tasks.find((x) => x.id === id)
      if (t) {
        t.status = 'patched'
        t.note = ''
        this.addHistory(id, `创建人编辑后重新派发给：${t.assignee}`)
      }
    },
    removeTask(id) {
      this.tasks = this.tasks.filter((t) => t.id !== id)
    }
  }
})
