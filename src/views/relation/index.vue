<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './relation.css'
import SelfServicePage from './pages/SelfServicePage.vue'
import AnnounceQueryPage from './pages/AnnounceQueryPage.vue'
import AnnounceManagePage from './pages/AnnounceManagePage.vue'

const route = useRoute()
const MAP = {
  员工自助服务: SelfServicePage,
  '电子公告~公告查询': AnnounceQueryPage,
  '电子公告~公告管理': AnnounceManagePage
}
const page = computed(() => MAP[route.params.page] || SelfServicePage)
</script>
