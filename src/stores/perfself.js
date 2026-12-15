import { defineStore } from 'pinia'

function nowStamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export const PERF_GRADES = [
  { g: 'S', name: '卓越', min: 95, max: 100, coef: '1.30', ratio: '≤ 10%', note: '超额完成，显著超出预期' },
  { g: 'A', name: '优秀', min: 90, max: 94.99, coef: '1.20', ratio: '≤ 20%', note: '超额完成关键目标' },
  { g: 'B', name: '良好', min: 80, max: 89.99, coef: '1.00', ratio: '不限', note: '达成既定目标' },
  { g: 'C', name: '待改进', min: 70, max: 79.99, coef: '0.80', ratio: '≥ 5%', note: '部分目标未达成，需改进' },
  { g: 'D', name: '不合格', min: 0, max: 69.99, coef: '0.60', ratio: '≥ 5%', note: '明显未达成目标' }
]

function seedPerf() {
  return {
    cmTask: {
      done: false,
      form: '技术部月度绩效考评表',
      cycle: '2026-12',
      timeoutDays: 3,
      fb: null,
      items: [
        { name: '需求交付及时率', type: '定量', std: '按计划上线，每延期 1 天扣 2 分', wt: 30 },
        { name: '线上故障数', type: '定量', std: 'P1 故障 0 起，每起扣 10 分', wt: 25 },
        { name: '代码评审覆盖', type: '定量', std: '评审覆盖率 ≥ 90%', wt: 20 },
        { name: '团队协作', type: '定性', std: '跨部门协作评价良好及以上', wt: 25 }
      ]
    },
    evalTask: {
      done: false,
      form: '技术部月度绩效考评表',
      cycle: '2026-12',
      note: '',
      items: [
        { name: '需求交付及时率', std: '按计划上线', wt: 30, self: null },
        { name: '线上故障数', std: 'P1 故障 0 起', wt: 25, self: null },
        { name: '代码评审覆盖', std: '覆盖率 ≥ 90%', wt: 20, self: null },
        { name: '团队协作', std: '协作评价良好及以上', wt: 25, self: null }
      ]
    },
    scoreTask: {
      done: false,
      form: '技术部月度绩效考评表',
      cycle: '2026-12',
      score: 92.4,
      grade: 'A',
      gradeName: '优秀',
      coef: 1.2,
      fb: null
    },
    results: [
      {
        id: 'r1', cycle: '2026-12', form: '技术部月度绩效考评表', score: 92.4, grade: 'A', gradeName: '优秀', coef: 1.2, status: '待确认',
        dims: [
          {
            dim: '业绩',
            items: [
              { name: '需求交付及时率', std: '按计划上线', wt: 30, self: 95, leader: 92 },
              { name: '线上故障数', std: 'P1 故障 0 起', wt: 25, self: 90, leader: 95 }
            ]
          },
          {
            dim: '能力',
            items: [
              { name: '代码评审覆盖', std: '覆盖率 ≥ 90%', wt: 20, self: 92, leader: 90 },
              { name: '团队协作', std: '协作评价良好及以上', wt: 25, self: 93, leader: 92 }
            ]
          }
        ]
      },
      {
        id: 'r2', cycle: '2026-11', form: '技术部月度绩效考评表', score: 88.6, grade: 'B', gradeName: '良好', coef: 1.0, status: '已归档',
        dims: [
          {
            dim: '业绩',
            items: [
              { name: '需求交付及时率', std: '按计划上线', wt: 30, self: 90, leader: 88 },
              { name: '线上故障数', std: 'P1 故障 0 起', wt: 25, self: 88, leader: 90 }
            ]
          },
          {
            dim: '能力',
            items: [
              { name: '代码评审覆盖', std: '覆盖率 ≥ 90%', wt: 20, self: 86, leader: 85 },
              { name: '团队协作', std: '协作评价良好及以上', wt: 25, self: 92, leader: 90 }
            ]
          }
        ]
      },
      {
        id: 'r3', cycle: '2026-10', form: '技术部月度绩效考评表', score: 85.2, grade: 'B', gradeName: '良好', coef: 1.0, status: '已归档',
        dims: [
          {
            dim: '业绩',
            items: [
              { name: '需求交付及时率', std: '按计划上线', wt: 30, self: 86, leader: 84 },
              { name: '线上故障数', std: 'P1 故障 0 起', wt: 25, self: 88, leader: 86 }
            ]
          }
        ]
      }
    ],
    feedback: [
      {
        id: 'f1', type: 'cm', cycle: '2026-12', form: '技术部月度绩效考评表', assessor: '陈静',
        text: '「线上故障数」权重 25% 偏高，建议调整为 20%，将 5% 让渡给交付及时率。',
        time: '2026-12-10 10:24', state: '反馈中', reply: '', replyTime: '', tails: []
      },
      {
        id: 'f2', type: 'score', cycle: '2026-11', form: '技术部月度绩效考评表', assessor: '陈静',
        text: '11 月「代码评审覆盖」自评 92 分，最终只计 85 分，希望核对折算口径。',
        time: '2026-12-02 09:12', state: '已处理',
        reply: '已核对：该项按覆盖率 × 分值折算，覆盖率 92% 对应 85 分，结果为正确。',
        replyTime: '2026-12-03 14:05', tails: []
      }
    ],
    seq: 2
  }
}

export const usePerfSelfStore = defineStore('perfself', {
  state: () => seedPerf(),
  getters: {
    pendingCount(state) {
      return (state.cmTask.done ? 0 : 1) + (state.evalTask.done ? 0 : 1) + (state.scoreTask.done ? 0 : 1)
    }
  },
  actions: {
    confirmIndicators() {
      this.cmTask.done = true
      this.cmTask.fb = null
    },
    updateEvalItem(index, value) {
      const item = this.evalTask.items[index]
      if (item) item.self = value === '' || value === null || Number.isNaN(Number(value)) ? null : Number(value)
    },
    saveEvalNote(note) {
      this.evalTask.note = note
    },
    submitEval(note) {
      this.evalTask.note = note
      this.evalTask.done = true
    },
    confirmScore() {
      this.scoreTask.done = true
      this.scoreTask.fb = null
      const r = this.results.find((x) => x.cycle === this.scoreTask.cycle)
      if (r) r.status = '已归档'
    },
    addFeedback(type, text) {
      this.seq += 1
      const stamp = nowStamp()
      const rec = {
        id: `f${this.seq}`,
        type,
        cycle: this.scoreTask.cycle,
        form: this.scoreTask.form,
        assessor: '陈静',
        text,
        time: stamp,
        state: type === 'cm' ? '反馈中' : '异议中',
        reply: '',
        replyTime: '',
        tails: []
      }
      this.feedback.unshift(rec)
      if (type === 'cm') this.cmTask.fb = { text, time: stamp, state: '反馈中' }
      else this.scoreTask.fb = { text, time: stamp, state: '异议中' }
      return rec
    },
    addTail(id, text) {
      const rec = this.feedback.find((f) => f.id === id)
      if (rec) rec.tails.push({ text, time: nowStamp() })
    }
  }
})
