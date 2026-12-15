<template>
  <div>
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi" :class="{ 'kpi--muted': k.muted }">
        <div class="kpi__k">{{ k.label }}<span v-if="k.hint" class="kpi__q" :title="k.hint">?</span></div>
        <div class="kpi__v">{{ moneyC(k.value) }}</div>
        <div class="kpi__foot">
          <template v-if="k.muted">
            <span class="kpi__tip">代付 {{ moneyC(k.passOut) }}</span>
            <span class="kpi__tip">净额 {{ moneySC(k.passNet) }}</span>
          </template>
          <template v-else-if="k.prev == null">
            <span class="kpi__na">无对比期</span>
          </template>
          <template v-else>
            <span class="drop" :class="k.value >= k.prev ? 'drop--good' : 'drop--bad'">
              {{ k.value >= k.prev ? '↑' : '↓' }} {{ wan(Math.abs(k.value - k.prev)) }}
              <template v-if="k.prev">（{{ ((k.value - k.prev) / Math.abs(k.prev) * 100).toFixed(1) }}%）</template>
            </span>
            <span class="kpi__tip">{{ cmpLabel }}</span>
            <span v-if="k.rate != null" class="kpi__tip">{{ k.rateLabel }} {{ pct(k.rate) }}</span>
          </template>
        </div>
        <svg v-if="k.spark && k.spark.length > 1" class="kpi__spark" width="72" height="26" viewBox="0 0 72 26">
          <path :d="sparkPath(k.spark)" fill="none" stroke="#003eb3" stroke-width="1.3" opacity="0.8" />
        </svg>
      </div>
    </div>

    <div class="grid-2">
      <div class="table-card">
        <div class="table-card__head">
          <div class="table-card__title">收入与全成本利润趋势</div>
          <div class="table-card__extra">近 {{ trend.length }} 个月</div>
        </div>
        <div class="chart-pad">
          <div class="chart-legend"><span><i style="background: #003eb3"></i>自营收入</span></div>
          <TrendChart :data="trend.map((t) => ({ label: t.month.slice(5) + '月', v: t.selfRev }))" :height="150" />
          <div class="chart-legend" style="margin-top: var(--space-sm)">
            <span><i style="background: #003eb3"></i>全成本利润</span>
            <span class="chart-legend__note">净利率 {{ pct(data.fullRate) }}</span>
          </div>
          <TrendChart :data="trend.map((t) => ({ label: t.month.slice(5) + '月', v: t.full }))" :height="130" />
        </div>
      </div>
      <div class="table-card">
        <div class="table-card__head">
          <div class="table-card__title">收入结构</div>
          <div class="table-card__extra">按七项业务线</div>
        </div>
        <div class="chart-pad">
          <DonutChart v-if="bizItems.length" :items="bizItems" center-label="自营收入" />
          <div v-else class="pv-empty-cell">当前范围没有收入数据</div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="table-card">
        <div class="table-card__head">
          <div class="table-card__title">利润贡献</div>
          <div class="table-card__extra">按全成本利润</div>
        </div>
        <div class="chart-pad">
          <div class="hbars">
            <div v-for="item in profitItems" :key="item.label" class="hbars__row">
              <div class="hbars__label" :title="item.label">{{ item.label }}</div>
              <div class="hbars__track">
                <span
                  class="hbars__fill"
                  :class="item.v < 0 ? 'hbars__fill--error' : ''"
                  :style="{ width: barWidth(item.v) }"
                ></span>
              </div>
              <div class="hbars__val" :style="{ color: item.v < 0 ? 'var(--palette-error-6)' : '' }">
                {{ moneySC(item.v) }}
              </div>
            </div>
            <div v-if="!profitItems.length" class="pv-empty-cell">暂无利润数据</div>
          </div>
        </div>
      </div>
      <div class="table-card">
        <div class="table-card__head">
          <div class="table-card__title">成本构成</div>
          <div class="table-card__extra">直接成本 / 分摊期间费用</div>
        </div>
        <div class="chart-pad">
          <DonutChart
            v-if="data.direct || data.alloc"
            :items="[{ label: '直接成本', v: data.direct }, { label: '分摊期间费用', v: data.alloc }]"
            center-label="总成本"
          />
          <div v-else class="pv-empty-cell">当前范围没有成本数据</div>
          <div class="note-line">毛利率 {{ pct(data.grossRate) }} · 费用率 {{ pct(data.selfRev ? data.alloc / data.selfRev : null) }}</div>
        </div>
      </div>
    </div>

    <div class="table-card">
      <div class="table-card__head">
        <div class="table-card__title">项目盈亏</div>
        <div class="table-card__extra">按全成本利润排序</div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>项目</th>
              <th>业务 / 客户</th>
              <th class="cell-num">自营收入</th>
              <th class="cell-num">直接成本</th>
              <th class="cell-num">毛利</th>
              <th class="cell-num">分摊费用</th>
              <th class="cell-num">全成本利润</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.projectId">
              <td>
                <button type="button" class="ui-btn ui-btn--link" @click="$emit('open-project', p.projectId)">
                  {{ p.name }}
                </button>
                <span class="cell-sub">{{ p.projectId }}<template v-if="p.groupId"> · 组 {{ p.groupId }}</template></span>
              </td>
              <td>
                <span class="ui-tag ui-tag--outline">{{ p.bizType }}</span>
                <span class="cell-sub">{{ p.customer }}</span>
              </td>
              <td class="cell-num">{{ moneySC(p.rev) }}</td>
              <td class="cell-num">
                {{ moneySC(p.directCost) }}
                <span class="cell-sub">人力 {{ money(p.laborCost) }}</span>
              </td>
              <td class="cell-num" :style="p.gross < 0 ? 'color: var(--palette-error-6)' : ''">
                {{ moneySC(p.gross) }}
                <span class="cell-sub">{{ pct(p.grossRate) }}</span>
              </td>
              <td class="cell-num">
                <template v-if="p.alloc">{{ moneySC(p.alloc) }}</template>
                <span v-else class="cell-empty">0.00</span>
              </td>
              <td class="cell-num" :style="p.fullCost < 0 ? 'color: var(--palette-error-6)' : ''">
                {{ moneySC(p.fullCost) }}
                <span class="cell-sub">{{ pct(p.fullRate) }}</span>
              </td>
              <td>
                <UiTag v-if="p.flag" :text="p.flag.text" :type="p.flag.tone === 'danger' ? 'error' : 'warning'" />
                <UiTag v-else text="正常" type="success" />
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="8">
                <div class="pv-empty-cell">当前范围和期间下没有项目数据</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="padding: 0 var(--space-lg) var(--space-md)">
        <UiPager v-model:page="page" :total="rows.length" :size="10" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import TrendChart from './TrendChart.vue'
