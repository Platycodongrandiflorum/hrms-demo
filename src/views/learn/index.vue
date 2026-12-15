<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import CourseCenterPage from './pages/CourseCenterPage.vue'
import CourseManagePage from './pages/CourseManagePage.vue'
import MyLearningPage from './pages/MyLearningPage.vue'
import OnlineExamPage from './pages/OnlineExamPage.vue'
import ExamManagePage from './pages/ExamManagePage.vue'
import CertManagePage from './pages/CertManagePage.vue'

const route = useRoute()

const MAP = {
  课程中心: CourseCenterPage,
  课程管理: CourseManagePage,
  我的学习: MyLearningPage,
  在线考试: OnlineExamPage,
  考试管理: ExamManagePage,
  证书管理: CertManagePage
}

const page = computed(() => MAP[route.params.page] || CourseCenterPage)
</script>

<style>
.pv-modal .pv-table-wrap .ui-table {
  min-width: 0 !important;
}
.pv-modal .ui-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px 10px;
}
</style>
