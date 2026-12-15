<template>
  <UiModal :model-value="modelValue" :title="policy ? `保单详情 · ${policy.policyNo === '—' ? policy.id : policy.policyNo}` : '保单详情'" size="xl" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="policy">
      <div class="tabs-line" style="margin-bottom: 14px">
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'info' }" @click="tab = 'info'">保单信息</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'endorse' }" @click="tab = 'endorse'">批单记录 {{ endorseRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'insured' }" @click="tab = 'insured'">被保人 {{ insuredRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'claim' }" @click="tab = 'claim'">理赔转交 {{ claimRows.length }}</span>
      </div>

      <template v-if="tab === 'info'">
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">保单号</div><div class="ui-desc__value">{{ policy.policyNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ clientName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">所属项目 / 计划</div><div class="ui-desc__value">{{ policy.project }} / {{ planName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">产品</div><div class="ui-desc__value">{{ policy.product }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ policy.vendor }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">投保名单</div><div class="ui-desc__value">{{ policy.roster }}（{{ policy.insured }} 人）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">保障期间</div><div class="ui-desc__value">{{ policy.start }} ~ {{ policy.end }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">在保人数</div><div class="ui-desc__value">{{ policy.insured }} 人</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">人均年保费</div><div class="ui-desc__value">{{ money(policy.price) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">年保费合计</div><div class="ui-desc__value">{{ money(policy.premium) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">等待期</div><div class="ui-desc__value">{{ policy.wait ? `${policy.wait} 天` : '无' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">续保提醒日</div><div class="ui-desc__value">{{ policy.renew || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">投保 / 生效</div><div class="ui-desc__value">{{ policy.applied }} / {{ policy.activated }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="policy.status" :type="tagType(policy.status)" /></div></div>
        </div>
        <div class="pv-note" style="margin-top: 14px">
          <template v-if="policy.status === '待承保'"><b>待承保</b>：投保单已提交供应商，须回填保单号与生效日才算承保；未承保不计保费、不可增减员。</template>
          <template v-else-if="policy.status === '已到期'"><b>已到期</b>：不再新增批单，续保后由新保单承保。</template>
          <template v-else><b>承保中</b>：增减员只能走批单，直接改名单会导致保费与对账不一致。</template>
        </div>
      </template>

      <template v-else-if="tab === 'endorse'">
        <p class="pv-section__hint">批单是名单变动的唯一合法入口，必须附逐人名单；批准后同步在保人数与本期保费。</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>批单号</th><th>类型</th><th class="pv-num">人数</th><th class="pv-num">保费影响</th><th>申请 / 生效</th><th>说明</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="e in endorseRows" :key="e.id">
                <td class="pv-strong">{{ e.id }}</td>
                <td><UiTag :text="e.type" :type="e.type === '增员' ? 'success' : e.type === '减员' ? 'warning' : 'primary'" /></td>
                <td class="pv-num">{{ e.count }}</td>
                <td class="pv-num" :style="e.amount < 0 ? 'color:#cf1322' : ''">{{ signed(e.amount) }}</td>
                <td>{{ e.apply }} / {{ e.effect }}</td>
                <td>{{ e.note || '—' }}</td>
                <td><UiTag :text="e.state" :type="tagType(e.state)" /></td>
                <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="viewEndorse(e)">查看</button></td>
              </tr>
              <tr v-if="!endorseRows.length"><td colspan="8" class="pv-empty-cell">该保单暂无批单</td></tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-else-if="tab === 'insured'">
        <p class="pv-section__hint">共 {{ policy.insured }} 人，页面按页展示；含家属（配偶/子女）需单独登记关系。</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>姓名</th><th>与员工关系</th><th>部门</th><th>证件</th><th>生效日</th><th>等待期至</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="(i, idx) in insuredPage" :key="idx">
                <td>{{ i.person }}</td><td>{{ i.relation }}</td><td>{{ i.dept }}</td><td>{{ i.idMask }}</td>
                <td>{{ i.eff }}</td><td>{{ i.waitEnd }}</td><td><UiTag :text="i.state" :type="tagType(i.state)" /></td>
              </tr>
              <tr v-if="!insuredRows.length"><td colspan="7" class="pv-empty-cell">暂无被保人明细</td></tr>
            </tbody>
          </table>
        </div>
        <div v-if="insuredRows.length > 8" class="pager-row">
          <UiPager v-model:page="insuredPageNo" v-model:size="insuredPageSize" :total="insuredRows.length" />
        </div>
      </template>

      <template v-else>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>报案人</th><th>险种</th><th>提交日期</th><th>供应商回执号</th><th>状态</th><th>备注</th></tr></thead>
            <tbody>
              <tr v-for="(c, idx) in claimRows" :key="idx">
                <td>{{ c.person }}</td><td>{{ c.type }}</td><td>{{ c.submit }}</td><td>{{ c.vendorNo }}</td>
                <td><UiTag :text="c.state" :type="tagType(c.state)" /></td><td>{{ c.note || '—' }}</td>
              </tr>
              <tr v-if="!claimRows.length"><td colspan="6" class="pv-empty-cell">暂无理赔转交记录</td></tr>
            </tbody>
          </table>
        </div>
      </template>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="$emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>

  <UiModal v-model="endorseOpen" :title="endorseCurrent ? `批单详情 · ${endorseCurrent.id}` : '批单详情'" size="lg">
    <template v-if="endorseCurrent">
      <div class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">批单号</div><div class="ui-desc__value">{{ endorseCurrent.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">类型</div><div class="ui-desc__value">{{ endorseCurrent.type }} · {{ endorseCurrent.count }} 人</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">保费影响</div><div class="ui-desc__value">{{ signed(endorseCurrent.amount) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">申请 / 生效</div><div class="ui-desc__value">{{ endorseCurrent.apply }} / {{ endorseCurrent.effect }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">审批人</div><div class="ui-desc__value">{{ endorseCurrent.approve || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ endorseCurrent.note || '—' }}</div></div>
      </div>
      <p class="pv-section__title" style="margin-top: 14px">逐人名单</p>
      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead><tr><th>姓名 / 变更内容</th></tr></thead>
          <tbody>
            <tr v-for="(n, i) in endorseCurrent.names || []" :key="i"><td>{{ n }}</td></tr>
            <tr v-if="!(endorseCurrent.names || []).length"><td class="pv-empty-cell">未登记逐人名单</td></tr>
          </tbody>
        </table>
      </div>
      <template v-if="endorseFulfill">
        <p class="pv-section__title" style="margin-top: 14px">关联交付凭证</p>
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">凭证号 / 状态</div><div class="ui-desc__value">{{ endorseFulfill.id }} · {{ endorseFulfill.state }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">凭证回填</div><div class="ui-desc__value">{{ endorseFulfill.proof }}</div></div>
        </div>
      </template>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="endorseOpen = false">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import { useWelfareStore } from '@/stores/welfare'
import { tagType, money, signed } from '../status'

const props = defineProps({ modelValue: Boolean, policy: { type: Object, default: null } })
defineEmits(['update:modelValue'])

const store = useWelfareStore()
const tab = ref('info')
const insuredPageNo = ref(1)
const insuredPageSize = ref(8)
const endorseOpen = ref(false)
const endorseCurrent = ref(null)

watch(() => props.modelValue, (v) => {
  if (v) {
    tab.value = 'info'
    insuredPageNo.value = 1
  }
})
watch(() => props.policy?.id, () => {
  tab.value = 'info'
  insuredPageNo.value = 1
})

const clientName = computed(() => store.clientById(props.policy?.customerId)?.short || '—')
const planName = computed(() => store.planById(props.policy?.plan)?.name || props.policy?.plan || '—')
const endorseRows = computed(() => store.endorse.filter((e) => e.policy === props.policy?.id))
const insuredRows = computed(() => store.insured.filter((i) => i.policy === props.policy?.id))
const insuredPage = computed(() => insuredRows.value.slice((insuredPageNo.value - 1) * insuredPageSize.value, insuredPageNo.value * insuredPageSize.value))
const claimRows = computed(() => store.claims.filter((c) => c.policy === props.policy?.id))
const endorseFulfill = computed(() => store.fulfill.find((f) => f.ref === endorseCurrent.value?.id))

function viewEndorse(e) {
  endorseCurrent.value = e
  endorseOpen.value = true
}
</script>

<style scoped>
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
