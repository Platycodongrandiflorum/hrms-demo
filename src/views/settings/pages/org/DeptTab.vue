<template>
  <div class="st-card">
    <div class="st-card__head st-card__head--row">
      <div>
        <h3>部门列表</h3>
        <p>部门人数含下级部门；含子部门或用户的部门不可删除</p>
      </div>
      <div class="st-card__act">
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openImport">批量导入</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadTpl">下载模板</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openBatchEdit">批量编辑</button>
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openDept()">添加部门</button>
      </div>
    </div>

    <div class="st-filters">
      <input v-model="kw" class="ui-input" style="width: 220px" placeholder="搜索部门名称" />
      <select v-model="parentFilter" class="ui-select" style="width: 180px">
        <option value="">全部上级部门</option>
        <option value="—">无（顶级部门）</option>
        <option v-for="d in st.departments" :key="d.id" :value="d.name">{{ d.name }}</option>
      </select>
      <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetFilter">重置</button>
      <span class="st-filters__count">共 <b>{{ filtered.length }}</b> 条</span>
    </div>

    <div v-if="sel.length" class="st-batch">
      <span>已选 <b>{{ sel.length }}</b> 个部门</span>
      <div class="st-batch__acts">
        <button type="button" class="ui-btn ui-btn--sm st-batch__btn" @click="openBatchEdit">批量编辑</button>
        <button type="button" class="ui-btn ui-btn--sm st-batch__btn" @click="batchRemove">批量删除</button>
        <button type="button" class="ui-btn ui-btn--link st-batch__cancel" @click="sel = []">取消选择</button>
      </div>
    </div>

    <div class="pv-table-wrap pv-table-wrap--fit">
      <table class="ui-table st-table st-table--dept">
        <thead>
          <tr>
            <th class="pv-checkcol">
              <label class="ui-check">
                <input type="checkbox" :checked="allPageChecked" :indeterminate.prop="somePageChecked" @change="toggleAll" />
                <span class="ui-check__box" :class="{ 'ui-check__box--indet': somePageChecked && !allPageChecked }">{{ allPageChecked ? '✓' : '' }}</span>
              </label>
            </th>
            <th>部门名称</th>
            <th style="width: 120px">部门负责人</th>
            <th style="width: 96px">部门人数</th>
            <th style="width: 160px">上级部门</th>
            <th style="width: 112px">创建时间</th>
            <th style="width: 116px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in rows" :key="d.id" :data-picked="sel.includes(d.id)">
            <td class="pv-checkcol">
              <label class="ui-check">
                <input type="checkbox" :checked="sel.includes(d.id)" @change="toggleOne(d.id)" />
                <span class="ui-check__box">{{ sel.includes(d.id) ? '✓' : '' }}</span>
              </label>
            </td>
            <td class="pv-strong">{{ d.name }}</td>
            <td>{{ d.head || '—' }}</td>
            <td><span class="ui-tag ui-tag--primary">{{ deptCount(d) }} 人</span></td>
            <td>{{ d.parent || '—' }}</td>
            <td class="pv-num">{{ d.createdAt }}</td>
            <td>
              <div class="pv-ops">
                <button type="button" class="ui-btn ui-btn--link" @click="openDept(d)">编辑</button>
                <button type="button" class="ui-btn ui-btn--link st-link-danger" @click="removeOne(d)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="7" class="pv-empty-cell">
              <div class="ui-empty">
                <div class="ui-empty__title">没有符合条件的部门</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
  </div>

  <!-- 添加 / 编辑部门 -->
  <UiModal v-model="deptModal" :title="deptForm.id ? '编辑部门' : '添加部门'">
    <div class="ui-field">
      <div class="ui-field__label ui-field__label--required">部门名称</div>
      <input v-model="deptForm.name" class="ui-input" maxlength="30" placeholder="请输入部门名称" />
    </div>
    <div class="ui-field" style="margin-top: 14px">
      <div class="ui-field__label">上级部门</div>
      <select v-model="deptForm.parent" class="ui-select">
        <option value="—">无（顶级部门）</option>
        <option v-for="d in parentOptions" :key="d.id" :value="d.name">{{ d.name }}</option>
      </select>
    </div>
    <div class="ui-field" style="margin-top: 14px">
      <div class="ui-field__label">部门负责人</div>
      <input v-model="deptForm.head" class="ui-input" maxlength="20" placeholder="请输入负责人姓名" />
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="deptModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="saveDept">保存</button>
    </template>
  </UiModal>

  <!-- 批量编辑 -->
  <UiModal v-model="batchModal" title="批量编辑部门">
    <div class="st-modal-tip">已选择 <b>{{ sel.length }}</b> 个部门，仅修改填写的项目，未填写的保持原值。</div>
    <div class="ui-field" style="margin-top: 14px">
      <div class="ui-field__label">部门负责人</div>
      <input v-model="batchForm.head" class="ui-input" maxlength="20" placeholder="留空则不修改" />
    </div>
    <div class="ui-field" style="margin-top: 14px">
      <div class="ui-field__label">上级部门</div>
      <select v-model="batchForm.parent" class="ui-select">
        <option value="">不修改</option>
        <option value="—">无（顶级部门）</option>
        <option v-for="d in batchParentOptions" :key="d.id" :value="d.name">{{ d.name }}</option>
      </select>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="batchModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="saveBatchEdit">保存</button>
    </template>
  </UiModal>

  <!-- 批量导入 -->
  <UiModal v-model="importModal" title="批量导入部门" size="lg" @update:model-value="onImportClose">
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
        <span>请先下载《部门导入模板》，按模板列填写部门名称、上级部门与负责人，支持 .xlsx / .xls 格式，单次不超过 500 条。</span>
      </div>
      <div class="st-import-tpl">
        <div>
          <b>部门导入模板.xlsx</b>
          <span>包含字段：部门名称*、上级部门、部门负责人</span>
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
      <div class="st-upload-tip">仅支持 .xlsx / .xls 文件，大小不超过 5MB；导入前请确认部门名称不与现有部门重复。</div>
    </template>

    <template v-else>
      <div class="st-import-result">
        <div class="st-import-result__item is-ok">
          <b>{{ pendingImport.length }}</b>
          <span>成功条数</span>
        </div>
        <div class="st-import-result__item">
          <b>0</b>
          <span>失败条数</span>
        </div>
      </div>
      <div class="ui-alert ui-alert--success" style="margin-top: 14px">
        <span class="ui-alert__icon">✓</span>
        <span>校验通过，以下部门将新增至「总公司」下，点击“完成导入”后生效。</span>
      </div>
      <div class="st-result-list">
        <div v-for="item in pendingImport" :key="item" class="st-result-row">
          <span class="pv-strong">{{ item }}</span>
          <span>上级部门：总公司</span>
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
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useSettingsStore } from '@/stores/settings'
import { usePeopleStore } from '@/stores/people'
import { toastOk, toastWarn } from '@/utils/toast'

