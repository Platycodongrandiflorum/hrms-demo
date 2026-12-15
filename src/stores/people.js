import { defineStore } from 'pinia'
import { buildEmployees, DEPARTMENTS, SERVICE_PLANS, MATERIAL_TYPES } from '@/data/seed'

function pad(n, len = 2) {
  return String(n).padStart(len, '0')
}

function nowText() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function todayText() {
  return nowText().slice(0, 10)
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}

function seedOnboarding() {
  return [
    { id: 'OB-20261201', name: '宋佳', gender: '女', dept: '市场部', position: '市场专员', type: '正式员工', hireDate: '2026-12-22', owner: '王芳', flow: '待复审', basic: '已提交', updatedAt: '2026-12-12 10:20' },
    { id: 'OB-20261202', name: '韩雪', gender: '女', dept: '客服部', position: '客服专员', type: '正式员工', hireDate: '2026-12-25', owner: '陈静', flow: '待初审', basic: '已提交', updatedAt: '2026-12-12 09:05' },
    { id: 'OB-20261203', name: '顾明', gender: '男', dept: '后端组', position: '后端工程师', type: '正式员工', hireDate: '2027-01-05', owner: '刘洋', flow: '基本信息待提交', basic: '未提交', updatedAt: '2026-12-11 16:40' },
    { id: 'OB-20261204', name: '许晴', gender: '女', dept: '财务部', position: '会计', type: '正式员工', hireDate: '2027-01-08', owner: '王芳', flow: '待签约', basic: '已提交', updatedAt: '2026-12-10 14:15' },
    { id: 'OB-20261102', name: '曹阳', gender: '男', dept: '前端组', position: '前端工程师', type: '正式员工', hireDate: '2026-12-01', owner: '陈静', flow: '初审失败', basic: '已退回', updatedAt: '2026-11-28 11:30' },
    { id: 'OB-20261103', name: '蒋薇', gender: '女', dept: '人力资源部', position: '招聘专员', type: '实习生', hireDate: '2026-12-08', owner: '刘洋', flow: '已取消', basic: '已提交', updatedAt: '2026-11-26 09:10' }
  ]
}

function seedChanges(employees) {
  const meta = (name) => {
    const e = employees.find((x) => x.name === name) || {}
    return {
      empNo: e.no || '',
      dept: e.dept || '',
      position: e.position || '',
      empType: e.empType || e.type || ''
    }
  }
  const rows = [
    {
      code: 'CH-2026-0001', type: '入职', name: '林小雨', before: '—', after: '市场部 · 市场专员',
      effectDate: '2026-03-03', applicant: '王芳', status: '已完成', reason: '入职流程办结',
      createTime: '2026-02-25 10:00', joinSource: '入职流程'
    },
    {
      code: 'CH-2026-0002', type: '入职', name: '胡明轩', before: '—', after: '技术部 · UI 设计师',
      effectDate: '2025-05-20', applicant: '王芳', status: '已完成', reason: '直接建档',
      createTime: '2025-05-12 09:30', joinSource: '直接建档'
    },
    {
      code: 'CH-2026-0003', type: '调薪', name: '陈嘉宁', before: '24,000 元', after: '26,000 元',
      effectDate: '2026-12-01', applicant: '王芳', status: '已完成', reason: '年度调薪',
      createTime: '2026-11-20 10:12', salaryAfter: 26000
    },
    {
      code: 'CH-2026-0004', type: '调岗', name: '吴磊', before: '后端组 · 后端工程师', after: '后端组 · 高级后端工程师',
      effectDate: '2026-12-15', applicant: '陈静', status: '审批中', reason: '技术晋升',
      createTime: '2026-12-10 14:20', newDept: '后端组', newPosition: '高级后端工程师'
    },
    {
      code: 'CH-2026-0005', type: '转正', name: '林涛', before: '试用期', after: '正式在职',
      effectDate: '2026-12-10', applicant: '刘洋', status: '已完成', reason: '试用期考核通过',
      createTime: '2026-12-01 09:40'
    },
    {
      code: 'CH-2026-0006', type: '调岗', name: '孙丽', before: '销售一组 · 销售代表', after: '销售二组 · 销售代表',
      effectDate: '2027-01-01', applicant: '王芳', status: '审批中', reason: '业务调整',
      createTime: '2026-12-12 11:05', newDept: '销售二组', newPosition: '销售代表'
    },
    {
      code: 'CH-2026-0007', type: '离职', name: '郑爽', before: '在职', after: '离职',
      effectDate: '2026-11-30', applicant: '王芳', status: '已完成', reason: '个人原因',
      createTime: '2026-11-10 16:00', leaveType: '主动离职', handover: '已完成交接'
    },
    {
      code: 'CH-2026-0008', type: '转正', name: '卢婷', before: '试用期', after: '正式在职',
      effectDate: '2026-12-31', applicant: '刘洋', status: '审批中', reason: '实习期满',
      createTime: '2026-12-11 10:15'
    },
    {
      code: 'CH-2026-0009', type: '项目变更', name: '杨帆', before: '明德医疗-薪酬外包（按比例）', after: '星辰文化-内容审核外包（按月）',
      effectDate: '2026-12-22', applicant: '王芳', status: '审批中', reason: '客户项目调整',
      createTime: '2026-12-13 15:30', newPlanId: 'P002'
    },
    {
      code: 'CH-2026-0010', type: '主体变更', name: '苏晴', before: '客户 · 明德医疗-薪酬外包（按比例）', after: '本公司 · —',
      effectDate: '2027-01-01', applicant: '陈静', status: '审批中', reason: '用工主体调整',
      createTime: '2026-12-14 09:20', newEntity: '本公司', newPlanId: ''
    }
  ]
  return rows.map((r) => {
    const m = meta(r.name)
    return {
      ...m,
      ...r,
      id: r.code,
      from: r.before,
      to: r.after,
      effective: r.effectDate,
      owner: r.applicant,
      date: r.createTime.slice(0, 10),
      joinSource: r.joinSource || '',
      leaveType: r.leaveType || '',
      handover: r.handover || '',
      batchCode: '',
      batchSeq: 0
    }
  })
}

