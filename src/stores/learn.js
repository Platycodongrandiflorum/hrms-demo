import { defineStore } from 'pinia'

function questions(prefix, withSubjective = false) {
  const list = [
    {
      type: '单选题',
      score: 20,
      q: '关于培训需求分析，下列说法正确的是？',
      opts: ['只由人力资源部决定', '应结合岗位要求与绩效差距确定', '仅参考员工个人意愿', '每年固定开展一次即可'],
      answer: 1
    },
    {
      type: '单选题',
      score: 20,
      q: '课程学习记录的进度通常以什么为依据？',
      opts: ['登录次数', '已完成章节占比', '考试成绩', '报名时间'],
      answer: 1
    },
    {
      type: '多选题',
      score: 20,
      q: '以下属于有效培训评估维度的有？',
      opts: ['反应层：学员满意度', '学习层：知识掌握', '行为层：工作行为改变', '结果层：业务指标改善'],
      answer: [0, 1, 2, 3]
    },
    {
      type: '判断题',
      score: 20,
      q: '员工完成必修课程后，系统可以自动颁发电子证书。',
      opts: ['正确', '错误'],
      answer: 0
    }
  ]
  if (withSubjective) {
    list.push({
      type: '简答题',
      score: 20,
      q: '请简述你所在岗位本年度最需要提升的一项能力，并说明计划如何提升。',
      opts: [],
      answer: '明确一项与岗位相关的核心能力，说明差距来源，并给出可执行的提升计划与时间安排。'
    })
  } else {
    list.push({
      type: '单选题',
      score: 20,
      q: `${prefix}相关制度中，培训档案的保存期限一般为？`,
      opts: ['1 年', '2 年', '不少于 3 年', '无需保存'],
      answer: 2
    })
  }
  return list
}

