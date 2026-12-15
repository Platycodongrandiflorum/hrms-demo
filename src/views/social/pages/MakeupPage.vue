<template>
  <div>
    <PageHead title="补缴申请">
      <button type="button" class="ui-btn ui-btn--default" @click="exportDetails">导出明细</button>
      <button type="button" class="ui-btn ui-btn--default" @click="downloadTemplate">下载导入模板</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openImport">导入补缴明细</button>
    </PageHead>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body">
        <div class="mk-stats">
          <span>待办批次 <b class="is-warn">{{ pendingBatches }}</b> 另有 {{ sal.makeupStats.doneBatches }} 个已完成</span>
          <span>待补缴 <b class="is-warn">{{ sal.makeupStats.pendingPersons }}</b> 人 已导入、还没登记结果</span>
          <span>登记成功 <b>{{ sal.makeupStats.imported }}</b> 人 线下已申报成功</span>
          <span>登记失败 <b>{{ sal.makeupStats.failed }}</b> 人 需核对后重新申报</span>
          <span>应补金额合计 <b>￥{{ money(sal.makeupStats.amount) }}</b> 含滞纳金 · 全部批次</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="mk-tabs">
          <div class="page-tabs">
            <button type="button" class="page-tab" :class="{ 'is-on': tab === 'batch' }" @click="tab = 'batch'">补缴批次 {{ sal.makeupBatches.length }}</button>
            <button type="button" class="page-tab" :class="{ 'is-on': tab === 'detail' }" @click="tab = 'detail'">补缴明细 {{ sal.makeupDetails.length }}</button>
          </div>
        </div>
      </div>

      <div class="ui-card__body" style="padding-top: 0; padding-bottom: 0">
        <div class="mk-title"><span style="font-weight: 600">{{ tab === 'batch' ? `补缴批次（${sal.makeupBatches.length}）` : `补缴明细（${sal.makeupDetails.length}）` }}</span></div>
        <div class="pv-filters" style="padding-bottom: 8px">
          <div class="pv-filter" style="width: 145px"><span class="pv-filter__label">状态</span><div class="pv-filter__ctrl"><select v-model="draft.status" class="ui-select"><option value="">全部状态</option><template v-if="tab === 'batch'"><option>处理中</option><option>待补缴</option><option>已完成</option></template><template v-else><option value="待补缴">待补缴</option><option value="已登记">成功</option><option value="登记失败">失败</option></template></select></div></div>
          <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">城市</span><div class="pv-filter__ctrl"><select v-model="draft.city" class="ui-select"><option value="">全部城市</option><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div></div>
          <div v-if="tab === 'detail'" class="pv-filter" style="width: 190px"><span class="pv-filter__label">所属批次</span><div class="pv-filter__ctrl"><select v-model="draft.batchNo" class="ui-select"><option value="">全部批次</option><option v-for="b in sal.makeupBatches" :key="b.id" :value="b.id">{{ b.id }}</option></select></div></div>
          <div class="pv-filter"><span class="pv-filter__label">关键词</span><input v-model="draft.keyword" class="ui-input pv-filter__ctrl" :placeholder="tab === 'batch' ? '批次号 / 导入人 / 来源文件' : '姓名 / 工号 / 险种'" /></div>
          <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          <button type="button" class="ui-btn ui-btn--link" @click="reset">重置</button>
        </div>
      </div>

      <div v-if="tab === 'batch'" class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead><tr><th>批次号 / 导入人</th><th>导入时间 / 城市</th><th>来源文件</th><th>应补金额</th><th>已登记</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="b in filteredBatches" :key="b.id">
              <td><div class="pv-cell"><div class="pv-cell__main pv-num">{{ b.id }}</div><div class="pv-cell__sub">{{ b.total }} 人 · {{ b.importer }} 导入</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ b.importTime }}</div><div class="pv-cell__sub">{{ b.city }}市</div></div></td>
              <td>{{ b.file }}</td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-num">￥{{ money(b.amount) }}</div><div class="pv-cell__sub">含滞纳金</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-num">{{ b.done }} / {{ b.total }}</div><div class="pv-cell__sub">成功 {{ b.success }} · 失败 {{ b.fail }}</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main"><span class="ui-tag" :class="b.status === '已完成' ? 'ui-tag--success' : b.status === '处理中' ? 'ui-tag--primary' : 'ui-tag--warning'">{{ b.status }}</span></div><div class="pv-cell__sub">{{ b.note }}</div></div></td>
              <td><div class="pv-ops"><button type="button" class="ui-btn ui-btn--link" @click="openBatch(b)">详情</button><button type="button" class="ui-btn ui-btn--link" @click="openBatch(b)">登记结果</button></div></td>
            </tr>
            <tr v-if="!filteredBatches.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的补缴批次</div></td></tr>
          </tbody>
        </table>
      </div>

      <div v-else class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>所属批次</th><th>员工</th><th>险种</th><th>所属期</th><th>缴费基数</th><th>个人</th><th>单位</th><th>滞纳金</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="d in filteredDetails" :key="d.id">
              <td class="pv-num" style="font-size: 12px">{{ d.batchNo }}</td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ d.name }}</div><div class="pv-cell__sub pv-num">{{ d.empNo }} · {{ d.dept }}</div></div></td>
              <td>{{ d.insurance }}</td><td class="pv-num">{{ d.period }}</td><td class="pv-num">{{ money(d.base) }}</td>
              <td class="pv-num">{{ money(d.person) }}</td><td class="pv-num">{{ money(d.company) }}</td><td class="pv-num">{{ money(d.late) }}</td>
              <td><span class="ui-tag" :class="statusClass(d.status)">{{ statusLabel(d.status) }}</span></td>
              <td><div class="pv-ops"><button v-if="d.status === '已登记'" type="button" class="ui-btn ui-btn--link" disabled>已完成</button><template v-else><button type="button" class="ui-btn ui-btn--link" @click="registerOne(d, true)">确认成功</button><button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="registerOne(d, false)">标记失败</button></template></div></td>
            </tr>
            <tr v-if="!filteredDetails.length"><td colspan="10"><div class="pv-empty-cell">没有符合条件的补缴明细</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="pv-pager"><span class="pv-pager__total">共 {{ tab === 'batch' ? filteredBatches.length : filteredDetails.length }} 条</span></div>
    </div>

    <!-- 批次详情 -->
    <UiModal v-model="batchOpen" :title="`补缴批次 · ${current?.id || ''}`" size="xl">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--3" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">导入人</div><div class="ui-desc__value">{{ current.importer }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">导入时间</div><div class="ui-desc__value">{{ current.importTime }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">城市</div><div class="ui-desc__value">{{ current.city }}市</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源文件</div><div class="ui-desc__value">{{ current.file }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">应补金额</div><div class="ui-desc__value pv-num">￥{{ money(current.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ current.status }} · {{ current.note }}</div></div>
        </div>
        <div class="mk-detail-head">
          <span class="pv-strong">明细清单（{{ currentDetails.length }} 条）</span>
          <label class="ui-check"><input type="checkbox" :checked="allDetailsChecked" :disabled="!selectableDetails.length" @change="toggleAllDetails" /> 全选未成功明细（{{ selectableDetails.length }}）</label>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit" style="max-height: 360px; overflow-y: auto; border: 1px solid var(--divider-color); border-radius: 6px">
          <table class="ui-table">
            <thead><tr><th style="width: 44px">选择</th><th>姓名</th><th>险种</th><th>所属期</th><th>个人</th><th>单位</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <template v-for="d in currentDetails" :key="d.id">
                <tr>
                  <td><input v-model="selectedDetailIds" type="checkbox" :value="d.id" :disabled="d.status === '已登记'" /></td>
                  <td><div class="pv-cell"><div class="pv-cell__main">{{ d.name }}</div><div class="pv-cell__sub pv-num">{{ d.empNo }} · {{ d.dept }}</div></div></td>
                  <td>{{ d.insurance }}</td><td class="pv-num">{{ d.period }}</td>
                  <td class="pv-num">{{ money(d.person) }}</td><td class="pv-num">{{ money(d.company) }}</td>
                  <td><span class="ui-tag" :class="statusClass(d.status)">{{ statusLabel(d.status) }}</span></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="expandedId = expandedId === d.id ? null : d.id">{{ expandedId === d.id ? '收起' : '明细' }}</button>
                      <button v-if="d.status !== '已登记'" type="button" class="ui-btn ui-btn--link" @click="registerOne(d, true)">成功</button>
                      <button v-if="d.status !== '已登记'" type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="registerOne(d, false)">失败</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="expandedId === d.id" class="mk-expand-row">
                  <td></td>
                  <td colspan="7">
                    <div class="mk-expand-grid">
                      <span>证件号：<b class="pv-num">{{ maskIdCard(d.idCard) }}</b></span>
                      <span>缴费基数：<b class="pv-num">{{ money(d.base) }}</b></span>
                      <span>个人金额：<b class="pv-num">{{ money(d.person) }}</b></span>
                      <span>单位金额：<b class="pv-num">{{ money(d.company) }}</b></span>
                      <span>滞纳金：<b class="pv-num">{{ money(d.late) }}</b></span>
                      <span>应补小计：<b class="pv-num">{{ money((d.person || 0) + (d.company || 0) + (d.late || 0)) }}</b></span>
                      <span>当前结果：<b>{{ statusLabel(d.status) }}</b></span>
                      <span v-if="d.status === '登记失败'">处理建议：<b>核对参保地申报回执后重新登记</b></span>
                    </div>
                  </td>
                </tr>
              </template>
              <tr v-if="!currentDetails.length"><td colspan="8"><div class="pv-empty-cell">该批次暂无明细</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">勾选未成功明细后可批量「确认申报成功」或「标记补缴失败」；登记结果会回写批次进度与状态。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--danger" :disabled="!selectedDetailIds.length" @click="registerSelected(false)">标记补缴失败<span v-if="selectedDetailIds.length">（{{ selectedDetailIds.length }}）</span></button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!selectedDetailIds.length" @click="registerSelected(true)">确认申报成功<span v-if="selectedDetailIds.length">（{{ selectedDetailIds.length }}）</span></button>
      </template>
    </UiModal>

    <!-- 导入 -->
    <UiModal v-model="importOpen" title="导入补缴明细" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label ui-field__label--required">导入文件</label><input v-model="importForm.file" class="ui-input" placeholder="补缴名单_1214.xlsx" /></div>
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">城市</label><select v-model="importForm.city" class="ui-select"><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div>
        <div class="ui-field"><label class="ui-field__label">解析条数</label><input v-model.number="importForm.count" type="number" min="1" max="10" class="ui-input" @change="buildImportRows" /></div>
      </div>
      <div class="mk-import-head">
        <span class="pv-strong">导入预览（{{ importRows.length }} 条，已选 {{ importSelectedRows.length }} 条）</span>
        <label class="ui-check"><input type="checkbox" :checked="allImportChecked" @change="toggleAllImport" /> 全选</label>
      </div>
      <div class="pv-table-wrap pv-table-wrap--fit" style="max-height: 300px; overflow-y: auto; border: 1px solid var(--divider-color); border-radius: 6px">
        <table class="ui-table" style="min-width: 760px">
          <thead><tr><th style="width: 40px">选</th><th>姓名 / 工号</th><th>险种</th><th>所属期</th><th>基数</th><th>个人</th><th>单位</th><th>滞纳金</th></tr></thead>
          <tbody>
            <tr v-for="r in importRows" :key="r.empNo + r.insurance">
              <td><input v-model="r.picked" type="checkbox" /></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ r.name }}</div><div class="pv-cell__sub pv-num">{{ r.empNo }} · {{ r.dept }}</div></div></td>
              <td>{{ r.insurance }}</td><td class="pv-num">{{ r.period }}</td><td class="pv-num">{{ money(r.base) }}</td>
              <td class="pv-num">{{ money(r.person) }}</td><td class="pv-num">{{ money(r.company) }}</td><td class="pv-num">{{ money(r.late) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="mk-import-sum">
        <span>已选 <b>{{ importSelectedRows.length }}</b> 条</span>
        <span>应补金额 <b>￥{{ money(importTotal) }}</b></span>
        <span>导入后批次状态 <b>待补缴</b></span>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 6px">请使用「下载导入模板」的列顺序：姓名、工号、险种、所属期、缴费基数、个人金额、单位金额、滞纳金。证件号按档案脱敏展示。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!importSelectedRows.length" @click="submitImport">确认导入（{{ importSelectedRows.length }} 条）</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSocialStore } from '@/stores/social'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'
import { SOCIAL_CITIES } from '@/views/social/seed'

const people = usePeopleStore()
const sal = useSocialStore()
onMounted(() => sal.ensureSeeded(people.employees))

const cities = SOCIAL_CITIES
const tab = ref('batch')
const draft = reactive({ status: '', city: '', batchNo: '', keyword: '' })
const filters = reactive({ status: '', city: '', batchNo: '', keyword: '' })
const pendingBatches = computed(() => sal.makeupBatches.filter((b) => b.status !== '已完成').length)
function statusLabel(s) { return s === '已登记' ? '成功' : s === '登记失败' ? '失败' : s }
function statusClass(s) { return s === '已登记' ? 'ui-tag--success' : s === '登记失败' ? 'ui-tag--error' : 'ui-tag--warning' }
function maskIdCard(id) {
  if (!id) return '—'
  const v = String(id)
  return v.length > 10 ? `${v.slice(0, 6)}********${v.slice(-4)}` : v
}
const filteredBatches = computed(() => sal.makeupBatches.filter((b) => {
  if (filters.status && b.status !== filters.status) return false
  if (filters.city && b.city !== filters.city) return false
  if (filters.keyword) {
    const k = filters.keyword.toLowerCase()
    if (!`${b.id}${b.importer}${b.file}`.toLowerCase().includes(k)) return false
  }
  return true
}))
const filteredDetails = computed(() => sal.makeupDetails.filter((d) => {
  if (filters.status && d.status !== filters.status) return false
  if (filters.batchNo && d.batchNo !== filters.batchNo) return false
  if (filters.city) {
    const b = sal.makeupBatches.find((x) => x.id === d.batchNo)
    if (!b || b.city !== filters.city) return false
  }
  if (filters.keyword) {
    const k = filters.keyword.toLowerCase()
    if (!`${d.name}${d.empNo}${d.insurance}`.toLowerCase().includes(k)) return false
  }
  return true
}))
function apply() { Object.assign(filters, draft) }
function reset() { Object.assign(draft, { status: '', city: '', batchNo: '', keyword: '' }); apply() }
function money(n) { return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }

// 批次详情
const batchOpen = ref(false)
const current = ref(null)
const selectedDetailIds = ref([])
const expandedId = ref(null)
const currentDetails = computed(() => current.value ? sal.makeupDetails.filter((d) => d.batchNo === current.value.id) : [])
const selectableDetails = computed(() => currentDetails.value.filter((d) => d.status !== '已登记'))
const allDetailsChecked = computed(() => selectableDetails.value.length > 0 && selectableDetails.value.every((d) => selectedDetailIds.value.includes(d.id)))
function openBatch(b) {
  current.value = b
  selectedDetailIds.value = []
  expandedId.value = null
  batchOpen.value = true
}
function toggleAllDetails(e) {
  selectedDetailIds.value = e.target.checked ? selectableDetails.value.map((d) => d.id) : []
}
function refreshCurrent() {
  if (!current.value) return
  const fresh = sal.makeupBatches.find((b) => b.id === current.value.id)
  if (fresh) current.value = fresh
}
function registerOne(d, ok) {
  sal.registerMakeupDetail(d.id, ok)
  toastOk(`${d.name} · ${d.insurance} 已${ok ? '登记成功' : '标记失败'}`)
  selectedDetailIds.value = selectedDetailIds.value.filter((id) => id !== d.id)
  refreshCurrent()
}
function registerSelected(ok) {
  const ids = selectedDetailIds.value.filter((id) => {
    const d = sal.makeupDetails.find((x) => x.id === id)
    return d && d.status !== '已登记'
  })
  if (!ids.length) { toastWarn('请先选择未成功的明细'); return }
  sal.registerMakeupRows(ids, ok)
  toastOk(`已批量${ok ? '确认申报成功' : '标记补缴失败'} ${ids.length} 条明细`)
  selectedDetailIds.value = []
  refreshCurrent()
}

// 导入预览
const importOpen = ref(false)
const importForm = reactive({ file: '补缴名单_1214.xlsx', city: '北京', count: 3 })
const importRows = reactive([])
const importSelectedRows = computed(() => importRows.filter((r) => r.picked))
const allImportChecked = computed(() => importRows.length > 0 && importRows.every((r) => r.picked))
const importTotal = computed(() => importSelectedRows.value.reduce((n, r) => n + r.person + r.company + r.late, 0))
function buildImportRows() {
  const n = Math.min(Math.max(Number(importForm.count) || 1, 1), 10)
  importForm.count = n
  const list = sal.archives.filter((a) => a.planId).slice(0, n)
  importRows.splice(0, importRows.length)
  list.forEach((a, i) => {
    const base = Number(a.base) || 15000
    const insurance = i % 2 === 0 ? '养老' : '医疗'
    const person = Math.round(base * (insurance === '养老' ? 0.08 : 0.02))
    const company = Math.round(base * (insurance === '养老' ? 0.16 : 0.098))
    const late = Math.round((person + company) * 0.005 * 2 * 100) / 100
    importRows.push({
      picked: true, empNo: a.empNo, name: a.name, dept: a.dept,
      idCard: a.account || `SB${a.empNo}`, insurance, period: '2026-08',
      base, person, company, late
    })
  })
}
function openImport() {
  Object.assign(importForm, { file: '补缴名单_1214.xlsx', city: '北京', count: 3 })
  buildImportRows()
  importOpen.value = true
}
function toggleAllImport(e) { importRows.forEach((r) => { r.picked = e.target.checked }) }
function submitImport() {
  if (!importForm.file.trim()) { toastWarn('请填写导入文件名称'); return }
  if (!importSelectedRows.value.length) { toastWarn('请至少选择一条待导入明细'); return }
  const rows = importSelectedRows.value.map((r) => ({ ...r }))
  const id = sal.importMakeup({ file: importForm.file.trim(), city: importForm.city, rows })
  toastOk(`已导入 ${rows.length} 条补缴明细，生成批次 ${id}`)
  importOpen.value = false
  tab.value = 'batch'
}

function exportDetails() {
  const lines = ['批次号,姓名,工号,部门,险种,所属期,基数,个人,单位,滞纳金,状态']
  sal.makeupDetails.forEach((d) => lines.push([d.batchNo, d.name, d.empNo, d.dept, d.insurance, d.period, d.base, d.person, d.company, d.late, statusLabel(d.status)].join(',')))
  csvDownload('补缴明细.csv', lines)
  toastOk('补缴明细已导出')
}
function downloadTemplate() {
  csvDownload('补缴导入模板.csv', ['姓名,工号,险种,所属期,缴费基数,个人金额,单位金额,滞纳金', '杨帆,E1001,养老,2026-08,24000,1920,3840,38.4'])
  toastOk('导入模板已下载')
}
</script>

<style scoped>
.mk-stats { display: flex; gap: 26px; flex-wrap: wrap; font-size: 13px; color: #595959; }
.mk-stats b { color: #1f1f1f; margin: 0 2px; }
.mk-stats b.is-warn { color: #d46b08; }
.mk-tabs { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.mk-tabs .page-tabs { margin-bottom: 0; }
.mk-title { display: flex; justify-content: space-between; align-items: baseline; padding: 8px 0 4px; }
.mk-title .ui-text--tertiary { font-size: 12px; }
.pv-filter__ctrl { width: 100% !important; }
.pv-table-wrap .ui-table--wide { min-width: 0 !important; }
.pv-table-wrap .ui-table--wide { min-width: 1180px; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
.mk-detail-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
.mk-expand-row td { background: #fafafa; padding: 8px 12px 10px 56px; }
.mk-expand-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px 18px; font-size: 12px; color: #595959; }
.mk-expand-grid b { color: #1f1f1f; font-weight: 500; }
.mk-import-head { display: flex; align-items: center; justify-content: space-between; margin: 14px 0 8px; font-size: 13px; }
.mk-import-sum { display: flex; gap: 18px; flex-wrap: wrap; padding: 10px 12px; margin-top: 10px; background: #fafafa; border-radius: 6px; font-size: 12px; color: #595959; }
.mk-import-sum b { color: #1f1f1f; }
</style>
