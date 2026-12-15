<template>
  <div class="st-card">
    <div class="st-card__head st-card__head--row">
      <div>
        <h3>用户列表</h3>
        <p>新增用户必须设置初始密码，员工首次登录后系统会引导修改</p>
      </div>
      <div class="st-card__act">
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openImport">批量导入</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadTpl">下载模板</button>
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openUser()">添加用户</button>
      </div>
    </div>

    <div v-if="sel.length" class="st-batch">
      <span>已选 <b>{{ sel.length }}</b> 个用户</span>
      <div class="st-batch__acts">
        <button type="button" class="ui-btn ui-btn--sm st-batch__btn" @click="openBatchRole">批量分配角色</button>
        <button type="button" class="ui-btn ui-btn--sm st-batch__btn" @click="openBatchPwd">批量设置初始密码</button>
        <button type="button" class="ui-btn ui-btn--sm st-batch__btn st-batch__btn--danger" @click="batchRemove">批量删除</button>
        <button type="button" class="ui-btn ui-btn--link st-batch__cancel" @click="sel = []">取消选择</button>
      </div>
    </div>

    <div class="st-filters">
      <input v-model="kw" class="ui-input" style="width: 190px" placeholder="搜索姓名/手机号" />
      <select v-model="deptFilter" class="ui-select" style="width: 140px">
        <option value="">全部部门</option>
        <option v-for="d in st.departments" :key="d.id" :value="d.id">{{ d.name }}</option>
      </select>
      <select v-model="roleFilter" class="ui-select" style="width: 140px">
        <option value="">全部角色</option>
        <option v-for="r in st.roles" :key="r.id" :value="r.id">{{ r.name }}</option>
      </select>
      <select v-model="statusFilter" class="ui-select" style="width: 110px">
        <option value="">全部状态</option>
        <option value="启用">启用</option>
        <option value="禁用">禁用</option>
      </select>
      <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetFilter">重置</button>
      <span class="st-filters__count">共 <b>{{ filtered.length }}</b> 条</span>
    </div>

    <div class="pv-table-wrap pv-table-wrap--fit">
      <table class="ui-table st-table st-table--user">
        <thead>
          <tr>
            <th class="pv-checkcol">
              <label class="ui-check">
                <input type="checkbox" :checked="allPageChecked" @change="toggleAll" />
                <span class="ui-check__box" :class="{ 'ui-check__box--indet': somePageChecked && !allPageChecked }">{{ allPageChecked ? '✓' : '' }}</span>
              </label>
            </th>
            <th style="width: 66px">姓名</th>
            <th style="width: 100px">手机号</th>
            <th>邮箱</th>
            <th style="width: 96px">部门</th>
            <th style="width: 96px">角色</th>
            <th style="width: 64px">状态</th>
            <th style="width: 100px">创建时间</th>
            <th style="width: 168px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in rows" :key="u.id" :data-picked="sel.includes(u.id)">
            <td class="pv-checkcol">
              <label class="ui-check">
                <input type="checkbox" :checked="sel.includes(u.id)" @change="toggleOne(u.id)" />
                <span class="ui-check__box">{{ sel.includes(u.id) ? '✓' : '' }}</span>
              </label>
            </td>
            <td class="pv-strong">{{ u.name }}</td>
            <td class="pv-num">{{ u.phone }}</td>
            <td class="st-ellipsis" :title="u.email || ''">{{ u.email || '—' }}</td>
            <td>{{ u.dept }}</td>
            <td>
              <span class="ui-tag ui-tag--primary">{{ u.role }}</span>
              <span v-if="u.extraRoleIds && u.extraRoleIds.length" class="st-muted" style="display: block; font-size: 12px; margin-top: 2px">兼任：{{ extraRoleNames(u) }}</span>
            </td>
            <td><UiTag :text="u.status" /></td>
            <td class="pv-num">{{ u.createdAt }}</td>
            <td>
              <div class="pv-ops st-ops--tight">
                <button type="button" class="ui-btn ui-btn--link" @click="openUser(u)">编辑</button>
                <button type="button" class="ui-btn ui-btn--link" @click="openResetPwd(u)">设置密码</button>
                <button type="button" class="ui-btn ui-btn--link" @click="toggleUser(u)">{{ u.status === '启用' ? '禁用' : '启用' }}</button>
                <button type="button" class="ui-btn ui-btn--link st-link-danger" @click="removeUser(u)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="9" class="pv-empty-cell">
              <div class="ui-empty">
                <div class="ui-empty__title">没有符合条件的用户</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
  </div>

  <!-- 添加 / 编辑用户 -->
  <UiModal v-model="userModal" :title="userForm.id ? '编辑用户' : '添加用户'">
    <div class="st-modal-form">
      <div class="st-form2">
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">姓名</div>
          <input v-model="userForm.name" class="ui-input" maxlength="20" placeholder="请输入姓名" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">手机号</div>
          <input v-model="userForm.phone" class="ui-input" maxlength="20" placeholder="请输入手机号" />
        </div>
      </div>
      <div class="ui-field">
        <div class="ui-field__label">邮箱</div>
        <input v-model="userForm.email" class="ui-input" maxlength="50" placeholder="请输入邮箱（选填）" />
      </div>
      <div class="st-form2">
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">所属部门</div>
          <select v-model="userForm.deptId" class="ui-select">
            <option v-for="d in st.departments" :key="d.id" :value="d.id">{{ d.name }}</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">分配角色</div>
          <select v-model="userForm.roleId" class="ui-select">
            <option v-for="r in st.roles" :key="r.id" :value="r.id">{{ r.name }}</option>
          </select>
        </div>
      </div>
      <div class="ui-field">
        <div class="ui-field__label">兼任角色（多角色权限取并集）</div>
        <div class="st-extra-roles">
          <label v-for="r in extraRoleOptions" :key="r.id" class="ui-check">
            <input type="checkbox" :checked="userForm.extraRoleIds.includes(r.id)" @change="toggleExtraRole(r.id, $event)" />
            <span class="ui-check__box">{{ userForm.extraRoleIds.includes(r.id) ? '✓' : '' }}</span>
            <span>{{ r.name }}</span>
          </label>
          <span v-if="!extraRoleOptions.length" class="st-muted">暂无其他角色</span>
        </div>
        <div class="ui-field__help">仅启用状态的角色参与权限计算；登录后菜单与数据范围按所有角色并集生效</div>
      </div>
      <div class="ui-field" style="max-width: 180px">
        <div class="ui-field__label">状态</div>
        <select v-model="userForm.status" class="ui-select">
          <option value="启用">启用</option>
          <option value="禁用">禁用</option>
        </select>
      </div>
      <div v-if="!userForm.id" class="ui-field">
        <div class="ui-field__label ui-field__label--required">初始密码</div>
        <input v-model="userForm.password" type="password" class="ui-input" maxlength="20" placeholder="6-20位，含字母和数字" autocomplete="new-password" />
        <div class="ui-field__help">员工首次登录使用此密码，登录后系统将引导修改；手机号与初始密码可直接在登录页使用</div>
      </div>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="userModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="saveUser">确定</button>
    </template>
  </UiModal>

  <!-- 设置密码 -->
  <UiModal v-model="pwdModal" title="设置密码">
    <div class="st-userinfo">
      <div>用户：<b>{{ pwdUser ? pwdUser.name : '' }}</b></div>
      <div>账号：{{ pwdUser ? pwdUser.phone : '' }}{{ pwdUser && pwdUser.email ? ' / ' + pwdUser.email : '' }}</div>
      <div>部门：{{ pwdUser ? pwdUser.dept : '' }}</div>
    </div>
    <div class="st-modal-form">
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">新密码</div>
        <input v-model="pwdForm.p1" type="password" class="ui-input" maxlength="20" placeholder="6-20位，含字母和数字" autocomplete="new-password" />
        <div class="ui-field__help">设置后员工需使用新密码登录</div>
      </div>
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">确认密码</div>
        <input v-model="pwdForm.p2" type="password" class="ui-input" maxlength="20" placeholder="请再次输入密码" autocomplete="new-password" />
      </div>
    </div>
    <div class="st-pwd-tip"><b>提示</b>：重置密码后，员工下次登录将使用新密码，系统将引导其修改为个人密码。</div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="pwdModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="saveResetPwd">确认设置</button>
    </template>
  </UiModal>

  <!-- 批量分配角色 -->
  <UiModal v-model="batchRoleModal" :title="`批量分配角色（${sel.length} 个用户）`">
    <div class="st-modal-tip">已选中：{{ selectedNames }}</div>
    <div class="st-modal-form">
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">选择角色</div>
        <select v-model="batchRoleId" class="ui-select">
          <option v-for="r in st.roles" :key="r.id" :value="r.id">{{ r.name }}</option>
        </select>
      </div>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="batchRoleModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="confirmBatchRole">确认分配</button>
    </template>
  </UiModal>

  <!-- 批量设置初始密码 -->
  <UiModal v-model="batchPwdModal" :title="`批量设置初始密码（${sel.length} 个用户）`">
    <div class="st-modal-tip">已选中：{{ selectedNames }}</div>
    <div class="st-radio-block">
      <label class="ui-check">
        <input v-model="batchPwdMode" type="radio" name="batchPwdMode" value="uniform" />
        <span class="ui-check__box ui-check__box--radio"></span>
        <span><b>统一设置密码</b>：为所有选中用户设置相同的初始密码</span>
      </label>
      <label class="ui-check">
        <input v-model="batchPwdMode" type="radio" name="batchPwdMode" value="random" />
        <span class="ui-check__box ui-check__box--radio"></span>
        <span><b>随机生成密码</b>：系统为每个用户生成不同的随机密码</span>
      </label>
    </div>
    <div v-if="batchPwdMode === 'uniform'" class="st-modal-form">
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">初始密码</div>
        <input v-model="batchPwdForm.p1" type="password" class="ui-input" maxlength="20" placeholder="6-20位，含字母和数字" autocomplete="new-password" />
      </div>
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">确认密码</div>
        <input v-model="batchPwdForm.p2" type="password" class="ui-input" maxlength="20" placeholder="请再次输入密码" autocomplete="new-password" />
      </div>
    </div>
    <div v-else class="st-modal-tip">系统将为每位选中的员工随机生成符合规则的初始密码（6-20位，含字母和数字）。设置完成后可导出密码清单分发给员工。</div>
    <div class="st-pwd-tip"><b>提示</b>：批量设置后，员工首次登录将使用此密码，系统将引导其修改为个人密码。</div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="batchPwdModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="confirmBatchPwd">确认设置</button>
    </template>
  </UiModal>

  <!-- 批量导入 -->
  <UiModal v-model="importModal" title="批量导入用户" size="lg" @update:model-value="onImportClose">
    <div class="st-steps">
      <div class="st-step" :class="{ 'is-on': importStep === 1, 'is-done': importStep > 1 }"><i>1</i><span>下载模板</span></div>
      <div class="st-step__line"></div>
      <div class="st-step" :class="{ 'is-on': importStep === 2, 'is-done': importStep > 2 }"><i>2</i><span>上传文件</span></div>
      <div class="st-step__line"></div>
      <div class="st-step" :class="{ 'is-on': importStep === 3 }"><i>3</i><span>导入结果</span></div>
    </div>
    <template v-if="importStep === 1">
      <div class="ui-alert ui-alert--info">
        <span class="ui-alert__icon">i</span>
        <span>请先下载《用户导入模板》，按模板列填写姓名、手机号、邮箱、所属部门与角色，支持 .xlsx / .xls 格式，单次不超过 500 条。</span>
      </div>
      <div class="st-import-tpl">
        <div>
          <b>用户导入模板.xlsx</b>
          <span>包含字段：姓名*、手机号*、邮箱、所属部门*、角色*</span>
        </div>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadTpl">下载模板</button>
      </div>
    </template>
    <template v-else-if="importStep === 2">
      <div class="st-upload" @click="pickFile">
        <div class="st-upload__ico">↑</div>
        <div class="st-upload__title">{{ importFile ? importFile : '点击上传' }}</div>
        <div class="st-upload__sub">{{ importFile ? '文件已就绪，点击重新选择' : '将填写好的模板文件拖到此处，或点击选择文件' }}</div>
      </div>
      <div class="st-upload-tip">仅支持 .xlsx / .xls 文件，大小不超过 5MB；导入用户将使用默认初始密码，首次登录后引导修改。</div>
    </template>
    <template v-else>
      <div class="st-import-result">
        <div class="st-import-result__item is-ok">
          <b>{{ pendingImportUsers.length }}</b>
          <span>成功条数</span>
        </div>
        <div class="st-import-result__item">
          <b>0</b>
          <span>失败条数</span>
        </div>
      </div>
      <div class="ui-alert ui-alert--success" style="margin-top: 14px">
        <span class="ui-alert__icon">✓</span>
        <span>校验通过，以下用户将新增至用户列表，点击“完成导入”后生效。</span>
      </div>
      <div class="st-result-list">
        <div v-for="item in pendingImportUsers" :key="item.phone" class="st-result-row">
          <span class="pv-strong">{{ item.name }}</span>
          <span>{{ item.phone }}</span>
          <span>{{ item.dept }} · {{ item.role }}</span>
          <span class="ui-tag ui-tag--success">校验通过</span>
        </div>
      </div>
    </template>
    <template #footer>
      <template v-if="importStep === 1">
        <button type="button" class="ui-btn ui-btn--default" @click="importModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="importStep = 2">下一步</button>
      </template>
      <template v-else-if="importStep === 2">
        <button type="button" class="ui-btn ui-btn--default" @click="importStep = 1">上一步</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!importFile" @click="importStep = 3">开始导入</button>
      </template>
      <template v-else>
        <button type="button" class="ui-btn ui-btn--default" @click="importModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="finishImport">完成导入</button>
      </template>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'
