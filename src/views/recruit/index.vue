<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ProjectsPage from './pages/ProjectsPage.vue'
import PositionsPage from './pages/PositionsPage.vue'
import CandidatesPage from './pages/CandidatesPage.vue'
import InterviewsPage from './pages/InterviewsPage.vue'
import ChecksPage from './pages/ChecksPage.vue'
import OffersPage from './pages/OffersPage.vue'
import OnboardsPage from './pages/OnboardsPage.vue'
import GuaranteesPage from './pages/GuaranteesPage.vue'
import ChannelsPage from './pages/ChannelsPage.vue'
import RecruitSettlePage from './pages/RecruitSettlePage.vue'
import ProgressPage from './pages/ProgressPage.vue'

const route = useRoute()
const MAP = {
  招聘项目: ProjectsPage,
  职位管理: PositionsPage,
  简历管理: CandidatesPage,
  面试管理: InterviewsPage,
  背调与测评: ChecksPage,
  'Offer 与谈薪': OffersPage,
  到岗确认: OnboardsPage,
  保证期管理: GuaranteesPage,
  渠道管理: ChannelsPage,
  招聘结算: RecruitSettlePage,
  招聘进度: ProgressPage
}
const page = computed(() => MAP[route.params.page] || ProjectsPage)
</script>
