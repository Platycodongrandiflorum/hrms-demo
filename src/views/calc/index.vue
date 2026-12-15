<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './calc.css'
import CalcPage from './pages/CalcPage.vue'
import PlanPage from './pages/PlanPage.vue'
import RecordsPage from './pages/RecordsPage.vue'
import PolicyPage from './pages/PolicyPage.vue'
import LoanPolicyPage from './pages/LoanPolicyPage.vue'
import RulesPage from './pages/RulesPage.vue'

const route = useRoute()

const MAP = {
  智能算薪计算器: CalcPage,
  购房贷款测算: PlanPage,
  测算记录: RecordsPage,
  算薪参数: PolicyPage,
  贷款参数: LoanPolicyPage,
  计算规则总览: RulesPage
}

const page = computed(() => MAP[route.params.page] || CalcPage)
</script>
