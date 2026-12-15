import { defineStore } from 'pinia'
import {
  CERT_TYPES, COURSES, INSTRUCTORS, PLANS, PROJECTS, PAYROLLS,
  NEEDS, CLASSES, ENROLLS, CERTS, PERSONS, BEVENTS, SETTLES
} from '@/data/training'

const clone = (x) => JSON.parse(JSON.stringify(x))

function pad(n, w = 2) {
  return String(n).padStart(w, '0')
}

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100

function iitOf(gross) {
  const g = Number(gross) || 0
  if (g <= 800) return 0
  const taxable = g <= 4000 ? g - 800 : round2(g * 0.8)
  let tax
  if (taxable <= 20000) tax = taxable * 0.2
  else if (taxable <= 50000) tax = taxable * 0.3 - 2000
  else tax = taxable * 0.4 - 7000
  return round2(Math.max(0, tax))
}

const SRC_OF_BIZ = { 外包服务: '外包方案服务项', 劳务派遣: '派遣方案服务项', 培训服务: '培训方案服务项' }

export const useTrainingStore = defineStore('training', {
  state: () => ({
    certTypes: clone(CERT_TYPES),
    courses: clone(COURSES),
    instructors: clone(INSTRUCTORS),
    plans: clone(PLANS),
    projects: clone(PROJECTS),
    payrolls: clone(PAYROLLS),
    needs: clone(NEEDS),
    classes: clone(CLASSES),
    enrolls: clone(ENROLLS),
    certs: clone(CERTS),
    persons: clone(PERSONS),
    events: clone(BEVENTS),
    settles: clone(SETTLES)
  }),
  getters: {
    planById: (s) => (id) => s.plans.find((p) => p.id === id),
    courseById: (s) => (id) => s.courses.find((c) => c.id === id),
    instructorById: (s) => (id) => s.instructors.find((i) => i.id === id),
    projectById: (s) => (id) => s.projects.find((p) => p.id === id),
    classById: (s) => (id) => s.classes.find((c) => c.id === id),
    settleById: (s) => (id) => s.settles.find((x) => x.id === id),
    certifyType: (s) => (code) => s.certTypes.find((t) => t.code === code),
    settleOfProject: (s) => (id) => s.settles.find((x) => x.projectId === id && x.kind !== '红字') || s.settles.find((x) => x.projectId === id),
    allSettlesOfProject: (s) => (id) => s.settles.filter((x) => x.projectId === id),
    eventsOfProject: (s) => (id) => s.events.filter((e) => e.projectId === id),
    eventsOfClass: (s) => (id) => s.events.filter((e) => e.classId === id),
    payrollsOfProject: (s) => (id) => s.payrolls.filter((p) => p.projectId === id),
    payrollsOfClass: (s) => (id) => s.payrolls.filter((p) => String(p.classId || '').split(/[、,]/).includes(id)),
    eventsOfSettle: (s) => (id) => s.events.filter((e) => e.settleId === id),
    enrollsOfClass: (s) => (id) => s.enrolls.filter((e) => e.classId === id),
    classesOfProject: (s) => (id) => s.classes.filter((c) => c.projectId === id),
    needsOfProject: (s) => (id) => s.needs.filter((n) => n.projectId === id),
    classCountOfCourse: (s) => (id) => s.classes.filter((c) => c.courseId === id && !['已取消', '草稿'].includes(c.status)).length,
    classCountOfInstructor: (s) => (id) => s.classes.filter((c) => c.instructorId === id && !['已取消', '草稿'].includes(c.status)).length
  },
  actions: {
    nextId(prefix, list, year = '2026') {
      const nums = list
        .map((x) => String(x.id || '').match(/(\d+)$/))
        .filter(Boolean)
        .map((m) => Number(m[1]))
      const max = nums.length ? Math.max(...nums) : 0
      return `${prefix}-${year}-${pad(max + 1, 3)}`
    },
    addProject(data) {
      const id = this.nextId('TP', this.projects)
      const plan = this.planById(data.planId)
      this.projects.unshift({
        id,
        name: data.name,
        planId: data.planId || '',
        planItemId: data.planItemId || '',
        contractNo: plan ? plan.contractNo : (data.contractNo || ''),
        customer: data.customer || (plan ? plan.customer : '本公司'),
        customerId: plan ? plan.customerId : '',
        bizType: data.bizType || (plan ? plan.bizType : '内部培训'),
        site: data.site || '',
        owner: data.owner || '李静',
        creator: data.owner || '李静',
        start: data.start || today(),
        end: data.end || today(),
        status: '待启动',
        taxRate: data.taxRate ?? 6,
        payTerm: data.payTerm ?? 30,
        needIds: [],
        classIds: [],
        settleId: '',
        remark: data.remark || ''
      })
      return id
    },
    updateProject(id, patch) {
      const p = this.projectById(id)
      if (p) Object.assign(p, patch)
    },
    activateProject(id) {
      const p = this.projectById(id)
      if (p) p.status = '执行中'
    },
    createProjectWizard(data) {
      const plan = this.planById(data.planId)
      if (!plan) return ''
      const item = (plan.items || []).find((x) => x.id === data.planItemId || x.code === data.planItemId)
      if (!item) return ''
      const course = this.courseById(item.courseId)
      const certType = course ? this.certifyType(course.certCode) : null
      const instr = this.instructorById(data.instructorId)
      const head = Number(data.head) || 0
      const classCount = Number(data.classCount) || 1
      const days = Number(data.days) || 1
      const start = data.start || today()
      const endAll = addDays(start, (classCount - 1) * 7 + days - 1)
      const pid = this.nextId('TP', this.projects)
      const owner = data.owner || plan.owner || '李静'
      const p = {
        id: pid,
        name: data.name,
        planId: plan.id,
        planItemId: item.id,
        contractNo: plan.contractNo,
        customer: plan.customer,
        customerId: plan.customerId,
        bizType: plan.bizType,
        site: data.site || '',
        owner,
        creator: owner,
        start,
        end: endAll,
        status: '待启动',
        taxRate: plan.taxRate ?? 6,
        payTerm: plan.payTerm ?? 30,
        needIds: [],
        classIds: [],
        settleId: '',
        remark: `由服务方案 ${plan.id} ${item.code} 发起`
      }
      this.projects.unshift(p)

      const nid = this.nextId('DN', this.needs)
      this.needs.unshift({
        id: nid,
        source1: '客户来源',
        source2: SRC_OF_BIZ[plan.bizType] || '客户增补（变更单）',
        projectId: pid,
        planId: plan.id,
        docNo: `${plan.id} · ${item.code}`,
        planItemId: item.id,
        client: plan.customer,
        customerId: plan.customerId,
        site: data.site || '',
        content: `${item.name} + ${certType ? certType.name : '不发证'}`,
        certCode: course ? course.certCode : '',
        courseId: course ? course.id : '',
        headcount: head * classCount,
        filled: 0,
        due: endAll,
        dir: item.dir,
        price: item.price,
        priceSnapshot: item.dir === '客户付费'
          ? `${item.price} 元/人（${plan.id} · ${item.code}，${today()} 锁定）`
          : '0（含在服务费内）',
        status: '待排班',
        owner,
        classIds: []
      })
      p.needIds.push(nid)

      const cnums = this.classes.map((c) => Number(String(c.id).replace(/[^\d]/g, '')) || 0)
      let nextClsNo = Math.max(1200, ...cnums)
      for (let i = 0; i < classCount; i++) {
        nextClsNo += 1
        const cid = `CLS-${nextClsNo}`
        const st = addDays(start, i * 7)
        this.classes.unshift({
          id: cid,
          projectId: pid,
          planItemId: item.id,
          courseId: item.courseId,
          needId: nid,
          client: plan.customer,
          site: data.site || '',
          start: st,
          end: addDays(st, days - 1),
          days,
          examDate: addDays(st, days - 1),
          instructorId: data.instructorId || '',
          planned: head,
          min: Math.max(1, Math.round(head * 0.6)),
          enrolled: 0,
          finished: 0,
          certIssued: 0,
          dir: item.dir,
          price: item.price,
          contact: '—',
          status: '报名中'
        })
        p.classIds.push(cid)
        const need = this.needs.find((n) => n.id === nid)
        if (need) {
          need.classIds.push(cid)
          need.status = '已排班'
        }
      }

      const gross = course && instr ? round2(course.hours * instr.rate * classCount) : 0
      if (gross > 0) {
        const internal = instr.type === '内部'
        const tax = internal ? 0 : iitOf(gross)
        this.addPayroll({
          projectId: pid,
          classId: p.classIds.join('、'),
          personName: instr.name,
          role: '讲师',
          subject: internal ? '内部员工' : '外部个人',
          empId: '',
          idNo: '—',
          courseName: course.name,
          hours: course.hours * classCount,
          rate: instr.rate,
          gross,
          taxType: internal ? '并入工资薪金' : '劳务报酬预扣',
          tax,
          net: round2(gross - tax),
          status: '待结算'
        })
      }
      return pid
    },
    addPayroll(data) {
      const prefixes = this.payrolls.map((p) => Number(String(p.id).match(/(\d+)$/)?.[1] || 0))
      const id = `PS-2026-${pad(Math.max(0, ...prefixes) + 1, 4)}`
      const gross = round2(data.gross)
      const tax = round2(data.tax)
      this.payrolls.unshift({
        id,
        projectId: data.projectId || '',
        classId: data.classId || '',
        personName: data.personName || '',
        role: data.role || '讲师',
        subject: data.subject || '外部个人',
        empId: data.empId || '',
        idNo: data.idNo || '—',
        courseName: data.courseName || '',
        hours: Number(data.hours) || 0,
        rate: Number(data.rate) || 0,
        gross,
        taxType: data.taxType || (data.subject === '外部个人' ? '劳务报酬预扣' : data.subject === '内部员工' ? '并入工资薪金' : '增值税发票'),
        tax,
        net: data.net != null ? round2(data.net) : round2(gross - tax),
        invoiceNo: data.invoiceNo || '',
        status: data.status || '待结算',
        paidAt: data.paidAt || '',
        payChannel: data.payChannel || '—'
      })
      return id
    },
    confirmPayroll(id) {
      const p = this.payrolls.find((x) => x.id === id)
      if (p) p.status = '待支付'
    },
    updatePayroll(id, patch) {
      const p = this.payrolls.find((x) => x.id === id)
      if (p) Object.assign(p, patch)
    },
    addNeed(data) {
      const id = this.nextId('DN', this.needs)
      this.needs.unshift({
        id,
        source1: data.source1 || '客户来源',
        source2: data.source2 || '培训方案服务项',
        projectId: data.projectId || '',
        planId: data.planId || '',
        docNo: data.docNo || '',
        planItemId: data.planItemId || '',
        client: data.client || '',
        customerId: data.customerId || '',
        site: data.site || '',
        content: data.content,
        certCode: data.certCode || '',
        courseId: data.courseId || '',
        headcount: Number(data.headcount) || 0,
        filled: 0,
        due: data.due || '—',
        dir: data.dir || '客户付费',
        price: Number(data.price) || 0,
        priceSnapshot: data.priceSnapshot || '',
        status: '待排班',
        owner: data.owner || '李静',
        classIds: []
      })
      const p = this.projectById(data.projectId)
      if (p) p.needIds = this.needs.filter((n) => n.projectId === p.id).map((n) => n.id)
      return id
    },
    closeNeed(id, reason = '客户取消') {
      const n = this.needs.find((x) => x.id === id)
      if (!n) return
      n.status = '已取消'
      n.closedReason = reason
    },
    addClass(data) {
      const list = this.classes
      const nums = list.map((c) => Number(String(c.id).replace(/[^\d]/g, '')) || 0)
      const id = `CLS-${Math.max(1200, ...nums) + 1}`
      const cls = {
        id,
        projectId: data.projectId || '',
        planItemId: data.planItemId || '',
        courseId: data.courseId || '',
        needId: data.needId || '',
        client: data.client || '',
        site: data.site || '',
        start: data.start || today(),
        end: data.end || today(),
        days: Number(data.days) || 1,
        examDate: data.examDate || data.end || today(),
        instructorId: data.instructorId || '',
        planned: Number(data.planned) || 0,
        min: Number(data.min) || 10,
        enrolled: 0,
        finished: 0,
        certIssued: 0,
        dir: data.dir || '客户付费',
        price: Number(data.price) || 0,
        contact: data.contact || '—',
        status: data.status || '草稿'
      }
      this.classes.unshift(cls)
      const p = this.projectById(cls.projectId)
      if (p) p.classIds = this.classes.filter((c) => c.projectId === p.id).map((c) => c.id)
      const n = this.needs.find((x) => x.id === cls.needId)
      if (n) {
        n.status = '已排班'
        n.classIds = [...(n.classIds || []), id]
        n.projectId = n.projectId || cls.projectId
      }
      return id
    },
    updateClass(id, patch) {
      const c = this.classById(id)
      if (!c) return
      Object.assign(c, patch)
      if (patch.start && patch.end && !patch.examDate) c.examDate = patch.end
      if (patch.start && patch.end) {
        const a = new Date(patch.start)
        const b = new Date(patch.end)
        c.days = Math.max(1, Math.round((b - a) / 86400000) + 1)
      }
    },
    startClass(id) {
      const c = this.classById(id)
      if (!c) return false
      if (c.status === '已取消' || c.status === '已完成') return false
      c.status = '进行中'
      return true
    },
    postponeClass(id, payload = {}) {
      const c = this.classById(id)
      if (!c) return
      const p = typeof payload === 'number' ? { days: payload } : payload || {}
      if (p.mergeInto) {
        const target = this.classById(p.mergeInto)
        if (target && c.enrolled > 0) {
          this.enrolls.forEach((e) => {
            if (e.classId === c.id && e.status !== '已退班') e.classId = target.id
          })
          target.enrolled = this.enrollsOfClass(target.id).filter((e) => e.status !== '已退班').length
          c.enrolled = 0
          c.finished = 0
          c.certIssued = 0
        }
        const need = this.needs.find((n) => n.id === c.needId)
        if (need && target) {
          need.classIds = (need.classIds || [])
            .filter((x) => x !== c.id)
          if (!need.classIds.includes(target.id)) need.classIds.push(target.id)
        }
        c.status = '已取消'
        c.mergedInto = p.mergeInto
        c.cancelReason = `${p.reason || '并班'}（并入 ${p.mergeInto}）`
      } else {
        const prevStart = c.start
        const days = p.days
        if (days) {
          c.start = addDays(c.start, days)
          c.end = addDays(c.end, days)
          c.examDate = addDays(c.examDate, days)
        } else {
          if (p.start) c.start = p.start
          if (p.end) c.end = p.end
          if (p.examDate) c.examDate = p.examDate
          else if (p.end) c.examDate = p.end
          if (p.start && p.end) {
            c.days = Math.max(1, Math.round((new Date(p.end) - new Date(p.start)) / 86400000) + 1)
          }
        }
        c.deferFrom = prevStart
        c.deferReason = p.reason || '客户排期调整'
        c.status = '延期'
      }
      const proj = this.projectById(c.projectId)
      if (proj) proj.classIds = this.classes.filter((x) => x.projectId === proj.id).map((x) => x.id)
    },
    finishClass(id, payload = {}) {
      const c = this.classById(id)
      if (!c) return ''
      const p = this.projectById(c.projectId)
      const plan = p ? this.planById(p.planId) : null
      const it = plan ? (plan.items || []).find((x) => x.id === (c.planItemId || p.planItemId)) : null
      const course = this.courseById(c.courseId)
      const dir = c.dir || (it ? it.dir : '含在服务费')
      const price = it ? Number(it.price) : (Number(c.price) || 0)
      const include = it ? Number(it.include) || 0 : 0
      const overPrice = it ? Number(it.overPrice) || 0 : 0
      const grad = Math.max(0, Number(payload.graduate ?? c.enrolled) || 0)
      const conf = payload.confirm == null || payload.confirm === '' ? grad : Math.max(0, Number(payload.confirm) || 0)
      const qty = Math.max(0, Math.min(grad, conf))
      const base = include > 0 ? Math.min(qty, include) : qty
      const extra = include > 0 ? Math.max(0, qty - include) : 0
      const over = overPrice > 0 ? overPrice : price
      const amount = Math.round(base * price + extra * over)
      const rate = (p && p.taxRate) || 6
      const period = today().slice(0, 7)
      const maxEv = this.events.reduce((m, e) => Math.max(m, Number(String(e.id).match(/(\d+)$/)?.[1] || 0)), 0)
      let seq = maxEv
      const nextEv = () => `BE-${pad(++seq, 4)}`
      const already = this.events.some((e) => e.classId === c.id && e.type === '班期结课')
      if (!already) {
        if (dir === '客户付费' && amount > 0) {
          const fullAmount = Math.round((include > 0 ? Math.min(grad, include) : grad) * price + (include > 0 ? Math.max(0, grad - include) : 0) * over)
          this.events.unshift({
            id: nextEv(),
            projectId: c.projectId,
            classId: c.id,
            planId: plan ? plan.id : '',
            planItemId: c.planItemId || (p ? p.planItemId : ''),
            type: '班期结课',
            course: course ? course.name : '—',
            date: today(),
            period,
            graduate: grad,
            confirm: grad,
            qty: grad,
            include,
            price,
            overPrice: over,
            amount: fullAmount,
            tax: round2(fullAmount - fullAmount / (1 + rate / 100)),
            status: '待出账',
            settleId: '',
            note: `结业 ${grad} 人；${include > 0 ? `含 ${include} 人，超额 ${Math.max(0, grad - include)} 人` : '未设含人数'}`
          })
          const diffAmt = round2(amount - fullAmount)
          if (diffAmt !== 0 || qty < grad) {
            this.events.unshift({
              id: nextEv(),
              projectId: c.projectId,
              classId: c.id,
              planId: plan ? plan.id : '',
              planItemId: c.planItemId || (p ? p.planItemId : ''),
              type: '确认差异',
              course: course ? course.name : '—',
              date: today(),
              period,
              graduate: grad,
              confirm: qty,
              qty: round2(qty - grad),
              include: 0,
              price,
              overPrice: 0,
              amount: diffAmt,
              tax: round2(diffAmt - diffAmt / (1 + rate / 100)),
              status: '待出账',
              settleId: '',
              note: `客户确认 ${qty} 人，原因：${payload.reason || '确认差异'}`
            })
          }
        } else {
          this.events.unshift({
            id: nextEv(),
            projectId: c.projectId,
            classId: c.id,
            planId: plan ? plan.id : '',
            planItemId: c.planItemId || (p ? p.planItemId : ''),
            type: '班期结课',
            course: course ? course.name : '—',
            date: today(),
            period,
            graduate: grad,
            confirm: grad,
            qty: grad,
            include: 0,
            price,
            overPrice: 0,
            amount: 0,
            tax: 0,
            status: '不单独出账',
            settleId: '',
            note: `计费方向「${dir}」：只进成本，不出应收`
          })
        }
      }
      c.finished = grad
      c.confirmCount = qty
      c.diffReason = payload.reason || ''
      c.status = '已完成'
      const need = this.needs.find((n) => n.id === c.needId)
      if (need) {
        need.filled = grad
        need.status = '已完成'
      }
      this.payrolls.forEach((x) => {
        if (String(x.classId || '').split(/[、,]/).includes(c.id) && x.status === '待班期结课') x.status = '待结算'
      })
      if (p) {
        if (p.status === '待启动') p.status = '执行中'
        if (p.status === '执行中' && !p.settleId) p.status = '待结算'
      }
      return period
    },
    cancelClass(id, reason = '') {
      const c = this.classById(id)
      if (!c) return
      c.status = '已取消'
      c.cancelReason = reason || c.cancelReason || '计划调整'
      const p = this.projectById(c.projectId)
      if (p) p.classIds = this.classes.filter((x) => x.projectId === p.id).map((x) => x.id)
    },
    addEnroll(data) {
      const maxNo = this.enrolls.reduce((m, e) => Math.max(m, Number(String(e.id).replace(/[^\d]/g, '')) || 0), 0)
      const id = `E-${pad(maxNo + 1, 4)}`
      const cls = this.classById(data.classId)
      const qualified = data.qualified !== false
      this.enrolls.unshift({
        id,
        classId: data.classId,
        name: data.name,
        idNo: data.idNo || '',
        phone: data.phone || '—',
        source: data.source || '客户名单',
        qualified,
        qualifyNote: data.qualifyNote || '',
        fee: Number(data.fee) || 0,
        signMethod: data.signMethod || '本人',
        attempts: [],
        conclusion: '',
        certNo: '',
        certStatus: '—',
        status: qualified ? '已报名' : '待审核',
        attendance: data.attendance || {}
      })
      if (cls && qualified) cls.enrolled = this.enrollsOfClass(cls.id).filter((e) => e.status !== '已退班').length
      return id
    },
    updateEnroll(id, patch) {
      const e = this.enrolls.find((x) => x.id === id)
      if (!e) return
      Object.assign(e, patch)
      const cls = this.classById(e.classId)
      if (cls) {
        const active = this.enrollsOfClass(cls.id).filter((x) => x.status !== '已退班')
        if (patch.status === '已退班' || patch.status === '已报名' || patch.status === '待审核') cls.enrolled = active.length
      }
    },
    issueClassCert(enrollId) {
      const e = this.enrolls.find((x) => x.id === enrollId)
      if (!e) return
      e.certStatus = '已发证'
      e.certNo = e.certNo || `CHK-${String(3000 + this.certs.length + 1).padStart(4, '0')}`
      const cls = this.classById(e.classId)
      if (cls) {
        cls.certIssued = this.enrollsOfClass(cls.id).filter((x) => x.certStatus === '已发证').length
      }
    },
    addPerson(data) {
      const nums = this.persons.map((p) => Number(String(p.id).replace(/[^\d]/g, '')) || 0)
      const id = `P-${pad(Math.max(0, ...nums) + 1, 3)}`
      this.persons.unshift({
        id,
        name: data.name,
        gender: data.gender || '男',
        idNo: data.idNo || '',
        phone: data.phone || '',
        origin: data.origin || '客户学员',
        city: data.city || '北京',
        status: data.status || '正常',
        history: []
      })
      return id
    },
    updatePerson(id, patch) {
      const p = this.persons.find((x) => x.id === id)
      if (p) Object.assign(p, patch)
    },
    addCert(data) {
      const id = data.certNo || `EXT-${this.certs.length + 1}`
      this.certs.unshift({
        id,
        personId: '',
        name: data.name,
        certCode: data.certCode,
        certName: this.certifyType(data.certCode)?.name || data.certName || '',
        certNo: data.certNo || '',
        issuer: data.issuer || '',
        issue: data.issue || '',
        expire: data.expire || '',
        source: data.source || '外部录入',
        obtainMode: data.obtainMode || '个人自办',
        feeBearer: data.feeBearer || '个人',
        verify: data.verify || '—',
        status: data.status || '有效'
      })
      return id
    },
    verifyCert(id) {
      const c = this.certs.find((x) => x.id === id)
      if (c) c.verify = '已核验'
    },
    voidCert(id, reason = '手工作废') {
      const c = this.certs.find((x) => x.id === id)
      if (!c) return
      c.status = '已作废'
      c.revokeReason = reason
    },
    issueCert(id) {
      const c = this.certs.find((x) => x.id === id)
      if (!c) return
      const t = this.certifyType(c.certCode)
      const months = t ? t.validMonths : 12
      const issue = today()
      const d = new Date(issue)
      d.setMonth(d.getMonth() + months)
      c.issue = issue
      c.expire = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
      c.certNo = c.certNo || `CHK-${String(3000 + this.certs.length).padStart(4, '0')}`
      c.source = '培训发证'
      c.status = '有效'
    },
    addCourse(data) {
      const nums = this.courses.map((c) => Number(String(c.id).replace(/[^\d]/g, '')) || 0)
      const id = `C${pad(Math.max(0, ...nums) + 1)}`
      this.courses.push({
        id,
        name: data.name,
        hours: Number(data.hours) || 0,
        mode: data.mode || '面授',
        assess: data.assess || '仅理论',
        certCode: data.certCode || '',
        price: Number(data.price) || 0,
        filing: !!data.filing
      })
      return id
    },
    updateCourse(id, patch) {
      const c = this.courses.find((x) => x.id === id)
      if (c) Object.assign(c, patch)
    },
    addInstructor(data) {
      const nums = this.instructors.map((i) => Number(String(i.id).replace(/[^\d]/g, '')) || 0)
      const id = `I${pad(Math.max(0, ...nums) + 1)}`
      this.instructors.push({
        id,
        name: data.name,
        type: data.type || '外聘',
        rate: Number(data.rate) || 0,
        courses: data.courses || [],
        phone: data.phone || ''
      })
      return id
    },
    updateInstructor(id, patch) {
      const i = this.instructors.find((x) => x.id === id)
      if (i) Object.assign(i, patch)
    },
    payPayroll(id) {
      const p = this.payrolls.find((x) => x.id === id)
      if (!p) return
      p.status = '已支付'
      p.paidAt = today()
      p.payChannel = p.payChannel === '—' ? '银行代发' : p.payChannel
    },
    billablePeriods(projectId) {
      const set = new Set(
        this.events
          .filter((e) => e.projectId === projectId && e.status === '待出账')
          .map((e) => e.period)
          .filter(Boolean)
      )
      return Array.from(set).sort().reverse()
    },
    nextSettleId() {
      const nums = this.settles.map((s) => Number(String(s.id).match(/(\d+)$/)?.[1] || 0))
      return `TS-2026-${pad(Math.max(0, ...nums) + 1, 4)}`
    },
    nextBillId(period) {
      const ym = String(period || today().slice(0, 7)).replace('-', '')
      let mx = 0
      this.settles.forEach((st) => {
        const b = st.billId || ''
        if (!b.startsWith(`RC-${ym}-`)) return
        const m = b.match(/(\d+)$/)
        if (m) mx = Math.max(mx, Number(m[1]))
      })
      return `RC-${ym}-${pad(mx + 1, 3)}`
    },
    generateSettle(projectId, period = '') {
      const target = period || this.billablePeriods(projectId)[0] || today().slice(0, 7)
      const evs = this.events.filter((e) => e.projectId === projectId && e.status === '待出账' && e.period === target)
      if (!evs.length) return ''
      const id = this.nextSettleId()
      const p = this.projectById(projectId)
      this.settles.unshift({
        id,
        projectId,
        period: target,
        kind: '正数',
        status: '已生成',
        billId: '',
        invoiced: false,
        invoiceNo: '',
        pushedAt: '',
        redOf: '',
        voidReason: ''
      })
      evs.forEach((e) => {
        e.status = '已生成'
        e.settleId = id
      })
      if (p) {
        p.settleId = p.settleId || id
        if (p.status === '执行中' || p.status === '待启动') p.status = '待结算'
      }
      return id
    },
    pushSettle(id) {
      const s = this.settleById(id)
      if (!s) return
      if (s.status !== '已生成') return
      s.status = '已推送'
      s.pushedAt = today()
      s.billId = this.nextBillId(s.period)
      this.events.forEach((e) => {
        if (e.settleId === s.id) e.status = '已推送'
      })
      const p = this.projectById(s.projectId)
      if (p && p.status === '待结算') p.status = '已结算'
    },
    deliverSettle(id) {
      const s = this.settleById(id)
      if (!s) return
      s.status = '已入账单'
      this.events.forEach((e) => {
        if (e.settleId === s.id) e.status = '已入账单'
      })
      const p = this.projectById(s.projectId)
      if (p) p.status = '已结算'
    },
    revertSettle(id) {
      const s = this.settleById(id)
      if (!s) return false
      if (s.invoiced) return false
      this.events.forEach((e) => {
        if (e.settleId === s.id) {
          e.status = e.amount < 0 ? '待红冲' : '待出账'
          e.settleId = ''
        }
      })
      const idx = this.settles.findIndex((x) => x.id === id)
      if (idx >= 0) this.settles.splice(idx, 1)
      const p = this.projectById(s.projectId)
      if (p) {
        const rest = this.settles.filter((x) => x.projectId === p.id)
        if (p.settleId === id) p.settleId = rest.length ? rest[0].id : ''
        if (!rest.length) p.status = '执行中'
        else if (rest.some((x) => x.status === '已推送' || x.status === '已入账单')) p.status = '已结算'
        else p.status = '待结算'
      }
      return true
    },
    addRedSettle(projectId, reason) {
      const base = this.settleOfProject(projectId)
      const reds = this.events.filter((e) => e.projectId === projectId && e.status === '待红冲')
      if (!reds.length) return ''
      if (base && base.invoiced === false) {
        // 原单未开票时，待红冲事件仍可单独生成红字单
      }
      const id = this.nextSettleId()
      this.settles.unshift({
        id,
        projectId,
        period: reds[0].period || today().slice(0, 7),
        kind: '红字',
        status: '已生成',
        billId: '',
        invoiced: false,
        invoiceNo: '',
        pushedAt: '',
        redOf: base ? base.id : '',
        voidReason: reason || ''
      })
      reds.forEach((e) => {
        e.status = '已红冲'
        e.settleId = id
      })
      return id
    },
    addCertType(data) {
      const code = String(data.code || '').trim().toUpperCase()
      if (!code || this.certTypes.some((t) => t.code === code)) return false
      this.certTypes.push({
        code,
        name: data.name,
        category: data.category || '内部证',
        issuer: data.issuer || '—',
        validMonths: Number(data.validMonths) || 0,
        reviewMonths: Number(data.reviewMonths) || 0,
        needVerify: !!data.needVerify,
        allowExternal: !!data.allowExternal,
        note: data.note || ''
      })
      return true
    },
    updateCertType(code, patch) {
      const t = this.certTypes.find((x) => x.code === code)
      if (!t) return
      const { code: _ignore, ...rest } = patch
      Object.assign(t, rest)
    },
    registerInvoice(id, invoiceNo) {
      const s = this.settleById(id)
      if (!s) return
      s.invoiced = true
      s.invoiceNo = invoiceNo
    }
  }
})
