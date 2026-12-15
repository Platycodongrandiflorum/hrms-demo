<template>
  <UiModal :model-value="modelValue" :title="purchase ? `采购批次 · ${purchase.id}` : '采购批次'" size="xl" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="purchase">
      <div class="sum-row">
        <span><span class="sum-row__k">名单人数</span><span class="sum-row__v">{{ purchase.people }} 份</span></span>
        <span><span class="sum-row__k">采购额</span><span class="sum-row__v">{{ money(purchase.amount) }}</span></span>
        <span><span class="sum-row__k">已核销</span><span class="sum-row__v">{{ purchase.redeemed }} 份（{{ pct(purchase.people ? purchase.redeemed / purchase.people : 0) }}）</span></span>
        <span><span class="sum-row__k">结算口径</span><span class="sum-row__v">{{ purchase.settle }}</span></span>
      </div>
      <div class="tabs-line" style="margin-bottom: 14px">
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'info' }" @click="tab = 'info'">概览</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'ledger' }" @click="tab = 'ledger'">核销台账 {{ redeemRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'proof' }" @click="tab = 'proof'">凭证 {{ fulfillRows.length }}</span>
      </div>

      <template v-if="tab === 'info'">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">批次号</div><div class="ui-desc__value">{{ purchase.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ purchase.project }} · {{ clientName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">福利包</div><div class="ui-desc__value">{{ pkgName }}（{{ purchase.pkgId }}）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ vendorName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">人数 / 人均</div><div class="ui-desc__value">{{ purchase.people }} 份 / {{ money(purchase.unit) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">采购额</div><div class="ui-desc__value">{{ money(purchase.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">下单 / 回传</div><div class="ui-desc__value">{{ purchase.ordered }} / {{ purchase.ret }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结算口径</div><div class="ui-desc__value">{{ purchase.settle }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="purchase.state" :type="tagType(purchase.state)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商回单号</div><div class="ui-desc__value">{{ purchase.receiptNo || '—' }}</div></div>
        </div>
        <div class="pv-note" style="margin: 12px 0">批次金额 = 名单人数 × 人均额度；实际结算金额按批次约定的结算口径取数，在账单里体现为差异。</div>
        <p class="pv-section__title">结算口径（决定账单取数）</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>口径</th><th>账单金额</th><th>未核销处理</th></tr></thead>
            <tbody>
              <tr><td class="pv-strong">发放包干不退</td><td>名单人数 × 人均额度</td><td>不冲减，供应商按名单履约</td></tr>
              <tr><td class="pv-strong">按实际核销</td><td>实际核销份数 × 人均额度</td><td>未核销冲减或结转下期（按合同）</td></tr>
              <tr><td class="pv-strong">批次预付 + 尾款</td><td>预付 70% + 核销后结清 30%</td><td>未核销部分退回客户预收</td></tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-else-if="tab === 'ledger'">
        <p class="pv-section__hint">全量明细走导出；页面按页展示，不一次铺开。共 {{ purchase.people }} 份，已核销 {{ doneCount }} 份。</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>员工</th><th>券码</th><th>发放日期</th><th>核销日期</th><th>兑换商品</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in redeemPage" :key="i">
                <td>{{ r.person }}</td><td>{{ r.code }}</td><td>{{ r.sent }}</td><td>{{ r.redeems }}</td><td>{{ r.item }}</td>
                <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
              </tr>
              <tr v-if="!redeemRows.length"><td colspan="6" class="pv-empty-cell">暂无核销明细</td></tr>
            </tbody>
          </table>
        </div>
        <div v-if="redeemRows.length > 8" class="pager-row">
          <UiPager v-model:page="page" v-model:size="size" :total="redeemRows.length" />
        </div>
      </template>

      <template v-else>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>凭证号</th><th>业务线 / 环节</th><th class="pv-num">数量</th><th class="pv-num">金额</th><th>凭证内容</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="f in fulfillRows" :key="f.id">
                <td class="pv-strong">{{ f.id }}</td><td>{{ f.line }} · {{ f.sub }}</td><td class="pv-num">{{ f.qty }}</td>
                <td class="pv-num">{{ money(f.amount) }}</td><td>{{ f.proof }}</td>
                <td><UiTag :text="f.state" :type="tagType(f.state)" /></td>
              </tr>
              <tr v-if="!fulfillRows.length"><td colspan="6" class="pv-empty-cell">暂无关联凭证</td></tr>
            </tbody>
          </table>
        </div>
      </template>
    </template>
    <template #footer>
      <button v-if="purchase && purchase.state === '待下单'" type="button" class="ui-btn ui-btn--primary" @click="$emit('order', purchase)">登记下单</button>
      <button v-if="purchase && purchase.state === '已下单'" type="button" class="ui-btn ui-btn--primary" @click="$emit('return', purchase)">核销回传</button>
      <button type="button" class="ui-btn ui-btn--default" @click="$emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import { useWelfareStore } from '@/stores/welfare'
import { tagType, money, pct } from '../status'

const props = defineProps({ modelValue: Boolean, purchase: { type: Object, default: null } })
defineEmits(['update:modelValue', 'order', 'return'])

const store = useWelfareStore()
const tab = ref('info')
const page = ref(1)
const size = ref(8)

watch(() => props.modelValue, (v) => {
  if (v) {
    tab.value = 'info'
    page.value = 1
  }
})
watch(() => props.purchase?.id, () => {
  tab.value = 'info'
  page.value = 1
})

const clientName = computed(() => {
  const p = store.projectById(props.purchase?.project)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
})
const pkg = computed(() => store.catalogById(props.purchase?.pkgId))
const pkgName = computed(() => pkg.value?.name || '—')
const vendorName = computed(() => pkg.value?.vendor || '—')
const redeemRows = computed(() => store.redeem.filter((r) => r.batch === props.purchase?.id))
const redeemPage = computed(() => redeemRows.value.slice((page.value - 1) * size.value, page.value * size.value))
const doneCount = computed(() => redeemRows.value.filter((r) => r.state === '已核销').length)
const fulfillRows = computed(() => store.fulfill.filter((f) => f.ref === props.purchase?.id))
</script>

<style scoped>
.sum-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  padding: 10px 14px;
  margin-bottom: 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  font-size: 13px;
}
.sum-row__k {
  color: #8c8c8c;
  margin-right: 6px;
}
.sum-row__v {
  color: #262626;
  font-weight: 600;
}
.tabs-line {
  display: flex;
  gap: 24px;
  border-bottom: 1px solid #f0f0f0;
  flex-wrap: wrap;
}
.tabs-line__tab {
  font-size: 13px;
  color: #595959;
  padding: 2px 0 9px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.tabs-line__tab.is-on {
  color: #1677ff;
  font-weight: 600;
  border-bottom-color: #1677ff;
}
.pager-row {
  margin-top: 8px;
}

.pv-note {
  display: block;
  padding: 9px 12px;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  color: #595959;
  font-size: 12px;
  line-height: 1.75;
}
.pv-note b {
  color: #262626;
}
</style>
