<template>
  <component :is="page" :cat="cat" :key="cat || route.params.page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MyApplicationsPage from './pages/MyApplicationsPage.vue'
import ApprovalPendingPage from './pages/ApprovalPendingPage.vue'
import RecordsPage from './pages/RecordsPage.vue'
import TemplatesPage from './pages/TemplatesPage.vue'
import BizTypesPage from './pages/BizTypesPage.vue'

const route = useRoute()

const MAP = {
  我的申请: MyApplicationsPage,
  '审批配置~申请记录': RecordsPage,
  '审批配置~审批模板设置': TemplatesPage,
  '审批配置~业务类型注册': BizTypesPage
}

const cat = computed(() => {
  const key = String(route.params.page || '')
  return key.startsWith('审批处理~') ? key.slice('审批处理~'.length) : ''
})

const page = computed(() => (cat.value ? ApprovalPendingPage : MAP[route.params.page] || MyApplicationsPage))
</script>
