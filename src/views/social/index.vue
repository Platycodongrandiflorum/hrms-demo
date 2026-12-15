<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PlansPage from './pages/PlansPage.vue'
import ArchivesPage from './pages/ArchivesPage.vue'
import ChangesPage from './pages/ChangesPage.vue'
import MakeupPage from './pages/MakeupPage.vue'
import LedgerPage from './pages/LedgerPage.vue'

const route = useRoute()
const MAP = {
  社保方案: PlansPage,
  社保档案: ArchivesPage,
  增减员清单: ChangesPage,
  补缴申请: MakeupPage,
  社保台账: LedgerPage
}
const page = computed(() => MAP[route.params.page] || PlansPage)
</script>
