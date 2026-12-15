<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SuppliersPage from './pages/SuppliersPage.vue'
import PayablesPage from './pages/PayablesPage.vue'
import PaymentsPage from './pages/PaymentsPage.vue'
import './supplier.css'

const route = useRoute()
const MAP = {
  供应商管理: SuppliersPage,
  供应商账单: PayablesPage,
  供应商付款: PaymentsPage
}
const page = computed(() => MAP[route.params.page] || SuppliersPage)
</script>
