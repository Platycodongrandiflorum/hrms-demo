<template>
  <div>
    <PageHead title="测评概览">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('概览导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="wizOpen = true">新建测评项目</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 14px">
      <div class="ui-card__body">
        <p class="sec-title">方案维度经营</p>
        <p class="pv-muted-note" style="margin: -6px 0 10px">按服务方案聚合，价目表决定单价，项目只贡献数量；收入按已出账 + 待出账计费事件汇总</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>服务方案</th>
                <th class="pv-num">项目数</th>
                <th>客户</th>
                <th class="pv-num">应收</th>
                <th class="pv-num">成本</th>
                <th class="pv-num">毛利 / 率</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in planRows" :key="r.plan.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ r.plan.id }} {{ r.plan.name }}</div>
                    <div class="pv-cell__sub">{{ r.plan.version }} · {{ r.plan.contractNo }} · 税 {{ r.plan.taxRate }}%</div>
                  </div>
                </td>
                <td class="pv-num">{{ r.count }} 个</td>
                <td>{{ r.customer }}</td>
                <td class="pv-num">{{ money0(r.revenue) }}</td>
                <td class="pv-num">{{ money0(r.cost) }}</td>
                <td class="pv-num">
                  <div class="pv-strong">{{ money0(r.profit) }}</div>
                  <div class="pv-cell__sub">{{ pct(r.rate) }}</div>
                </td>
              </tr>
              <tr v-if="!planRows.length"><td colspan="6" class="pv-empty-cell">暂无人才测评服务方案</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <p class="sec-title">点数资产预警</p>
        <p class="pv-muted-note" style="margin: -6px 0 10px">点数会过期，到期不结转；仅列出临期或剩余不足 200 人次的批次</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr>
                <th>批次</th>
                <th>量表 / 供应商</th>
                <th class="pv-num">剩余</th>
                <th>到期日</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in alertBatches" :key="b.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ b.id }}</div>
                    <div class="pv-cell__sub">{{ b.total }} 人次购入</div>
                  </div>
                </td>
                <td>{{ b.scale }} / {{ b.vendor }}</td>
                <td class="pv-num">{{ b.left }} 人次</td>
                <td>{{ b.due }}</td>
                <td><UiTag :text="b.status" :type="tagType(b.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openBatch(b)">看批次</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!alertBatches.length"><td colspan="6" class="pv-empty-cell">暂无临期或低库存批次</td></tr>
            </tbody>
          </table>
        </div>
        <div v-if="expiring" class="ui-alert ui-alert--warning" style="margin-top: 14px">
          <span class="ui-alert__icon">!</span>
          {{ expiring.id }} 将于 {{ expiring.due }} 到期，剩余 {{ expiring.left }} 人次到期待归零，须安排消化或申请延期。
        </div>
      </div>
    </div>

    <AssessmentWizard v-model="wizOpen" @created="onCreated" />

    <UiModal v-model="batchOpen" :title="batch ? `授权批次 ${batch.id}` : '授权批次'" size="lg">
      <template v-if="batch">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">量表 / 供应商</div><div class="ui-desc__value">{{ batch.scale }} / {{ batch.vendor }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">采购单号</div><div class="ui-desc__value">{{ batch.po }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">购入 / 剩余</div><div class="ui-desc__value">{{ batch.total }} / {{ batch.left }} 人次</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已预占 / 已消耗</div><div class="ui-desc__value">{{ batch.reserved }} / {{ batch.used }} 人次</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">采购价</div><div class="ui-desc__value">{{ money0(batch.price) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">到期日 / 状态</div><div class="ui-desc__value">{{ batch.due }} · {{ batch.status }}</div></div>
        </div>
        <p class="sub-title">项目预占</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>项目号</th><th>项目</th><th class="pv-num">预占人次</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="r in batchReserves" :key="r.project.id + r.batch">
                <td>{{ r.project.id }}</td>
                <td>{{ r.project.name }}</td>
                <td class="pv-num">{{ r.qty }}</td>
                <td><UiTag :text="r.project.status" :type="tagType(r.project.status)" /></td>
              </tr>
              <tr v-if="!batchReserves.length"><td colspan="4" class="pv-empty-cell">暂无项目预占</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="toastOk('延期申请已提交')">申请延期</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="batchOpen = false">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import AssessmentWizard from '../components/AssessmentWizard.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, money, money0, pct, monthOf } from '../status'
import { arOf, costTotal, marginOf } from '../fin'
import { toastOk } from '@/utils/toast'

const store = useAssessmentStore()
const router = useRouter()

const reportPeriod = computed(() => {
  const pers = store.settles
    .filter((s) => s.status !== '已作废' && s.kind !== '红字')
    .map((s) => s.period)
    .sort()
  return pers[pers.length - 1] || monthOf()
})
const activeProjects = computed(() => store.projects.filter((p) => ['进行中', '待交付', '待结算'].includes(p.status)))
const monthEvents = computed(() =>
  store.projects.reduce((s, p) => {
    if (p.status === '草稿') return s
    return (
      s +
      store
        .eventsOfProject(p.id)
        .filter((e) => e.period === reportPeriod.value && ['待出账', '已生成', '已推送', '已入账单'].includes(e.status))
        .reduce((n, e) => n + (Number(e.amount) || 0), 0)
    )
  }, 0)
)
const monthBills = computed(() =>
  store.settles.filter(
    (b) =>
      b.period === reportPeriod.value &&
      b.status !== '已作废' &&
      b.kind !== '红字' &&
      ['已生成', '已推送', '已入账单'].includes(b.status)
  )
)
const monthNet = computed(() => monthBills.value.reduce((s, b) => s + (Number(b.net) || 0), 0))
const monthGp = computed(() => monthBills.value.reduce((s, b) => s + (Number(b.grossProfit) || 0), 0))
const monthRate = computed(() => (monthNet.value ? monthGp.value / monthNet.value : 0))
const pendingSettles = computed(() => store.settles.filter((b) => b.status === '已生成'))
const pendingAmount = computed(() => pendingSettles.value.reduce((s, b) => s + (Number(b.total) || 0), 0))

const statItems = computed(() => [
  {
    label: '进行中项目',
    value: `${activeProjects.value.length} 个`,
    foot: `共 ${store.projects.length} 个`
  },
  {
    label: '本月应收（含税）',
    value: money(monthEvents.value),
    tone: 'primary',
    foot: `已出账 ${monthBills.value.length} 张 · 不含税 ${money(monthNet.value)}`
  },
  {
    label: '本月毛利',
    value: money(monthGp.value),
    foot: `毛利率 ${pct(monthRate.value)}`
  },
  {
    label: '待推送结算单',
    value: money(pendingAmount.value),
    tone: pendingSettles.value.length ? 'warn' : '',
    foot: `${pendingSettles.value.length} 张待推送`
  }
])

const talentPlans = computed(() => store.plans.filter((p) => p.bizType === '人才测评'))
const planRows = computed(() =>
  talentPlans.value.map((plan) => {
    const projects = store.projects.filter((p) => p.planId === plan.id)
    const revenue = projects.reduce((s, p) => {
      const a = arOf(p)
      return s + a.pushed + a.ready
    }, 0)
    const cost = projects.reduce((s, p) => s + costTotal(p), 0)
    const m = marginOf(revenue, cost, plan.taxRate)
    const names = [...new Set(projects.map((p) => store.customerById(p.customerId)?.short).filter(Boolean))]
    return {
      plan,
      count: projects.length,
      customer: names.length ? names.join('、') : store.customerById(plan.customerId)?.short || '—',
      revenue,
      cost,
      profit: m.profit,
      rate: m.rate
    }
  })
)

const alertBatches = computed(() => store.batches.filter((b) => b.status === '临期' || b.left < 200))
const expiring = computed(() => store.batches.find((b) => b.status === '临期'))

const wizOpen = ref(false)
function onCreated() {
  router.push({ name: 'module-page', params: { module: 'assessment', page: '测评项目' } })
}

const batchOpen = ref(false)
const batch = ref(null)
const batchReserves = computed(() => {
  if (!batch.value) return []
  const rows = []
  store.projects.forEach((p) => {
    ;(p.reserve || []).forEach((r) => {
      if (r.batch === batch.value.id) rows.push({ project: p, qty: r.qty, batch: r.batch })
    })
  })
  return rows
})
function openBatch(b) {
  batch.value = b
  batchOpen.value = true
}
</script>

<style scoped>
.sec-title {
  margin: 4px 0 12px;
  font-size: 15px;
  font-weight: 600;
  color: #262626;
}
.sub-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #262626;
}
</style>
