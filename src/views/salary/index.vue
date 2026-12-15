<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './salary.css'
import ItemsPage from './pages/ItemsPage.vue'
import GroupsPage from './pages/GroupsPage.vue'
import RunPage from './pages/RunPage.vue'
import BillsPage from './pages/BillsPage.vue'
import SlipsPage from './pages/SlipsPage.vue'
import ExtPayPage from './pages/ExtPayPage.vue'
import ReportsPage from './pages/ReportsPage.vue'

const route = useRoute()
const MAP = {
  薪资项管理: ItemsPage,
  配置算薪表: GroupsPage,
  一键算薪: RunPage,
  薪资账单: BillsPage,
  工资条管理: SlipsPage,
  外部计提导入: ExtPayPage,
  薪资报表: ReportsPage
}
const page = computed(() => MAP[route.params.page] || RunPage)
</script>
