<template>
  <UiModal :model-value="modelValue" :title="hp ? `体检名额 · ${hp.id}` : '体检名额'" size="xl" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="hp">
      <div class="detail-head">
        <div>
          <div class="detail-head__main">{{ clientName }} · {{ hp.pkg }} · {{ hp.vendor }}</div>
          <div class="detail-head__sub">{{ hp.quota }} 个名额，已报送 {{ hp.issued }} 人；客户 HR 不见报告内容，仅见“已出 / 未出 + 有无异常提示”。</div>
        </div>
        <div class="pv-ops">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="$emit('action', { type: 'export', hp })">导出当前页签</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="$emit('action', { type: 'roster', hp })">报送名单</button>
          <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="$emit('action', { type: 'bookAll', hp })">HR 代预约</button>
        </div>
      </div>

      <div class="tabs-line" style="margin-bottom: 12px">
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'info' }" @click="setTab('info')">人员明细 {{ allRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'pending' }" @click="setTab('pending')">待预约 {{ pendingRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'report' }" @click="setTab('report')">已到检待报告 {{ toReportRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'abnormal' }" @click="setTab('abnormal')">异常提示 {{ abnRows.length }}</span>
      </div>

      <div class="sum-row">
        <span><span class="sum-row__k">购买名额</span><span class="sum-row__v">{{ hp.quota }} 人</span></span>
        <span><span class="sum-row__k">已报送</span><span class="sum-row__v">{{ hp.issued }} 人（剩 {{ hp.quota - hp.issued }}）</span></span>
        <span><span class="sum-row__k">已到检计费</span><span class="sum-row__v">{{ checkedCount }} 人 · {{ money(checkedCount * hp.price) }}</span></span>
        <span><span class="sum-row__k">爽约不计费</span><span class="sum-row__v">{{ noShowCount }} 人</span></span>
      </div>

      <div class="pv-filters" style="margin-bottom: 10px">
        <div class="pv-filter">
          <span class="pv-filter__label">状态</span>
          <select v-model="filterState" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
            <option value="">全部</option>
            <option>待预约</option><option>已预约</option><option>已到检</option><option>报告已出</option><option>已爽约</option>
          </select>
        </div>
        <div class="pv-filter">
          <span class="pv-filter__label">机构</span>
          <select v-model="filterVendor" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
            <option value="">全部</option>
            <option v-for="v in vendors" :key="v" :value="v">{{ v }}</option>
          </select>
        </div>
        <span class="pv-section__hint" style="margin: 0">共 {{ viewRows.length }} 人</span>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>姓名</th><th>部门</th><th>套餐</th><th>机构 / 城市</th><th>预约日</th><th>到检日</th><th>报告</th><th>异常</th>
              <th class="pv-num">计费</th><th>状态</th><th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pagedRows" :key="r.key">
              <td class="pv-strong">{{ r.person }}</td>
              <td>{{ r.dept }}</td>
              <td>{{ r.pkg }}</td>
              <td>{{ r.vendor }} / {{ r.city }}</td>
              <td>{{ r.booking }}</td>
              <td>{{ r.check }}</td>
              <td>{{ r.report }}</td>
              <td>
                <UiTag v-if="r.abnormal" text="有异常" type="error" />
                <span v-else class="pv-cell__sub">无</span>
              </td>
              <td class="pv-num">{{ r.chargeable ? money(r.price) : '¥0' }}</td>
              <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
              <td>
                <div class="pv-ops">
                  <button v-if="r.state === '待预约' || r.state === '已预约'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('action', { type: 'book', hp, member: r.raw })">预约</button>
                  <button v-if="r.state === '已预约'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('action', { type: 'checkin', hp, member: r.raw })">到检登记</button>
                  <button v-if="r.state === '已到检'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('action', { type: 'report', hp, member: r.raw })">回填报告</button>
                  <button v-if="r.state === '报告已出'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('action', { type: 'detail', hp, member: r.raw })">详情</button>
                  <button v-if="r.state === '待预约' || r.state === '已预约'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="$emit('action', { type: 'noshow', hp, member: r.raw })">标记爽约</button>
                  <span v-if="['已爽约'].includes(r.state)" class="pv-cell__sub">不计费</span>
                </div>
              </td>
            </tr>
            <tr v-if="!viewRows.length"><td colspan="11" class="pv-empty-cell">当前筛选条件下没有人员</td></tr>
          </tbody>
        </table>
      </div>
      <div v-if="viewRows.length > pageSize" class="pager-row">
        <UiPager v-model:page="page" v-model:size="pageSize" :total="viewRows.length" />
      </div>
    </template>
    <template #footer>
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
import { tagType, money } from '../status'

const props = defineProps({ modelValue: Boolean, hp: { type: Object, default: null } })
defineEmits(['update:modelValue', 'action'])

const store = useWelfareStore()
const tab = ref('info')
const filterState = ref('')
const filterVendor = ref('')
const page = ref(1)
const pageSize = ref(8)

watch(() => props.modelValue, (v) => {
  if (v) {
    tab.value = 'info'
    filterState.value = ''
    filterVendor.value = ''
    page.value = 1
  }
})
watch(() => props.hp?.id, () => {
  tab.value = 'info'
  filterState.value = ''
  filterVendor.value = ''
  page.value = 1
})

const clientName = computed(() => {
  const p = store.projectById(props.hp?.project)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
})
const allRows = computed(() => store.health.filter((h) => h.project === props.hp?.project && h.pkg === props.hp?.pkg))
const pendingRows = computed(() => allRows.value.filter((h) => h.state === '待预约'))
const toReportRows = computed(() => allRows.value.filter((h) => h.state === '已到检'))
const abnRows = computed(() => allRows.value.filter((h) => h.abnormal))
const checkedCount = computed(() => allRows.value.filter((h) => ['已到检', '报告已出'].includes(h.state)).length)
const noShowCount = computed(() => allRows.value.filter((h) => h.state === '已爽约').length)
const vendors = computed(() => [...new Set(allRows.value.map((h) => h.vendor).filter(Boolean))])

const baseRows = computed(() => {
  if (tab.value === 'pending') return pendingRows.value
  if (tab.value === 'report') return toReportRows.value
  if (tab.value === 'abnormal') return abnRows.value
  return allRows.value
})
const viewRows = computed(() =>
  baseRows.value
    .filter((h) => !filterState.value || h.state === filterState.value)
    .filter((h) => !filterVendor.value || h.vendor === filterVendor.value)
    .map((h, i) => ({
      key: `${h.project}-${h.person}-${i}`,
      raw: h,
      person: h.person,
      dept: h.dept,
      pkg: h.pkg,
      vendor: h.vendor,
      city: h.city,
      booking: h.booking,
      check: h.check,
      report: h.report,
      abnormal: h.abnormal,
      price: h.price,
      chargeable: ['已到检', '报告已出'].includes(h.state),
      state: h.state
    }))
)
const pagedRows = computed(() => viewRows.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))

function setTab(t) {
  tab.value = t
  page.value = 1
}
watch([filterState, filterVendor], () => { page.value = 1 })
</script>

<style scoped>
.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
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
.tabs-line {
  display: flex;
  gap: 22px;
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
.pager-row {
  margin-top: 8px;
}
</style>
