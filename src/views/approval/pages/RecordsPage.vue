<template>
  <div>
    <div class="pv-page-head">
      <div>
        <h1 class="pv-page-head__title">申请记录</h1>
        <div class="pv-page-head__desc">
          查看所有已完成审批的申请记录。
          <span class="ap-scope">{{ scopeText }}</span>
        </div>
      </div>
      <div class="pv-page-head__act">
        <button type="button" class="ui-btn ui-btn--default" @click="toggleRole">{{ isAdmin ? '切换为员工视角' : '切换为管理员' }}</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="exportRecords">导出</button>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar ap-rec-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.dept" class="ui-select" aria-label="所属部门">
                  <option value="">全部部门</option>
                  <option v-for="d in depts" :key="d" :value="d">{{ d }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.person" class="ui-select" aria-label="申请人">
                  <option value="">全部人员</option>
                  <option v-for="p in people" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <div class="pv-filter__ctrl ap-w-140">
                <input v-model="filters.kw" class="ui-input" placeholder="审批编号" aria-label="审批编号" />
              </div>
            </div>
            <div class="pv-filter">
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.status" class="ui-select" aria-label="审批结果">
                  <option value="">全部状态</option>
                  <option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <div class="pv-filter__ctrl ap-range">
                <input v-model="filters.from" class="ui-input ap-w-140" type="date" aria-label="提交开始日期" />
                <span class="ap-sep">至</span>
                <input v-model="filters.to" class="ui-input ap-w-140" type="date" aria-label="提交结束日期" />
              </div>
            </div>
          </div>
          <button type="button" class="ui-btn ui-btn--soft ui-btn--sm" @click="reset">重置</button>
        </div>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table ap-rec-table">
          <thead>
            <tr>
              <th class="pv-checkcol">
                <label class="ui-check">
                  <input type="checkbox" :checked="allChecked" @change="toggleAll($event.target.checked)" />
                  <span class="ui-check__box">✓</span>
                </label>
              </th>
              <th>审批编号</th>
              <th>审批类型</th>
              <th>子类</th>
              <th>申请标题</th>
              <th style="width: 56px">明细</th>
              <th>申请人</th>
              <th>所属部门</th>
              <th>提交时间</th>
              <th>完成时间</th>
              <th>审批结果</th>
              <th style="width: 112px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.id">
              <td class="pv-checkcol">
                <label class="ui-check">
                  <input v-model="selected" type="checkbox" :value="r.id" />
                  <span class="ui-check__box">✓</span>
                </label>
              </td>
              <td class="ap-nowrap ap-num">{{ r.id }}</td>
              <td class="ap-nowrap">{{ r.cat }}<span v-if="isBatch(r)" class="ap-chip">批量</span></td>
              <td class="ap-nowrap">{{ r.sub }}</td>
              <td>{{ r.title }}</td>
              <td class="ap-nowrap ap-num">{{ r.detailCount || 1 }}</td>
              <td class="ap-nowrap">{{ r.applicant }}</td>
              <td class="ap-nowrap">{{ r.dept }}</td>
              <td class="ap-nowrap ap-num">{{ r.submitDate }}</td>
              <td class="ap-nowrap ap-num">{{ r.doneDate || '—' }}</td>
              <td><UiTag :text="r.status" :type="statusType(r.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button v-if="r.hasAttach" type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="downloadAttach(r)">下载</button>
                  <span v-else class="ap-sep">—</span>
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="view(r)">查看</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="12"><div class="pv-empty-cell">暂无记录</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <ApprovalDetail v-model="detailOpen" :app="current" />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ApprovalDetail from '../components/ApprovalDetail.vue'
import { useApprovalStore } from '@/stores/approval'
import { toastInfo } from '@/utils/toast'

const store = useApprovalStore()
const CURRENT_USER = '杨帆'
const statusOptions = ['已通过', '部分通过', '已拒绝', '已撤回', '审批中']

const isAdmin = ref(true)
const scopeText = computed(() => (isAdmin.value
  ? '当前角色：管理员 · 查看全部部门记录'
  : '当前角色：普通员工 · 仅查看本人记录'))

const depts = computed(() => [...new Set(store.records.map((r) => r.dept).filter(Boolean))])
const people = computed(() => [...new Set(store.records.map((r) => r.applicant).filter(Boolean))])

const filters = reactive({ dept: '', person: '', kw: '', status: '', from: '', to: '' })
const page = ref(1)
const size = ref(10)
const selected = ref([])

const filtered = computed(() => {
  const kw = filters.kw.trim().toLowerCase()
  return store.records.filter((r) => {
    if (!isAdmin.value && r.applicant !== CURRENT_USER) return false
    if (filters.dept && r.dept !== filters.dept) return false
    if (filters.person && r.applicant !== filters.person) return false
    if (filters.status && r.status !== filters.status) return false
    if (kw && !String(r.id).toLowerCase().includes(kw)) return false
    if (filters.from && String(r.submitDate || '').slice(0, 10) < filters.from) return false
    if (filters.to && String(r.submitDate || '').slice(0, 10) > filters.to) return false
    return true
  })
})

const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const allChecked = computed(() => pageRows.value.length > 0 && pageRows.value.every((r) => selected.value.includes(r.id)))

watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})
watch([() => filters.dept, () => filters.person, () => filters.status, () => filters.kw, () => filters.from, () => filters.to, isAdmin], () => {
  page.value = 1
  selected.value = []
})

function reset() {
  Object.keys(filters).forEach((k) => { filters[k] = '' })
  page.value = 1
  selected.value = []
}

function toggleRole() {
  isAdmin.value = !isAdmin.value
}

function toggleAll(checked) {
  selected.value = checked ? pageRows.value.map((r) => r.id) : []
}

function isBatch(r) {
  return !!(r && (r.detailCount && r.detailCount > 1))
}

const STATUS_MAP = { 审批中: 'warning', 已通过: 'success', 部分通过: 'warning', 已拒绝: 'error', 已驳回: 'error', 已撤回: 'default' }
function statusType(s) {
  return STATUS_MAP[s] || 'default'
}

const detailOpen = ref(false)
const current = ref({})
function view(r) {
  const app = store.recordById(r.id) || r
  current.value = app
  detailOpen.value = true
}

function downloadAttach(r) {
  toastInfo(`已开始下载「${r.title}」的附件`)
}
function exportRecords() {
  toastInfo('正在导出 Excel…')
}
</script>

<style scoped>
.ap-scope { color: var(--primary); margin-left: 6px; }
.ap-rec-toolbar { margin-bottom: var(--space-sm); align-items: center; }
.ap-w-140 { width: 140px; }
.ap-range { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; width: auto; }
.ap-sep { font-size: 12px; color: var(--muted-foreground); }
.ap-nowrap { white-space: nowrap; }
.ap-num { font-variant-numeric: tabular-nums; }
.ap-chip {
  display: inline-block;
  margin-left: 6px;
  padding: 0 5px;
  font-size: 11px;
  line-height: 17px;
  color: var(--palette-warning-7, var(--palette-warning-6));
  background: var(--palette-warning-1, #fffbe6);
  border: 1px solid var(--palette-warning-3, #ffe58f);
  border-radius: 4px;
}
.ap-rec-table :deep(th),
.ap-rec-table :deep(td) { padding: 0 6px; }
.ap-rec-table :deep(th:first-child),
.ap-rec-table :deep(td:first-child) { padding-left: var(--space-sm); }
.ap-rec-table :deep(th:last-child),
.ap-rec-table :deep(td:last-child) { padding-right: var(--space-sm); }
.ap-rec-table :deep(.pv-ops) { gap: 6px; }
</style>
