<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './settings.css'
import CompanyPage from './pages/CompanyPage.vue'
import OrgPage from './pages/OrgPage.vue'
import AuditPage from './pages/AuditPage.vue'
import { useSettingsStore } from '@/stores/settings'

const route = useRoute()
const st = useSettingsStore()
st.ensureShape()
const MAP = {
  企业信息: CompanyPage,
  组织与权限: OrgPage,
  安全与审计: AuditPage
}
const page = computed(() => MAP[route.params.page] || CompanyPage)
</script>
