<template>
  <div>
    <PageHead title="社保台账">
      <button type="button" class="ui-btn ui-btn--default" @click="openBill('对账单')">对账单 / 结算单</button>
      <button type="button" class="ui-btn ui-btn--default" @click="exportRows">导出当前列表</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openGenerate">+ 生成台账 <span v-if="pendingPeriods.length">待生成 {{ pendingPeriods.length }}</span></button>
    </PageHead>

    <div class="ledger-dim">
      <div class="ledger-dim__tabs">
        <span class="ledger-dim__label">台账维度</span>
        <button v-for="d in dimensions" :key="d.key" type="button" class="ledger-dim__tab" :class="{ 'is-on': dim === d.key }" @click="switchDim(d.key)">{{ d.label }}</button>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body">
        <div class="ledger-stats">
          <span>台账行数 <b>{{ sal.ledger.length }}</b> 草稿 {{ draftCount }} · 已确认 {{ confirmedCount }}</span>
          <span>社保公积金应缴 <b>￥{{ money(totals.amount) }}</b> 社保 ￥{{ money(totals.social) }} · 公积金 ￥{{ money(totals.hf) }}</span>
          <span>差额调整 <b>+￥{{ money(totals.delta) }}</b> 补差 +￥{{ money(totals.delta) }} · 手工 ￥0.00</span>
          <span>滞纳金 <b>￥{{ money(totals.late) }}</b></span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="ledger-title"><span style="font-weight: 600">台账本 · {{ currentDimLabel }}（{{ filteredRows.length }} 行）</span></div>
        <div class="pv-filters" style="padding-bottom: 8px">
          <div class="pv-filter" style="width: 100px"><span class="pv-filter__label">类型</span><div class="pv-filter__ctrl"><select v-model="draft.type" class="ui-select"><option value="">全部类型</option><option value="social">社保</option><option value="hf">公积金</option></select></div></div>
          <div class="pv-filter" style="width: 110px"><span class="pv-filter__label">险种</span><div class="pv-filter__ctrl"><select v-model="draft.insurance" class="ui-select"><option value="">全部险种</option><option v-for="i in insurances" :key="i" :value="i">{{ i }}</option></select></div></div>
          <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">账期从</span><input v-model="draft.from" type="month" class="ui-input" /></div>
          <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">至</span><input v-model="draft.to" type="month" class="ui-input" /></div>
          <div class="pv-filter" style="width: 110px"><span class="pv-filter__label">状态</span><div class="pv-filter__ctrl"><select v-model="draft.status" class="ui-select"><option value="">全部状态</option><option>草稿</option><option>已确认</option><option>已缴费</option></select></div></div>
          <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          <button type="button" class="ui-btn ui-btn--link" @click="reset">重置</button>
          <div style="margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap">
            <label class="ui-check" style="margin-right: 4px"><input type="checkbox" :checked="allPageDraftsSelected" :disabled="!pageDraftIds.length" @change="togglePageDrafts" />勾选本页草稿（{{ pageDraftIds.length }}）</label>
            <button type="button" class="ui-btn ui-btn--default" :disabled="!payIds.length" @click="openPay">缴费登记<span v-if="payIds.length">（{{ payIds.length }}）</span></button>
            <button type="button" class="ui-btn ui-btn--default" :disabled="!draftSelectedIds.length" @click="batchConfirm">批量确认</button>
            <button type="button" class="ui-btn ui-btn--default" :disabled="!draftSelectedIds.length" @click="batchDelete">批量删除</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead><tr><th style="width: 44px">选择</th><th>{{ dimColumnLabel }}</th><th>账期</th><th>应缴</th><th>差额调整</th><th>滞纳金</th><th>应收合计</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.key">
              <td><input v-model="selectedKeys" type="checkbox" :value="r.key" :disabled="r.status === '已缴费'" /></td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ r.label }}</div><div class="pv-cell__sub">{{ r.sub }}</div></div></td>
              <td>
                <div class="pv-cell"><div class="pv-cell__main pv-num">{{ r.period }}</div>
                  <div class="pv-cell__sub">↑ {{ money(r.personAmt) }} / 企 {{ money(r.companyAmt) }}</div>
                </div>
              </td>
              <td class="pv-num">{{ money(r.amount - r.delta) }}</td>
              <td class="pv-num" :class="{ 'is-delta': r.delta }">{{ r.delta ? `+￥${money(r.delta)}` : '￥0.00' }}</td>
              <td class="pv-num">{{ r.lateFee ? `￥${money(r.lateFee)}` : '—' }}</td>
              <td class="pv-num pv-strong">{{ money(r.amount) }}</td>
              <td>
                <div class="pv-cell"><div class="pv-cell__main"><span class="ui-tag" :class="r.status === '草稿' ? 'ui-tag--warning' : 'ui-tag--success'">{{ r.status }}</span></div><div class="pv-cell__sub">{{ r.status === '草稿' ? '未确认' : (r.confirmDate || '—') }}</div></div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(r)">详情</button>
                  <template v-if="r.status === '草稿'">
                    <button type="button" class="ui-btn ui-btn--link" @click="confirmRow(r)">确认</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="deleteRow(r)">删除</button>
                  </template>
                  <button v-if="r.status === '已确认'" type="button" class="ui-btn ui-btn--link" @click="quickPay(r)">缴费</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的台账记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filteredRows.length" />
    </div>

    <!-- 生成台账 -->
    <UiModal v-model="generateOpen" title="生成台账">
      <div class="pv-form-grid">
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label ui-field__label--required">账期</label>
          <select v-model="genForm.period" class="ui-select">
            <option v-for="p in pendingPeriods" :key="p" :value="p">{{ p }}</option>
            <option v-if="!pendingPeriods.length" value="">所有账期均已生成</option>
          </select>
        </div>
      </div>
      <div class="ledger-block-title" style="margin-top: 14px">生成维度</div>
      <div class="ledger-check-grid">
        <label v-for="d in dimensions" :key="d.key" class="ledger-check-item">
          <input v-model="genForm.dims" type="checkbox" :value="d.key" />
          <span>{{ d.label }}</span>
        </label>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 6px">台账按险种明细落库，其余维度按占比分摊实时汇总；生成后为草稿状态，确认后才计入应收。</div>
      <div class="ledger-summary" v-if="genPreview">
        <span>账期 <b>{{ genForm.period }}</b></span>
        <span>预计明细 <b>{{ genPreview.rows }} 行</b></span>
        <span>预估应缴 <b>￥{{ money(genPreview.amount) }}</b></span>
        <span>岗位人数 <b>{{ genPreview.count }} 人</b></span>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">生成台账前请确认当期增减员已确认、基数调整已生效；已生成账期不会重复生成。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="generateOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!pendingPeriods.length || !genForm.dims.length" @click="submitGenerate">生成 {{ genForm.period }} 台账</button>
      </template>
    </UiModal>

    <!-- 详情 -->
    <UiModal v-model="detailOpen" :title="`台账详情 · ${current?.label || ''}`" size="lg">
      <template v-if="current">
        <div class="ledger-block-title">① 社保公积金应缴</div>
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">维度 / 对象</div><div class="ui-desc__value">{{ current.label }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value pv-num">{{ current.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ current.status }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">缴费基数</div><div class="ui-desc__value pv-num">{{ money(current.base) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">参保人数</div><div class="ui-desc__value">{{ current.count }} 人</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">个人应缴</div><div class="ui-desc__value pv-num">{{ money(current.personAmt) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">单位应缴</div><div class="ui-desc__value pv-num">{{ money(current.companyAmt) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">应缴小计</div><div class="ui-desc__value pv-num pv-strong">{{ money(current.amount - current.delta) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">确认日期</div><div class="ui-desc__value">{{ current.confirmDate || '—' }}</div></div>
        </div>
        <div class="ledger-block-title" style="margin-top: 14px">② 差额调整</div>
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">差额金额</div><div class="ui-desc__value pv-num">{{ current.delta ? `+￥${money(current.delta)}` : '￥0.00' }}</div></div>
          <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ current.delta ? '往期基数调整或补差产生的差额，随本期一并缴纳' : '无差额调整' }}</div></div>
        </div>
        <div class="ledger-block-title" style="margin-top: 14px">③ 滞纳金</div>
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">滞纳金</div><div class="ui-desc__value pv-num">{{ current.lateFee ? `￥${money(current.lateFee)}` : '￥0.00' }}</div></div>
          <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ current.lateFee ? '逾期缴纳产生的滞纳金，按日万分之五计收' : '按期缴纳，无滞纳金' }}</div></div>
        </div>
        <div class="ledger-block-title" style="margin-top: 14px">④ 服务费与对客应收</div>
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">代缴服务费</div><div class="ui-desc__value pv-num">{{ currentServiceFee ? `￥${money(currentServiceFee)}` : '￥0.00' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">对客应收合计</div><div class="ui-desc__value pv-num pv-strong">￥{{ money(current.amount + currentServiceFee) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">缴费信息</div><div class="ui-desc__value">{{ current.payMethod ? `${current.payMethod} · ${current.payVoucher || '—'}` : '尚未登记缴费' }}</div></div>
          <div class="ui-desc__item" style="grid-column: span 3"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ currentServiceFee ? '代缴方案按人月收取服务费，与社保应缴一并向客户结算' : '自缴方案不产生代缴服务费' }}</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <button v-if="current && current.status === '已确认'" type="button" class="ui-btn ui-btn--primary" @click="quickPay(current)">缴费登记</button>
      </template>
    </UiModal>

    <!-- 缴费登记 -->
    <UiModal v-model="payOpen" title="缴费登记" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label">缴费主体</label>
          <select v-model="payForm.payerMode" class="ui-select"><option>自缴</option><option>代缴</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label" :class="{ 'ui-field__label--required': payForm.payerMode === '代缴' }">代缴机构</label>
          <input v-model="payForm.agency" class="ui-input" :disabled="payForm.payerMode !== '代缴'" placeholder="如 沪联人力资源服务有限公司" />
        </div>
        <div class="ui-field"><label class="ui-field__label">缴费方式</label><select v-model="payForm.method" class="ui-select"><option>银行托收</option><option>网银转账</option><option>柜台缴费</option><option>第三方代扣</option></select></div>
        <div class="ui-field"><label class="ui-field__label">缴费日期</label><input v-model="payForm.date" type="date" class="ui-input" /></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">缴费凭证号</label><input v-model="payForm.voucher" class="ui-input" placeholder="如 PJ-202612-001" /></div>
      </div>
      <div class="ledger-summary" style="margin-top: 10px">
        <span>本次登记 <b>{{ payTargetIds.length }} 行</b></span>
        <span>合计 <b>￥{{ money(payTotal) }}</b></span>
        <span>缴费主体 <b>{{ payForm.payerMode }}</b></span>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">登记后所选台账状态变为「已缴费」；代缴部分由代缴机构统一缴纳后取得凭证。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="payOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPay">确认登记</button>
      </template>
    </UiModal>

    <!-- 对账单 / 缴费明细 / 代缴机构结算单 -->
    <UiModal v-model="billOpen" :title="`${billType} · ${billTitle}`" size="xl">
      <div class="bill-tabs">
        <button v-for="t in billTypes" :key="t" type="button" class="bill-tab" :class="{ 'is-on': billType === t }" @click="switchBillType(t)">{{ t }}</button>
      </div>
      <div class="pv-filters bill-filters">
        <div class="pv-filter" style="width: 135px"><span class="pv-filter__label">生成维度</span><div class="pv-filter__ctrl"><select v-model="bill.dim" class="ui-select"><option v-for="d in dimensions" :key="d.key" :value="d.key">{{ d.label }}</option></select></div></div>
        <div class="pv-filter" style="width: 120px"><span class="pv-filter__label">缴费主体</span><div class="pv-filter__ctrl"><select v-model="bill.payer" class="ui-select"><option>全部</option><option>自缴</option><option>代缴</option></select></div></div>
        <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">账期从</span><input v-model="bill.from" type="month" class="ui-input" /></div>
        <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">至</span><input v-model="bill.to" type="month" class="ui-input" /></div>
        <div class="pv-filter" style="width: 125px"><span class="pv-filter__label">明细层级</span><div class="pv-filter__ctrl"><select v-model="bill.level" class="ui-select"><option value="detail">按账期明细</option><option value="summary">汇总</option></select></div></div>
      </div>
      <div v-if="billType === '代缴机构结算单'" class="ui-alert ui-alert--info" style="margin-bottom: 10px">
        代缴机构：<b>沪联人力资源服务有限公司</b>（上海市·第三方代缴方案）。本结算单仅统计代缴部分，按人月计服务费，由我方与代缴机构结算。
      </div>
      <div v-else-if="billType === '缴费明细'" class="ui-alert ui-alert--info" style="margin-bottom: 10px">
        缴费明细按账期列示个人与单位应缴、差额调整及滞纳金，用于核对实际缴费与银行回单。
      </div>
      <div v-else class="ui-alert ui-alert--info" style="margin-bottom: 10px">
        对账单按所选维度汇总社保公积金应缴、差额调整、滞纳金与代缴服务费，作为向客户收款的对账依据。
      </div>
      <div class="pv-table-wrap" style="max-height: 300px; overflow-y: auto; border: 1px solid var(--divider-color); border-radius: 6px">
        <table class="ui-table" style="min-width: 760px">
          <thead><tr><th>{{ outputColumnLabel }}</th><th>账期</th><th>人数</th><th>应缴</th><th>差额调整</th><th>滞纳金</th><th>小计</th></tr></thead>
          <tbody>
            <tr v-for="r in billRows" :key="r.key">
              <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ r.label }}</div><div class="pv-cell__sub">{{ r.sub }}</div></div></td>
              <td class="pv-num">{{ r.period }}</td>
              <td class="pv-num">{{ r.count }}</td>
              <td class="pv-num">{{ money(r.amount - r.delta) }}</td>
              <td class="pv-num">{{ r.delta ? `+￥${money(r.delta)}` : '￥0.00' }}</td>
              <td class="pv-num">{{ r.lateFee ? `￥${money(r.lateFee)}` : '￥0.00' }}</td>
              <td class="pv-num pv-strong">{{ money(r.amount + r.lateFee) }}</td>
            </tr>
            <tr v-if="!billRows.length"><td colspan="7"><div class="pv-empty-cell">所选条件下没有可生成的数据</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="bill-summary">
        <div class="bill-summary__item"><span>应缴合计</span><b>￥{{ money(billTotals.social) }}</b></div>
        <div class="bill-summary__item"><span>差额调整</span><b>+￥{{ money(billTotals.delta) }}</b></div>
        <div class="bill-summary__item"><span>滞纳金</span><b>￥{{ money(billTotals.late) }}</b></div>
        <div class="bill-summary__item"><span>代缴服务费</span><b>￥{{ money(billTotals.serviceFee) }}</b></div>
        <div class="bill-summary__item bill-summary__item--total"><span>对客应收合计</span><b>￥{{ money(billTotals.total) }}</b></div>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">代缴服务费按 {{ billMonths }} 个月 × 代缴 {{ billHeadcount }} 人 × ￥60/人月 估算；自缴部分不产生服务费。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="billOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--default" @click="exportBill">导出{{ billType }}</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmBill">生成{{ billType }}</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSocialStore } from '@/stores/social'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'
