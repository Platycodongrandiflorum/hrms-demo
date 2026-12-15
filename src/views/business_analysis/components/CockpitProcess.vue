<template>
  <div>
    <div v-if="!prev" class="table-card" style="margin-top: 0">
      <div class="table-card__head"><div class="table-card__title">过程分析</div></div>
      <div class="empty-block">
        <div class="empty-block__title">{{ partial ? '对比基期数据不全' : '缺少对比期间' }}</div>
        <div class="empty-block__desc">
          {{ cmp === 'yoy'
            ? '同比需要去年同期数据，当前仅有 2026 年起的月度数据，请切换为环比，或改用月度粒度'
            : partial
              ? `基准期 ${prevLabel} 数据不完整，暂时无法做完整对比`
              : '所选期间没有可比的上期数据，请调整期间或对比方式' }}
        </div>
      </div>
    </div>
    <template v-else>
      <div class="table-card" style="margin-top: 0">
        <div class="table-card__head">
          <div class="table-card__title">收入变动归因</div>
          <div class="table-card__extra">{{ cmpLabel }} {{ moneySC(rev.total) }}</div>
        </div>
        <div class="ck-attribution">
          <div class="ck-attr-item">
            <div class="ck-attr-item__k">业务量影响</div>
            <div class="ck-attr-item__v" :style="{ color: rev.volumeEffect >= 0 ? 'var(--palette-error-6)' : 'var(--palette-success-6)' }">
              {{ moneySC(rev.volumeEffect) }}
            </div>
            <div class="ck-attr-item__s">服务项目 {{ rev.prevN }} → {{ rev.curN }} 个</div>
          </div>
          <div class="ck-attr-item">
            <div class="ck-attr-item__k">单价影响</div>
            <div class="ck-attr-item__v" :style="{ color: rev.priceEffect >= 0 ? 'var(--palette-error-6)' : 'var(--palette-success-6)' }">
              {{ moneySC(rev.priceEffect) }}
            </div>
            <div class="ck-attr-item__s">项目均价 {{ money(rev.prevAvg) }} → {{ money(rev.curAvg) }}</div>
          </div>
          <div class="ck-attr-item">
            <div class="ck-attr-item__k">结构影响</div>
            <div class="ck-attr-item__v" :style="{ color: rev.mixEffect >= 0 ? 'var(--palette-error-6)' : 'var(--palette-success-6)' }">
              {{ moneySC(rev.mixEffect) }}
            </div>
            <div class="ck-attr-item__s">上期收入 {{ moneySC(rev.prevRev) }}</div>
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-top: var(--space-md)">
        <div class="table-card" style="margin-top: 0">
          <div class="table-card__head">
            <div class="table-card__title">毛利变动归因</div>
            <div class="table-card__extra">{{ cmpLabel }} {{ moneySC(gross.delta) }}</div>
          </div>
          <div class="chart-pad">
            <div class="ck-attribution" style="grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 0">
              <div class="ck-attr-item">
                <div class="ck-attr-item__k">收入影响</div>
                <div class="ck-attr-item__v">{{ moneySC(gross.revEffect) }}</div>
                <div class="ck-attr-item__s">自营收入变动</div>
              </div>
              <div class="ck-attr-item">
                <div class="ck-attr-item__k">成本影响</div>
                <div class="ck-attr-item__v">{{ moneySC(gross.costEffect) }}</div>
                <div class="ck-attr-item__s">直接成本变动</div>
              </div>
            </div>
          </div>
        </div>
        <div class="table-card" style="margin-top: 0">
          <div class="table-card__head">
            <div class="table-card__title">关键指标</div>
            <div class="table-card__extra">{{ cmpLabel }}</div>
          </div>
          <div class="chart-pad">
            <div class="ck-attribution" style="grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 0">
              <div class="ck-attr-item">
                <div class="ck-attr-item__k">毛利率</div>
                <div class="ck-attr-item__v">{{ pct(prev.grossRate) }} → {{ pct(data.grossRate) }}</div>
              </div>
              <div class="ck-attr-item">
                <div class="ck-attr-item__k">净利率</div>
                <div class="ck-attr-item__v">{{ pct(prev.fullRate) }} → {{ pct(data.fullRate) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-card__head">
          <div class="table-card__title">业务线变动</div>
          <div class="table-card__extra">按毛利变动绝对值排序</div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>业务线</th>
                <th class="cell-num">本期收入</th>
                <th class="cell-num">上期收入</th>
                <th class="cell-num">收入变动</th>
                <th class="cell-num">本期毛利</th>
                <th class="cell-num">上期毛利</th>
                <th class="cell-num">毛利变动</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in lines" :key="line.biz">
                <td class="pv-strong">{{ line.biz }}</td>
                <td class="cell-num">{{ moneySC(line.curRev) }}</td>
                <td class="cell-num">{{ moneySC(line.prevRev) }}</td>
                <td class="cell-num" :style="line.curRev - line.prevRev < 0 ? 'color: var(--palette-success-6)' : 'color: var(--palette-error-6)'">
                  {{ moneySC(line.curRev - line.prevRev) }}
                </td>
                <td class="cell-num">{{ moneySC(line.curGross) }}</td>
                <td class="cell-num">{{ moneySC(line.prevGross) }}</td>
                <td class="cell-num" :style="line.delta < 0 ? 'color: var(--palette-success-6)' : 'color: var(--palette-error-6)'">
                  {{ moneySC(line.delta) }}
                </td>
              </tr>
              <tr v-if="!lines.length">
                <td colspan="7"><div class="pv-empty-cell">暂无业务线数据</div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { BIZ_LINES } from '@/data/business'
import { money, moneySC, pct, round2 } from '../format.js'

const props = defineProps({
  data: { type: Object, required: true },
  prev: { type: Object, default: null },
  cmpLabel: { type: String, default: '环比' },
  cmp: { type: String, default: 'mom' },
  prevLabel: { type: String, default: '' },
  partial: { type: Boolean, default: false }
})

const rev = computed(() => {
  if (!props.prev) return { total: 0, volumeEffect: 0, priceEffect: 0, mixEffect: 0, curN: 0, prevN: 0, curAvg: 0, prevAvg: 0, prevRev: 0 }
  const cur = props.data.pls
  const prev = props.prev.pls
  const curN = cur.filter((p) => p.rev > 0).length
  const prevN = prev.filter((p) => p.rev > 0).length
  const curAvg = curN ? props.data.selfRev / curN : 0
  const prevAvg = prevN ? props.prev.selfRev / prevN : 0
  const volumeEffect = round2((curN - prevN) * prevAvg)
  const priceEffect = round2(curN * (curAvg - prevAvg))
  const total = round2(props.data.selfRev - props.prev.selfRev)
  return {
    total, volumeEffect, priceEffect, mixEffect: round2(total - volumeEffect - priceEffect),
    curN, prevN, curAvg, prevAvg, prevRev: props.prev.selfRev
  }
})

const gross = computed(() => {
  if (!props.prev) return { delta: 0, revEffect: 0, costEffect: 0 }
  return {
    delta: round2(props.data.gross - props.prev.gross),
    revEffect: round2(props.data.selfRev - props.prev.selfRev),
    costEffect: round2(props.prev.direct - props.data.direct)
  }
})

const lines = computed(() => {
  if (!props.prev) return []
  return BIZ_LINES.map((b) => {
    const c = props.data.pls.filter((p) => p.bizType === b)
    const p = props.prev.pls.filter((x) => x.bizType === b)
    const sum = (list, key) => round2(list.reduce((s, x) => s + x[key], 0))
    return {
      biz: b,
      curRev: sum(c, 'rev'), prevRev: sum(p, 'rev'),
      curGross: sum(c, 'gross'), prevGross: sum(p, 'gross'),
      delta: round2(sum(c, 'gross') - sum(p, 'gross'))
    }
  }).filter((x) => x.curRev || x.prevRev || x.curGross || x.prevGross)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
})
</script>