import { toastOk, toastWarn } from '@/utils/toast'

const st = useSettingsStore()
const auth = useAuthStore()

const kw = ref('')
const deptFilter = ref('')
const roleFilter = ref('')
const statusFilter = ref('')
const sel = ref([])
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  const k = kw.value.trim().toLowerCase()
  return st.users.filter((u) => {
    const okKw = !k || `${u.name} ${u.phone}`.toLowerCase().includes(k)
    const okDept = !deptFilter.value || u.deptId === deptFilter.value
    const okRole = !roleFilter.value || u.roleId === roleFilter.value
    const okStatus = !statusFilter.value || u.status === statusFilter.value
    return okKw && okDept && okRole && okStatus
  })
})
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([kw, deptFilter, roleFilter, statusFilter, size], () => {
  page.value = 1
  sel.value = []
})
watch(() => filtered.value.length, (len) => {
  const maxPage = Math.max(1, Math.ceil(len / size.value))
  if (page.value > maxPage) page.value = maxPage
})

const allPageChecked = computed(() => rows.value.length > 0 && rows.value.every((u) => sel.value.includes(u.id)))
const somePageChecked = computed(() => rows.value.some((u) => sel.value.includes(u.id)))
function toggleOne(id) {
  sel.value = sel.value.includes(id) ? sel.value.filter((x) => x !== id) : [...sel.value, id]
}
function toggleAll() {
  const ids = rows.value.map((u) => u.id)
  if (allPageChecked.value) sel.value = sel.value.filter((x) => !ids.includes(x))
  else sel.value = [...new Set([...sel.value, ...ids])]
}
function resetFilter() {
  kw.value = ''
  deptFilter.value = ''
  roleFilter.value = ''
  statusFilter.value = ''
}
const selectedNames = computed(() => sel.value.map((id) => st.users.find((u) => u.id === id)).filter(Boolean).map((u) => u.name).join('、') || '—')

