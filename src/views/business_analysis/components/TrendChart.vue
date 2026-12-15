<template>
  <svg
    class="trend-svg"
    :viewBox="`0 0 ${W} ${H}`"
    :style="{ height: height + 'px' }"
    role="img"
    aria-label="趋势图"
  >
    <line
      v-for="g in grid"
      :key="'g' + g.y"
      :x1="padL"
      :x2="W - padR"
      :y1="g.y"
      :y2="g.y"
      stroke="var(--divider-color)"
      stroke-dasharray="3 4"
    />
    <text
      v-for="g in grid"
      :key="'t' + g.y"
      :x="padL - 8"
      :y="g.y + 3"
      text-anchor="end"
      class="trend-axis"
    >{{ g.label }}</text>
    <path v-if="areaPath" :d="areaPath" :fill="color" opacity="0.08" />
    <path :d="linePath" fill="none" :stroke="color" stroke-width="2" stroke-linejoin="round" />
    <circle
      v-for="(p, i) in points"
      :key="i"
      :cx="p.x"
      :cy="p.y"
      r="3.2"
      :fill="color"
      stroke="#fff"
      stroke-width="1.4"
    />
    <text
      v-for="(p, i) in points"
      :key="'l' + i"
      :x="p.x"
      :y="H - 6"
      text-anchor="middle"
      class="trend-axis"
    >{{ p.label }}</text>
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] },
  height: { type: Number, default: 170 },
  color: { type: String, default: '#003eb3' }
})

const W = 640
const padL = 52
const padR = 16
const padT = 16
const padB = 26
const H = computed(() => props.height + 46)

function moneyShort(v) {
  const n = Number(v) || 0
  if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1) + '万'
  return String(Math.round(n))
}

const range = computed(() => {
  const vals = props.data.map((d) => Number(d.v) || 0)
  let max = Math.max(...vals, 1)
  let min = Math.min(...vals, 0)
  if (min > 0) min = 0
  const span = max - min || 1
  max = max + span * 0.12
  return { min, max }
})

const points = computed(() => {
  const n = props.data.length
  const iw = W - padL - padR
  const ih = H.value - padT - padB
  const { min, max } = range.value
  return props.data.map((d, i) => ({
    x: n === 1 ? padL + iw / 2 : padL + (iw * i) / (n - 1),
    y: padT + ih - (((Number(d.v) || 0) - min) / (max - min || 1)) * ih,
    label: d.label
  }))
})

const linePath = computed(() => {
  if (!points.value.length) return ''
  return points.value.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
})

const areaPath = computed(() => {
  const pts = points.value
  if (!pts.length) return ''
  const bottom = H.value - padB
  return `M${pts[0].x.toFixed(1)} ${bottom} L${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ` +
    pts.slice(1).map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ` L${pts[pts.length - 1].x.toFixed(1)} ${bottom} Z`
})

const grid = computed(() => {
  const ih = H.value - padT - padB
  const { min, max } = range.value
  return [0, 1, 2, 3, 4].map((i) => ({
    y: padT + (ih * i) / 4,
    label: moneyShort(max - ((max - min) * i) / 4)
  }))
})
</script>

<style scoped>
.trend-svg {
  display: block;
  width: 100%;
}

.trend-axis {
  font-size: 10px;
  fill: rgba(0, 0, 0, 0.45);
}
</style>
