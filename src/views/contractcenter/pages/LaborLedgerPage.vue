<template>
  <div>
    <PageHead title="劳动合同台账">
      <button type="button" class="ui-btn ui-btn--primary" @click="batchRenew">批量续签</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-tabs cl-tabs">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          class="ui-tabs__tab"
          :aria-selected="tab === t.key"
          @click="switchTab(t.key)"
        >{{ t.label }}（{{ countOf(t.key) }}）</button>
      </div>
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">姓名</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.emp" class="ui-input" placeholder="姓名 / 工号" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">身份证号</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.idCard" class="ui-input" placeholder="输入完整身份证号" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">合同编号</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.code" class="ui-input" placeholder="如 HT-2026-2001" @keyup.enter="query" />
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="query">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 76px">姓名</th>
              <th style="width: 64px">工号</th>
              <th style="width: 72px">部门</th>
              <th>签约主体</th>
              <th style="width: 120px">合同类型</th>
              <th style="width: 96px">开始日期</th>
              <th style="width: 96px">结束日期</th>
              <th style="width: 104px">剩余天数</th>
              <th style="width: 64px">续签次数</th>
              <th style="width: 84px">状态</th>
              <th style="width: 178px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td class="cl-strong cl-nowrap">{{ c.empName }}</td>
              <td class="pv-num">{{ c.empNo }}</td>
              <td class="cl-nowrap">{{ c.dept }}</td>
              <td class="cl-nowrap">{{ c.entity }}</td>
              <td class="cl-nowrap">{{ c.type }}</td>
              <td class="pv-num cl-nowrap">{{ c.start }}</td>
              <td class="pv-num cl-nowrap">{{ c.end }}</td>
              <td class="pv-num cl-nowrap" :class="daysClass(c)">{{ daysText(c) }}</td>
              <td class="pv-num">{{ c.renewCount || 0 }}</td>
              <td><UiTag :text="effectOf(c)" :type="effectTone(effectOf(c))" /></td>
              <td>
                <div class="cl-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openEdit(c)">编辑</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(c)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link" :disabled="!canRenew(c)" :title="canRenew(c) ? '' : '仅「即将到期」「已到期且未续签」的合同可发起续签'" @click="renew(c)">续签</button>
                  <button type="button" class="ui-btn ui-btn--link" :disabled="!canChange(c)" :title="canChange(c) ? '' : '仅生效中或即将到期的已归档合同可变更'" @click="change(c)">变更合同</button>
                  <button type="button" class="ui-btn ui-btn--link cl-danger" :disabled="!canTerminate(c)" :title="canTerminate(c) ? '' : '已终止或已被续签取代的合同不可再次终止'" @click="terminate(c)">终止合同</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="11"><div class="pv-empty-cell">暂无劳动合同</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <ContractDetail v-model="detailOpen" :contract="current" />

    <UiModal v-model="editOpen" title="编辑合同">
      <div class="cl-edit-info">{{ editTarget.empName }} · {{ editTarget.code }}</div>
      <div class="ui-field">
        <label class="ui-field__label">签约主体</label>
        <select v-model="editForm.entity" class="ui-select">
          <option v-for="e in CONTRACT_ENTITIES" :key="e" :value="e">{{ e }}</option>
        </select>
      </div>
      <div class="ui-field cl-mt">
        <label class="ui-field__label">合同类型</label>
        <select v-model="editForm.type" class="ui-select">
          <option v-for="t in CONTRACT_TYPES" :key="t" :value="t">{{ t }}</option>
        </select>
      </div>
      <div class="cl-form-grid cl-mt">
        <div class="ui-field">
          <label class="ui-field__label">开始日期</label>
          <input v-model="editForm.start" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">结束日期</label>
          <input v-model="editForm.end" type="date" class="ui-input" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="editOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveEdit">保存</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ContractDetail from '../components/ContractDetail.vue'
import { CONTRACT_ENTITIES, CONTRACT_TYPES, daysLeft, effectOf, effectTone, useContractStore } from '@/stores/contracts'
import { toastOk, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const store = useContractStore()

const tabs = [
  { key: 'all', label: '全部合同' },
  { key: 'warn', label: '临期预警' },
  { key: 'renew', label: '续签管理' },
  { key: 'change', label: '变更与解除' }
]
const tab = ref('all')
const filters = reactive({ emp: '', idCard: '', code: '' })
const applied = reactive({ emp: '', idCard: '', code: '' })
const page = ref(1)
const size = ref(10)

function inTab(c, key) {
  if (key === 'warn') return effectOf(c) === '即将到期'
  if (key === 'renew') return effectOf(c) === '已到期' || c.kind === '续签'
  if (key === 'change') return (c.changes && c.changes.length) || c.kind === '变更' || !!c.terminated
  return true
}
const filtered = computed(() => {
  let list = store.labor.filter((c) => inTab(c, tab.value))
  if (applied.emp) list = list.filter((c) => c.empName.includes(applied.emp) || c.empNo.includes(applied.emp))
  if (applied.idCard) list = list.filter((c) => String(c.idCard).includes(applied.idCard))
  if (applied.code) list = list.filter((c) => c.code.includes(applied.code))
  return list.slice().sort((a, b) => (a.createTime < b.createTime ? 1 : a.createTime > b.createTime ? -1 : 0))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function countOf(key) {
  return store.labor.filter((c) => inTab(c, key)).length
}
function switchTab(key) {
  tab.value = key
  page.value = 1
}
function query() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { emp: '', idCard: '', code: '' })
  query()
}
watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})

