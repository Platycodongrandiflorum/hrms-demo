<template>
  <div>
    <div class="pv-page-head">
      <div class="pv-page-head__title">经营驾驶舱</div>
      <div class="pv-page-head__act ck-toolbar" style="margin: 0">
        <span style="font-size: var(--font-size-sm); color: rgba(0,0,0,.45)">范围</span>
        <span v-if="scope" class="scope-chip">
          {{ scopeName }}
          <button type="button" class="scope-chip__x" aria-label="清除范围" @click="scope = ''">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </span>
        <select v-model="scope" class="ui-select" style="min-width: 170px; max-width: 220px">
          <option value="">全公司</option>
          <option v-for="p in store.projects" :key="p.projectId" :value="p.projectId">{{ p.name }}</option>
        </select>
        <span style="font-size: var(--font-size-sm); color: rgba(0,0,0,.45); margin-left: var(--space-sm)">期间</span>
        <div class="ui-segmented">
          <button v-for="g in grains" :key="g.value" type="button" :aria-selected="grain === g.value" @click="setGrain(g.value)">
            {{ g.label }}
          </button>
        </div>
        <select v-model="periodValue" class="ui-select" style="min-width: 132px">
          <option v-for="o in periodOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <span style="font-size: var(--font-size-sm); color: rgba(0,0,0,.45); margin-left: var(--space-sm)">对比</span>
        <div class="ui-segmented">
          <button type="button" :aria-selected="cmp === 'mom'" @click="cmp = 'mom'">环比</button>
          <button type="button" :aria-selected="cmp === 'yoy'" @click="cmp = 'yoy'">同比</button>
        </div>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" title="刷新" @click="refresh">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/></svg>
        </button>
      </div>
    </div>

    <div class="sub-tabs">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        class="sub-tabs__tab"
        :aria-selected="tab === t.key"
        @click="tab = t.key"
      >
        {{ t.label }}<span class="sub-tabs__hint">{{ t.desc }}</span>
      </button>
    </div>

    <CockpitResult
      v-if="tab === 'result'"
      :data="data"
      :prev="prev"
      :trend="trend"
      :cmp-label="cmpLabel"
      @open-project="openProject"
    />
    <CockpitProcess
      v-else-if="tab === 'process'"
      :data="data"
      :prev="prev"
      :cmp-label="cmpLabel"
      :cmp="cmp"
      :prev-label="prevInfo.label"
      :partial="prevInfo.partial"
    />
    <CockpitFunnel v-else-if="tab === 'funnel'" />
    <CockpitRisk v-else :data="data" @open-project="openProject" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CockpitResult from '../components/CockpitResult.vue'
import CockpitProcess from '../components/CockpitProcess.vue'
import CockpitFunnel from '../components/CockpitFunnel.vue'
import CockpitRisk from '../components/CockpitRisk.vue'
import { useBusinessStore } from '@/stores/business'
import { MONTHS, cockpitData, DEFAULT_MONTH } from '@/data/business'
import { toastOk } from '@/utils/toast'

const router = useRouter()
const store = useBusinessStore()

const tab = ref('result')
const grain = ref('month')
const year = ref(DEFAULT_MONTH.slice(0, 4))
const quarter = ref(4)
const month = ref(DEFAULT_MONTH)
const cmp = ref('mom')
const scope = ref('')
const tick = ref(0)

const tabs = [
  { key: 'result', label: '结果层', desc: '收入、利润、成本、代收代付' },
  { key: 'process', label: '过程层', desc: '结果怎么发生的' },
  { key: 'funnel', label: '销售漏斗', desc: '线索到回款' },
  { key: 'risk', label: '风险概览', desc: '待处理事项' }
]
const grains = [
  { value: 'month', label: '月度' },
  { value: 'quarter', label: '季度' },
  { value: 'year', label: '年度' }
]

