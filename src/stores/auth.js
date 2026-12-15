import { defineStore } from 'pinia'
import { SMS_CODE } from '@/data/accounts'
import { SESSION_KEY, SESSION_TEMP_KEY } from '@/utils/storage'
import { useSettingsStore, DP_SCOPE_WEIGHT, SELF_ROLE_ID } from '@/stores/settings'
import { allPageTokens } from '@/data/menu'

const ALL_TOKENS = allPageTokens()

function enabledRolesOf(st, u) {
  if (!st || !u) return []
  const ids = [u.roleId, ...(Array.isArray(u.extraRoleIds) ? u.extraRoleIds : [])].filter(Boolean)
  const seen = new Set()
  const list = []
  ids.forEach((id) => {
    if (seen.has(id)) return
    seen.add(id)
    const role = st.roles.find((r) => r.id === id)
    if (role && role.status === '启用') list.push(role)
  })
  return list
}

function pagesOfRoles(st, roles) {
  if (roles.some((r) => r.id === SELF_ROLE_ID || r.name === '超级管理员')) return [...ALL_TOKENS]
  const set = new Set()
  roles.forEach((r) => {
    ;(r.pages || []).forEach((t) => {
      if (ALL_TOKENS.includes(t)) set.add(t)
    })
  })
  return [...set]
}

function dataPermOfRoles(st, roles) {
  const scopes = {}
  const acts = {}
  const data = st && st.dp && st.dp.data ? st.dp.data : {}
  roles.forEach((r) => {
    const cfg = data[r.id] || {}
    Object.keys(cfg).forEach((res) => {
      const item = cfg[res]
      if (!item) return
      const cur = scopes[res] || 'none'
      const next = item.scope || 'none'
      if ((DP_SCOPE_WEIGHT[next] ?? -1) > (DP_SCOPE_WEIGHT[cur] ?? -1)) scopes[res] = next
      const aset = new Set(acts[res] || [])
      ;(item.acts || []).forEach((a) => aset.add(a))
      acts[res] = [...aset]
    })
  })
  return { scopes, acts }
}

function liveUserOf(st, state) {
  if (!st || !state.uid) return null
  const u = st.users.find((x) => x.id === state.uid)
  if (!u) return null
  return u
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    phone: '',
    name: '',
    role: '',
    roleName: '',
    uid: '',
    isSuper: false,
    expire: 0,
    restored: false
  }),
  getters: {
    activeSettingsUser(state) {
      const st = useSettingsStore()
      return liveUserOf(st, state)
    },
    rolesOf(state) {
      const st = useSettingsStore()
      const u = liveUserOf(st, state)
      return enabledRolesOf(st, u)
    },
    superOf(state) {
      if (!state.uid) return state.role === 'admin'
      const roles = this.rolesOf
      return roles.some((r) => r.id === SELF_ROLE_ID || r.name === '超级管理员')
    },
    pagesOf(state) {
      if (!state.uid) return null
      if (this.superOf) return [...ALL_TOKENS]
      return pagesOfRoles(useSettingsStore(), this.rolesOf)
    },
    dataScopesOf(state) {
      if (!state.uid) return null
      if (this.superOf) return { scopes: { '*': 'all' }, acts: { '*': ['view', 'edit', 'export', 'delete'] } }
      return dataPermOfRoles(useSettingsStore(), this.rolesOf)
    },
    isLoggedIn(state) {
      if (!state.phone) return false
      if (state.expire && state.expire <= Date.now()) return false
      if (!state.uid) return true
      const st = useSettingsStore()
      const u = liveUserOf(st, state)
      if (!u || u.status !== '启用') return false
      if (this.superOf) return true
      return this.pagesOf.length > 0
    },
    user(state) {
      if (state.uid) {
        const st = useSettingsStore()
        const u = liveUserOf(st, state)
        if (!u) return null
        const roles = this.rolesOf
        const isSuper = this.superOf
        const dp = this.dataScopesOf || { scopes: {}, acts: {} }
        return {
          phone: u.phone,
          name: u.name,
          role: isSuper ? 'admin' : 'custom',
          roleName: roles.map((r) => r.name).join(' / ') || u.role || '成员',
          uid: u.id,
          deptId: u.deptId,
          dept: u.dept,
          isSuper,
          pages: this.pagesOf || [],
          dataScopes: dp.scopes,
          dataActs: dp.acts
        }
      }
      return {
        phone: state.phone,
        name: state.name,
        role: state.role,
        roleName: state.roleName,
        isSuper: state.role === 'admin'
      }
    },
    isAdmin() {
      return this.superOf || this.role === 'admin'
    }
  },
  actions: {
    restore() {
      if (this.restored) return
      this.restored = true
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_TEMP_KEY)
      if (raw) {
        try {
          const data = JSON.parse(raw)
          if (!data.expire || data.expire > Date.now()) {
            this.$patch(data)
          } else {
            this.logout()
          }
        } catch {
          this.logout()
        }
      }
      const st = useSettingsStore()
      st.ensureShape()
    },
    login({ phone, password, code, mode, remember }) {
      const p = String(phone || '').trim()
      const st = useSettingsStore()
      st.ensureShape()
      const u = st.findLoginUser(p)
      if (!u) {
        return { ok: false, message: '手机号未注册或输入有误' }
      }
      if (u.status !== '启用') {
        return { ok: false, message: '账号已停用，请联系管理员' }
      }
      if (mode === 'pwd') {
        if (!u.password || String(password || '') !== String(u.password)) {
          return { ok: false, message: '手机号或密码不正确' }
        }
      } else if (String(code || '') !== SMS_CODE) {
        return { ok: false, message: '验证码不正确' }
      }
      const roles = enabledRolesOf(st, u)
      const superRole = roles.some((r) => r.id === SELF_ROLE_ID || r.name === '超级管理员')
      const pages = pagesOfRoles(st, roles)
      if (!superRole && !pages.length) {
        return { ok: false, message: '账号未分配可用菜单权限，请联系管理员' }
      }
      st.touchLogin(u.id)
      const expire = remember ? Date.now() + 7 * 24 * 60 * 60 * 1000 : 0
      const payload = {
        phone: u.phone,
        name: u.name,
        role: superRole ? 'admin' : 'custom',
        roleName: roles.map((r) => r.name).join(' / ') || u.role || '成员',
        uid: u.id,
        isSuper: superRole,
        expire
      }
      this.$patch({ phone: '', name: '', role: '', roleName: '', uid: '', isSuper: false, expire: 0 })
      this.$patch(payload)
      this.restored = true
      const raw = JSON.stringify(payload)
      if (remember) {
        localStorage.setItem(SESSION_KEY, raw)
        sessionStorage.removeItem(SESSION_TEMP_KEY)
      } else {
        sessionStorage.setItem(SESSION_TEMP_KEY, raw)
        localStorage.removeItem(SESSION_KEY)
      }
      return { ok: true }
    },
    logout() {
      this.$patch({ phone: '', name: '', role: '', roleName: '', uid: '', isSuper: false, expire: 0, restored: true })
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_TEMP_KEY)
    }
  }
})
