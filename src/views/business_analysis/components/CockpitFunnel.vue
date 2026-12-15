<template>
  <div>
    <div class="table-card" style="margin-top: 0">
      <div class="table-card__head">
        <div class="table-card__title">销售漏斗</div>
        <div class="table-card__extra">{{ funnel.year }} 年</div>
      </div>
      <div class="ck-funnel">
        <div v-for="(s, i) in stages" :key="s.key" class="ck-funnel__stage">
          <div class="ck-funnel__name">{{ s.name }}</div>
          <div class="ck-funnel__count">{{ s.count }}<small style="font-size: 12px; color: rgba(0,0,0,.45)"> {{ s.unit }}</small></div>
          <div class="ck-funnel__sub">金额 {{ wan(s.amount) }}</div>
          <div class="ck-funnel__conv">
            <template v-if="i">转化 {{ (s.convCount * 100).toFixed(1) }}%</template>
            <template v-else>起点</template>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2" style="margin-top: var(--space-md)">
      <div class="table-card" style="margin-top: 0">
        <div class="table-card__head">
          <div class="table-card__title">阶段停留</div>
          <div class="table-card__extra">天</div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>阶段</th>
                <th class="cell-num">平均停留</th>
                <th class="cell-num">基准</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in funnel.dwell" :key="d.key">
                <td>{{ d.name }}</td>
                <td class="cell-num">{{ d.days }}</td>
                <td class="cell-num">{{ d.benchmark }}</td>
                <td>
                  <UiTag v-if="d.days > d.benchmark" text="偏慢" type="warning" />
                  <UiTag v-else text="正常" type="success" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="table-card" style="margin-top: 0">
        <div class="table-card__head">
          <div class="table-card__title">流失原因</div>
          <div class="table-card__extra">按阶段</div>
        </div>
        <div class="chart-pad">
          <div v-for="s in stages" :key="s.key" style="margin-bottom: var(--space-sm)">
            <div style="font-size: var(--font-size-xs); color: rgba(0,0,0,.45); margin-bottom: 4px">{{ s.name }}</div>
            <div style="display: flex; flex-wrap: wrap; gap: 6px">
              <span v-for="r in s.lostReason" :key="r.r" class="ui-tag ui-tag--outline">{{ r.r }} {{ r.n }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="table-card">
      <div class="table-card__head">
        <div class="table-card__title">阶段明细</div>
        <div class="table-card__extra">数量 / 金额转化</div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>阶段</th>
              <th class="cell-num">数量</th>
              <th class="cell-num">金额</th>
              <th class="cell-num">平均单笔</th>
              <th class="cell-num">数量转化率</th>
              <th class="cell-num">金额转化率</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in stages" :key="s.key">
              <td class="pv-strong">{{ s.name }}</td>
              <td class="cell-num">{{ s.count }} {{ s.unit }}</td>
              <td class="cell-num">{{ moneySC(s.amount) }}</td>
              <td class="cell-num">{{ moneySC(s.avgSize) }}</td>
              <td class="cell-num">{{ s.convCount == null ? '—' : (s.convCount * 100).toFixed(1) + '%' }}</td>
              <td class="cell-num">{{ s.convAmount == null ? '—' : (s.convAmount * 100).toFixed(1) + '%' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import { FUNNEL } from '@/data/business'
import { moneySC, wan } from '../format.js'

const funnel = FUNNEL

const stages = computed(() => {
  const st = funnel.stages
  return st.map((s, i) => {
    const prev = i === 0 ? null : st[i - 1]
    return {
      ...s,
      convCount: prev ? s.count / prev.count : null,
      convAmount: prev ? s.amount / prev.amount : null,
      avgSize: s.count ? s.amount / s.count : 0
    }
  })
})
</script>
