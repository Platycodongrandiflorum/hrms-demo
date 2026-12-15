<template>
  <div class="plan-page">
    <PageHead title="收费项字典">
      <button type="button" class="ui-btn ui-btn--default" @click="goPlans">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        返回服务方案
      </button>
    </PageHead>

    <PlanTabs active="charges" @select="onTab" />

    <div class="ui-alert ui-alert--info charge-note">
      <span class="ui-alert__icon">i</span>
      <span>一条业务线的方案 = 从本字典勾选若干收费项并填价。派遣 / 福利 / 灵工通常 1–2 行，人才测评 5–8 行。字典由平台统一维护、只读不可改，方案按编码引用，账单引擎按编码取数。</span>
    </div>

    <div class="ui-card">
      <div class="ui-card__head">
        <span>收费项列表</span>
        <span class="charge-head-extra">共 {{ store.charges.length }} 项 · 被方案引用 {{ totalUsage }} 次</span>
      </div>
      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table charge-table">
          <thead>
            <tr>
              <th>编码</th>
              <th>收费项</th>
              <th>计价单位</th>
              <th>计费触发</th>
              <th class="charge-num">默认单价</th>
              <th class="charge-num">税率</th>
              <th>成本科目</th>
              <th>计入毛利</th>
              <th>取数来源</th>
              <th class="charge-num">被引用</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in store.charges" :key="c.code">
              <td><span class="pv-strong pv-num charge-nowrap">{{ c.code }}</span></td>
              <td>{{ c.name }}</td>
              <td class="charge-nowrap">{{ c.unit }}</td>
              <td>{{ c.trigger }}</td>
              <td class="charge-num">{{ c.defPrice ? fmtMoney(c.defPrice) : '按量表' }}</td>
              <td class="charge-num">{{ c.taxRate }}%</td>
              <td>{{ c.costAcc }}</td>
              <td>
                <UiTag :text="c.inGP === '是' ? '计入' : '不计入'" :type="c.inGP === '是' ? 'success' : ''" />
              </td>
              <td>{{ c.source }}</td>
              <td class="charge-num">
                <span :class="{ 'charge-unused': !(usage[c.code] || 0) }">{{ usage[c.code] || 0 }}</span>
              </td>
            </tr>
            <tr v-if="!store.charges.length">
              <td colspan="10"><div class="pv-empty-cell">暂无收费项</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="pv-muted-note charge-foot">被引用 = 当前服务方案中引用该收费项的条数；已被引用的收费项应保持编码与口径稳定，避免历史账单取数失真。</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import PlanTabs from '../components/PlanTabs.vue'
import { usePlanStore } from '@/stores/plan'
import { fmtMoney } from '../helpers'

const store = usePlanStore()
const router = useRouter()

const usage = computed(() => store.chargeUsage)
const totalUsage = computed(() => Object.values(usage.value).reduce((s, n) => s + Number(n || 0), 0))

function goPlans() {
  router.push({ name: 'module-page', params: { module: 'plan', page: '我的服务方案' } })
}
function onTab(key) {
  if (key === 'plans') goPlans()
}
</script>

<style scoped>
.charge-note {
  margin-bottom: 16px;
  align-items: flex-start;
}
.charge-head-extra {
  font-size: 12px;
  font-weight: 400;
  color: var(--muted-foreground);
}
.charge-table {
  min-width: 0 !important;
  width: 100%;
}
.charge-table th,
.charge-table td {
  padding-left: 10px;
  padding-right: 10px;
}
.charge-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.charge-nowrap {
  white-space: nowrap;
}
.charge-unused {
  color: var(--muted-foreground);
}
.charge-foot {
  margin: 0;
  padding: 12px 24px 16px;
}
</style>