const st = useSettingsStore()
const people = usePeopleStore()

const kw = ref('')
const parentFilter = ref('')
const sel = ref([])
const page = ref(1)
const size = ref(10)

function descendantsOf(name) {
  const out = new Set()
  let changed = true
  while (changed) {
    changed = false
    st.departments.forEach((d) => {
      if ((d.parent === name || out.has(d.parent)) && d.name !== name && !out.has(d.name)) {
        out.add(d.name)
        changed = true
      }
    })
  }
  return out
}

function deptCount(d) {
  const names = new Set([d.name, ...descendantsOf(d.name)])
  const live = people.employees.filter((e) => names.has(e.dept)).length
  return Math.max(live, Number(d.count) || 0)
}

const filtered = computed(() => {
  const k = kw.value.trim()
  return st.departments.filter((d) => {
    const okKw = !k || d.name.includes(k) || (d.head || '').includes(k)
    const okParent = !parentFilter.value || d.parent === parentFilter.value
    return okKw && okParent
  })
})
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([kw, parentFilter, size], () => {
  page.value = 1
  sel.value = []
})
watch(() => filtered.value.length, (len) => {
  const maxPage = Math.max(1, Math.ceil(len / size.value))
  if (page.value > maxPage) page.value = maxPage
})

const allPageChecked = computed(() => rows.value.length > 0 && rows.value.every((d) => sel.value.includes(d.id)))
const somePageChecked = computed(() => rows.value.some((d) => sel.value.includes(d.id)))

function toggleOne(id) {
  sel.value = sel.value.includes(id) ? sel.value.filter((x) => x !== id) : [...sel.value, id]
}
function toggleAll(e) {
  const ids = rows.value.map((d) => d.id)
  if (e.target.checked) sel.value = [...new Set([...sel.value, ...ids])]
  else sel.value = sel.value.filter((x) => !ids.includes(x))
}
function resetFilter() {
  kw.value = ''
  parentFilter.value = ''
}
function downloadTpl() {
  toastOk('部门导入模板已开始下载')
}

function blockReason(d) {
  if (st.departments.some((x) => x.parent === d.name && x.id !== d.id)) return '存在下级部门'
  if (st.users.some((u) => u.deptId === d.id || u.dept === d.name)) return '存在关联用户'
  if (deptCount(d) > 0) return '存在在职员工'
  return ''
}