function daysText(c) {
  if (c.stage !== '已归档' || c.terminated || c.supersededBy) return '—'
  const d = daysLeft(c.end)
  if (d < 0) return `已逾期 ${-d} 天`
  return `剩余 ${d} 天`
}
function daysClass(c) {
  if (c.stage !== '已归档' || c.terminated || c.supersededBy) return ''
  const d = daysLeft(c.end)
  if (d < 0) return 'cl-error'
  if (d <= 30) return 'cl-warning'
  return ''
}

function canRenew(c) {
  return ['即将到期', '已到期'].includes(effectOf(c)) && !c.terminated && !c.supersededBy
}
function canChange(c) {
  return c.stage === '已归档' && ['生效中', '即将到期'].includes(effectOf(c)) && !c.terminated
}
function canTerminate(c) {
  return c.stage === '已归档' && !c.terminated && !c.supersededBy
}

const detailOpen = ref(false)
const current = ref({})
function openDetail(c) {
  current.value = c
  detailOpen.value = true
}

const editOpen = ref(false)
const editTarget = ref({})
const editForm = reactive({ entity: '', type: '', start: '', end: '' })
function openEdit(c) {
  editTarget.value = c
  Object.assign(editForm, { entity: c.entity, type: c.type, start: c.start, end: c.end })
  editOpen.value = true
}
function saveEdit() {
  if (!editForm.start || !editForm.end) return toastWarn('请选择合同起止日期')
  if (editForm.end < editForm.start) return toastWarn('结束日期不能早于开始日期')
  store.updateContract(editTarget.value.id, { ...editForm })
  editOpen.value = false
  toastOk('合同已更新')
}

async function renew(c) {
  if (!canRenew(c)) return
  try {
    await ElMessageBox.confirm(`确认为「${c.empName}」发起续签？系统将生成一份待发起的续签合同。`, '续签确认', {
      confirmButtonText: '发起续签', cancelButtonText: '取消'
    })
    store.renewContract(c.id)
    toastOk('已生成续签合同，请到「合同签署」中发起')
  } catch {}
}
async function change(c) {
  if (!canChange(c)) return
  try {
    const { value } = await ElMessageBox.prompt('请输入变更说明', '变更合同', {
      confirmButtonText: '生成变更协议', cancelButtonText: '取消',
      inputPlaceholder: '如 工作地点由北京调整为上海',
      inputValidator: (v) => (v && v.trim() ? true : '请输入变更说明')
    })
    store.changeContract(c.id, value.trim())
    toastOk('已生成合同变更协议，请到「合同签署」中发起')
  } catch {}
}
async function terminate(c) {
  if (!canTerminate(c)) return
  try {
    const { value } = await ElMessageBox.prompt(`确认终止「${c.empName}」的劳动合同？`, '终止合同', {
      confirmButtonText: '确认终止', cancelButtonText: '取消',
      inputPlaceholder: '请输入终止原因',
      inputValidator: (v) => (v && v.trim() ? true : '请输入终止原因')
    })
    store.terminateContract(c.id, value.trim())
    toastOk('合同已终止')
  } catch {}
}

async function batchRenew() {
  const list = store.labor.filter((c) => effectOf(c) === '即将到期' && !c.terminated && !c.supersededBy)
  if (!list.length) return toastWarn('暂无即将到期的合同')
  try {
    await ElMessageBox.confirm(`将为 ${list.length} 份即将到期的合同生成续签合同，是否继续？`, '批量续签', {
      confirmButtonText: '确认续签', cancelButtonText: '取消'
    })
    list.forEach((c) => store.renewContract(c.id))
    toastOk(`已生成 ${list.length} 份续签合同`)
  } catch {}
}
</script>

<style scoped>
.cl-tabs { padding: 0 16px; }
.ui-table { table-layout: fixed; }
.cl-strong { font-weight: 600; }
.cl-nowrap { white-space: nowrap; }
.cl-ops { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.cl-ops .ui-btn--link { padding: 0; font-size: 12px; }
.cl-ops .ui-btn--link:disabled { color: var(--muted-foreground); opacity: .45; cursor: not-allowed; }
.cl-danger { color: var(--palette-error-6); }
.cl-error { color: var(--palette-error-6); }
.cl-warning { color: var(--palette-warning-6); }
.cl-edit-info { margin-bottom: 12px; font-size: 12px; color: var(--muted-foreground); }
.cl-mt { margin-top: 14px; }
.cl-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
</style>
