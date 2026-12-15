<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ContractSignPage from './pages/ContractSignPage.vue'
import ContractTemplatesPage from './pages/ContractTemplatesPage.vue'
import LaborLedgerPage from './pages/LaborLedgerPage.vue'
import BizLedgerPage from './pages/BizLedgerPage.vue'

const route = useRoute()

const MAP = {
  合同签署: ContractSignPage,
  合同模板: ContractTemplatesPage,
  劳动合同台账: LaborLedgerPage,
  商务合同台账: BizLedgerPage
}

const page = computed(() => MAP[route.params.page] || ContractSignPage)
</script>
