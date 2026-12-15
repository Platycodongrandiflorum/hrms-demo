<template>
  <div class="pv-page-head">
    <div>
      <div class="pv-page-head__title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div v-if="desc" class="pv-page-head__desc">{{ desc }}</div>
    </div>
    <div v-if="$slots.default" class="pv-page-head__act">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  desc: { type: String, default: '' }
})
</script>
