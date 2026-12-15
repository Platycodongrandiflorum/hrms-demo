<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './perf.css'
import SetupPage from './pages/SetupPage.vue'
import RulePage from './pages/RulePage.vue'
import LaunchPage from './pages/LaunchPage.vue'
import ResultPage from './pages/ResultPage.vue'
import MyPerfPage from './pages/MyPerfPage.vue'
import FeedbackPage from './pages/FeedbackPage.vue'
import ArchivePage from './pages/ArchivePage.vue'

const route = useRoute()

const MAP = {
  绩效设置: SetupPage,
  绩效规则: RulePage,
  已发起考核: LaunchPage,
  绩效结果: ResultPage,
  我的绩效: MyPerfPage,
  绩效反馈: FeedbackPage,
  绩效档案: ArchivePage
}

const page = computed(() => MAP[route.params.page] || SetupPage)
</script>
