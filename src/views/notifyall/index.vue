<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './notify.css'
import CenterPage from './pages/CenterPage.vue'
import SettingsPage from './pages/SettingsPage.vue'
import TemplatesPage from './pages/TemplatesPage.vue'
import RecordsPage from './pages/RecordsPage.vue'

const route = useRoute()
const MAP = {
  通知中心: CenterPage,
  通知设置: SettingsPage,
  通知模板管理: TemplatesPage,
  发送记录: RecordsPage
}
const page = computed(() => MAP[route.params.page] || CenterPage)
</script>
