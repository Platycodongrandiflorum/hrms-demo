<template>
  <div>
    <PageHead title="汇报统计">
      <button type="button" class="ui-btn ui-btn--default" @click="exportReport">导出报表</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="rs-stats">
          <div class="rs-stat">
            <span class="rs-stat__icon rs-stat__icon--daily" aria-hidden="true">📅</span>
            <div>
              <div class="rs-stat__label">日报总数</div>
              <div class="rs-stat__value">{{ dailyCount }}</div>
              <div class="rs-stat__sub">含草稿 {{ dailyDraftCount }} 篇</div>
            </div>
          </div>
          <div class="rs-stat">
            <span class="rs-stat__icon rs-stat__icon--weekly" aria-hidden="true">📊</span>
            <div>
              <div class="rs-stat__label">周报总数</div>
              <div class="rs-stat__value">{{ weeklyCount }}</div>
              <div class="rs-stat__sub">含草稿 {{ weeklyDraftCount }} 篇</div>
            </div>
          </div>
          <div class="rs-stat">
            <span class="rs-stat__icon rs-stat__icon--monthly" aria-hidden="true">📈</span>
            <div>
              <div class="rs-stat__label">月报总数</div>
              <div class="rs-stat__value">{{ monthlyCount }}</div>
              <div class="rs-stat__sub">含草稿 {{ monthlyDraftCount }} 篇</div>
            </div>
          </div>
          <div class="rs-stat">
            <span class="rs-stat__icon rs-stat__icon--rate" aria-hidden="true">✓</span>
            <div>
              <div class="rs-stat__label">按时提交率</div>
              <div class="rs-stat__value">{{ rate }}<span class="rs-stat__unit">%</span></div>
              <div class="rs-stat__sub">已提交 {{ submitted.length }} / 共 {{ total }} 篇</div>
            </div>
          </div>
        </div>

        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">月份</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="month" class="ui-select">
                  <option value="">全部</option>
                  <option v-for="m in months" :key="m.value" :value="m.value">{{ m.label }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="type" class="ui-select">
                  <option value="">全部</option>
                  <option v-for="t in types" :key="t.key" :value="t.key">{{ t.label }}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 88px">类型</th>
              <th>标题</th>
              <th style="width: 110px">提交人</th>
              <th style="width: 168px">提交时间</th>
              <th style="width: 88px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.id">
              <td><UiTag :text="typeLabel(r.type)" :type="typeTag(r.type)" /></td>
              <td>
                <span class="rs-title">{{ r.title }}</span>
                <UiTag v-if="r.status === '草稿'" text="草稿" type="default" class="rs-draft-tag" />
              </td>
              <td class="rs-nowrap">{{ r.submitter }}</td>
              <td class="pv-num rs-nowrap">{{ r.submitAt || '—' }}</td>
              <td>
                <button type="button" class="ui-btn ui-btn--link" @click="view(r)">查看</button>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="5"><div class="pv-empty-cell">暂无汇报数据</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <ReportDetail v-model="detailOpen" :report="current" @download="downloadAttach" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ReportDetail from '../components/ReportDetail.vue'
import { REPORT_TYPES, useReportStore } from '@/stores/reports'
import { toastOk } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const store = useReportStore()
const types = REPORT_TYPES

function pad(n) {
  return String(n).padStart(2, '0')
}
const now = new Date()
const currentMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
const month = ref(currentMonth)
const type = ref('')
const page = ref(1)
const size = ref(10)

function monthLabel(m) {
  const [y, mm] = m.split('-')
  return `${y}年${Number(mm)}月`
}
const months = computed(() => {
  const set = new Set(store.reports.map((r) => r.month).filter(Boolean))
  set.add(currentMonth)
  return [...set].sort().reverse().map((m) => ({ value: m, label: monthLabel(m) }))
})

const filtered = computed(() =>
  store.reports
    .filter((r) => {
      if (month.value && r.month !== month.value) return false
      if (type.value && r.type !== type.value) return false
      return true
    })
    .slice()
    .sort((a, b) => (b.submitAt || b.date || '').localeCompare(a.submitAt || a.date || ''))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([month, type, size], () => {
  page.value = 1
})
watch(
  () => filtered.value.length,
  () => {
    const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
    if (page.value > max) page.value = max
  }
)

const total = computed(() => filtered.value.length)
const submitted = computed(() => filtered.value.filter((r) => r.status === '已提交'))
const dailyCount = computed(() => filtered.value.filter((r) => r.type === 'daily').length)
const weeklyCount = computed(() => filtered.value.filter((r) => r.type === 'weekly').length)
const monthlyCount = computed(() => filtered.value.filter((r) => r.type === 'monthly').length)
const dailyDraftCount = computed(() => filtered.value.filter((r) => r.type === 'daily' && r.status === '草稿').length)
const weeklyDraftCount = computed(() => filtered.value.filter((r) => r.type === 'weekly' && r.status === '草稿').length)
const monthlyDraftCount = computed(() => filtered.value.filter((r) => r.type === 'monthly' && r.status === '草稿').length)
const rate = computed(() => (total.value > 0 ? Math.round((submitted.value.length / total.value) * 100) : 0))

function typeLabel(t) {
  return { daily: '日报', weekly: '周报', monthly: '月报' }[t] || t
}
function typeTag(t) {
  return { daily: 'primary', weekly: 'success', monthly: 'warning' }[t] || ''
}

const detailOpen = ref(false)
const current = ref({})
function view(r) {
  current.value = r
  detailOpen.value = true
}
function downloadAttach(name) {
  toastOk(name ? `附件「${name}」已开始下载` : '附件已开始下载')
}

function csvCell(v) {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
function exportReport() {
  if (!filtered.value.length) {
    toastOk('当前筛选范围暂无可导出数据')
    return
  }
  const lines = [
    ['类型', '标题', '提交人', '汇报对象', '抄送', '提交时间', '状态'].map(csvCell).join(','),
    ...filtered.value.map((r) =>
      [
        typeLabel(r.type),
        r.title,
        r.submitter || '',
        r.receiver || '',
        Array.isArray(r.cc) ? r.cc.join('、') : r.cc || '',
        r.submitAt || '未提交',
        r.status || ''
      ].map(csvCell).join(',')
    )
  ]
  csvDownload(`汇报统计_${month.value || '全部月份'}_${type.value ? typeLabel(type.value) : '全部类型'}.csv`, lines)
  toastOk('报表已导出')
}
</script>

<style scoped>
.rs-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.rs-stat {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 14px 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--background);
}
.rs-stat__icon { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; font-size: 17px; flex-shrink: 0; }
.rs-stat__icon--daily { background: #eef4ff; color: #003eb3; }
.rs-stat__icon--weekly { background: #eaf7f0; color: #0a7f4e; }
.rs-stat__icon--monthly { background: #fff5e6; color: #b25e00; }
.rs-stat__icon--rate { background: #f2f0ff; color: #4a35c9; }
.rs-stat__label { font-size: 12px; color: var(--muted-foreground); }
.rs-stat__value { margin-top: 5px; font-size: 24px; font-weight: 600; line-height: 1.1; }
.rs-stat__unit { margin-left: 2px; font-size: 13px; font-weight: 500; color: var(--muted-foreground); }
.rs-stat__sub { margin-top: 5px; font-size: 11px; color: var(--muted-foreground); }
.rs-title { font-weight: 500; }
.rs-draft-tag { margin-left: 6px; }
.rs-nowrap { white-space: nowrap; }
@media (max-width: 960px) {
  .rs-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
