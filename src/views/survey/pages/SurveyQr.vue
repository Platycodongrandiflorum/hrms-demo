<template>
  <svg
    class="sv-qr-svg"
    :width="size"
    :height="size"
    viewBox="0 0 25 25"
    role="img"
    aria-label="问卷访问二维码"
  >
    <rect width="25" height="25" fill="#ffffff" />
    <rect
      v-for="(c, i) in cells"
      :key="i"
      :x="c.x + 2"
      :y="c.y + 2"
      width="1"
      height="1"
      fill="#1f1f1f"
    />
  </svg>
</template>

<script setup>
import { computed } from 'vue'
import { qrModules } from '../utils'

const props = defineProps({
  value: { type: String, default: '' },
  size: { type: [Number, String], default: 148 }
})

const cells = computed(() => qrModules(props.value))
</script>
