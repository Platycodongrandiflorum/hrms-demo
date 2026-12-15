<template>
  <div>
    <div class="ui-card" style="margin-bottom: 14px">
      <div class="pv-toolbar" style="padding-bottom: 4px">
        <div class="sv-select-row">
          <span class="sv-muted">选择问卷</span>
          <select v-model="selectedId" class="ui-select" style="width: 300px" @change="onSurveyChange">
            <option v-for="s in st.surveys" :key="s.id" :value="s.id">{{ s.title }}</option>
          </select>
          <UiTag
            v-if="survey"
            :text="SURVEY_STATUS[survey.status]"
            :type="survey.status === 'active' ? 'primary' : 'default'"
            :class="{ 'sv-tag--closed': survey.status === 'closed' }"
          />
        </div>
        <button type="button" class="ui-btn ui-btn--default" @click="exportReport">
          <SurveyIcon name="download" :size="14" />导出报告
        </button>
      </div>
      <div class="sv-sub-line">{{ subline }}</div>
    </div>

    <template v-if="dash">
      <div class="sv-stat-grid" style="margin-bottom: 14px">
        <div v-for="(k, i) in dash.kpis" :key="k.label" class="ui-card sv-stat sv-stat--card sv-kpi">
          <div class="sv-stat__head">
            <span class="sv-kpi__ico"><SurveyIcon :name="kpiIcon(i)" :size="17" /></span>
            <span class="sv-stat__title">{{ k.label }}</span>
          </div>
          <div class="sv-stat__value">{{ k.value }}</div>
          <div class="sv-stat__sub">{{ k.sub }}</div>
        </div>
      </div>

      <div class="ui-card" style="margin-bottom: 14px">
        <div class="sv-card-head">
          <span class="sv-card-title">回收趋势</span>
          <span class="sv-muted">每日回收量</span>
        </div>
        <div class="sv-bars">
          <div v-for="t in dash.trend" :key="t.d" class="sv-bars__col">
            <span class="sv-bars__val">{{ t.v }}</span>
            <div class="sv-bars__fill" :style="{ height: barHeight(t) + '%' }"></div>
            <span class="sv-bars__label">{{ t.d }}</span>
          </div>
        </div>
      </div>

      <div class="sv-qa-grid">
        <div v-for="q in dash.qas" :key="q.id" class="ui-card sv-qa">
          <div class="sv-qa__head">
            <div class="sv-qa__title">{{ q.title }}</div>
            <div class="sv-qa__meta">{{ TYPE_NAMES[q.type] }} · 回答数 {{ q.count }}</div>
          </div>

          <div v-if="q.type === 'single'" class="sv-qa__body">
            <div class="sv-donut" :style="{ background: donutStyle(q) }">
              <div class="sv-donut__label">{{ q.count }}<small>回答数</small></div>
            </div>
            <div class="sv-legend">
              <div v-for="(d, i) in q.data" :key="d.label" class="sv-legend__item">
                <span class="sv-legend__sw" :style="{ background: palette[i % palette.length] }"></span>
                <span class="sv-legend__label" :title="d.label">{{ d.label }}</span>
                <span class="sv-legend__pct">{{ d.pct }}%</span>
              </div>
            </div>
          </div>

          <div v-else-if="q.type === 'multi' || q.type === 'matrix'" class="sv-qa__body sv-qa__body--col">
            <div v-for="(row, i) in hbars(q)" :key="row.label" class="sv-hbar">
              <span class="sv-hbar__label" :title="row.label">{{ row.label }}</span>
              <span class="sv-hbar__track"><span class="sv-hbar__fill" :style="{ width: row.width + '%' }"></span></span>
              <span class="sv-hbar__pct">{{ row.value }}</span>
            </div>
          </div>

          <div v-else class="sv-qa__body sv-qa__body--col">
            <div class="sv-cloud">
              <span v-for="s in q.samples" :key="s">{{ s }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card sv-more-card">
        <div>
          <div class="sv-card-title">查看答卷明细</div>
          <div class="sv-muted" style="margin-top: 4px">逐条查看该问卷的回收答卷与作答内容</div>
        </div>
        <button type="button" class="ui-btn ui-btn--default" @click="emit('responses', selectedId)">
          <SurveyIcon name="file-text" :size="14" />查看答卷明细
        </button>
      </div>
    </template>

    <div v-else class="ui-card sv-dash-empty">
      <span class="sv-dash-empty__ico"><SurveyIcon name="chart" :size="28" /></span>
      <div class="sv-dash-empty__title">该问卷暂无数据</div>
      <div class="sv-muted">发布并收集答卷后即可查看分析</div>
    </div>

    <ExportProgress
      v-model="progressOpen"
      title="正在生成报告"
      sub="正在导出统计报告…"
      @done="onReportDone"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import SurveyIcon from './SurveyIcon.vue'
import ExportProgress from './ExportProgress.vue'
import { SURVEY_STATUS, useSurveyStore } from '@/stores/survey'
import { toastInfo, toastOk } from '@/utils/toast'

const TYPE_NAMES = {
  single: '单选',
  multi: '多选',
  matrix: '矩阵量表',
  text: '开放题',
  rating: '评分题',
  dropdown: '下拉题'
}
const palette = ['#2563eb', '#7c9fff', '#c7d7ff', '#1e3e66', '#d6e4ff']
const KPI_ICONS = ['clipboard-check', 'target', 'check-circle', 'clock']

const props = defineProps({ initialId: { type: Number, default: 1 } })
const emit = defineEmits(['responses'])
const st = useSurveyStore()
const selectedId = ref(props.initialId)
watch(() => props.initialId, (v) => {
  selectedId.value = v
})

const survey = computed(() => st.surveyById(selectedId.value))
const dash = computed(() => st.dashboardOf(selectedId.value))
const subline = computed(() => {
  const s = survey.value
  if (!s) return ''
  const stText = s.status === 'active' ? '收集中' : s.status === 'closed' ? '已截止' : '草稿'
  const period = s.start && s.end ? ` · 收集期 ${s.start} ~ ${s.end}` : ''
  return `问卷：${s.title} · ${stText}${period}`
})

function kpiIcon(i) {
  return KPI_ICONS[i % KPI_ICONS.length]
}
function barHeight(t) {
  const max = Math.max(...dash.value.trend.map((x) => x.v), 1)
  return Math.round((t.v / max) * 100)
}
function donutStyle(q) {
  let acc = 0
  const segs = q.data.map((d, i) => {
    const from = acc
    acc += d.pct
    return `${palette[i % palette.length]} ${from}% ${acc}%`
  })
  return `conic-gradient(${segs.join(', ')})`
}
function hbars(q) {
  if (q.type === 'matrix') {
    return q.matrix.rows.map((label, i) => ({
      label,
      width: Math.round((q.matrix.avg[i] / 5) * 100),
      value: q.matrix.avg[i].toFixed(1)
    }))
  }
  return q.data.map((d) => ({ label: d.label, width: d.pct, value: d.pct + '%' }))
}

const progressOpen = ref(false)
function exportReport() {
  progressOpen.value = true
}
function onReportDone() {
  toastOk('统计报告已生成，请在下载中心查看（保留 7 天）')
}
function onSurveyChange() {
  const s = survey.value
  if (s) toastInfo(`已切换到问卷「${s.title}」的分析结果`)
}
</script>