import DonutChart from './DonutChart.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { money, moneyC, moneySC, wan, pct } from '../format.js'
import { BIZ_LINES } from '@/data/business'

const props = defineProps({
  data: { type: Object, required: true },
  prev: { type: Object, default: null },
  trend: { type: Array, default: () => [] },
  cmpLabel: { type: String, default: '环比' }
})

defineEmits(['open-project'])

const page = ref(1)
watch(() => props.data, () => { page.value = 1 })

const kpis = computed(() => [
  {
    label: '自营收入', value: props.data.selfRev,
    prev: props.prev ? props.prev.selfRev : null,
    spark: props.trend.map((t) => t.selfRev)
  },
  {
    label: '毛利', value: props.data.gross,
    prev: props.prev ? props.prev.gross : null,
    rate: props.data.grossRate, rateLabel: '毛利率',
    spark: props.trend.map((t) => t.gross)
  },
  {
    label: '全成本利润', value: props.data.full,
    prev: props.prev ? props.prev.full : null,
    rate: props.data.fullRate, rateLabel: '净利率',
    spark: props.trend.map((t) => t.full)
  },
  {
    label: '代收代付流水', value: props.data.passIn, muted: true,
    hint: '过手款，不是收入，不进任何比率',
    passOut: props.data.passOut, passNet: props.data.passNet
  }
])

function sparkPath(values) {
  const vals = values.map((v) => Number(v) || 0)
  const max = Math.max(...vals)
  const min = Math.min(...vals)
  const span = max - min || 1
  return vals.map((v, i) => {
    const x = (72 * i) / Math.max(vals.length - 1, 1)
    const y = 23 - ((v - min) / span) * 20
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
}

const bizItems = computed(() => BIZ_LINES
  .map((b) => {
    const sub = props.data.pls.filter((p) => p.bizType === b)
    return { label: b, v: sub.reduce((s, p) => s + p.rev, 0) }
  })
  .filter((x) => x.v > 0)
  .sort((a, b) => b.v - a.v))

const profitItems = computed(() => BIZ_LINES
  .map((b) => {
    const sub = props.data.pls.filter((p) => p.bizType === b)
    return { label: b, v: sub.reduce((s, p) => s + p.fullCost, 0) }
  })
  .filter((x) => Math.abs(x.v) > 0.005)
  .sort((a, b) => b.v - a.v))

const maxProfit = computed(() => Math.max(1, ...profitItems.value.map((x) => Math.abs(x.v))))
function barWidth(v) {
  return Math.max(2, (Math.abs(v) / maxProfit.value) * 100).toFixed(1) + '%'
}

const rows = computed(() => {
  const list = props.data.pls.slice()
  return list.sort((a, b) => {
    const ra = a.fullCost < 0 ? 0 : (a.flag ? 1 : 2)
    const rb = b.fullCost < 0 ? 0 : (b.flag ? 1 : 2)
    if (ra !== rb) return ra - rb
    return b.fullCost - a.fullCost
  })
})

const pageRows = computed(() => rows.value.slice((page.value - 1) * 10, page.value * 10))
</script>
