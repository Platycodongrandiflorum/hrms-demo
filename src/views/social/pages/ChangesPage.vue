<template>
  <div>
    <PageHead title="增减员清单">
      <button type="button" class="ui-btn ui-btn--default" @click="exportChanges">导出清单</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">+ 新增增减员</button>
    </PageHead>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body">
        <div class="chg-stats">
          <span>待确认 <b>{{ sal.changeStats.pending }}</b> 确认后才写入社保档案</span>
          <span>已推迟 <b>{{ sal.changeStats.delayed }}</b> 已重选社保缴纳开始月</span>
          <span>已完结 <b>{{ sal.changeStats.done }}</b> 已参保 / 已减员 / 已变更</span>
          <span>当月记录 <b>{{ sal.changeStats.month }}</b> 2026 年 10 月账期</span>
        </div>
      </div>
    </div>

    <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
      账期 2026 年 10 月（申报中）：申报窗口截至 <b>2026-10-25</b>，缴费日 2026-10-31。增员 / 减员 / 变更确认后立即写入社保档案，并从次月台账生效。
    </div>
    <div v-if="pendingRows.length" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
      有 <b>{{ pendingRows.length }}</b> 条记录待确认：{{ pendingNames }}。待确认记录不会写入社保档案，也不会生成台账金额。
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="chg-title"><span style="font-weight: 600">申报清单</span><span class="ui-text--tertiary">共 {{ sal.changes.length }} 条 · 已选 {{ selectedCount }} 条</span></div>
        <div class="page-tabs">
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'all' }" @click="tab = 'all'">全部 {{ sal.changes.length }}</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'pending' }" @click="tab = 'pending'">待确认 {{ sal.changeStats.pending }}</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'insured' }" @click="tab = 'insured'">已参保 {{ doneCount('增员') }}</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'reduced' }" @click="tab = 'reduced'">已减员 {{ doneCount('减员') }}</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'changed' }" @click="tab = 'changed'">已变更 {{ doneCount('变更') }}</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'delayed' }" @click="tab = 'delayed'">已推迟 {{ sal.changeStats.delayed }}</button>
        </div>
        <div class="pv-filters" style="padding-bottom: 8px">
          <div class="pv-filter" style="width: 140px"><span class="pv-filter__label">账期</span><div class="pv-filter__ctrl"><select v-model="draft.month" class="ui-select"><option value="">全部账期</option><option value="2026-10">2026 年 10 月</option><option value="2026-11">2026 年 11 月</option><option value="2026-12">2026 年 12 月</option><option value="2027-07">2027 年 7 月</option></select></div></div>
          <div class="pv-filter" style="width: 125px"><span class="pv-filter__label">业务类型</span><div class="pv-filter__ctrl"><select v-model="draft.type" class="ui-select"><option value="">全部类型</option><option>增员</option><option>减员</option><option>变更</option></select></div></div>
          <div class="pv-filter" style="width: 140px"><span class="pv-filter__label">变更子类型</span><div class="pv-filter__ctrl"><select v-model="draft.subtype" class="ui-select"><option value="">全部子类型</option><option v-for="s in subtypes" :key="s" :value="s">{{ s }}</option></select></div></div>
          <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">缴纳城市</span><div class="pv-filter__ctrl"><select v-model="draft.city" class="ui-select"><option value="">全部城市</option><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div></div>
          <div class="pv-filter" style="width: 150px"><span class="pv-filter__label">关键词</span><input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="姓名 / 工号 / 来源" /></div>
          <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          <button type="button" class="ui-btn ui-btn--link" @click="reset">重置</button>
          <div style="margin-left: auto; display: flex; gap: 8px">
            <button type="button" class="ui-btn ui-btn--default" @click="toggleSelectAll">{{ allSelected ? '取消全选' : '全选' }}</button>
            <button type="button" class="ui-btn ui-btn--default" :disabled="!selectedCount" @click="batchConfirm">批量确认所选</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th style="width: 44px">选择</th><th>员工</th><th>业务 / 子类型</th><th>变更内容</th><th>缴纳城市 / 组织</th><th>申报基数</th><th>生效口径</th><th>来源</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="c in filtered" :key="c.id">
              <td><input v-model="c.selected" type="checkbox" :disabled="c.status !== '待确认'" /></td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ c.name }}</div><div class="pv-cell__sub pv-num">{{ c.empNo }} · {{ c.dept }}</div></div></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><span class="ui-tag" :class="typeClass(c.type)">{{ c.type }}</span> <span class="chg-subtype">{{ c.subtype && c.subtype !== c.type ? c.subtype : '—' }}</span></div>
                  <div class="pv-cell__sub">{{ c.planName || '—' }}</div>
                </div>
              </td>
              <td><div class="pv-cell" style="max-width: 270px"><div class="pv-cell__main" style="white-space: normal">{{ c.content }}</div><div class="pv-cell__sub">{{ c.remark }}</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ c.city }}市</div><div class="pv-cell__sub">{{ c.district || '—' }} · {{ c.org || '—' }}</div></div></td>
              <td class="pv-num">{{ money(c.base) }}</td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ c.startMonth }}</div><div class="pv-cell__sub pv-num">{{ c.archiveNo }}</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ c.source }}</div><div class="pv-cell__sub pv-num">{{ c.sourceDate }}</div></div></td>
              <td><span class="ui-tag" :class="statusClass(c.status)">{{ c.status }}</span></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(c)">详情</button>
                  <template v-if="c.status === '待确认'">
                    <button type="button" class="ui-btn ui-btn--link" @click="confirmOne(c)">{{ c.type === '增员' ? '确认参保' : c.type === '减员' ? '确认减员' : '确认变更' }}</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openPostpone(c)">推迟{{ c.type }}</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(c)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="removeOne(c)">删除</button>
                  </template>
                  <button v-if="c.status === '已推迟'" type="button" class="ui-btn ui-btn--link" @click="restorePending(c)">恢复待确认</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filtered.length"><td colspan="10"><div class="pv-empty-cell">没有符合条件的增减员记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="pv-pager"><span class="pv-pager__total">共 {{ filtered.length }} 条</span></div>
    </div>

    <!-- 详情 -->
    <UiModal v-model="detailOpen" :title="`增减员详情 · ${current?.name || ''}`" size="lg">
      <template v-if="current">
        <div class="chg-block-title">① 基本信息</div>
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">员工</div><div class="ui-desc__value">{{ current.name }} · <span class="pv-num">{{ current.empNo }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">部门</div><div class="ui-desc__value">{{ current.dept }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ current.type }} · {{ current.subtype || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">社保方案</div><div class="ui-desc__value">{{ current.planName || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">缴纳组织</div><div class="ui-desc__value">{{ current.org || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">参保城市</div><div class="ui-desc__value">{{ current.city }}市 · {{ current.district || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">社保档案</div><div class="ui-desc__value pv-num">{{ current.archiveNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">申报基数</div><div class="ui-desc__value pv-num">{{ money(current.base) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">生效口径</div><div class="ui-desc__value pv-num">{{ current.startMonth }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ current.source }} · {{ current.sourceDate }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><span class="ui-tag" :class="statusClass(current.status)">{{ current.status }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ current.remark || '—' }}</div></div>
        </div>
        <div class="chg-block-title" style="margin-top: 16px">② 变更预览</div>
        <div class="chg-preview">
          <div class="chg-preview__line">{{ detailPreview }}</div>
          <div v-if="current.from !== undefined || current.to !== undefined" class="chg-preview__diff">
            <span>变更前：<b>{{ current.from ?? '—' }}</b></span>
            <span class="chg-arrow">→</span>
            <span>变更后：<b>{{ current.to ?? '—' }}</b></span>
          </div>
          <div class="chg-preview__sub">{{ current.status === '待确认' ? '待确认；确认后才会写入社保档案与台账。' : current.status === '已推迟' ? '已推迟，按新选的生效月份重新进入待确认。' : '已确认，已写入社保档案。' }}</div>
        </div>
        <div class="chg-block-title" style="margin-top: 16px">③ 处理记录</div>
        <ul class="chg-logs">
          <li v-for="(log, i) in detailLogs" :key="i">
            <span class="chg-log-dot"></span>
            <div><div class="chg-log-main">{{ log.title }}</div><div class="chg-log-sub">{{ log.time }}{{ log.by ? ` · ${log.by}` : '' }}</div></div>
          </li>
        </ul>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="detailOpen = false">关闭</button></template>
    </UiModal>

    <!-- 新增/编辑 -->
    <UiModal v-model="formOpen" :title="mode === 'add' ? '新增增减员' : `编辑变更 · ${form.name}`" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">员工</label>
          <select v-model="form.empNo" class="ui-select" :disabled="mode === 'edit'" @change="onEmpChange">
            <option value="">请选择员工</option>
            <option v-for="a in sal.archives" :key="a.empNo" :value="a.empNo">{{ a.name }} · {{ a.empNo }} · {{ a.dept }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">业务类型</label>
          <div class="chg-radio-row">
            <label><input v-model="form.type" type="radio" value="增员" @change="onTypeChange" /> 增员</label>
            <label><input v-model="form.type" type="radio" value="减员" @change="onTypeChange" /> 减员</label>
            <label><input v-model="form.type" type="radio" value="变更" @change="onTypeChange" /> 变更</label>
          </div>
        </div>
        <div v-if="form.type === '变更'" class="ui-field">
          <label class="ui-field__label ui-field__label--required">变更子类型</label>
          <select v-model="form.subtype" class="ui-select" @change="syncContent"><option v-for="s in changeSubtypes" :key="s">{{ s }}</option></select>
        </div>
        <div class="ui-field" v-if="form.type !== '减员'">
          <label class="ui-field__label">社保方案</label>
          <select v-model="form.planId" class="ui-select" @change="onPlanChange"><option v-for="p in sal.plans" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        </div>
        <div class="ui-field"><label class="ui-field__label">缴纳组织</label><select v-model="form.org" class="ui-select"><option v-for="o in orgs" :key="o">{{ o }}</option></select></div>
        <div class="ui-field"><label class="ui-field__label">申报基数</label><input v-model.number="form.base" type="number" class="ui-input" :disabled="form.type === '减员'" /></div>
        <div class="ui-field"><label class="ui-field__label">{{ form.type === '减员' ? '最后缴纳月' : '生效月份' }}</label><input v-model="form.startMonth" type="month" class="ui-input" /></div>
        <div class="ui-field">
          <label class="ui-field__label">来源</label>
          <select v-model="form.source" class="ui-select"><option>手工新增</option><option>入职</option><option>离职</option><option>调薪</option><option>跨城市参保</option><option>年度调基</option><option>户籍变更</option></select>
        </div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label ui-field__label--required">变更内容</label><input v-model="form.content" class="ui-input" placeholder="如 未参保 → 北京市·标准社保方案" /></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">说明</label><input v-model="form.remark" class="ui-input" placeholder="说明变更原因及影响" /></div>
      </div>
      <div class="chg-preview" style="margin-top: 12px">
        <div class="chg-preview__title">变更预览</div>
        <div class="chg-preview__line">{{ formPreview }}</div>
        <div class="chg-preview__sub">保存后进入待确认；确认前不写入档案与台账。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitForm">保存</button>
      </template>
    </UiModal>

    <!-- 推迟 -->
    <UiModal v-model="postponeOpen" title="推迟生效">
      <div class="pv-form-grid">
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label ui-field__label--required">重新选择社保缴纳开始月</label>
          <input v-model="postponeMonth" type="month" class="ui-input" />
        </div>
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label">推迟原因</label>
          <input v-model="postponeRemark" class="ui-input" placeholder="如 员工资料未齐，延后一月申报" />
        </div>
      </div>
      <div class="chg-preview__sub" style="margin-top: 8px">推迟后状态变为「已推迟」，可恢复为待确认后重新确认。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="postponeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPostpone">确认推迟</button>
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
import { SOCIAL_CITIES, ORGS } from '@/views/social/seed'

const people = usePeopleStore()
const sal = useSocialStore()
onMounted(() => sal.ensureSeeded(people.employees))

const cities = SOCIAL_CITIES
const orgs = ORGS
const subtypes = ['增员', '减员', '基数调整', '方案调整', '城市变更', '户籍变更', '缴纳组织变更']
const changeSubtypes = ['基数调整', '方案调整', '城市变更', '户籍变更', '缴纳组织变更']
const tab = ref('all')
const draft = reactive({ month: '', type: '', subtype: '', city: '', keyword: '' })
const filters = reactive({ month: '', type: '', subtype: '', city: '', keyword: '' })
const pendingRows = computed(() => sal.changes.filter((c) => c.status === '待确认'))
const pendingNames = computed(() => pendingRows.value.map((c) => `${c.name}（${c.type}）`).join('、'))
const selectedCount = computed(() => sal.changes.filter((c) => c.selected && c.status === '待确认').length)
const doneStatus = { 增员: '已参保', 减员: '已减员', 变更: '已变更' }
function doneCount(type) { return sal.changes.filter((c) => c.status === doneStatus[type] && c.type === type).length }

const filtered = computed(() => sal.changes.filter((c) => {
  if (tab.value === 'pending' && c.status !== '待确认') return false
  if (tab.value === 'delayed' && c.status !== '已推迟') return false
  if (tab.value === 'insured' && !(c.status === '已参保' && c.type === '增员')) return false
  if (tab.value === 'reduced' && !(c.status === '已减员' && c.type === '减员')) return false
  if (tab.value === 'changed' && !(c.status === '已变更' && c.type === '变更')) return false
  if (filters.month && c.startMonth !== filters.month) return false
  if (filters.type && c.type !== filters.type) return false
  if (filters.subtype && c.subtype !== filters.subtype) return false
  if (filters.city && c.city !== filters.city) return false
  if (filters.keyword) {
    const k = filters.keyword.toLowerCase()
    if (!`${c.name}${c.empNo}${c.source}${c.subtype || ''}`.toLowerCase().includes(k)) return false
  }
  return true
}))
const allSelected = computed(() => filtered.value.length > 0 && filtered.value.filter((c) => c.status === '待确认').every((c) => c.selected))
function apply() { Object.assign(filters, draft) }
function reset() { Object.assign(draft, { month: '', type: '', subtype: '', city: '', keyword: '' }); apply() }
function toggleSelectAll() {
  const target = !allSelected.value
  filtered.value.forEach((c) => { if (c.status === '待确认') c.selected = target })
}
function money(n) { return Number(n || 0).toLocaleString('zh-CN') }
function typeClass(t) { return t === '增员' ? 'ui-tag--primary' : t === '减员' ? 'ui-tag--error' : 'ui-tag--warning' }
function statusClass(s) {
  if (['已参保', '已减员', '已变更'].includes(s)) return 'ui-tag--success'
  if (s === '已推迟') return 'ui-tag--warning'
  return 'ui-tag--primary'
}

function confirmOne(c) {
  sal.confirmChange(c.id)
  toastOk(`${c.name} 已${c.type === '增员' ? '确认参保' : c.type === '减员' ? '确认减员' : '确认变更'}`)
}
function batchConfirm() {
  const rows = sal.changes.filter((c) => c.selected && c.status === '待确认')
  if (!rows.length) { toastWarn('请先选择待确认记录'); return }
  rows.forEach((c) => sal.confirmChange(c.id))
  toastOk(`已批量确认 ${rows.length} 条记录`)
}
function removeOne(c) {
  sal.removeChange(c.id)
  toastOk('记录已删除')
}
function exportChanges() {
  const lines = ['员工,工号,业务类型,子类型,变更内容,方案,组织,城市,申报基数,生效月份,来源,状态']
  filtered.value.forEach((c) => lines.push([c.name, c.empNo, c.type, c.subtype || '', `"${c.content}"`, c.planName || '', c.org || '', c.city, c.base, c.startMonth, c.source, c.status].join(',')))
  csvDownload('增减员清单.csv', lines)
  toastOk('增减员清单已导出')
}

// 详情
const detailOpen = ref(false)
const current = ref(null)
function openDetail(c) { current.value = c; detailOpen.value = true }
const detailPreview = computed(() => {
  const c = current.value
  if (!c) return ''
  if (c.type === '减员') return `${c.name}（${c.empNo}）于 ${c.startMonth} 减员停缴，社保档案标记停保，${c.startMonth} 为最后缴纳月。`
  if (c.type === '增员') return `${c.name}（${c.empNo}）自 ${c.startMonth} 起按「${c.planName || '所选方案'}」增员参保，申报基数 ${money(c.base)}。`
  return `${c.content}，自 ${c.startMonth} 生效。`
})
const detailLogs = computed(() => {
  const c = current.value
  if (!c) return []
  const logs = [{ title: `创建记录：${c.source || '手工新增'}`, time: c.sourceDate || '2026-12-14', by: '陈静' }]
  if (c.status === '已推迟') logs.push({ title: `推迟生效至 ${c.startMonth}${c.remark ? `（${c.remark}）` : ''}`, time: c.handledAt || '2026-12-14', by: '陈静' })
  if (['已参保', '已减员', '已变更'].includes(c.status)) {
    logs.push({ title: `确认${c.type === '增员' ? '参保' : c.type === '减员' ? '减员' : '变更'}，已写入社保档案`, time: c.handledAt || '2026-12-14 10:30', by: c.handler || '陈静' })
  } else if (c.status === '待确认') {
    logs.push({ title: '等待确认，确认后写入社保档案', time: c.startMonth || '—', by: '' })
  }
  return logs
})

// 新增/编辑
const formOpen = ref(false)
const mode = ref('add')
const form = reactive({ empNo: '', name: '', dept: '', type: '增员', subtype: '', planId: null, org: '', base: 0, startMonth: '2026-12', source: '手工新增', content: '', remark: '' })
function openCreate() {
  mode.value = 'add'
  Object.assign(form, { empNo: '', name: '', dept: '', type: '增员', subtype: '', planId: sal.plans.find((p) => p.status === '启用')?.id || null, org: orgs[0], base: 0, startMonth: '2026-12', source: '手工新增', content: '', remark: '' })
  formOpen.value = true
}
function openEdit(c) {
  mode.value = 'edit'
  current.value = c
  Object.assign(form, {
    empNo: c.empNo, name: c.name, dept: c.dept, type: c.type,
    subtype: c.subtype || (c.type === '变更' ? '基数调整' : ''),
    planId: c.planId || null, org: c.org || orgs[0], base: c.base || 0,
    startMonth: c.startMonth || '2026-12', source: c.source || '手工新增', content: c.content || '', remark: c.remark || ''
  })
  formOpen.value = true
}
function onEmpChange() {
  const a = sal.archives.find((x) => x.empNo === form.empNo)
  if (!a) return
  form.name = a.name
  form.dept = a.dept
  form.planId = a.planId || form.planId
  form.org = a.org && orgs.includes(a.org) ? a.org : orgs[0]
  form.base = a.base || 0
  syncContent()
}
function onTypeChange() {
  if (form.type === '增员') { form.subtype = '增员'; form.source = '入职' }
  else if (form.type === '减员') { form.subtype = '减员'; form.source = '离职'; form.startMonth = '2026-12' }
  else { form.subtype = '基数调整'; form.source = '手工新增' }
  syncContent()
}
function onPlanChange() {
  const p = sal.plans.find((x) => x.id === form.planId)
  if (p) {
    form.org = p.city === '上海' ? '上海分公司' : p.city === '深圳' ? '深圳分公司' : '北京分公司'
  }
  syncContent()
}
function planName(id) { return sal.plans.find((p) => p.id === id)?.name || '' }
function syncContent() {
  const a = sal.archives.find((x) => x.empNo === form.empNo)
  const pn = planName(form.planId)
  if (form.type === '增员') form.content = `未参保 → ${pn || '所选方案'}`
  else if (form.type === '减员') form.content = `${a?.planName || pn || '当前方案'} → 停缴（${form.startMonth || '2026-12'} 为最后缴纳月）`
  else if (form.subtype === '基数调整') form.content = `基数调整 ${money(a?.base || 0)} → ${money(form.base)}`
  else if (form.subtype === '方案调整' || form.subtype === '城市变更') form.content = `方案调整 ${a?.planName || '当前方案'} → ${pn || '新方案'}`
  else if (form.subtype === '户籍变更') form.content = '农村 → 城镇'
  else if (form.subtype === '缴纳组织变更') form.content = `缴纳组织变更 ${a?.org || '—'} → ${form.org || '—'}`
}
const formPreview = computed(() => {
  if (form.type === '减员') return `${form.name || '员工'} 于 ${form.startMonth} 减员停缴。`
  if (form.type === '增员') return `${form.name || '员工'} 自 ${form.startMonth} 起按「${planName(form.planId) || '所选方案'}」增员参保。`
  return `${form.name || '员工'}：${form.content || '请填写变更内容'}，自 ${form.startMonth} 生效。`
})
function submitForm() {
  if (mode.value === 'edit') {
    sal.updateChange(current.value.id, {
      type: form.type, subtype: form.subtype || form.type, content: form.content,
      startMonth: form.startMonth, base: form.base, remark: form.remark,
      planId: form.planId, planName: planName(form.planId), org: form.org, source: form.source
    })
    toastOk('记录已更新')
  } else {
    const a = sal.archives.find((x) => x.empNo === form.empNo)
    if (!a) { toastWarn('请选择员工'); return }
    if (!form.content.trim()) { toastWarn('请填写变更内容'); return }
    if (form.type !== '减员' && !form.base) { toastWarn('请输入申报基数'); return }
    const p = sal.plans.find((x) => x.id === form.planId)
    sal.addChange({
      empNo: a.empNo, name: a.name, dept: a.dept, city: p ? p.city : a.city,
      district: p ? p.district : '', org: form.org,
      base: form.type === '减员' ? a.base : (form.base || a.base),
      planId: form.planId, planName: p ? p.name : a.planName,
      archiveNo: a.account || '无档案',
      type: form.type, subtype: form.subtype || form.type,
      content: form.content, startMonth: form.startMonth,
      from: form.type === '减员' ? a.planName : (form.subtype === '基数调整' ? a.base : a.planName),
      to: form.type === '减员' ? '停缴' : (form.subtype === '基数调整' ? form.base : (p ? p.name : '')),
      source: form.source, sourceDate: '2026-12-14', remark: form.remark, status: '待确认'
    })
    toastOk('增减员记录已新增，待确认')
  }
  formOpen.value = false
}

// 推迟/恢复
const postponeOpen = ref(false)
const postponeMonth = ref('2026-11')
const postponeRemark = ref('')
function openPostpone(c) { current.value = c; postponeMonth.value = c.startMonth === '2026-10' ? '2026-11' : c.startMonth; postponeRemark.value = ''; postponeOpen.value = true }
function submitPostpone() {
  sal.postponeChange(current.value.id, postponeMonth.value)
  if (postponeRemark.value.trim()) sal.updateChange(current.value.id, { remark: postponeRemark.value.trim() })
  toastOk(`已推迟，生效月份调整为 ${postponeMonth.value}`)
  postponeOpen.value = false
  if (detailOpen.value) detailOpen.value = false
}
function restorePending(c) {
  sal.updateChange(c.id, { status: '待确认' })
  toastOk(`${c.name} 的${c.type}记录已恢复待确认`)
}
</script>

<style scoped>
.chg-stats { display: flex; gap: 26px; flex-wrap: wrap; font-size: 13px; color: #595959; }
.chg-stats b { color: #1f1f1f; margin: 0 2px; }
.chg-title { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 0 10px; }
.chg-title .ui-text--tertiary { font-size: 12px; }
.chg-subtype { font-size: 12px; color: #595959; margin-left: 2px; }
.pv-filter__ctrl { width: 100% !important; }
.pv-table-wrap .ui-table--wide { min-width: 0; }
.ui-alert b { white-space: nowrap; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
.chg-block-title { font-weight: 600; font-size: 13px; padding: 4px 0 10px; border-bottom: 1px solid #f0f0f0; margin-bottom: 10px; }
.chg-preview { padding: 10px 12px; background: #f5f8ff; border: 1px solid #d6e4ff; border-radius: 6px; }
.chg-preview__title { font-size: 12px; font-weight: 600; color: #003eb3; margin-bottom: 4px; }
.chg-preview__line { font-size: 13px; color: #1f1f1f; }
.chg-preview__diff { display: flex; align-items: center; gap: 10px; margin-top: 6px; font-size: 12px; color: #595959; }
.chg-preview__diff b { color: #1f1f1f; font-weight: 600; }
.chg-arrow { color: #003eb3; font-weight: 600; }
.chg-preview__sub { font-size: 12px; color: #8c8c8c; margin-top: 4px; }
.chg-logs { list-style: none; margin: 0; padding: 0 0 0 4px; }
.chg-logs li { display: flex; gap: 10px; padding: 6px 0; position: relative; }
.chg-log-dot { width: 8px; height: 8px; border-radius: 50%; background: #003eb3; margin-top: 5px; flex-shrink: 0; }
.chg-log-main { font-size: 13px; color: #1f1f1f; }
.chg-log-sub { font-size: 12px; color: #8c8c8c; margin-top: 1px; }
.chg-radio-row { display: flex; gap: 14px; align-items: center; height: 32px; font-size: 13px; }
.chg-radio-row label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
</style>