import { INSURANCES } from '@/views/social/seed'

const people = usePeopleStore()
const sal = useSocialStore()
onMounted(() => sal.ensureSeeded(people.employees))

const insurances = INSURANCES
const dimensions = [
  { key: 'insurance', label: '按险种' },
  { key: 'service', label: '按服务方案' },
  { key: 'plan', label: '按社保方案' },
  { key: 'payer', label: '按缴费主体' }
]
const dim = ref('insurance')
const dimUnit = computed(() => ({ insurance: '一个险种', service: '一个服务方案', plan: '一个社保方案', payer: '一个缴费主体' })[dim.value])
const dimColumnLabel = computed(() => ({ insurance: '险种', service: '服务方案', plan: '社保方案', payer: '缴费主体' })[dim.value])
const currentDimLabel = computed(() => dimensions.find((d) => d.key === dim.value)?.label || '')

const draft = reactive({ type: '', insurance: '', from: '2025-11', to: '2026-10', status: '' })
const filters = reactive({ ...draft })
const page = ref(1)
const size = ref(10)
const selectedKeys = ref([])

const draftCount = computed(() => sal.ledger.filter((r) => r.status === '草稿').length)
const confirmedCount = computed(() => sal.ledger.filter((r) => r.status === '已确认').length)
const totals = computed(() => {
  const all = sal.ledger
  const hf = all.filter((r) => r.insurance.includes('公积金'))
  const social = all.filter((r) => !r.insurance.includes('公积金'))
  return {
    amount: all.reduce((n, r) => n + r.amount, 0),
    social: social.reduce((n, r) => n + r.amount, 0),
    hf: hf.reduce((n, r) => n + r.amount, 0),
    delta: all.reduce((n, r) => n + r.delta, 0),
    late: all.reduce((n, r) => n + r.lateFee, 0)
  }
})
const pendingPeriods = computed(() => ['2026-11', '2026-12'].filter((p) => !sal.ledger.some((r) => r.period === p)))

