<template>
  <div class="ui-card stat-strip">
    <div v-for="(it, i) in items" :key="i" class="stat-strip__item">
      <div class="stat-strip__label">{{ it.label }}</div>
      <div class="stat-strip__value" :class="it.tone ? `is-${it.tone}` : ''" v-html="it.value"></div>
      <div v-if="it.foot" class="stat-strip__foot">{{ it.foot }}</div>
    </div>
  </div>
</template>

<script setup>
defineProps({ items: { type: Array, default: () => [] } })
</script>

<style scoped>
.stat-strip {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  padding: 10px 0;
  margin-bottom: 12px;
}
.stat-strip__item {
  flex: 1 1 150px;
  min-width: 140px;
  padding: 2px 18px;
  border-right: 1px solid var(--divider-color, #f0f0f0);
}
.stat-strip__item:last-child { border-right: 0; }
.stat-strip__label { font-size: 12px; color: #8c8c8c; }
.stat-strip__value { margin-top: 4px; font-size: 15px; font-weight: 600; color: #1f1f1f; font-variant-numeric: tabular-nums; }
.stat-strip__value.is-primary { color: var(--primary, #003eb3); }
.stat-strip__value.is-warn { color: #d46b08; }
.stat-strip__value.is-danger { color: #cf1322; }
.stat-strip__value.is-success { color: #389e0d; }
.stat-strip__foot { margin-top: 2px; font-size: 12px; color: #8c8c8c; }
</style>