export const useLearnStore = defineStore('learn', {
  state: () => ({
    categories: [
      { id: 'a1', name: '人力资源三级', desc: '人力资源方向认证课程', status: '启用', created: '2026-05-10' },
      { id: 'a2', name: '电工', desc: '电工操作与安全', status: '启用', created: '2026-05-12' },
      { id: 'a3', name: '办公技能', desc: '公文、Excel 等通用办公', status: '启用', created: '2026-06-01' },
      { id: 'a4', name: '安全管理', desc: '安全生产类课程', status: '启用', created: '2026-06-08' },
      { id: 'a5', name: '合规培训', desc: '合规与风控课程', status: '启用', created: '2026-07-15' }
    ],
    courses: [
      {
        id: 'c1', name: '人力资源专业能力三级', cat: '人力资源三级', lecturer: '张敏', status: '已发布', certRule: true,
        desc: '面向人力资源三级职业认证的系统课程，覆盖规划、招聘、培训与绩效四大模块。',
        createdAt: '2026-08-02',
        chapters: [
          { title: '第一章 人力资源规划', uploaded: true },
          { title: '第二章 招聘与配置', uploaded: true },
          { title: '第三章 培训与开发', uploaded: false }
        ]
      },
      {
        id: 'c2', name: '高低压电工操作规范', cat: '电工', lecturer: '李强', status: '已发布', certRule: true,
        desc: '电工岗位安全操作与规范培训，含带电作业与应急处置。',
        createdAt: '2026-08-06',
        chapters: [
          { title: '第 1 节 电工基础', uploaded: true },
          { title: '第 2 节 安全操作', uploaded: false },
          { title: '第 3 节 应急处理', uploaded: false }
        ]
      },
      {
        id: 'c3', name: '公文写作与办公协作', cat: '办公技能', lecturer: '王丽', status: '已发布', certRule: false,
        desc: '提升员工公文规范、会议纪要与跨部门协作能力。',
        createdAt: '2026-08-12',
        chapters: [
          { title: 'PART1 公文规范', uploaded: true },
          { title: 'PART2 会议纪要', uploaded: true },
          { title: 'PART3 邮件写作', uploaded: false }
        ]
      },
      {
        id: 'c4', name: '安全生产与应急演练', cat: '安全管理', lecturer: '陈刚', status: '已发布', certRule: true,
        desc: '全员安全生产必修课程，覆盖隐患排查与应急演练。',
        createdAt: '2026-08-18',
        chapters: [
          { title: '模块一 隐患排查', uploaded: true },
          { title: '模块二 应急演练', uploaded: false }
        ]
      },
      {
        id: 'c5', name: '新员工入职引导', cat: '人力资源三级', lecturer: '系统', status: '草稿', certRule: false,
        desc: '新入职员工必修引导课程，介绍企业文化与基本制度。',
        createdAt: '2026-09-01',
        chapters: []
      },
      {
        id: 'c6', name: 'Excel 数据处理进阶', cat: '办公技能', lecturer: '周敏', status: '已发布', certRule: false,
        desc: '透视表、常用函数与数据可视化实操。',
        createdAt: '2026-09-08',
        chapters: [
          { title: '01 数据清洗', uploaded: true },
          { title: '02 透视表', uploaded: true },
          { title: '03 图表表达', uploaded: true }
        ]
      },
      {
        id: 'c7', name: '反舞弊与商业合规', cat: '合规培训', lecturer: '孙倩', status: '已发布', certRule: true,
        desc: '识别商业贿赂、利益冲突与数据合规风险，全员年度必修。',
        createdAt: '2026-09-15',
        chapters: [
          { title: '第 1 章 舞弊识别', uploaded: true },
          { title: '第 2 章 合规红线', uploaded: true }
        ]
      },
      {
        id: 'c8', name: '劳务派遣用工合规', cat: '合规培训', lecturer: '孙倩', status: '已发布', certRule: true,
        desc: '派遣三性、用工比例与退回机制的业务操作边界。',
        createdAt: '2026-10-09',
        chapters: [
          { title: '第 1 章 三性岗位', uploaded: true },
          { title: '第 2 章 用工比例', uploaded: true },
          { title: '第 3 章 退回机制', uploaded: false }
        ]
      },
      {
        id: 'c9', name: '客户服务沟通技巧', cat: '办公技能', lecturer: '刘洋', status: '已发布', certRule: false,
        desc: '服务场景下的倾听、表达与投诉处理。',
        createdAt: '2026-10-20',
        chapters: [
          { title: '01 有效倾听', uploaded: true },
          { title: '02 投诉处理', uploaded: true }
        ]
      }
    ],
    myLearning: [
      { courseId: 'c1', progress: 60, last: '2026-12-10', done: false },
      { courseId: 'c3', progress: 100, last: '2026-11-28', done: true },
      { courseId: 'c6', progress: 30, last: '2026-12-08', done: false },
      { courseId: 'c7', progress: 100, last: '2026-12-01', done: true }
    ],
    exams: [
      {
        id: 'e1', name: '人力资源三级·阶段考核', courseId: 'c1', status: '已发布', passScore: 60,
        start: '2026-12-08 09:00', end: '2026-12-20 18:00', duration: 60, minutes: 60, cert: true,
        person: '全部员工（26 人）', examCert: { threshold: 80, template: 'ct2' },
        questions: questions('人力资源')
      },
      {
        id: 'e2', name: '电工操作安全考试', courseId: 'c2', status: '已发布', passScore: 60,
        start: '2026-12-01 09:00', end: '2026-12-31 18:00', duration: 45, minutes: 45, cert: false,
        person: '按部门：工程部（8 人）',
        questions: questions('电工', true)
      },
      {
        id: 'e3', name: '公文写作测评', courseId: 'c3', status: '已停用', passScore: 60,
        start: '2026-11-18 09:00', end: '2026-11-20 18:00', duration: 40, minutes: 40, cert: false,
        person: '全部员工（26 人）',
        questions: questions('公文', true)
      },
      {
        id: 'e4', name: '年度合规考试', courseId: 'c7', status: '待发布', passScore: 70,
        start: '2027-01-05 09:00', end: '2027-01-15 18:00', duration: 60, minutes: 60, cert: true,
        person: '全部员工（26 人）', examCert: { threshold: 85, template: 'ct2' },
        questions: questions('合规')
      },
      {
        id: 'e5', name: '新员工入职测评', courseId: 'c5', status: '已发布', passScore: 60,
        start: '2026-12-01 09:00', end: '2027-01-31 18:00', duration: 30, minutes: 30, cert: false,
        person: '按部门：人力资源部（6 人）',
        questions: questions('入职')
      }
    ],
    examRecords: [
      { id: 'r01', examId: 'e1', employee: '王小明', dept: '产品中心', score: 92, status: '已评', submittedAt: '2026-12-09 10:32', answers: [] },
      { id: 'r02', examId: 'e1', employee: '李芳', dept: '人力资源部', score: 71, status: '已评', submittedAt: '2026-12-09 10:41', answers: [] },
      { id: 'r03', examId: 'e1', employee: '赵雷', dept: '财务部', score: 54, status: '已评', submittedAt: '2026-12-09 10:55', answers: [] },
      { id: 'r04', examId: 'e1', employee: '陈静', dept: '人力资源部', score: 86, status: '已评', submittedAt: '2026-12-09 11:03', answers: [] },
      { id: 'r05', examId: 'e2', employee: '孙勇', dept: '工程部', score: 60, status: '待阅卷', submittedAt: '2026-12-10 09:12', answers: [], subjectiveScore: 0, objectiveScore: 60, subjectiveQ: '简述电工带电作业前的安全要点，并说明隐患排查的闭环流程。', subjectiveA: '先验电、挂牌、佩戴绝缘防护，确认无电后作业；隐患排查按风险辨识、制定措施、整改复查的流程闭环。' },
      { id: 'r06', examId: 'e2', employee: '钱进', dept: '工程部', score: 48, status: '待阅卷', submittedAt: '2026-12-10 09:20', answers: [], subjectiveScore: 0, objectiveScore: 48, subjectiveQ: '简述电工带电作业前的安全要点，并说明隐患排查的闭环流程。', subjectiveA: '先断电再作业，排查后记录并上报。' },
      { id: 'r07', examId: 'e3', employee: '王小明', dept: '产品中心', score: 78, status: '已评', submittedAt: '2026-11-20 15:22', answers: [] },
      { id: 'r08', examId: 'e3', employee: '李明', dept: '行政部', score: 82, status: '已评', submittedAt: '2026-11-20 15:40', answers: [] }
    ],
    myExamRecords: [
      { id: 'm01', examId: 'e1', score: 76, status: '已评', submittedAt: '2026-12-09 14:20', passed: true },
      { id: 'm02', examId: 'e3', score: 78, status: '已评', submittedAt: '2026-11-20 15:10', passed: true }
    ],
    certTemplates: [
      { id: 'ct1', name: '课程完成证书', title: '荣誉证书', enabled: true, rule: '完成课程后自动颁发', issued: 36, color: 'blue' },
      { id: 'ct2', name: '考试合格证书', title: '结业证书', enabled: true, rule: '考试达到分数线后自动颁发', issued: 18, color: 'gold' },
      { id: 'ct3', name: '优秀学员证书', title: '优秀学员', enabled: false, rule: '综合评分排名前 10% 颁发', issued: 0, color: 'green' }
    ],
    myCerts: [
      { id: 'mc1', templateId: 'ct1', name: '课程完成证书', title: '荣誉证书', course: '公文写作与办公协作', date: '2026-11-28', no: 'CERT-2026-1128-013' },
      { id: 'mc2', templateId: 'ct2', name: '考试合格证书', title: '结业证书', course: '人力资源专业能力三级', date: '2026-12-09', no: 'CERT-2026-1209-007' }
    ]
  }),
  getters: {
    courseById: (state) => (id) => state.courses.find((c) => c.id === id),
    categoryCount: (state) => (name) => state.courses.filter((c) => c.cat === name).length
  },
  actions: {
    saveCourse(data, id) {
      if (id) {
        const idx = this.courses.findIndex((c) => c.id === id)
        if (idx >= 0) this.courses[idx] = { ...this.courses[idx], ...data }
      } else {
        const max = this.courses.reduce((m, c) => Math.max(m, Number(c.id.slice(1))), 0)
        this.courses.unshift({
          ...data,
          id: `c${max + 1}`,
          createdAt: new Date().toISOString().slice(0, 10)
        })
      }
    },
    setCourseStatus(id, status) {
      const c = this.courses.find((x) => x.id === id)
      if (c) c.status = status
    },
    removeCourse(id) {
      this.courses = this.courses.filter((c) => c.id !== id)
      this.myLearning = this.myLearning.filter((r) => r.courseId !== id)
      this.exams = this.exams.filter((e) => e.courseId !== id)
    },
    saveCategory(data, id) {
      if (id) {
        const c = this.categories.find((x) => x.id === id)
        if (c) Object.assign(c, data)
      } else {
        const max = this.categories.reduce((m, c) => Math.max(m, Number(c.id.slice(1))), 0)
        this.categories.push({ ...data, id: `a${max + 1}`, status: '启用', created: new Date().toISOString().slice(0, 10) })
      }
    },
    removeCategory(id) {
      this.categories = this.categories.filter((c) => c.id !== id)
    },
    startLearning(courseId) {
      const rec = this.myLearning.find((r) => r.courseId === courseId)
      if (rec) {
        rec.last = new Date().toISOString().slice(0, 10)
        return rec
      }
      const row = { courseId, progress: 0, last: new Date().toISOString().slice(0, 10), done: false }
      this.myLearning.unshift(row)
      return row
    },
    bumpProgress(courseId, step = 20) {
      const rec = this.startLearning(courseId)
      rec.progress = Math.min(100, rec.progress + step)
      rec.last = new Date().toISOString().slice(0, 10)
      if (rec.progress >= 100) rec.done = true
      return rec
    },
    completeCourse(courseId) {
      const rec = this.startLearning(courseId)
      rec.progress = 100
      rec.done = true
      rec.last = new Date().toISOString().slice(0, 10)
      const course = this.courseById(courseId)
      if (!course) return null
      if (course.certRule) {
        const exists = this.myCerts.some((c) => c.course === course.name && c.name === '课程完成证书')
        if (!exists) {
          const tpl = this.certTemplates.find((t) => t.id === 'ct1')
          if (tpl) tpl.issued += 1
          const cert = {
            id: `mc${Date.now()}`,
            templateId: 'ct1',
            name: '课程完成证书',
            title: '荣誉证书',
            course: course.name,
            date: new Date().toISOString().slice(0, 10),
            no: `CERT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(this.myCerts.length + 1).padStart(3, '0')}`
          }
          this.myCerts.unshift(cert)
          return cert
        }
      }
      return null
    },
    submitExam(examId, answers) {
      const exam = this.exams.find((e) => e.id === examId)
      if (!exam) return null
      let score = 0
      let hasSubjective = false
      let subIdx = -1
      exam.questions.forEach((q, i) => {
        if (q.type === '简答题' || q.type === '论述题') {
          hasSubjective = true
          if (subIdx < 0) subIdx = i
          return
        }
        const a = answers[i]
        if (q.type === '多选题') {
          const want = [...q.answer].sort().join(',')
          const got = [...(a || [])].sort().join(',')
          if (want === got) score += q.score
        } else if (String(a) === String(q.answer)) {
          score += q.score
        }
      })
      const passed = !hasSubjective && score >= exam.passScore
      const subQ = subIdx >= 0 ? exam.questions[subIdx] : null
      const rec = {
        id: `m${Date.now()}`,
        examId,
        score: hasSubjective ? score : score,
        status: hasSubjective ? '待阅卷' : '已评',
        submittedAt: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-'),
        passed,
        objectiveScore: score,
        subjectiveScore: 0,
        subjectiveQ: subQ ? subQ.q : '',
        subjectiveA: subQ ? String(answers[subIdx] ?? '') : '',
        answers: Array.isArray(answers) ? [...answers] : []
      }
      this.myExamRecords.unshift(rec)
      this.examRecords.unshift({ ...rec, id: `r${Date.now()}`, employee: '我', dept: '—', answers })
      const certLine = exam.examCert?.threshold
      if (passed && exam.cert && (certLine == null || score >= certLine)) this.issueExamCert(exam)
      return rec
    },
    issueExamCert(exam) {
      const exists = this.myCerts.some((c) => c.course === this.courseById(exam.courseId)?.name && c.name === '考试合格证书')
      if (exists) return null
      const tpl = this.certTemplates.find((t) => t.id === 'ct2')
      if (tpl) tpl.issued += 1
      const cert = {
        id: `mc${Date.now()}`,
        templateId: 'ct2',
        name: '考试合格证书',
        title: '结业证书',
        course: this.courseById(exam.courseId)?.name || exam.name,
        date: new Date().toISOString().slice(0, 10),
        no: `CERT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(this.myCerts.length + 1).padStart(3, '0')}`
      }
      this.myCerts.unshift(cert)
      return cert
    },
    saveExam(data, id) {
      if (id) {
        const idx = this.exams.findIndex((e) => e.id === id)
        if (idx >= 0) this.exams[idx] = { ...this.exams[idx], ...data }
      } else {
        const max = this.exams.reduce((m, e) => Math.max(m, Number(e.id.slice(1))), 0)
        this.exams.unshift({
          ...data,
          id: `e${max + 1}`,
          questions: data.questions || questions('新考试'),
          subjective: (data.questions || []).filter((q) => q.type === '简答题' || q.type === '论述题').length
        })
      }
    },
    publishExam(id, status) {
      const e = this.exams.find((x) => x.id === id)
      if (e) e.status = status
    },
    removeExam(id) {
      this.exams = this.exams.filter((e) => e.id !== id)
    },
    gradeRecord(recordId, subjectiveScore) {
      const rec = this.examRecords.find((r) => r.id === recordId)
      if (!rec) return null
      const exam = this.exams.find((e) => e.id === rec.examId)
      rec.subjectiveScore = Number(subjectiveScore) || 0
      rec.score = (rec.objectiveScore || 0) + rec.subjectiveScore
      rec.status = '已评'
      if (exam) rec.passed = rec.score >= exam.passScore
      if (rec.employee === '我') {
        const my =
          this.myExamRecords.find(
            (r) => r.examId === rec.examId && r.status === '待阅卷' && r.submittedAt === rec.submittedAt
          ) || this.myExamRecords.find((r) => r.examId === rec.examId && r.status === '待阅卷')
        if (my) {
          my.objectiveScore = rec.objectiveScore ?? my.objectiveScore
          my.subjectiveScore = rec.subjectiveScore
          my.subjectiveQ = rec.subjectiveQ || my.subjectiveQ
          my.subjectiveA = rec.subjectiveA ?? my.subjectiveA
          my.answers = Array.isArray(rec.answers) ? [...rec.answers] : my.answers
          my.score = rec.score
          my.status = '已评'
          my.passed = exam ? rec.score >= exam.passScore : rec.score >= 60
        }
      }
      return { rec, exam }
    },
    markMyExam(recordId, subjectiveScore) {
      const rec = this.myExamRecords.find((r) => r.id === recordId)
      if (!rec) return null
      const exam = this.exams.find((e) => e.id === rec.examId)
      rec.score = (rec.objectiveScore || 0) + Number(subjectiveScore || 0)
      rec.status = '已评'
      rec.passed = exam ? rec.score >= exam.passScore : false
      return rec
    },
    saveCert(data, id) {
      if (id) {
        const c = this.certTemplates.find((x) => x.id === id)
        if (c) Object.assign(c, data)
      } else {
        const max = this.certTemplates.reduce((m, c) => Math.max(m, Number(c.id.slice(2))), 0)
        this.certTemplates.push({ ...data, id: `ct${max + 1}`, issued: 0, enabled: false })
      }
    },
    toggleCert(id) {
      const c = this.certTemplates.find((x) => x.id === id)
      if (c) c.enabled = !c.enabled
    },
    removeCert(id) {
      this.certTemplates = this.certTemplates.filter((x) => x.id !== id)
    }
  }
})