function pwdValid(p) {
  const s = String(p || '')
  return s.length >= 6 && s.length <= 20 && /[A-Za-z]/.test(s) && /\d/.test(s)
}

const userModal = ref(false)
const userForm = reactive({ id: '', name: '', phone: '', email: '', deptId: '', roleId: '', status: '启用', password: '', extraRoleIds: [] })

const extraRoleOptions = computed(() => st.roles.filter((r) => r.id !== userForm.roleId))
function extraRoleNames(u) {
  return (u.extraRoleIds || []).map((id) => (st.roles.find((r) => r.id === id) || {}).name).filter(Boolean).join('、')
}
function toggleExtraRole(id, e) {
  if (e.target.checked) {
    if (!userForm.extraRoleIds.includes(id)) userForm.extraRoleIds = [...userForm.extraRoleIds, id]
  } else {
    userForm.extraRoleIds = userForm.extraRoleIds.filter((x) => x !== id)
  }
}
function openUser(u) {
  if (u) {
    Object.assign(userForm, {
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email || '',
      deptId: u.deptId || (st.departments[0] ? st.departments[0].id : ''),
      roleId: u.roleId || (st.roles[0] ? st.roles[0].id : ''),
      status: u.status,
      password: '',
      extraRoleIds: [...(u.extraRoleIds || [])]
    })
  } else {
    const defRole = st.roles.find((r) => r.id === 'r5') || st.roles[0]
    Object.assign(userForm, {
      id: '',
      name: '',
      phone: '',
      email: '',
      deptId: st.departments[0] ? st.departments[0].id : '',
      roleId: defRole ? defRole.id : '',
      status: '启用',
      password: '',
      extraRoleIds: []
    })
  }
  userModal.value = true
}
function saveUser() {
  const name = userForm.name.trim()
  const phone = userForm.phone.trim()
  const email = userForm.email.trim()
  if (!name || !phone) return toastWarn('请填写必填项')
  const existing = userForm.id ? st.users.find((u) => u.id === userForm.id) : null
  const keepMasked = !!existing && /\*/.test(phone) && phone === existing.phone
  if (!/^1\d{10}$/.test(phone) && !keepMasked) return toastWarn('请输入正确的 11 位手机号')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toastWarn('邮箱格式不正确')
  if (st.users.some((u) => u.phone === phone && u.id !== userForm.id)) return toastWarn('该手机号已存在')
  const dept = st.departments.find((d) => d.id === userForm.deptId) || st.departments[0]
  const role = st.roles.find((r) => r.id === userForm.roleId) || st.roles[0]
  if (!dept || !role) return toastWarn('请选择所属部门与角色')
  const extraRoleIds = (userForm.extraRoleIds || []).filter((id) => id !== role.id)
  if (!userForm.id) {
    const pwd = String(userForm.password || '').trim()
    if (!pwd) return toastWarn('请设置初始密码')
    if (!pwdValid(pwd)) return toastWarn('密码需6-20位，含字母和数字')
    st.saveUser({
      name, phone, email,
      deptId: dept.id, dept: dept.name,
      roleId: role.id, role: role.name,
      status: userForm.status,
      extraRoleIds,
      password: pwd
    })
    userModal.value = false
    toastOk('用户已添加，可使用手机号与初始密码登录')
  } else {
    st.saveUser({
      id: userForm.id,
      name, phone, email,
      deptId: dept.id, dept: dept.name,
      roleId: role.id, role: role.name,
      status: userForm.status,
      extraRoleIds
    })
    userModal.value = false
    toastOk('用户已更新')
  }
}
function toggleUser(u) {
  const next = u.status === '启用' ? '禁用' : '启用'
  if (next === '禁用' && u.id === auth.activeSettingsUser?.id) return toastWarn('不能禁用当前登录账号')
  st.setUserStatus(u.id, next)
  toastOk(`用户「${u.name}」已${next}`)
}
async function removeUser(u) {
  if (u.id === auth.activeSettingsUser?.id) return toastWarn('不能删除当前登录账号')
  try {
    await ElMessageBox.confirm(`确定删除用户「${u.name}」吗？删除后该账号将无法登录。`, '删除用户', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    st.removeUser(u.id)
    sel.value = sel.value.filter((x) => x !== u.id)
    toastOk('用户已删除')
  } catch { /* cancelled */ }
}

const pwdModal = ref(false)
const pwdUser = ref(null)
const pwdForm = reactive({ p1: '', p2: '' })
function openResetPwd(u) {
  pwdUser.value = u
  pwdForm.p1 = ''
  pwdForm.p2 = ''
  pwdModal.value = true
}
function saveResetPwd() {
  const p1 = pwdForm.p1.trim()
  const p2 = pwdForm.p2.trim()
  if (!p1) return toastWarn('请输入新密码')
  if (!pwdValid(p1)) return toastWarn('密码需6-20位，含字母和数字')
  if (p1 !== p2) return toastWarn('两次密码不一致')
  const u = pwdUser.value
  if (!u) return
  st.setUserPassword(u.id, p1)
  pwdModal.value = false
  toastOk(`${u.name} 的密码已重置`)
}

const batchRoleModal = ref(false)
const batchRoleId = ref('')
function openBatchRole() {
  if (!sel.value.length) return toastWarn('请先勾选用户')
  batchRoleId.value = st.roles[0] ? st.roles[0].id : ''
  batchRoleModal.value = true
}
function confirmBatchRole() {
  const role = st.roles.find((r) => r.id === batchRoleId.value)
  if (!role) return toastWarn('请选择角色')
  const n = st.batchAssignRole(sel.value, role.id)
  batchRoleModal.value = false
  sel.value = []
  toastOk(`已批量分配角色：${role.name}（${n} 个用户）`)
}

const batchPwdModal = ref(false)
const batchPwdMode = ref('uniform')
const batchPwdForm = reactive({ p1: '', p2: '' })
function openBatchPwd() {
  if (!sel.value.length) return toastWarn('请先勾选用户')
  batchPwdMode.value = 'uniform'
  batchPwdForm.p1 = ''
  batchPwdForm.p2 = ''
  batchPwdModal.value = true
}
function confirmBatchPwd() {
  const n = sel.value.length
  if (batchPwdMode.value === 'uniform') {
    const p1 = batchPwdForm.p1.trim()
    const p2 = batchPwdForm.p2.trim()
    if (!p1) return toastWarn('请输入初始密码')
    if (!pwdValid(p1)) return toastWarn('密码需6-20位，含字母和数字')
    if (p1 !== p2) return toastWarn('两次密码不一致')
    st.batchSetUserPassword(sel.value, p1)
    toastOk(`已为 ${n} 名用户统一设置初始密码`)
  } else {
    const list = st.batchSetRandomPasswords(sel.value)
    downloadPwdList(list)
    toastOk(`已为 ${list.length} 名用户随机生成初始密码，密码清单已导出`)
  }
  batchPwdModal.value = false
  sel.value = []
}
function downloadPwdList(list) {
  if (!list.length) return
  const rows = ['姓名,手机号,初始密码', ...list.map((it) => `${it.name},${it.phone},${it.password}`)]
  const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '随机初始密码清单.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function batchRemove() {
  if (!sel.value.length) return toastWarn('请先勾选用户')
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${sel.value.length} 个用户吗？删除后不可恢复。`, '批量删除确认', { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' })
    const n = st.batchRemoveUsers(sel.value)
    sel.value = []
    toastOk(`已删除 ${n} 个用户`)
  } catch { /* cancelled */ }
}

const importModal = ref(false)
const importStep = ref(1)
const importFile = ref('')
const pendingImportUsers = [
  { name: '李静', phone: '138****6677', email: 'lijing@zhenghua.com.cn', dept: '人力资源部', role: '普通员工', roleId: 'r5' },
  { name: '孙悦', phone: '137****8899', email: 'sunyue@zhenghua.com.cn', dept: '销售部', role: '普通员工', roleId: 'r5' }
]
function downloadTpl() {
  toastOk('用户导入模板已开始下载')
}
function openImport() {
  importStep.value = 1
  importFile.value = ''
  importModal.value = true
}
function onImportClose(v) {
  if (!v) {
    importStep.value = 1
    importFile.value = ''
  }
}
function pickFile() {
  importFile.value = '用户批量导入模板.xlsx'
  toastOk('文件已选择：用户批量导入模板.xlsx')
}
function finishImport() {
  let added = 0
  pendingImportUsers.forEach((item) => {
    if (st.users.some((u) => u.phone === item.phone)) return
    const dept = st.departments.find((d) => d.name === item.dept)
    st.saveUser({
      name: item.name,
      phone: item.phone,
      email: item.email,
      deptId: dept ? dept.id : '',
      dept: item.dept,
      roleId: item.roleId,
      role: item.role,
      status: '启用',
      extraRoleIds: []
    })
    added += 1
  })
  importModal.value = false
  importStep.value = 1
  importFile.value = ''
  toastOk(`成功导入 ${added} 个用户`)
}
</script>

<style scoped>
.st-extra-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
}
</style>
