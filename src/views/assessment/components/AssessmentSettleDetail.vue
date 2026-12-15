<template>
  <UiModal :model-value="modelValue" :title="settle ? `${settle.id} · ${settle.status}` : '结算单详情'" size="2xl" @update:model-value="emit('update:modelValue', false)">
    <template v-if="settle">
      <div class="pv-muted-note" style="margin-bottom: 10px; line-height: 1.8">
        生成 {{ settle.createdAt || '—' }}　·　{{ settle.pushedAt ? `已推送 ${settle.pushedAt}` : '未推送' }}　·　RC {{ settle.billId || '待回写' }}　·　发票 {{ settle.invoiceNo || '未开票' }}　·　开票主体 {{ settle.invoiceEntity }}
        <template v-if="reds.length">　·　<span style="color: #cf1322">红冲 {{ reds.map((r) => `${r.id} ${signed(r.amount)}（${r.status}）`).join('、') }}</span></template>
      </div>
      <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
        <div class="ui-desc__item"><div class="ui-desc__label">应收（含税）</div><div class="ui-desc__value pv-strong">{{ signed(settle.total) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">不含税 / 销项税</div><div class="ui-desc__value">{{ money(settle.net) }} / {{ money(settle.tax) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">成本</div><div class="ui-desc__value">{{ money(settle.cost) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">毛利 / 率</div><div class="ui-desc__value">{{ money(settle.grossProfit) }}（{{ settle.margin }}%）</div></div>
      </div>
      <div class="ui-tabs" style="margin-bottom: 12px">
        <button
          v-for="t in TABS"
          :key="t"
          type="button"
          class="ui-tabs__tab"
          :aria-selected="tab === t"
          @click="tab = t"
        >{{ t }}</button>
      </div>

      <template v-if="tab === '计价明细'">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>收费项</th><th>来源类型</th><th>来源单据</th>
                <th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th><th>事件状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(l, i) in settle.lines || []" :key="i">
                <td class="pv-strong">{{ l.code }} {{ l.name }}</td>
                <td><UiTag :text="l.source" :type="l.source === '订单' ? 'primary' : l.source === '保底' ? 'warning' : l.source === '红冲' ? 'danger' : 'success'" /></td>
                <td>{{ l.ref }}</td>
                <td class="pv-num">{{ num(l.qty) }} {{ l.unit }}</td>
                <td class="pv-num">{{ l.price ? money(l.price) : '含在单价内' }}</td>
                <td class="pv-num" :style="l.amount < 0 ? 'color:#cf1322' : ''">{{ signed(l.amount) }}</td>
                <td>
                  <UiTag v-if="evStatus(l)" :text="evStatus(l)" :type="tagType(evStatus(l))" />
                  <span v-else style="color: #8c8c8c">—</span>
                </td>
              </tr>
              <tr v-if="!(settle.lines || []).length"><td colspan="7" class="pv-empty-cell">无计价明细</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">含税合计</div><div class="ui-desc__value pv-strong">{{ money(settle.total) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">不含税 / 销项税（{{ settle.taxRate }}%）</div><div class="ui-desc__value">{{ money(settle.net) }} / {{ money(settle.tax) }}</div></div>
        </div>
        <p class="pv-muted-note" style="margin-top: 8px">每行带来源类型与来源单据，可回溯到订单、交付物或保底规则；「事件状态」即该行对应计费事件的当前状态。</p>
      </template>

      <template v-else-if="tab === '对外人员结算'">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr><th>收款人</th><th>主体类型</th><th>交付内容</th><th class="pv-num">应结</th><th class="pv-num">代扣个税</th><th class="pv-num">实付</th><th>状态</th></tr>
            </thead>
            <tbody>
              <tr v-for="s in paysOut" :key="s.id">
                <td class="pv-strong">{{ s.payee }}</td>
                <td><UiTag :text="s.entity" type="primary" /></td>
                <td>{{ s.deliver }}</td>
                <td class="pv-num">{{ money(s.gross) }}</td>
                <td class="pv-num">{{ money(s.tax) }}<div class="pv-cell__sub">{{ s.taxWay }}</div></td>
                <td class="pv-num">{{ money(s.net) }}</td>
                <td><UiTag :text="s.status" :type="tagType(s.status)" /></td>
              </tr>
              <tr v-if="!paysOut.length"><td colspan="7" class="pv-empty-cell">本单没有对外人员结算</td></tr>
            </tbody>
          </table>
        </div>
        <div v-if="paysOut.length" class="ui-desc pv-kv pv-kv--3" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">对外应付 · 应结</div><div class="ui-desc__value">{{ money(sum(paysOut, 'gross')) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ money(sum(paysOut, 'tax')) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">实付</div><div class="ui-desc__value pv-strong">{{ money(sum(paysOut, 'net')) }}</div></div>
        </div>
        <p v-if="paysIn.length" class="pv-muted-note" style="margin-top: 8px">
          内部员工：{{ paysIn.map((s) => `${s.payee} ${money(s.gross)}`).join('、') }} —— 随工资薪金发放，已计入成本明细，不在此表重复列示。
        </p>
      </template>

      <template v-else-if="tab === '成本明细'">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>成本项</th><th>来源</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="(l, i) in settle.costRows || []" :key="i">
                <td class="pv-strong">{{ l.name }}</td>
                <td>{{ l.source }}</td>
                <td class="pv-num">{{ num(l.qty) }}</td>
                <td class="pv-num">{{ money(l.price) }}</td>
                <td class="pv-num">{{ money(l.amount) }}</td>
              </tr>
              <tr v-if="!(settle.costRows || []).length"><td colspan="5" class="pv-empty-cell">本单无成本明细</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">成本合计</div><div class="ui-desc__value pv-strong">{{ money(settle.cost) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">毛利（不含税 − 成本）</div><div class="ui-desc__value">{{ money(settle.grossProfit) }}（{{ settle.margin }}%）</div></div>
        </div>
        <p class="pv-muted-note" style="margin-top: 8px">成本只在内侧核算，不推送、不对客；人员结算与差旅另走劳务 / 工资 / 报销，不进应付基准。</p>
      </template>

      <template v-else>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>参评人</th><th>手机号</th><th>量表</th><th>岗位</th><th>来源</th><th>状态</th><th>报告</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in participants" :key="i">
                <td class="pv-strong">{{ r.name }}</td>
                <td>{{ r.phone }}</td>
                <td>{{ r.scale }}</td>
                <td>{{ r.job || '—' }}</td>
                <td>{{ r.src }}</td>
                <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
                <td>{{ r.report }}</td>
              </tr>
              <tr v-if="!participants.length"><td colspan="7" class="pv-empty-cell">该项目暂无参评人名单</td></tr>
            </tbody>
          </table>
        </div>
        <p class="pv-muted-note" style="margin-top: 8px">参评人名单取自项目台账；同一人多个量表按人 × 量表分行。</p>
      </template>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, money, num } from '../status'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  settleId: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const store = useAssessmentStore()
const TABS = ['计价明细', '对外人员结算', '成本明细', '参评人名单']
const tab = ref('计价明细')

watch(
  () => [props.modelValue, props.settleId],
  () => {
    tab.value = '计价明细'
  }
)

const settle = computed(() => (props.settleId ? store.settleById(props.settleId) : null))
const reds = computed(() => (settle.value ? store.reds.filter((r) => r.settleId === settle.value.id) : []))
const paysOut = computed(() =>
  settle.value ? store.staff.filter((s) => s.billId === settle.value.id && s.status !== '作废' && s.entity !== '内部员工') : []
)
const paysIn = computed(() =>
  settle.value ? store.staff.filter((s) => s.billId === settle.value.id && s.status !== '作废' && s.entity === '内部员工') : []
)
const participants = computed(() => (settle.value ? store.partsOfProject(settle.value.project) : []))

function evStatus(line) {
  const ev = store.events.find((e) => e.id === line.evId)
  return ev ? ev.status : ''
}
function sum(list, key) {
  return list.reduce((s, x) => s + (Number(x[key]) || 0), 0)
}
function signed(n) {
  const v = Number(n) || 0
  return `${v < 0 ? '−' : ''}${money(Math.abs(v))}`
}
</script>