const years = [...new Set(MONTHS.map((m) => m.slice(0, 4)))].sort()
const scopeName = computed(() => {
  const p = store.projects.find((x) => x.projectId === scope.value)
  return p ? p.name : '全公司'
})

function monthsOfQuarter(y, q) {
  return MONTHS.filter((m) => m.slice(0, 4) === String(y) && Math.ceil(Number(m.slice(5, 7)) / 3) === q)
}

const periodOptions = computed(() => {
  if (grain.value === 'year') {
    return years.map((y) => ({ value: y, label: `${y} 年度` }))
  }
  if (grain.value === 'quarter') {
    return [4, 3, 2, 1].map((q) => {
      const ms = monthsOfQuarter(year.value, q)
      const a = ms.length ? Number(ms[0].slice(5, 7)) : 0
      const b = ms.length ? Number(ms[ms.length - 1].slice(5, 7)) : 0
      return { value: String(q), label: ms.length ? `Q${q}（${a}-${b}月）` : `Q${q}` }
    })
  }
  return MONTHS.slice().reverse().map((m) => ({
    value: m, label: `${m.slice(0, 4)} 年 ${Number(m.slice(5))} 月`
  }))
})

const periodValue = computed({
  get() {
    if (grain.value === 'year') return year.value
    if (grain.value === 'quarter') return String(quarter.value)
    return month.value
  },
  set(v) {
    if (grain.value === 'year') year.value = v
    else if (grain.value === 'quarter') quarter.value = Number(v)
    else month.value = v
    tick.value++
  }
})

function setGrain(g) {
  grain.value = g
  tick.value++
}

const months = computed(() => {
  tick.value
  if (grain.value === 'year') return MONTHS.filter((m) => m.slice(0, 4) === year.value)
  if (grain.value === 'quarter') return monthsOfQuarter(year.value, quarter.value)
  return [month.value]
})

const prevInfo = computed(() => {
  tick.value
  if (cmp.value === 'yoy') return { months: [], label: '去年同期', missing: true, partial: false }
  if (grain.value === 'year') {
    const ly = String(Number(year.value) - 1)
    const pms = MONTHS.filter((m) => m.slice(0, 4) === ly)
    return { months: pms, label: `${ly} 年`, missing: !pms.length, partial: false }
  }
  if (grain.value === 'quarter') {
    let pq = quarter.value - 1
    let py = Number(year.value)
    if (pq < 1) { pq = 4; py -= 1 }
    const pms = monthsOfQuarter(py, pq)
    return {
      months: pms, label: `${py} 年 Q${pq}`,
      missing: !pms.length, partial: pms.length > 0 && pms.length < 3
    }
  }
  const idx = MONTHS.indexOf(month.value)
  if (idx <= 0) return { months: [], label: '', missing: true, partial: false }
  const pm = MONTHS[idx - 1]
  return { months: [pm], label: `${pm.slice(0, 4)} 年 ${Number(pm.slice(5))} 月`, missing: false, partial: false }
})

const data = computed(() => {
  tick.value
  store.revision
  return cockpitData(months.value, scope.value)
})

const prev = computed(() => {
  tick.value
  store.revision
  const hit = prevInfo.value.months.filter((m) => MONTHS.includes(m))
  return hit.length ? cockpitData(hit, scope.value) : null
})

const trend = computed(() => {
  tick.value
  store.revision
  const end = months.value[months.value.length - 1] || month.value
  return MONTHS.filter((m) => m <= end)
    .map((m) => ({ month: m, ...cockpitData([m], scope.value) }))
    .filter((t) => t.pls.length)
})

const cmpLabel = computed(() => (cmp.value === 'yoy' ? '同比' : '环比'))

function refresh() {
  tick.value++
  toastOk('数据已更新')
}

function openProject(id) {
  router.push({
    name: 'module-page',
    params: { module: 'business_analysis', page: '项目管理' },
    query: { project: id }
  })
}
</script>