function passFilter(r) {
  if (filters.status && r.status !== filters.status) return false
  if (filters.insurance && r.insurance !== filters.insurance) return false
  if (filters.type === 'hf' && !r.insurance.includes('公积金')) return false
  if (filters.type === 'social' && r.insurance.includes('公积金')) return false
  if (filters.from && r.period < filters.from) return false
  if (filters.to && r.period > filters.to) return false
  return true
}

function linkedTotal() {
  return sal.archives.filter((a) => a.planId).length || 1
}
function payerWeights() {
  const agency = sal.planCounts[1] || 0
  const ratio = agency > 0 ? agency / linkedTotal() : 0.1
  return [
    { label: '自缴', ratio: 1 - ratio },
    { label: '代缴', ratio }
  ]
}
function dimWeights(key) {
  if (key === 'payer') return payerWeights()
  if (key === 'service') {
    return [
      { label: '星辰文化 · 内容审核外包', ratio: 0.4 },
      { label: '华宇电子 · 派遣标准方案', ratio: 0.35 },
      { label: '智谷软件 · 研发团队外包', ratio: 0.25 }
    ]
  }
  const staticWeights = [0.18, 0.09, 0.3, 0.2, 0.05, 0.18]
  return sal.plans.map((p, i) => ({ label: p.name, ratio: staticWeights[i] ?? 0 })).filter((w) => w.ratio > 0)
}

