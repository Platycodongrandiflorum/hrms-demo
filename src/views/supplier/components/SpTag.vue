<template>
  <span class="ui-tag" :class="tagClass">{{ text }}</span>
</template>

<script setup>
import { computed } from 'vue'
import { TAG_TYPE } from '../shared'

const props = defineProps({
  text: { type: String, default: '' },
  type: { type: String, default: '' }
})

const tagClass = computed(() => {
  const t = props.type || TAG_TYPE[props.text] || 'default'
  if (t === 'default') return 'ui-tag--outline'
  if (t === 'cyan' || t === 'purple' || t === 'geekblue') return `sp-tag--${t}`
  return `ui-tag--${t}`
})
</script>
