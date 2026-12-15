<template>
  <UiModal :model-value="modelValue" :title="plan ? `计划详情 · ${plan.id}` : '计划详情'" size="xl" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="plan">
      <div class="detail-head">
        <div>
          <div class="detail-head__main">{{ project?.id }} / {{ clientName }} · {{ plan.name }}（{{ plan.line }}）</div>
          <div class="detail-head__sub">计划号 {{ plan.id }} · 覆盖 {{ plan.headcount }} 人 · {{ plan.start }} ~ {{ plan.end }}</div>
        </div>
        <div class="pv-ops">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="$emit('view-project', plan)">项目主档</button>
          <button v-if="plan.line === '商业险'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="$emit('primary', plan)">创建保单</button>
          <button v-else-if="plan.line === '弹性福利'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="$emit('primary', plan)">新建采购批次</button>
          <button v-else type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="$emit('primary', plan)">报送体检名单</button>
        </div>
      </div>

      <p class="pv-section__title">一、计划信息</p>
      <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
        <div class="ui-desc__item"><div class="ui-desc__label">计划号</div><div class="ui-desc__value">{{ plan.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value">{{ plan.project }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ clientName }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">业务线</div><div class="ui-desc__value">{{ plan.line }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">覆盖人数</div><div class="ui-desc__value">{{ plan.headcount }} 人</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">有效期</div><div class="ui-desc__value">{{ plan.start }} ~ {{ plan.end }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ project?.owner || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="plan.status" :type="tagType(plan.status)" /></div></div>
      </div>

      <p class="pv-section__title">二、交付对象</p>
      <p class="pv-section__hint">一个计划下可有多个交付对象，账单按交付对象汇总。</p>
      <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 16px">
        <table class="ui-table">
          <thead><tr><th>类型</th><th>编号</th><th>产品 / 福利包</th><th>数量</th><th class="pv-num">金额</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="r in objects" :key="`${r.type}-${r.id}`">
              <td>{{ r.type }}</td>
              <td class="pv-strong">{{ r.id }}</td>
              <td>{{ r.product }}</td>
              <td>{{ r.qty }}</td>
              <td class="pv-num">{{ money(r.amount) }}</td>
              <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
              <td>
                <button v-if="r.type === '保单'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('view-policy', r.raw)">详情</button>
                <button v-else-if="r.type === '采购批次'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('view-purchase', r.raw)">详情</button>
                <button v-else type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('view-health', r.raw)">名单</button>
              </td>
            </tr>
            <tr v-if="!objects.length"><td colspan="7" class="pv-empty-cell">该计划暂无交付对象</td></tr>
          </tbody>
        </table>
      </div>

      <p class="pv-section__title">三、可执行的福利包（方案快照，只读）</p>
      <p class="pv-section__hint">计划只能从方案快照里选择福利包；价格与规则以快照为准，不能在此改价。</p>
      <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 16px">
        <table class="ui-table">
          <thead><tr><th>业务线</th><th>福利包</th><th>单位</th><th class="pv-num">价格</th><th>结算口径</th></tr></thead>
          <tbody>
            <tr v-for="(pk, i) in availPkgs" :key="i">
              <td><UiTag :text="pk.line" type="primary" /></td>
              <td class="pv-strong">{{ pk.name }}</td>
              <td>{{ pk.unit || '—' }}</td>
              <td class="pv-num">{{ money(pk.price) }}</td>
              <td>{{ pk.settle || scheme?.settleMode || '—' }}</td>
            </tr>
            <tr v-if="!availPkgs.length"><td colspan="5" class="pv-empty-cell">方案快照未包含该业务线的福利包</td></tr>
          </tbody>
        </table>
      </div>

      <p class="pv-section__title">四、关联交付凭证</p>
      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead><tr><th>凭证号</th><th>环节</th><th>供应商</th><th>关联对象</th><th class="pv-num">数量</th><th class="pv-num">金额</th><th>凭证回填</th><th>状态</th></tr></thead>
          <tbody>
            <tr v-for="f in fulfillRows" :key="f.id">
              <td class="pv-strong">{{ f.id }}</td><td>{{ f.sub }}</td><td>{{ f.supplier }}</td><td>{{ f.ref }}</td>
              <td class="pv-num">{{ f.qty }}</td><td class="pv-num">{{ money(f.amount) }}</td><td>{{ f.proof }}</td>
              <td><UiTag :text="f.state" :type="tagType(f.state)" /></td>
            </tr>
            <tr v-if="!fulfillRows.length"><td colspan="8" class="pv-empty-cell">暂无关联交付凭证</td></tr>
          </tbody>
        </table>
      </div>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="$emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { useWelfareStore } from '@/stores/welfare'
import { schemeOf, addonCatOf } from '../welfare'
import { tagType, money } from '../status'

const props = defineProps({ modelValue: Boolean, plan: { type: Object, default: null } })
defineEmits(['update:modelValue', 'primary', 'view-project', 'view-policy', 'view-purchase', 'view-health'])

const store = useWelfareStore()
const project = computed(() => store.projectById(props.plan?.project))
const clientName = computed(() => store.clientById(project.value?.customerId)?.short || '—')
const scheme = computed(() => schemeOf(store, project.value))
const availPkgs = computed(() => (scheme.value?.pkgs || []).filter((x) => x.line === props.plan?.line))

const objects = computed(() => {
  const pl = props.plan
  if (!pl) return []
  const out = []
  store.policies.filter((x) => x.plan === pl.id).forEach((x) => {
    out.push({ type: '保单', id: x.policyNo === '—' ? x.id : x.policyNo, product: x.product, qty: `${x.insured} 人`, amount: x.premium, state: x.status, raw: x })
  })
  store.purchases.filter((x) => x.plan === pl.id).forEach((x) => {
    out.push({ type: '采购批次', id: x.id, product: store.catalogById(x.pkgId)?.name || addonCatOf(store, x.pkgId)?.name || '—', qty: `${x.people} 份`, amount: x.amount, state: x.state, raw: x })
  })
  store.healthPlan.filter((x) => x.plan === pl.id).forEach((x) => {
    out.push({ type: '体检名额', id: x.id, product: x.pkg, qty: `名额 ${x.quota} · 已报送 ${x.issued}`, amount: x.quota * x.price, state: '执行中', raw: x })
  })
  return out
})
const fulfillRows = computed(() => {
  const pl = props.plan
  if (!pl) return []
  return store.fulfill.filter((f) => f.project === pl.project && f.line === pl.line)
})
</script>

<style scoped>
.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.detail-head__main {
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.detail-head__sub {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
}
</style>