function buildDimRows(source, dimKey) {
  if (dimKey === 'insurance') {
    return source.map((r) => ({
      key: `l-${r.id}`, ids: [r.id], label: r.insurance,
      sub: `${r.insurance.includes('公积金') ? '公积金' : '社保'} · ${r.count} 人`,
      period: r.period, base: r.base, personAmt: r.personAmt, companyAmt: r.companyAmt,
      amount: r.amount, delta: r.delta, lateFee: r.lateFee, count: r.count,
      status: r.status, confirmDate: r.confirmDate, payMethod: r.payMethod, payVoucher: r.payVoucher
    })).sort((a, b) => (b.period === a.period ? 0 : b.period.localeCompare(a.period)))
  }
  const weights = dimWeights(dimKey)
  const byPeriod = {}
  source.forEach((r) => {
    if (!byPeriod[r.period]) byPeriod[r.period] = []
    byPeriod[r.period].push(r)
  })
  const rows = []
  Object.keys(byPeriod).sort().reverse().forEach((period) => {
    const group = byPeriod[period]
    const status = group.every((r) => r.status === '已缴费') ? '已缴费' : group.some((r) => r.status === '草稿') ? '草稿' : '已确认'
    weights.forEach((w, i) => {
      const sub = group.map((r) => ({ ...r, amount: r.amount * w.ratio, personAmt: r.personAmt * w.ratio, companyAmt: r.companyAmt * w.ratio, base: r.base * w.ratio, delta: r.delta * w.ratio, lateFee: r.lateFee * w.ratio }))
      rows.push({
        key: `${dimKey}-${period}-${i}`,
        ids: group.map((r) => r.id),
        label: w.label,
        sub: `${dimUnit.value} · ${sub[0].count} 人`,
        period,
        base: sub.reduce((n, r) => n + r.base, 0),
        personAmt: sub.reduce((n, r) => n + r.personAmt, 0),
        companyAmt: sub.reduce((n, r) => n + r.companyAmt, 0),
        amount: sub.reduce((n, r) => n + r.amount, 0),
        delta: sub.reduce((n, r) => n + r.delta, 0),
        lateFee: sub.reduce((n, r) => n + r.lateFee, 0),
        count: sub[0].count,
        status,
        confirmDate: group[0].confirmDate
      })
    })
  })
  return rows
}

