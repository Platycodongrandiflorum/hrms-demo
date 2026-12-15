<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MyReportsPage from './pages/MyReportsPage.vue'
import ReportStatsPage from './pages/ReportStatsPage.vue'

const route = useRoute()
const MAP = {
  我的汇报: MyReportsPage,
  汇报统计: ReportStatsPage
}
const page = computed(() => MAP[route.params.page] || MyReportsPage)
</script>
