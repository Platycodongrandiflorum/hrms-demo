<template>
  <div class="donut-wrap">
    <svg
      :viewBox="`0 0 ${size} ${size}`"
      :style="{ width: size + 'px', height: size + 'px', flex: 'none' }"
      role="img"
      aria-label="占比图"
    >
      <path
        v-for="(arc, i) in arcs"
        :key="i"
        :d="arc.d"
        fill="none"
        :stroke="arc.color"
        stroke-width="18"
      />
      <text :x="size / 2" :y="size / 2 - 3" text-anchor="middle" font-size="11" fill="rgba(0,0,0,.45)">
        {{ centerLabel }}
      </text>
      <text :x="size / 2" :y="size / 2 + 15" text-anchor="middle" font-size="13" font-weight="600" fill="rgba(0,0,0,.88)">
        {{ shortTotal }}
      </text>
    </svg>
    <div class="donut-legend">
      <div v-for="(item, i) in items" :key="item.label" class="legend">
        <span class="legend__dot" :style="{ background: colorAt(i) }"></span>
        <span class="legend__label" :title="item.label">{{ item.label }}</span>
        <span class="legend__val">{{ percent(item.v) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  centerLabel: { type: String, default: '合计' },
  size: { type: Number, default: 150 }
})

const COLORS = ['#003eb3', '#2f54eb', '#13c2c2', '#52c41a', '#faad14', '#722ed1', '#eb2f96']
const colorAt = (i) => COLORS[i % COLORS.length]

const total = computed(() => props.items.reduce((s, x) => s + (Number(x.v) || 0), 0))

const shortTotal = computed(() => {
  const n = total.value
  if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1) + ' 万'
  return n.toLocaleString('zh-CN')
})

function percent(v) {
  if (!total.value) return '0%'
  return ((v / total.value) * 100).toFixed(1) + '%'
}

const arcs = computed(() => {
  const r = props.size / 2 - 16
  const cx = props.size / 2
  const cy = props.size / 2
  let acc = 0
  return props.items.map((item, i) => {
    const frac = total.value ? (Number(item.v) || 0) / total.value : 0
    const a0 = acc * Math.PI * 2 - Math.PI / 2
    acc += frac
    const a1 = acc * Math.PI * 2 - Math.PI / 2
    const large = frac > 0.5 ? 1 : 0
    const x0 = cx + r * Math.cos(a0)
    const y0 = cy + r * Math.sin(a0)
    const x1 = cx + r * Math.cos(a1)
    const y1 = cy + r * Math.sin(a1)
    const d = frac >= 0.9999
      ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`
      : `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
    return { d, color: colorAt(i) }
  })
})
</script>