const filteredRows = computed(() => buildDimRows(sal.ledger.filter(passFilter), dim.value))

const pageRows = computed(() => filteredRows.value.slice((page.value - 1) * size.value, page.value * size.value))
const pageDraftIds = computed(() => pageRows.value.filter((r) => r.status === '草稿').map((r) => r.key))
const allPageDraftsSelected = computed(() => pageDraftIds.value.length > 0 && pageDraftIds.value.every((k) => selectedKeys.value.includes(k)))
const selectedRows = computed(() => filteredRows.value.filter((r) => selectedKeys.value.includes(r.key)))
const draftSelectedIds = computed(() => {
  const set = new Set()
  selectedRows.value.filter((r) => r.status === '草稿').forEach((r) => r.ids.forEach((id) => set.add(id)))
  return [...set]
})
const payIds = computed(() => {
  const set = new Set()
  selectedRows.value.filter((r) => r.status !== '已缴费').forEach((r) => r.ids.forEach((id) => set.add(id)))
  return [...set]
})

watch([() => filters.status, () => filters.type, () => filters.insurance, () => filters.from, () => filters.to, dim], () => {
  page.value = 1
  selectedKeys.value = []
})

function apply() { Object.assign(filters, draft); page.value = 1; selectedKeys.value = [] }
function reset() { Object.assign(draft, { type: '', insurance: '', from: '2025-11', to: '2026-10', status: '' }); apply() }
function switchDim(key) { dim.value = key; page.value = 1; selectedKeys.value = [] }
function togglePageDrafts(e) {
  const checked = e.target.checked
  pageDraftIds.value.forEach((k) => {
    const idx = selectedKeys.value.indexOf(k)
    if (checked && idx < 0) selectedKeys.value.push(k)
    if (!checked && idx >= 0) selectedKeys.value.splice(idx, 1)
  })
}
function money(n) { return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }

