import { isAdmin } from '@/data/menu'

export function dataScopeOf(user, resKey) {
  if (!user) return 'none'
  if (isAdmin(user)) return 'all'
  if (!user.dataScopes) return 'all'
  if (user.dataScopes['*']) return user.dataScopes['*']
  return user.dataScopes[resKey] || 'none'
}

export function hasDataAct(user, resKey, act) {
  if (!user) return false
  if (isAdmin(user)) return true
  if (!user.dataActs) return true
  const acts = user.dataActs['*'] || user.dataActs[resKey] || []
  return acts.includes(act)
}

export function deptScopeNames(st, user, deptName) {
  if (!deptName) return []
  const depts = (st && st.departments) || []
  const own = depts.find((d) => d.name === deptName || d.id === deptName)
  const rootName = own ? own.name : deptName
  const names = [rootName]
  let guard = 0
  while (guard++ < 20) {
    const before = names.length
    depts.forEach((d) => {
      if (names.includes(d.parent) && !names.includes(d.name)) names.push(d.name)
    })
    if (names.length === before) break
  }
  return names
}

export function employeeInScope(st, user, emp) {
  const scope = dataScopeOf(user, 'emp')
  if (scope === 'none') return false
  if (scope === 'all' || scope === 'legal') return true
  const myDept = user.dept || ''
  const myName = user.name || ''
  if (scope === 'self') return emp.name === myName
  if (scope === 'dept' || scope === 'under') return !!myDept && emp.dept === myDept
  if (scope === 'sub') {
    const names = deptScopeNames(st, user, myDept)
    return names.includes(emp.dept)
  }
  return false
}
