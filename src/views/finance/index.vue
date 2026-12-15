<template>
  <component :is="current" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import InvoiceAuditPage from './pages/InvoiceAuditPage.vue'
import PaymentPublishPage from './pages/PaymentPublishPage.vue'
import PaymentDetailPage from './pages/PaymentDetailPage.vue'
import CustomerQueryPage from './pages/CustomerQueryPage.vue'

const route = useRoute()
const MAP = {
  开票申请: InvoiceAuditPage,
  到款发布: PaymentPublishPage,
  到款明细: PaymentDetailPage,
  客户查询: CustomerQueryPage
}
const current = computed(() => MAP[route.params.page] || InvoiceAuditPage)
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
