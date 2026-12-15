<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ProjectsPage from './pages/ProjectsPage.vue'
import NeedsPage from './pages/NeedsPage.vue'
import ClassesPage from './pages/ClassesPage.vue'
import PersonsPage from './pages/PersonsPage.vue'
import PayrollsPage from './pages/PayrollsPage.vue'
import CertsPage from './pages/CertsPage.vue'
import SettlesPage from './pages/SettlesPage.vue'
import CoursesPage from './pages/CoursesPage.vue'
import InstructorsPage from './pages/InstructorsPage.vue'

const route = useRoute()

const MAP = {
  培训项目: ProjectsPage,
  培训需求: NeedsPage,
  班期管理: ClassesPage,
  学员库: PersonsPage,
  讲师与课酬: PayrollsPage,
  证书与资质: CertsPage,
  培训出账: SettlesPage,
  课程库: CoursesPage,
  讲师库: InstructorsPage
}

const page = computed(() => MAP[route.params.page] || ProjectsPage)
</script>