export const usePeopleStore = defineStore('people', {
  state: () => {
    const employees = buildEmployees()
    return {
      employees,
      onboarding: seedOnboarding(),
      changes: seedChanges(employees),
      departments: DEPARTMENTS,
      plans: SERVICE_PLANS
    }
  },
  getters: {
    employeeById: (state) => (id) => state.employees.find((e) => e.id === Number(id)),
    planById: (state) => (id) => state.plans.find((p) => p.id === id)
  },
  actions: {
    nextEmpNo() {
      let max = 1000
      this.employees.forEach((e) => {
        const n = Number(String(e.no || '').replace(/\D/g, ''))
        if (n > max) max = n
      })
      return `E${max + 1}`
    },
    nextChgCode() {
      let max = 0
      this.changes.forEach((c) => {
        const n = Number(String(c.code || c.id || '').split('-').pop())
        if (n > max) max = n
      })
      return `CH-2026-${pad(max + 1, 4)}`
    },
    addEmployee(emp) {
      const maxId = this.employees.reduce((m, e) => Math.max(m, e.id), 0)
      const id = maxId + 1
      const createdAt = nowText()
      const empType = emp.empType || emp.type || '正式员工'
      const hrOwner = emp.hrOwner || emp.owner || '王芳'
      const workLocation = emp.workLocation || emp.location || '北京'
      const source = emp.source || '直接建档'
      const materials = emp.materials && emp.materials.length
        ? emp.materials
        : MATERIAL_TYPES.map((m) => ({ type: m.key, file: '', size: '', time: '' }))
      const rec = {
        ...emp,
        id,
        no: emp.no || this.nextEmpNo(),
        empType,
        type: empType,
        hrOwner,
        owner: hrOwner,
        workLocation,
        location: workLocation,
        emergencyContact: emp.emergencyContact || `${emp.emergency || ''}${emp.emergencyPhone ? ' ' + emp.emergencyPhone : ''}`.trim(),
        contractEntity: emp.contractEntity || '北京正华中天企业管理有限公司',
        projectId: emp.employEntity === '客户' ? emp.projectId || '' : '',
        materials,
        source,
        createdAt
      }
      this.employees.push(rec)
      this.addChange({
        type: '入职',
        name: rec.name,
        empNo: rec.no,
        dept: rec.dept,
        position: rec.position,
        empType: rec.empType,
        before: '—',
        after: `${rec.dept} · ${rec.position}`,
        effectDate: rec.hireDate,
        applicant: '王芳',
        status: '已完成',
        reason: source,
        joinSource: source,
        createTime: createdAt
      })
      return rec
    },
    updateEmployee(id, patch) {
      const idx = this.employees.findIndex((e) => e.id === Number(id))
      if (idx < 0) return null
      const next = { ...this.employees[idx], ...patch }
      if ('empType' in patch && !('type' in patch)) next.type = patch.empType
      if ('type' in patch && !('empType' in patch)) next.empType = patch.type
      if ('hrOwner' in patch && !('owner' in patch)) next.owner = patch.hrOwner
      if ('owner' in patch && !('hrOwner' in patch)) next.hrOwner = patch.owner
      if ('workLocation' in patch && !('location' in patch)) next.location = patch.workLocation
      if ('location' in patch && !('workLocation' in patch)) next.workLocation = patch.location
      if (patch.emergency || patch.emergencyPhone) {
        next.emergencyContact = `${next.emergency || ''}${next.emergencyPhone ? ' ' + next.emergencyPhone : ''}`.trim()
      }
      if (next.employEntity !== '客户') next.projectId = ''
      this.employees[idx] = next
      return next
    },
    removeEmployee(id) {
      const emp = this.employees.find((e) => e.id === Number(id))
      this.employees = this.employees.filter((e) => e.id !== Number(id))
      if (emp && emp.status === '离职') {
        this.changes = this.changes.filter((c) => c.name !== emp.name || c.type === '入职')
      }
    },
    addChange(change) {
      const createTime = change.createTime || nowText()
      const code = change.code || this.nextChgCode()
      const before = change.before ?? change.from ?? '—'
      const after = change.after ?? change.to ?? '—'
      const effectDate = change.effectDate || change.effective || todayText()
      const applicant = change.applicant || change.owner || '王芳'
      const rec = {
        ...change,
        id: change.id || code,
        code,
        before,
        after,
        from: before,
        to: after,
        effectDate,
        effective: effectDate,
        applicant,
        owner: applicant,
        createTime,
        date: change.date || createTime.slice(0, 10),
        status: change.status || '审批中',
        empType: change.empType || '',
        joinSource: change.joinSource || '',
        leaveType: change.leaveType || '',
        handover: change.handover || '',
        batchCode: change.batchCode || '',
        batchSeq: change.batchSeq || 0
      }
      this.changes.unshift(rec)
      return rec
    },
    approveChange(id) {
      const c = this.changes.find((x) => x.id === id || x.code === id)
      if (!c || c.status === '已完成') return null
      c.status = '已完成'
      c.approvedAt = nowText()
      const emp = this.employees.find((e) => e.no === c.empNo) || this.employees.find((e) => e.name === c.name)
      if (emp) {
        if (c.type === '转正') {
          emp.status = '在职'
          emp.empType = '正式员工'
          emp.type = '正式员工'
          emp.trialEnd = ''
        } else if (c.type === '调岗') {
          if (c.newDept) emp.dept = c.newDept
          if (c.newPosition) emp.position = c.newPosition
        } else if (c.type === '晋升') {
          if (c.to) emp.position = c.to
        } else if (c.type === '调薪') {
          if (Number(c.salaryAfter) > 0) emp.salary = Number(c.salaryAfter)
        } else if (c.type === '项目变更') {
          if (c.newPlanId) {
            emp.projectId = c.newPlanId
            emp.employEntity = '客户'
          }
        } else if (c.type === '主体变更') {
          const entity = c.newEntity || '本公司'
          emp.employEntity = entity
          emp.projectId = entity === '客户' ? c.newPlanId || '' : ''
        } else if (c.type === '离职') {
          emp.status = '离职'
          emp.leaveDate = c.effectDate || todayText()
          emp.leaveReason = c.leaveType ? `${c.leaveType}${c.reason ? ' · ' + c.reason : ''}` : c.reason || ''
          emp.contractStatus = '已终止'
        }
      }
      return c
    },
    rejectChange(id) {
      const c = this.changes.find((x) => x.id === id || x.code === id)
      if (c) c.status = '已驳回'
      return c
    },
    advanceOnboarding(id) {
      const ob = this.onboarding.find((x) => x.id === id)
      if (!ob) return
      const next = { 基本信息待提交: '待初审', 待初审: '待复审', 待复审: '待签约' }
      if (next[ob.flow]) {
        ob.flow = next[ob.flow]
        ob.updatedAt = nowText()
      }
      return ob
    },
    cancelOnboarding(id) {
      const ob = this.onboarding.find((x) => x.id === id)
      if (!ob) return
      ob.flow = '已取消'
      ob.updatedAt = nowText()
    }
  }
})

export { fmtNum }
