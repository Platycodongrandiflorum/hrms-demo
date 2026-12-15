<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './cockpit.css'
import './finance.css'
import CockpitPage from './pages/CockpitPage.vue'
import ProjectPage from './pages/ProjectPage.vue'
import CostOverviewPage from './pages/CostOverviewPage.vue'
import SitesPage from './pages/SitesPage.vue'
import ExpensePage from './pages/ExpensePage.vue'
import RulesPage from './pages/RulesPage.vue'
import AdjustPage from './pages/AdjustPage.vue'

const route = useRoute()

const MAP = {
  经营驾驶舱: CockpitPage,
  项目管理: ProjectPage,
  成本分摊: CostOverviewPage,
  '成本分摊~场地档案': SitesPage,
  '成本分摊~费用录入': ExpensePage,
  '成本分摊~分摊规则': RulesPage,
  调整审核: AdjustPage
}

const page = computed(() => MAP[route.params.page] || CockpitPage)
</script>
