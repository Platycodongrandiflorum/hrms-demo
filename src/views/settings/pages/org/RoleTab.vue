<template>
  <div class="st-card">
    <div class="st-card__head st-card__head--row">
      <div>
        <h3>角色列表</h3>
        <p>已关联用户的角色不可删除</p>
      </div>
      <div class="st-card__act">
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openRole()">添加角色</button>
      </div>
    </div>

    <div class="pv-table-wrap pv-table-wrap--fit">
      <table class="ui-table st-table st-table--role">
        <thead>
          <tr>
            <th style="width: 120px">角色名称</th>
            <th style="width: 200px">描述</th>
            <th>已分配权限</th>
            <th style="width: 104px">关联用户数</th>
            <th style="width: 104px">状态</th>
            <th style="width: 120px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <td class="pv-strong">{{ r.name }}</td>
            <td class="st-ellipsis" :title="r.desc || ''">{{ r.desc || '—' }}</td>
            <td>
              <div v-if="permNames(r).length" class="st-tags">
                <span v-for="n in permNames(r)" :key="n" class="ui-tag ui-tag--primary">{{ n }}</span>
                <span class="st-muted" style="font-size: 12px">共 {{ (r.pages || []).length }} 个页面</span>
              </div>
              <span v-else class="st-muted">未分配</span>
            </td>
            <td class="pv-num">{{ st.roleMemberCount(r.id) }}</td>
            <td>
              <div class="st-switch-cell">
                <label class="st-switch" :title="r.id === SELF_ROLE_ID ? '不能停用当前登录账号所属角色' : ''">
                  <input
                    type="checkbox"
                    :checked="r.status === '启用'"
                    :disabled="r.id === SELF_ROLE_ID && r.status === '启用'"
                    @change="onRoleSwitch(r, $event)"
                  />
                  <span></span>
                </label>
                <span class="st-switch-cell__text">{{ r.status }}</span>
              </div>
            </td>
            <td>
              <div class="pv-ops">
                <button type="button" class="ui-btn ui-btn--link" @click="openRole(r)">编辑</button>
                <button type="button" class="ui-btn ui-btn--link st-link-danger" @click="removeRole(r)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="6" class="pv-empty-cell">
              <div class="ui-empty">
                <div class="ui-empty__title">暂无角色</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <UiPager v-model:page="page" v-model:size="size" :total="st.roles.length" />
  </div>

  <!-- 添加 / 编辑角色 -->
  <UiModal v-model="roleModal" :title="roleForm.id ? '编辑角色' : '添加角色'" size="lg">
    <div class="st-modal-form">
      <div class="st-form2">
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">角色名称</div>
          <input v-model="roleForm.name" class="ui-input" maxlength="20" placeholder="请输入角色名称" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">描述</div>
          <input v-model="roleForm.desc" class="ui-input" maxlength="60" placeholder="请输入角色描述" />
        </div>
      </div>
      <div class="ui-field">
        <div class="ui-field__label">菜单权限分配</div>
        <div class="ui-field__help">勾选分组自动全选该组页面；页面权限在登录后立即生效，决定左侧菜单与路由访问范围。超级管理员默认拥有全部页面权限。</div>
        <div class="st-permtree">
          <div class="st-permtree__parent">
            <label class="ui-check">
              <input type="checkbox" :checked="allPagesChecked" :indeterminate.prop="somePagesChecked" @change="toggleAllPages" />
              <span class="ui-check__box" :class="{ 'ui-check__box--indet': somePagesChecked }">{{ allPagesChecked ? '✓' : (somePagesChecked ? '−' : '') }}</span>
              <b>全部页面</b>
            </label>
            <span class="st-permtree__count">（已选 {{ roleForm.pages.length }} / {{ ALL_PAGE_COUNT }} 个页面）</span>
          </div>
          <div class="role-perms">
            <div v-for="g in PAGE_GROUPS" :key="g.key" class="role-perm-group">
              <div class="role-perm-group__head">
                <label class="ui-check">
                  <input type="checkbox" :checked="groupAll(g)" :indeterminate.prop="groupSome(g)" @change="toggleGroup(g, $event)" />
                  <span class="ui-check__box" :class="{ 'ui-check__box--indet': groupSome(g) }">{{ groupAll(g) ? '✓' : (groupSome(g) ? '−' : '') }}</span>
                  <b>{{ g.label }}</b>
                </label>
                <span class="st-muted" style="font-size: 12px">{{ g.items.length }} 项</span>
              </div>
              <div class="role-perm-group__items">
                <label v-for="it in g.items" :key="it.token" class="ui-check">
                  <input type="checkbox" :checked="roleForm.pages.includes(it.token)" @change="togglePage(it.token, $event)" />
                  <span class="ui-check__box">{{ roleForm.pages.includes(it.token) ? '✓' : '' }}</span>
                  <span>{{ it.label }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="ui-field" style="max-width: 180px">
        <div class="ui-field__label">状态</div>
        <select v-model="roleForm.status" class="ui-select">
          <option value="启用">启用</option>
          <option value="停用">停用</option>
        </select>
      </div>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="roleModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="saveRole">确定</button>
    </template>
  </UiModal>

  <!-- 停用角色确认 -->
  <UiModal v-model="disableVisible" :title="`停用角色「${disableTarget.name}」`">
    <div class="st-disable-text">
      <div>停用后，该角色<b>不再参与权限并集计算</b>，{{ disableTarget.members }} 名成员将失去该角色带来的全部数据权限。</div>
      <div style="margin-top: 8px">已配置的数据权限会保留，重新启用后自动恢复，无需重配。</div>
      <div style="margin-top: 8px; color: #8c8c8c">该状态在「数据权限」中同样生效。</div>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="disableVisible = false">取消</button>
      <button type="button" class="ui-btn ui-btn--danger" @click="confirmDisable">确认停用</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useSettingsStore, SELF_ROLE_ID } from '@/stores/settings'