// 详情
const detailOpen = ref(false)
const current = ref(null)
function openDetail(r) { current.value = r; detailOpen.value = true }
const currentServiceFee = computed(() => {
  const c = current.value
  if (!c) return 0
  if (!String(c.label).includes('代缴') && c.label !== '代缴') return 0
  return Math.round((c.count || 0) * 60 * 100) / 100
})

function confirmRow(r) {
  sal.ledgerConfirm(r.ids)
  toastOk(`已确认 ${r.label} ${r.period} 台账`)
}
function deleteRow(r) {
  sal.ledgerDelete(r.ids)
  toastOk('草稿台账已删除')
}
function batchConfirm() {
  if (!draftSelectedIds.value.length) { toastWarn('请先选择草稿台账'); return }
  sal.ledgerConfirm(draftSelectedIds.value)
  toastOk(`已确认 ${draftSelectedIds.value.length} 行台账`)
  selectedKeys.value = []
}
function batchDelete() {
  if (!draftSelectedIds.value.length) { toastWarn('请先选择草稿台账'); return }
  const n = draftSelectedIds.value.length
  sal.ledgerDelete(draftSelectedIds.value)
  toastOk(`已删除 ${n} 行草稿台账`)
  selectedKeys.value = []
}

// 生成台账
const generateOpen = ref(false)
const genForm = reactive({ period: '2026-11', dims: ['insurance', 'service', 'plan', 'payer'] })
const genPreview = computed(() => {
  if (!genForm.period) return null
  const latest = sal.ledger.filter((r) => r.period === sal.ledger[0]?.period)
  return {
    rows: INSURANCES.length,
    count: latest[0]?.count || 12,
    amount: latest.reduce((n, r) => n + r.amount, 0)
  }
})
function openGenerate() {
  genForm.period = pendingPeriods.value[0] || ''
  genForm.dims = ['insurance', 'service', 'plan', 'payer']
  generateOpen.value = true
}
function submitGenerate() {
  if (!genForm.period) { toastWarn('当前没有待生成的账期'); return }
  if (!genForm.dims.length) { toastWarn('请至少选择一个生成维度'); return }
  const n = sal.ledgerGenerate(genForm.period)
  if (!n) { toastWarn(`${genForm.period} 台账已存在，不会重复生成`); return }
  toastOk(`已生成 ${genForm.period} 台账 ${n} 行草稿（${genForm.dims.length} 个维度）`)
  generateOpen.value = false
  if (genForm.period === '2026-11') {
    Object.assign(draft, { from: '2025-11', to: '2026-11' })
  }
}

// 缴费登记
const payOpen = ref(false)
const payForm = reactive({ payerMode: '自缴', agency: '沪联人力资源服务有限公司', method: '银行托收', date: '2026-12-14', voucher: 'PJ-202612-001' })
const payTargetIds = computed(() => {
  if (payIds.value.length) return payIds.value
  return current.value?.ids || []
})
const payTotal = computed(() => {
  const rows = selectedRows.value.length ? selectedRows.value.filter((r) => r.status !== '已缴费') : (current.value ? [current.value] : [])
  return rows.reduce((n, r) => n + r.amount + (r === current.value ? currentServiceFee.value : 0), 0)
})
function openPay() {
  if (!payIds.value.length) { toastWarn('请先选择待缴费台账'); return }
  payForm.payerMode = '自缴'
  payForm.agency = '沪联人力资源服务有限公司'
  payForm.method = '银行托收'
  payForm.date = '2026-12-14'
  payForm.voucher = 'PJ-202612-001'
  payOpen.value = true
}
function quickPay(r) {
  current.value = r
  selectedKeys.value = [r.key]
  payForm.payerMode = String(r.label).includes('代缴') || r.label === '代缴' ? '代缴' : '自缴'
  payForm.agency = '沪联人力资源服务有限公司'
  payForm.method = r.label === '代缴' ? '第三方代扣' : '银行托收'
  payForm.date = '2026-12-14'
  payForm.voucher = 'PJ-202612-001'
  payOpen.value = true
}
function submitPay() {
  const ids = payTargetIds.value
  if (!ids.length) { toastWarn('请先选择待缴费台账'); return }
  if (payForm.payerMode === '代缴' && !payForm.agency.trim()) { toastWarn('请填写代缴机构'); return }
  sal.ledgerPay(ids, { method: payForm.payerMode === '代缴' ? '第三方代扣' : payForm.method, date: payForm.date, voucher: payForm.voucher })
  const rows = sal.ledger.filter((r) => ids.includes(r.id))
  rows.forEach((r) => {
    r.payerMode = payForm.payerMode
    if (payForm.payerMode === '代缴') r.agency = payForm.agency
  })
  toastOk(`已登记 ${ids.length} 行缴费（${payForm.payerMode}），凭证号 ${payForm.voucher}`)
  payOpen.value = false
  selectedKeys.value = []
  if (detailOpen.value) { detailOpen.value = false }
}

