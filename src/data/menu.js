import rawMenu from './menu.json'
import rawPages from './pages.json'

export const MENU = rawMenu
export const PAGES = rawPages

const USER_RULES = {
  approval: ['我的申请'],
  mywork: ['工作台'],
  todo: ['我创建的', '我执行的'],
  report: ['我的汇报'],
  perfself: ['绩效规则'],
  perfmy: ['我的绩效'],
  im: ['我的消息', '通讯录', '群聊'],
  learn: ['课程中心', '我的学习', '在线考试'],
  relation: ['员工自助服务', '电子公告~公告查询'],
  survey: ['问卷调查'],
  attendance: ['打卡记录', '出勤记录', '假期管理', '考勤报表'],
  salary: ['工资条管理'],
  social: ['社保档案'],
  perf: ['我的绩效', '绩效反馈'],
  notifyall: ['通知中心'],
  calc: ['智能算薪计算器', '购房贷款测算', '测算记录']
}

export function pageToken(module, key) {
  return `${module}/${key}`
}

export function allPageTokens() {
  return PAGES.map((p) => pageToken(p.module, p.key))
}

export function menuPermGroups() {
  const groups = []
  function collect(items, inheritedModule, trail, out) {
    for (const item of items) {
      const module = item.m || inheritedModule
      const path = [...trail, item.n]
      if (item.children && item.children.length) {
        collect(item.children, module, path, out)
      } else if (module) {
        const key = pageKeyOf(item)
        out.items.push({ token: pageToken(module, key), label: path.join(' / ') })
      }
    }
  }
  MENU.forEach((top, idx) => {
    const out = { key: 'g' + idx, label: top.n, items: [] }
    if (top.children && top.children.length) {
      collect(top.children, top.m || null, [], out)
    } else if (top.m) {
      out.items.push({ token: pageToken(top.m, pageKeyOf(top)), label: top.n })
    }
    out.tokens = out.items.map((it) => it.token)
    if (out.tokens.length) groups.push(out)
  })
  return groups
}

export function isAdmin(user) {
  return !!user && (user.role === 'admin' || user.isSuper === true)
}

export function canAccess(user, module, key) {
  if (!user) return false
  if (isAdmin(user)) return true
  if (Array.isArray(user.pages)) return user.pages.includes(pageToken(module, key))
  const allowed = USER_RULES[module]
  if (!allowed) return false
  return allowed.includes(key)
}

export function pageKeyOf(node) {
  return node.p && node.p.length ? node.p.join('~') : node.n
}

export function findPage(module, key) {
  return PAGES.find((p) => p.module === module && p.key === key) || null
}

export function pagePath(module, key) {
  return { name: 'module-page', params: { module, page: key } }
}

export function pagesOfModule(module) {
  return PAGES.filter((p) => p.module === module)
}

export function canUserSeeNode(user, module, node) {
  return canAccess(user, module, pageKeyOf(node))
}

export function filterMenuForUser(user) {
  if (isAdmin(user)) return MENU
  function walk(items, inheritedModule) {
    const out = []
    for (const item of items) {
      const module = item.m || inheritedModule
      if (item.children) {
        const children = walk(item.children, module)
        if (children.length) {
          out.push({ ...item, children })
        }
      } else if (module && canAccess(user, module, pageKeyOf(item))) {
        out.push(item)
      }
    }
    return out
  }
  return walk(MENU, null)
}

export function homeRoute(user) {
  if (isAdmin(user)) {
    return pagePath('business_analysis', '经营驾驶舱')
  }
  if (canAccess(user, 'mywork', '工作台')) {
    return pagePath('mywork', '工作台')
  }
  return firstAccessibleRoute(user)
}

export function firstAccessibleRoute(user) {
  const menu = filterMenuForUser(user)
  let found = null
  function walk(items, inheritedModule) {
    for (const item of items) {
      if (found) return
      const module = item.m || inheritedModule
      if (item.children) walk(item.children, module)
      else if (module) found = pagePath(module, pageKeyOf(item))
    }
  }
  walk(menu, null)
  if (found) return found
  if (isAdmin(user)) return pagePath('business_analysis', '经营驾驶舱')
  if (canAccess(user, 'mywork', '工作台')) return pagePath('mywork', '工作台')
  return { name: 'login' }
}

export function routeTitle(module, key) {
  const page = findPage(module, key)
  return page ? page.title : '页面'
}

export function breadcrumbOf(module, key) {
  const page = findPage(module, key)
  return page ? page.breadcrumb : []
}
