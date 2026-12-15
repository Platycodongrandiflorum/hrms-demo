<template>
  <div class="assessment-module">
    <component :is="page" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DashboardPage from './pages/DashboardPage.vue'
import ProjectsPage from './pages/ProjectsPage.vue'
import ParticipantsPage from './pages/ParticipantsPage.vue'
import ScalesPage from './pages/ScalesPage.vue'
import PoolsPage from './pages/PoolsPage.vue'
import ChangesPage from './pages/ChangesPage.vue'
import SettlesPage from './pages/SettlesPage.vue'

const route = useRoute()

const MAP = {
  测评概览: DashboardPage,
  测评项目: ProjectsPage,
  参评人台账: ParticipantsPage,
  量表与工具库: ScalesPage,
  授权点数池: PoolsPage,
  项目变更单: ChangesPage,
  测评出账: SettlesPage
}

const page = computed(() => MAP[route.params.page] || DashboardPage)
</script>

<style scoped>
.assessment-module :deep(.ui-table td:first-child),
.assessment-module :deep(.ui-table th:first-child),
.assessment-module :deep(.pv-num),
.assessment-module :deep(.pv-strong) {
  white-space: nowrap;
}
.assessment-module :deep(.pv-cell__main),
.assessment-module :deep(.pv-cell__sub) {
  white-space: normal;
  word-break: break-word;
}
</style>
