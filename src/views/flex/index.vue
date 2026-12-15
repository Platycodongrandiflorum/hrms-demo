<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ProjectsPage from './pages/ProjectsPage.vue'
import TasksPage from './pages/TasksPage.vue'
import WorkersPage from './pages/WorkersPage.vue'
import AcceptPage from './pages/AcceptPage.vue'
import SettlePage from './pages/SettlePage.vue'
import AgreesPage from './pages/AgreesPage.vue'

const route = useRoute()
const MAP = {
  灵工项目: ProjectsPage,
  任务管理: TasksPage,
  零工人员: WorkersPage,
  履约验收: AcceptPage,
  灵工结算: SettlePage,
  协议与签署: AgreesPage
}
const page = computed(() => MAP[route.params.page] || ProjectsPage)
</script>
