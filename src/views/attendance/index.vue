<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DataSourcesPage from './pages/DataSourcesPage.vue'
import PunchLogPage from './pages/PunchLogPage.vue'
import ShiftsPage from './pages/ShiftsPage.vue'
import SchedulePage from './pages/SchedulePage.vue'
import RecordsPage from './pages/RecordsPage.vue'
import LeavePage from './pages/LeavePage.vue'
import ReportPage from './pages/ReportPage.vue'
import GroupsPage from './pages/GroupsPage.vue'

const route = useRoute()
const MAP = {
  考勤数据源: DataSourcesPage,
  打卡记录: PunchLogPage,
  班次管理: ShiftsPage,
  排班管理: SchedulePage,
  出勤记录: RecordsPage,
  假期管理: LeavePage,
  考勤报表: ReportPage,
  考勤组管理: GroupsPage
}
const page = computed(() => MAP[route.params.page] || ShiftsPage)
</script>
