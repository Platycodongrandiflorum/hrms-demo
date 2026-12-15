<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import RosterPage from './pages/RosterPage.vue'
import ChangesPage from './pages/ChangesPage.vue'

const route = useRoute()

const MAP = {
  花名册: RosterPage,
  员工异动: ChangesPage
}

const page = computed(() => MAP[route.params.page] || RosterPage)
</script>
