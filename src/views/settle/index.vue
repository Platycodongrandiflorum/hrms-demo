<template>
  <component :is="current" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ReceivableBillsPage from './pages/ReceivableBillsPage.vue'
import MyInvoicesPage from './pages/MyInvoicesPage.vue'
import PaymentClaimsPage from './pages/PaymentClaimsPage.vue'

const route = useRoute()
const MAP = {
  实收账单: ReceivableBillsPage,
  我的开票申请: MyInvoicesPage,
  到款认领: PaymentClaimsPage
}
const current = computed(() => MAP[route.params.page] || ReceivableBillsPage)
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