const deptModal = ref(false)
const deptForm = reactive({ id: '', name: '', parent: '—', head: '' })
const parentOptions = computed(() => {
  if (!deptForm.id) return st.departments
  const blocked = descendantsOf(deptForm.name)
  return st.departments.filter((d) => d.id !== deptForm.id && !blocked.has(d.name))
})
function openDept(d) {
  Object.assign(deptForm, d ? { id: d.id, name: d.name, parent: d.parent || '—', head: d.head || '' } : { id: '', name: '', parent: '—', head: '' })
  deptModal.value = true
}
function saveDept() {
  const name = deptForm.name.trim()
  if (!name) return toastWarn('请填写部门名称')
  if (st.departments.some((d) => d.name === name && d.id !== deptForm.id)) return toastWarn('部门名称已存在')
  if (deptForm.id) {
    const self = st.departments.find((d) => d.id === deptForm.id)
    const oldName = self ? self.name : ''
    const blocked = descendantsOf(oldName)
    if (deptForm.parent === name || blocked.has(deptForm.parent)) return toastWarn('上级部门不能选择自身或其下级部门')
    if (deptForm.parent !== '—' && !st.departments.some((d) => d.name === deptForm.parent)) return toastWarn('上级部门不存在')
  }
  st.saveDepartment({ ...deptForm, name })
  deptModal.value = false
  toastOk(deptForm.id ? '部门已更新' : '部门已添加')
}

async function removeOne(d) {
  const reason = blockReason(d)
  if (reason) return toastWarn(`该部门${reason}，不能删除`)
  try {
    await ElMessageBox.confirm(`确定删除部门「${d.name}」吗？删除后不可恢复。`, '删除部门', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    const ok = st.removeDepartment(d.id)
    if (!ok) return toastWarn('该部门包含子部门或用户，不能删除')
    sel.value = sel.value.filter((x) => x !== d.id)
    toastOk('部门已删除')
  } catch { /* cancelled */ }
}

const batchModal = ref(false)
const batchForm = reactive({ head: '', parent: '' })
const batchParentOptions = computed(() => {
  const blocked = new Set()
  sel.value.forEach((id) => {
    const d = st.departments.find((x) => x.id === id)
    if (!d) return
    blocked.add(d.name)
    descendantsOf(d.name).forEach((n) => blocked.add(n))
  })
  return st.departments.filter((d) => !blocked.has(d.name))
})
function openBatchEdit() {
  if (!sel.value.length) return toastWarn('请先勾选需要编辑的部门')
  batchForm.head = ''
  batchForm.parent = ''
  batchModal.value = true
}
function saveBatchEdit() {
  const patch = {}
  if (batchForm.head.trim()) patch.head = batchForm.head.trim()
  if (batchForm.parent) patch.parent = batchForm.parent
  if (!Object.keys(patch).length) return toastWarn('请至少填写一项要修改的内容')
  const n = st.batchUpdateDepartments(sel.value, patch)
  batchModal.value = false
  sel.value = []
  toastOk(`已更新 ${n} 个部门`)
}
async function batchRemove() {
  if (!sel.value.length) return toastWarn('请先勾选需要删除的部门')
  try {
    await ElMessageBox.confirm(`确定删除已选的 ${sel.value.length} 个部门吗？包含子部门、用户或员工的部门将自动跳过。`, '批量删除部门', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    const names = sel.value.map((id) => st.departments.find((d) => d.id === id)).filter(Boolean).map((d) => d.name)
    const deletable = []
    const skipNames = []
    sel.value.forEach((id) => {
      const d = st.departments.find((x) => x.id === id)
      if (!d) return
      if (blockReason(d)) skipNames.push(d.name)
      else deletable.push(id)
    })
    const res = st.batchRemoveDepartments(deletable)
    const skipped = skipNames.length + res.skipped
    sel.value = []
    if (res.deleted > 0) toastOk(`已删除 ${res.deleted} 个，跳过 ${skipped} 个`)
    else toastWarn(`已删除 0 个，跳过 ${skipped} 个`)
  } catch { /* cancelled */ }
}

const importModal = ref(false)
const importStep = ref(1)
const importFile = ref('')
const pendingImport = ['华南大区', '西南分部', '东北事业部']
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
  importFile.value = '部门批量导入模板.xlsx'
  toastOk('文件已选择：部门批量导入模板.xlsx')
}
function finishImport() {
  let added = 0
  pendingImport.forEach((name) => {
    if (st.departments.some((d) => d.name === name)) return
    st.saveDepartment({ name, parent: '总公司', head: '—' })
    added += 1
  })
  importModal.value = false
  importStep.value = 1
  importFile.value = ''
  toastOk(`成功导入 ${added} 个部门`)
}
</script>
