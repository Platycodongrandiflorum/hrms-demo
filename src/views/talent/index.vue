<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import TalentListPage from './pages/TalentListPage.vue'
import HaiTalentPage from './pages/HaiTalentPage.vue'
import TalentGroupPage from './pages/TalentGroupPage.vue'
import TalentTagPage from './pages/TalentTagPage.vue'

const route = useRoute()

const MAP = {
  人才列表: TalentListPage,
  海量人才: HaiTalentPage,
  人才分组: TalentGroupPage,
  标签管理: TalentTagPage
}

const page = computed(() => MAP[route.params.page] || TalentListPage)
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