const billOpen = ref(false)
const billTypes = ['对账单', '缴费明细', '代缴机构结算单']
const billType = ref('对账单')
const bill = reactive({ dim: 'insurance', payer: '全部', from: '2026-10', to: '2026-10', level: 'detail' })
const billTitle = computed(() => {
  const from = bill.from === bill.to ? bill.from : `${bill.from} ~ ${bill.to}`
  return `${from}${bill.payer === '全部' ? '' : ` · ${bill.payer}`}`
})
function openBill(type) {
  billType.value = type
  Object.assign(bill, { dim: type === '代缴机构结算单' ? 'plan' : 'insurance', payer: type === '代缴机构结算单' ? '代缴' : '全部', from: '2026-10', to: '2026-10', level: 'detail' })
  billOpen.value = true
}
function switchBillType(t) {
  billType.value = t
  if (t === '代缴机构结算单') { bill.payer = '代缴'; bill.dim = 'plan' }
  else if (t === '缴费明细') { bill.payer = '全部'; bill.dim = 'insurance' }
  bill.level = 'detail'
}
const billSource = computed(() => sal.ledger.filter((r) => {
  if (bill.from && r.period < bill.from) return false
  if (bill.to && r.period > bill.to) return false
  return true
}))
const billMonths = computed(() => {
  if (!bill.from || !bill.to) return 0
  const [fy, fm] = bill.from.split('-').map(Number)
  const [ty, tm] = bill.to.split('-').map(Number)
  return Math.max(0, (ty - fy) * 12 + (tm - fm) + 1)
})
const billHeadcount = computed(() => bill.payer === '自缴' ? 0 : (sal.planCounts[1] || 0))
const billRawRows = computed(() => {
  let rows = buildDimRows(billSource.value, bill.dim)
  if (bill.dim === 'payer') {
    if (bill.payer !== '全部') rows = rows.filter((r) => r.label === bill.payer)
  } else if (bill.payer !== '全部') {
    const ratio = (payerWeights().find((w) => w.label === bill.payer) || { ratio: 0 }).ratio
    rows = rows.map((r) => ({
      ...r,
      base: r.base * ratio, personAmt: r.personAmt * ratio, companyAmt: r.companyAmt * ratio,
      amount: r.amount * ratio, delta: r.delta * ratio, lateFee: r.lateFee * ratio,
      count: Math.round(r.count * ratio)
    }))
  }
  if (bill.level === 'summary') {
    const map = {}
    rows.forEach((r) => {
      if (!map[r.label]) {
        map[r.label] = { ...r, key: `sum-${r.label}`, period: `${bill.from} ~ ${bill.to}` }
      } else {
        const t = map[r.label]
        t.base += r.base; t.personAmt += r.personAmt; t.companyAmt += r.companyAmt
        t.amount += r.amount; t.delta += r.delta; t.lateFee += r.lateFee; t.count += r.count
      }
    })
    rows = Object.values(map).sort((a, b) => b.amount - a.amount)
  }
  return rows
})
const billRows = computed(() => billRawRows.value)
const outputColumnLabel = computed(() => ({ insurance: '险种', service: '服务方案', plan: '社保方案', payer: '缴费主体' })[bill.dim])
const billTotals = computed(() => {
  const rows = billRows.value
  const social = rows.reduce((n, r) => n + (r.amount - r.delta), 0)
  const delta = rows.reduce((n, r) => n + r.delta, 0)
  const late = rows.reduce((n, r) => n + r.lateFee, 0)
  const serviceFee = bill.payer === '自缴' ? 0 : billHeadcount.value * 60 * billMonths.value
  return { social, delta, late, serviceFee, total: social + delta + late + serviceFee }
})
function exportBill() {
  if (!billRows.value.length) { toastWarn('当前没有可导出的数据'); return }
  const lines = [`${billType.value}（${billTitle.value}）`, `${outputColumnLabel.value},账期,人数,应缴,差额调整,滞纳金,小计`]
  billRows.value.forEach((r) => lines.push([r.label, r.period, r.count, (r.amount - r.delta).toFixed(2), r.delta.toFixed(2), r.lateFee.toFixed(2), (r.amount + r.lateFee).toFixed(2)].join(',')))
  lines.push(`应缴合计,${billTotals.value.social.toFixed(2)},差额调整,${billTotals.value.delta.toFixed(2)},滞纳金,${billTotals.value.late.toFixed(2)},代缴服务费,${billTotals.value.serviceFee.toFixed(2)},对客应收合计,${billTotals.value.total.toFixed(2)}`)
  csvDownload(`${billType.value}_${bill.from}_${bill.to}.csv`, lines)
  toastOk(`${billType.value}已导出`)
}
function confirmBill() {
  if (!billRows.value.length) { toastWarn('当前没有可生成的数据'); return }
  const name = `${billTitle.value} ${billType.value}`
  toastOk(`已生成「${name}」，对客应收 ￥${money(billTotals.value.total)}`)
  billOpen.value = false
}

