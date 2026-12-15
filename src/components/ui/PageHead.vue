<template>
  <div class="pv-page-head">
    <div>
      <div class="pv-page-head__title">{{ title }}</div>
    </div>
    <div v-if="$slots.default" class="pv-page-head__act">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({ title: { type: String, required: true } })
</script>
