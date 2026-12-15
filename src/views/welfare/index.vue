<template>
  <div class="welfare-module">
    <component :is="page" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DashboardPage from './pages/DashboardPage.vue'
import WelfareProjectsPage from './pages/WelfareProjectsPage.vue'
import PlansPage from './pages/PlansPage.vue'
import PoliciesPage from './pages/PoliciesPage.vue'
import PurchasesPage from './pages/PurchasesPage.vue'
import HealthPage from './pages/HealthPage.vue'
import FulfillPage from './pages/FulfillPage.vue'
import CatalogPage from './pages/CatalogPage.vue'
import SuppliersPage from './pages/SuppliersPage.vue'
import BillsPage from './pages/BillsPage.vue'
import LedgerPage from './pages/LedgerPage.vue'

const route = useRoute()

const MAP = {
  项目看板: DashboardPage,
  福利项目: WelfareProjectsPage,
  福利计划: PlansPage,
  商业险保单: PoliciesPage,
  采购批次: PurchasesPage,
  健康服务名单: HealthPage,
  交付凭证: FulfillPage,
  福利产品目录: CatalogPage,
  供应商与佣金: SuppliersPage,
  福利账单: BillsPage,
  资金台账: LedgerPage
}

const page = computed(() => MAP[route.params.page] || DashboardPage)
</script>

<style scoped>
.welfare-module :deep(.ui-table td:first-child),
.welfare-module :deep(.ui-table th:first-child),
.welfare-module :deep(.pv-num),
.welfare-module :deep(.pv-strong) {
  white-space: nowrap;
}
.welfare-module :deep(.pv-cell__main),
.welfare-module :deep(.pv-cell__sub) {
  white-space: normal;
  word-break: break-word;
}
</style>