import { menuPermGroups, allPageTokens } from '@/data/menu'
import { toastOk, toastWarn } from '@/utils/toast'

const st = useSettingsStore()
const PAGE_GROUPS = menuPermGroups()
const ALL_TOKENS = allPageTokens()
const ALL_PAGE_COUNT = ALL_TOKENS.length
const page = ref(1)
const size = ref(10)
watch(size, () => { page.value = 1 })
watch(() => st.roles.length, (len) => {
  const maxPage = Math.max(1, Math.ceil(len / size.value))
  if (page.value > maxPage) page.value = maxPage
})
const rows = computed(() => st.roles.slice((page.value - 1) * size.value, page.value * size.value))

function permNames(r) {
  const set = new Set(r.pages || [])
  return PAGE_GROUPS.filter((g) => g.tokens.some((t) => set.has(t))).map((g) => g.label)
}

const roleModal = ref(false)
const roleForm = reactive({ id: '', name: '', desc: '', perms: [], pages: [], status: '启用' })
const allPagesChecked = computed(() => roleForm.pages.length === ALL_PAGE_COUNT)
const somePagesChecked = computed(() => roleForm.pages.length > 0 && !allPagesChecked.value)

function groupAll(g) {
  return g.tokens.length > 0 && g.tokens.every((t) => roleForm.pages.includes(t))
}
function groupSome(g) {
  return !groupAll(g) && g.tokens.some((t) => roleForm.pages.includes(t))
}

function openRole(r) {
  if (r) {
    Object.assign(roleForm, {
      id: r.id,
      name: r.name,
      desc: r.desc || '',
      perms: [...(r.perms || [])],
      pages: r.id === SELF_ROLE_ID ? [...ALL_TOKENS] : [...(r.pages || [])],
      status: r.status || '启用'
    })
  } else {
    Object.assign(roleForm, { id: '', name: '', desc: '', perms: [1], pages: [], status: '启用' })
  }
  roleModal.value = true
}
function toggleAllPages(e) {
  roleForm.pages = e.target.checked ? [...ALL_TOKENS] : []
}
function toggleGroup(g, e) {
  if (e.target.checked) {
    roleForm.pages = [...new Set([...roleForm.pages, ...g.tokens])]
  } else {
    roleForm.pages = roleForm.pages.filter((t) => !g.tokens.includes(t))
  }
}
function togglePage(token, e) {
  if (e.target.checked) {
    if (!roleForm.pages.includes(token)) roleForm.pages = [...roleForm.pages, token]
  } else {
    roleForm.pages = roleForm.pages.filter((t) => t !== token)
  }
}
function saveRole() {
  const name = roleForm.name.trim()
  if (!name) return toastWarn('请输入角色名称')
  if (st.roles.some((r) => r.name === name && r.id !== roleForm.id)) return toastWarn('角色名称已存在')
  if (roleForm.id !== SELF_ROLE_ID && name !== '超级管理员' && !roleForm.pages.length) {
    return toastWarn('请至少为一个页面分配访问权限')
  }
  const payload = { ...roleForm, name, desc: roleForm.desc.trim(), perms: [...roleForm.perms], pages: [...roleForm.pages] }
  st.saveRole(payload)
  roleModal.value = false
  toastOk(roleForm.id ? '角色已更新' : '角色已添加')
}

const disableVisible = ref(false)
const disableTarget = ref({ id: '', name: '', members: 0 })
function onRoleSwitch(r, e) {
  const enabling = r.status !== '启用'
  if (enabling) {
    st.setRoleStatus(r.id, true, '启用角色')
    toastOk(`已启用「${r.name}」，${st.roleMemberCount(r.id)} 名成员恢复该角色权限`)
    return
  }
  if (r.id === SELF_ROLE_ID) {
    e.target.checked = true
    toastWarn('不能停用当前登录账号所属角色')
    return
  }
  e.target.checked = true
  disableTarget.value = { id: r.id, name: r.name, members: st.roleMemberCount(r.id) }
  disableVisible.value = true
}
function confirmDisable() {
  const t = disableTarget.value
  const ok = st.setRoleStatus(t.id, false, '停用角色')
  disableVisible.value = false
  if (!ok) return toastWarn('无法停用该角色')
  toastOk(`已停用「${t.name}」`)
}

async function removeRole(r) {
  if (r.id === SELF_ROLE_ID) return toastWarn('当前登录账号所属角色不可删除')
  if (st.roleMemberCount(r.id) > 0) return toastWarn('该角色已关联用户，无法删除')
  try {
    await ElMessageBox.confirm(`确定要删除角色「${r.name}」吗？`, '删除确认', { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' })
    const ok = st.removeRole(r.id)
    if (!ok) return toastWarn('该角色已关联用户，无法删除')
    toastOk('角色已删除')
  } catch { /* cancelled */ }
}
</script>

<style scoped>
.role-perms {
  max-height: 300px;
  overflow-y: auto;
  margin-top: 8px;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  padding: 8px 10px;
}
.role-perm-group {
  padding: 8px 0;
  border-bottom: 1px dashed #f0f0f0;
}
.role-perm-group:last-child {
  border-bottom: none;
}
.role-perm-group__head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.role-perm-group__items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-top: 6px;
  padding-left: 24px;
}
</style>