function exportRows() {
  const lines = [`${dimColumnLabel.value},账期,缴费基数,个人应缴,单位应缴,差额调整,滞纳金,应收合计,状态`]
  filteredRows.value.forEach((r) => lines.push([r.label, r.period, r.base.toFixed(2), r.personAmt.toFixed(2), r.companyAmt.toFixed(2), r.delta.toFixed(2), r.lateFee.toFixed(2), r.amount.toFixed(2), r.status].join(',')))
  csvDownload(`社保台账_${currentDimLabel.value}.csv`, lines)
  toastOk(`已导出 ${filteredRows.value.length} 行台账`)
}
</script>

<style scoped>
.ledger-dim { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 4px 0 12px; }
.ledger-dim__tabs { display: flex; align-items: center; gap: 4px; }
.ledger-dim__label { font-size: 13px; color: #8c8c8c; margin-right: 6px; }
.ledger-dim__tab { border: 0; background: transparent; padding: 5px 12px; border-radius: 5px; font-size: 13px; color: #595959; cursor: pointer; }
.ledger-dim__tab.is-on { background: #eef4ff; color: #003eb3; font-weight: 600; }
.ledger-stats { display: flex; gap: 26px; flex-wrap: wrap; font-size: 13px; color: #595959; }
.ledger-stats b { color: #1f1f1f; margin: 0 2px; }
.ledger-title { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 0 10px; }
.ledger-title .ui-text--tertiary { font-size: 12px; }
.is-delta { color: #d46b08; }
.pv-filter__ctrl { width: 100% !important; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
.ledger-block-title { font-weight: 600; font-size: 13px; padding: 4px 0 10px; border-bottom: 1px solid #f0f0f0; margin-bottom: 10px; }
.ledger-check-grid { display: flex; gap: 10px 22px; flex-wrap: wrap; padding: 10px 12px; background: #fafafa; border-radius: 6px; }
.ledger-check-item { display: flex; align-items: center; gap: 5px; font-size: 13px; cursor: pointer; }
.ledger-summary { display: flex; gap: 20px; flex-wrap: wrap; padding: 10px 12px; background: #fafafa; border-radius: 6px; font-size: 12px; color: #595959; }
.ledger-summary b { color: #1f1f1f; }
.bill-tabs { display: flex; gap: 4px; margin-bottom: 12px; border-bottom: 1px solid #f0f0f0; }
.bill-tab { border: 0; background: transparent; padding: 7px 14px; font-size: 13px; color: #595959; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
.bill-tab.is-on { color: #003eb3; font-weight: 600; border-bottom-color: #003eb3; }
.bill-filters { padding-bottom: 10px; }
.bill-summary { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.bill-summary__item { flex: 1; min-width: 130px; padding: 9px 12px; background: #fafafa; border-radius: 6px; display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: #8c8c8c; }
.bill-summary__item b { font-size: 15px; color: #1f1f1f; font-family: var(--font-number); }
.bill-summary__item--total { background: #eef4ff; color: #003eb3; }
.bill-summary__item--total b { color: #003eb3; }
</style>
