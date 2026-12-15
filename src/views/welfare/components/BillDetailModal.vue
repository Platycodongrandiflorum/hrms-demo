<template>
  <UiModal :model-value="modelValue" :title="bill ? `账单明细 · ${bill.id}` : '账单明细'" size="2xl" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="bill">
      <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
        <div class="ui-desc__item"><div class="ui-desc__label">单据类型</div><div class="ui-desc__value"><UiTag :text="bill.kind" :type="bill.kind === '内部核算单' ? 'danger' : 'success'" /><UiTag v-if="bill.docKind === '红字'" text="红字" type="warning" style="margin-left: 6px" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="bill.state" :type="tagType(bill.state)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ bill.project }} · {{ clientName }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value">{{ bill.period }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账单号</div><div class="ui-desc__value">{{ bill.billId || (isInner ? '不进账单管理' : '未推送') }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">发票</div><div class="ui-desc__value">{{ bill.invoiced ? `${bill.invoiceNo}${bill.invoiceDate ? `（${bill.invoiceDate}）` : ''}` : '未开票' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">冲销源单</div><div class="ui-desc__value">{{ bill.redOf || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">供应商成本差异</div><div class="ui-desc__value">{{ bill.supDiff ? signed(bill.supDiff) : '—' }}</div></div>
      </div>

      <div class="pv-note" style="margin-top: 0; margin-bottom: 12px">
        <template v-if="isInner">内部核算成本 {{ money(internalCost) }}，分摊 {{ bill.allocate || '一次计入' }}；<b>客户不可见、不进应收</b>。</template>
        <template v-else>
          客户应收 {{ signed(receivable) }} = 代收代付 {{ signed(sumOf('代收代付')) }} + 服务费 {{ signed(sumOf('自营收入')) }}<template v-if="sumOf('应税福利')"> + 应税福利 {{ signed(sumOf('应税福利')) }}</template>；供应商成本 {{ money(cost) }}<template v-if="bill.supDiff">（含对账差异 {{ signed(bill.supDiff) }}）</template>；代扣个税 {{ money(tax) }}。
        </template>
      </div>

      <div class="tabs-line" style="margin-bottom: 12px">
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'lines' }" @click="tab = 'lines'">计价行 {{ bill.lines.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'people' }" @click="tab = 'people'">人员明细 {{ personRows.length }}</span>
        <span class="tabs-line__tab" :class="{ 'is-on': tab === 'events' }" @click="tab = 'events'">事件脉络 {{ eventRows.length }}</span>
      </div>

      <template v-if="tab === 'lines'">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>福利项目</th><th>计价依据</th><th>数量</th><th class="pv-num">金额</th><th>资金性质</th></tr></thead>
            <tbody>
              <tr v-for="(l, i) in bill.lines" :key="i">
                <td class="pv-strong">{{ l.item }}</td>
                <td class="pv-cell__sub">{{ l.basis }}</td>
                <td>{{ l.qty }}</td>
                <td class="pv-num" :class="{ 'pv-warn': l.amount < 0 }">{{ l.amount < 0 ? signed(l.amount) : money(l.amount) }}</td>
                <td><UiTag :text="l.nature" :type="l.nature === '自营收入' ? 'success' : l.nature === '内部成本' ? 'danger' : l.nature === '应税福利' ? 'warning' : 'primary'" /></td>
              </tr>
              <tr v-if="!bill.lines.length"><td colspan="5" class="pv-empty-cell">无计价行</td></tr>
              <tr v-if="bill.lines.length" class="sum-row-tr">
                <td class="pv-strong">合计</td>
                <td>{{ isInner ? '内部成本（不进客户应收）' : '客户应收（含税）' }}</td>
                <td>—</td>
                <td class="pv-num pv-strong">{{ money(isInner ? internalCost : receivable) }}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">
          <template v-if="isInner"><b>内部核算单：</b>有完整计价行与成本，<b>不出客户账单、不进客户应收、不推送账单管理</b>；客户账号不可见。</template>
          <template v-else><b>客户账单：</b>代收代付不计收入，服务费是唯一自营收入；成本率只用于内部毛利计算，绝不出现在对客文件里。</template>
        </div>
        <div v-if="bill.supDiffReason && bill.supDiffReason !== '—'" class="pv-note" style="margin-top: 10px">成本差异说明：{{ bill.supDiffReason }}（只调成本，不改客户应收）。</div>
      </template>

      <template v-else-if="tab === 'people'">
        <div class="sum-row">
          <span><span class="sum-row__k">计价行金额</span><span class="sum-row__v">{{ money(lineTotal) }}</span></span>
          <span><span class="sum-row__k">明细合计</span><span class="sum-row__v">{{ money(personFeeTotal) }}</span></span>
          <span><span class="sum-row__k">人数</span><span class="sum-row__v">{{ personRows.length }} 人</span></span>
          <span><span class="sum-row__k">勾稽</span><span class="sum-row__v" :class="reconOk ? 'sum-ok' : 'sum-bad'">{{ reconOk ? '✓ 一致' : '✗ 不一致，不可对账' }}</span></span>
        </div>

        <p class="pv-section__title" style="margin-top: 4px">一、按计价行勾稽</p>
        <p class="pv-section__hint">人员明细金额合计必须等于计价行金额；对不上需先排查计价与人员分摊。</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>计价行</th><th class="pv-num">明细人数</th><th class="pv-num">计价行金额</th><th class="pv-num">明细合计</th><th>勾稽</th></tr></thead>
            <tbody>
              <tr v-for="g in byLine" :key="g.li">
                <td class="pv-strong">{{ g.item }}<template v-if="g.inner">（内部成本）</template></td>
                <td class="pv-num">{{ g.count }} 人</td>
                <td class="pv-num">{{ money(g.amount) }}</td>
                <td class="pv-num">{{ money(g.sum) }}</td>
                <td><span :class="g.sum === g.amount ? 'sum-ok' : 'sum-bad'">{{ g.sum === g.amount ? '✓ 一致' : `✗ 差 ${money(g.sum - g.amount)}` }}</span></td>
              </tr>
              <tr v-if="!byLine.length"><td colspan="5" class="pv-empty-cell">本单没有可展开到人的计价行（服务费 / 应税福利不按人明细）</td></tr>
            </tbody>
          </table>
        </div>

        <p class="pv-section__title" style="margin-top: 14px">二、需关注（{{ warnings.length }} 条）</p>
        <p class="pv-section__hint">需要人工判断的小集合放在这里；全量人员名单走导出。</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>类型</th><th>对象</th><th>说明</th></tr></thead>
            <tbody>
              <tr v-for="(w, i) in warnings" :key="i">
                <td><UiTag :text="w.a" type="warning" /></td><td>{{ w.b }}</td><td>{{ w.c }}</td>
              </tr>
              <tr v-if="!warnings.length"><td colspan="3" class="pv-empty-cell">本期无需关注项</td></tr>
            </tbody>
          </table>
        </div>

        <p class="pv-section__title" style="margin-top: 14px">三、单人定位与导出</p>
        <p class="pv-section__hint">按姓名定位人员明细；页面只展示前 80 行，全量名单走导出。</p>
        <div class="pv-toolbar" style="margin-bottom: 8px">
          <div class="pv-filters">
            <input v-model="personQ" class="ui-input" style="width: 240px" placeholder="输入姓名，直接定位到该人员" />
            <button v-if="personQ" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="personQ = ''">清空</button>
          </div>
          <div class="pv-ops">
            <template v-if="isInner">
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="exp('internal')">导出 Excel（内部版 5 sheet）</button>
            </template>
            <template v-else>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="exp('client')">导出对客版（2 sheet）</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="exp('internal')">导出内部版（5 sheet）</button>
            </template>
          </div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>计价项目</th><th>人员</th><th class="pv-num">人均</th><th class="pv-num">本行金额</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in showPersonRows" :key="i">
                <td>{{ r.item }}</td><td class="pv-strong">{{ r.person }}</td>
                <td class="pv-num">{{ money(r.unit) }}</td><td class="pv-num">{{ money(r.fee) }}</td>
              </tr>
              <tr v-if="!showPersonRows.length"><td colspan="4" class="pv-empty-cell">{{ personQ ? '未找到匹配人员' : '该单无逐人分摊明细（服务费与应税福利不分摊到人）' }}</td></tr>
            </tbody>
          </table>
        </div>
        <p class="pv-section__hint" style="margin-top: 8px">
          <template v-if="personRows.length > 80 && !personQ">仅展示前 80 行，共 {{ personRows.length }} 行，请导出查看全量。</template>
          <template v-else-if="personQ">匹配 {{ filteredPersonRows.length }} 行，展示前 80 行。</template>
        </p>
        <div class="pv-note" style="margin-top: 8px">
          <template v-if="isInner">内部版 5 个 sheet：计价行 / 人员明细 / 事件台账 / 内部成本 / 应税福利与个税；页眉带「内部资料 · 勿外传」。</template>
          <template v-else>客户版 2 个 sheet：计价行 / 人员明细；证件号脱敏、不含成本率。内部版再加事件台账 / 内部成本 / 应税福利与个税。</template>
          <b>万行以上导出走异步任务</b>：提交后在下载中心取，不阻塞页面。
        </div>
      </template>

      <template v-else>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事件号</th><th>业务线</th><th>事件类型</th><th>业务日期</th><th>依据编号</th><th class="pv-num">数量</th><th class="pv-num">金额</th><th>性质</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="e in eventRows" :key="e.id">
                <td class="pv-strong">{{ e.id }}</td><td>{{ e.line }}</td><td>{{ e.type }}</td><td>{{ e.date }}</td>
                <td>{{ e.ref }}</td><td class="pv-num">{{ qtyStr(e.qty) }}</td><td class="pv-num">{{ signed(e.amount) }}</td>
                <td>{{ e.nature }}</td><td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
              </tr>
              <tr v-if="!eventRows.length"><td colspan="9" class="pv-empty-cell">暂无关联计费事件</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">事件脉络从业务交付反查到凭证；红字单对应事件状态为「已红冲」，内部核算单对应「已核算」。</div>
      </template>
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
import { useWelfareStore } from '@/stores/welfare'
import {
  billReceivable, billCost, billTax, billInternalCost, billPersonRows, billWarnings, billSum, eventsOfBill
} from '../welfare'
import { tagType, money, signed, qtyStr } from '../status'
import { toastOk } from '@/utils/toast'

const props = defineProps({ modelValue: Boolean, bill: { type: Object, default: null } })
defineEmits(['update:modelValue'])

const store = useWelfareStore()
const tab = ref('lines')
const personQ = ref('')

watch(() => props.modelValue, (v) => { if (v) { tab.value = 'lines'; personQ.value = '' } })
watch(() => props.bill?.id, () => { tab.value = 'lines'; personQ.value = '' })

const isInner = computed(() => props.bill?.kind === '内部核算单')
const clientName = computed(() => {
  const p = store.projectById(props.bill?.project)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
})
const receivable = computed(() => billReceivable(props.bill))
const cost = computed(() => billCost(props.bill))
const internalCost = computed(() => billInternalCost(props.bill))
const tax = computed(() => billTax(props.bill))
const sumOf = (nature) => (props.bill?.lines || []).filter((l) => l.nature === nature).reduce((s, l) => s + l.amount, 0)
const personRows = computed(() => (props.bill ? billPersonRows(store, props.bill) : []))
const lineTotal = computed(() => billSum(props.bill, '代收代付') + billSum(props.bill, '内部成本'))
const personFeeTotal = computed(() => personRows.value.reduce((s, r) => s + r.fee, 0))
const reconOk = computed(() => Math.abs(personFeeTotal.value - lineTotal.value) < 0.01)
const byLine = computed(() => {
  const rows = []
  ;(props.bill?.lines || []).forEach((l, li) => {
    if (l.nature !== '代收代付' && l.nature !== '内部成本') return
    const ps = personRows.value.filter((r) => r.li === li)
    if (!ps.length) return
    rows.push({
      li,
      item: l.item,
      inner: l.nature === '内部成本',
      count: ps.length,
      amount: l.amount,
      sum: ps.reduce((a, r) => a + r.fee, 0)
    })
  })
  return rows
})
const filteredPersonRows = computed(() => {
  const q = personQ.value.trim()
  return q ? personRows.value.filter((r) => r.person.includes(q)) : personRows.value
})
const showPersonRows = computed(() => filteredPersonRows.value.slice(0, 80))
const eventRows = computed(() => (props.bill ? eventsOfBill(store, props.bill.id) : []))
const warnings = computed(() => (props.bill ? billWarnings(store, props.bill) : []))

function exp(mode) {
  if (mode === 'client') {
    toastOk('已生成对客版（2 sheet）导出任务，请在下载中心取件')
  } else {
    toastOk('已生成内部版（5 sheet）导出任务，请在下载中心取件')
  }
}
</script>

<style scoped>
.sum-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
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
.sum-row-tr td {
  background: #fafafa;
}
.sum-ok {
  color: #389e0d;
  font-weight: 600;
}
.sum-bad {
  color: #cf1322;
  font-weight: 600;
}
.pv-warn {
  color: #cf1322;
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
