<template>
  <component :is="current" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ContractAuditPage from './pages/ContractAuditPage.vue'
import AuditRecordsPage from './pages/AuditRecordsPage.vue'

const route = useRoute()
const MAP = {
  合同审核: ContractAuditPage,
  审核记录: AuditRecordsPage
}
const current = computed(() => MAP[route.params.page] || ContractAuditPage)
</script>

<style>
.pv-modal .pv-table-wrap .ui-table {
  min-width: 0 !important;
}
.pv-modal .ui-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px 10px;
}
</style>
