<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PlansPage from './pages/PlansPage.vue'
import ChargesPage from './pages/ChargesPage.vue'

const route = useRoute()
const MAP = { 我的服务方案: PlansPage, 收费项字典: ChargesPage }
const page = computed(() => MAP[route.params.page] || PlansPage)
</script>
