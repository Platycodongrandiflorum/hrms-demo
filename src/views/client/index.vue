<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import LeadsPage from './pages/LeadsPage.vue'
import OppsPage from './pages/OppsPage.vue'
import CustomersPage from './pages/CustomersPage.vue'

const route = useRoute()
const MAP = {
  '销售线索（客户公海）': LeadsPage,
  商机资源库: OppsPage,
  我的客户: CustomersPage
}
const page = computed(() => MAP[route.params.page] || LeadsPage)
</script>
