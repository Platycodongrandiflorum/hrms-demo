<template>
  <div class="ui-card stat-strip">
    <div class="stat-strip__inner">
      <div v-for="(it, i) in items" :key="i" class="stat-strip__item">
        <div class="stat-strip__label">{{ it.label }}</div>
        <div class="stat-strip__value" :class="it.tone ? `is-${it.tone}` : ''" v-html="it.value"></div>
        <div v-if="it.foot" class="stat-strip__foot">{{ it.foot }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({ items: { type: Array, default: () => [] } })
</script>

<style scoped>
.stat-strip {
  margin-bottom: 12px;
}
.stat-strip__inner {
  display: flex;
  flex-wrap: wrap;
  padding: 14px 18px;
  gap: 8px 0;
}
.stat-strip__item {
  flex: 1 1 0;
  min-width: 150px;
  padding: 0 18px;
  border-left: 1px solid #f0f0f0;
}
.stat-strip__item:first-child {
  border-left: 0;
  padding-left: 0;
}
.stat-strip__label {
  font-size: 12px;
  color: #8c8c8c;
  white-space: nowrap;
}
.stat-strip__value {
  margin-top: 6px;
  font-size: 18px;
  font-weight: 600;
  color: #262626;
  white-space: nowrap;
}
.stat-strip__value.is-primary { color: #1677ff; }
.stat-strip__value.is-success { color: #389e0d; }
.stat-strip__value.is-warn { color: #d46b08; }
.stat-strip__value.is-danger { color: #cf1322; }
.stat-strip__foot {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
}
</style>
