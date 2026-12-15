<template>
  <div>
    <PageHead title="到款明细">
      <button type="button" class="ui-btn ui-btn--default" @click="exportList">导出流水</button>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">到款总额</div>
        <div class="ui-stat__value">{{ moneyC(stats.total) }}</div>
        <div class="stat-hint">共 {{ stats.count }} 笔</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">已认领</div>
        <div class="ui-stat__value stat-success">{{ moneyC(stats.claimed) }}</div>
        <div class="stat-hint">已匹配到发票</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">未认领</div>
        <div class="ui-stat__value stat-warning">{{ moneyC(stats.unclaimed) }}</div>
        <div class="stat-hint">含部分认领的剩余金额</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">退款 / 冻结</div>
        <div class="ui-stat__value stat-danger">{{ stats.flagged }}<span class="stat-unit">笔</span></div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">到款单号 / 客户 / 摘要</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入关键词" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <select v-model="draft.customerId" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="c in finance.customers" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">来源</span>
              <select v-model="draft.source" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option value="银行流水导入">银行流水导入</option>
                <option value="手工录入">手工录入</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">认领状态</span>
              <select v-model="draft.status" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option value="待认领">待认领</option>
                <option value="部分认领">部分认领</option>
                <option value="已认领">已认领</option>
                <option value="已退款">已退款</option>
                <option value="禁止认领">禁止认领</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">日期范围</span>
              <div class="pv-filter__ctrl date-range">
                <input v-model="draft.from" type="date" class="ui-input" @change="apply" />
                <span>至</span>
                <input v-model="draft.to" type="date" class="ui-input" @change="apply" />
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="table-meta">
        <div class="table-meta__title">到款认领情况</div>
        <div class="table-meta__extra">
          共 {{ filteredStats.count }} 笔 · 到款 {{ moneyC(filteredStats.total) }} · 已认领 {{ moneyC(filteredStats.claimed) }} · 未认领 {{ moneyC(filteredStats.unclaimed) }}
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>到款单号</th><th>付款方</th><th class="pv-num">到款金额</th><th class="pv-num">已认领</th>
              <th class="pv-num">未认领</th><th>认领状态</th><th style="width: 210px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.no">
              <td>
                <div class="pv-strong pv-num">{{ p.no }}</div>
                <div class="pv-cell__sub">到款 {{ p.date }}</div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ finance.customerById(p.customerId)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ finance.customerById(p.customerId)?.contractNo }}</div>
                </div>
              </td>
              <td class="pv-num pv-strong">{{ money(p.amount) }}</td>
              <td class="pv-num">
                {{ money(finance.claimedOfPay(p)) }}
                <div class="ui-progress" :class="progressClass(p)" style="margin-top: 6px">
                  <div class="ui-progress__bar" :style="{ width: pctOf(p) + '%' }"></div>
                </div>
              </td>
              <td class="pv-num" :class="{ 'text-warning': !p.flag && remainOf(p) > 0.005 }">
                {{ remainOf(p) > 0.005 ? money(remainOf(p)) : '0' }}
              </td>
              <td>
                <UiTag :text="finance.payStatus(p)" :type="payStatusType(p)" />
                <div class="pv-cell__sub">{{ p.source }}</div>
                <div v-if="p.flagNote" class="pv-cell__sub text-danger">{{ p.flagNote }}</div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">认领明细</button>
                  <template v-if="canFlag(p)">
                    <button type="button" class="ui-btn ui-btn--link" @click="openFlag(p, '退款')">退款</button>
                    <button type="button" class="ui-btn ui-btn--link link-danger" @click="openFlag(p, '禁止认领')">禁止认领</button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="7">
                <div class="pv-empty-cell">
                  <div class="pv-cell__main">没有符合条件的到款单</div>
                  <div class="pv-cell__sub">调整筛选条件后重新查询</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailVisible" title="到款单详情" size="lg">
      <template v-if="active">
        <div class="modal-sub">
          {{ active.no }} · {{ finance.customerById(active.customerId)?.name }}
          <UiTag :text="finance.payStatus(active)" :type="payStatusType(active)" />
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">到款单号</div><div class="ui-desc__value pv-num">{{ active.no }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">到款日期</div><div class="ui-desc__value pv-num">{{ active.date }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">认领状态</div><div class="ui-desc__value"><UiTag :text="finance.payStatus(active)" :type="payStatusType(active)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">付款方</div><div class="ui-desc__value">{{ finance.customerById(active.customerId)?.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ finance.customerById(active.customerId)?.contractNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">收款账户</div><div class="ui-desc__value">{{ active.bank || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">币种</div><div class="ui-desc__value">{{ active.currency || 'CNY' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">到款金额</div><div class="ui-desc__value pv-num pv-strong">{{ moneyC(active.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已认领</div><div class="ui-desc__value pv-num">{{ moneyC(finance.claimedOfPay(active)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">未认领</div><div class="ui-desc__value pv-num">{{ moneyC(remainOf(active)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">认领笔数</div><div class="ui-desc__value">{{ (active.claims || []).length }} 笔</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">导入来源</div><div class="ui-desc__value">{{ active.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">导入人 / 时间</div><div class="ui-desc__value">{{ active.importer }} · {{ active.importedAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源文件</div><div class="ui-desc__value">{{ active.fileName || '—' }}</div></div>
        </div>
        <div v-if="active.summary" class="ui-alert ui-alert--info" style="margin-top: 12px">摘要：{{ active.summary }}</div>
        <div v-if="active.flag" class="ui-alert ui-alert--warning" style="margin-top: 12px">
          {{ active.flag }}：{{ active.flagNote || '' }}（{{ active.flagAt || '' }}）
        </div>
        <div class="sec-title">认领明细</div>
        <div v-if="active.claims && active.claims.length" class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>认领时间</th><th>开票申请号</th><th>费用类型</th><th class="pv-num">认领金额</th><th>认领人</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in active.claims" :key="i">
                <td class="pv-num">{{ c.at }}</td>
                <td>
                  <div class="pv-num pv-strong">{{ c.invNo }}</div>
                  <div v-if="finance.invoiceByNo(c.invNo)?.invoiceNo" class="pv-cell__sub pv-num">票号 {{ finance.invoiceByNo(c.invNo).invoiceNo }}</div>
                </td>
                <td>{{ finance.claimFeeType(c) }}</td>
                <td class="pv-num">{{ money(c.amount) }}</td>
                <td>{{ c.by || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="pv-empty-cell record-empty">
          <div class="pv-cell__main">尚未认领</div>
          <div class="pv-cell__sub">客服可在「到款认领」中按费用项认领</div>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="detailVisible = false">关闭</button></template>
    </UiModal>

    <UiModal v-model="flagVisible" :title="flagMode === '退款' ? '退款' : '禁止认领'">
      <div v-if="active" class="modal-sub">
        {{ active.no }} · {{ finance.customerById(active.customerId)?.name }}
      </div>
      <div v-if="flagMode === '退款'" class="ui-text">
        将未认领金额 <b>{{ moneyC(active ? remainOf(active) : 0) }}</b> 原路退回付款方，退款后该笔到款不可再认领。
      </div>
      <div v-else class="ui-text">
        禁止认领后，客服在「到款认领」中不能再匹配该笔到款，已认领部分不受影响。
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label ui-field__label--required">{{ flagMode === '退款' ? '退款原因' : '原因' }}</span>
        <textarea
          v-model="flagNote"
          class="ui-textarea"
          rows="3"
          :placeholder="flagMode === '退款' ? '如 重复到款、客户多付' : '如 付款方主体信息待核实'"
        ></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="flagVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="submitFlag">确认{{ flagMode === '退款' ? '退款' : '禁止认领' }}</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastErr, toastInfo } from '@/utils/toast'
import { useFinanceStore } from '@/stores/finance'

const finance = useFinanceStore()

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function moneyC(n) {
  return `¥${money(n)}`
}
function remainOf(p) {
  return Math.max(0, Number((p.amount - finance.claimedOfPay(p)).toFixed(2)))
}
function pctOf(p) {
  if (!p.amount) return 0
  return Math.min(100, Math.round((finance.claimedOfPay(p) / p.amount) * 100))
}
function progressClass(p) {
  if (p.flag) return 'ui-progress--error'
  if (pctOf(p) >= 100) return 'ui-progress--success'
  return ''
}
function payStatusType(p) {
  const s = finance.payStatus(p)
  if (s === '已认领') return 'success'
  if (s === '部分认领') return 'primary'
  if (s === '待认领') return 'warning'
  return 'error'
}

const draft = reactive({ kw: '', customerId: '', source: '', status: '', from: '', to: '' })
const applied = reactive({ kw: '', customerId: '', source: '', status: '', from: '', to: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  finance.payments
    .filter((p) => {
      const c = finance.customerById(p.customerId)
      if (applied.customerId && p.customerId !== applied.customerId) return false
      if (applied.source && p.source !== applied.source) return false
      if (applied.status && finance.payStatus(p) !== applied.status) return false
      if (applied.from && p.date < applied.from) return false
      if (applied.to && p.date > applied.to) return false
      if (applied.kw) {
        const kw = applied.kw.trim()
        if (!p.no.includes(kw) && !(c?.name || '').includes(kw) && !(p.summary || '').includes(kw)) return false
      }
      return true
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const stats = computed(() => {
  const total = finance.payments.reduce((s, p) => s + p.amount, 0)
  const claimed = finance.payments.reduce((s, p) => s + finance.claimedOfPay(p), 0)
  return {
    count: finance.payments.length,
    total,
    claimed,
    unclaimed: Math.max(0, Number((total - claimed).toFixed(2))),
    flagged: finance.payments.filter((p) => !!p.flag).length
  }
})
const filteredStats = computed(() => {
  const total = filtered.value.reduce((s, p) => s + p.amount, 0)
  const claimed = filtered.value.reduce((s, p) => s + finance.claimedOfPay(p), 0)
  return {
    count: filtered.value.length,
    total,
    claimed,
    unclaimed: Math.max(0, Number((total - claimed).toFixed(2)))
  }
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', customerId: '', source: '', status: '', from: '', to: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

const detailVisible = ref(false)
const active = ref(null)
function openDetail(p) {
  active.value = p
  detailVisible.value = true
}

const flagVisible = ref(false)
const flagMode = ref('退款')
const flagNote = ref('')
function canFlag(p) {
  return !p.flag && finance.claimedOfPay(p) < p.amount - 0.005
}
function openFlag(p, mode) {
  active.value = p
  flagMode.value = mode
  flagNote.value = ''
  flagVisible.value = true
}
function submitFlag() {
  if (!flagNote.value.trim()) {
    return toastErr(flagMode.value === '退款' ? '请填写退款原因' : '请填写禁止认领的原因')
  }
  if (flagMode.value === '退款') {
    finance.refundPayment(active.value.no, flagNote.value.trim())
    toastOk(`已退款 ${active.value.no}，客服不可再认领该笔到款`)
  } else {
    finance.freezePayment(active.value.no, flagNote.value.trim())
    toastOk(`已禁止认领 ${active.value.no}`)
  }
  flagVisible.value = false
}
function exportList() {
  toastInfo(`已导出到款明细_${new Date().toISOString().slice(0, 10)}.xlsx`)
}
</script>

<style scoped>
.stat-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}
.stat-strip .ui-stat {
  padding: 16px;
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}
.stat-unit {
  margin-left: 4px;
  font-size: 12px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.45);
}
.stat-hint {
  margin-top: 4px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.stat-warning {
  color: var(--palette-warning-6);
}
.stat-success {
  color: var(--palette-success-6);
}
.stat-danger {
  color: var(--palette-error-6);
}
.table-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px 10px;
}
.table-meta__title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.85);
}
.table-meta__extra {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.date-range {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 330px;
}
.date-range .ui-input {
  flex: 1;
  width: auto;
  min-width: 0;
}
.date-range span {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.4);
}
.ui-progress {
  min-width: 90px;
}
.ui-table td .ui-btn--link {
  white-space: nowrap;
}
.text-danger {
  color: var(--palette-error-6);
}
.text-warning {
  color: var(--palette-warning-6);
}
.link-danger {
  color: var(--palette-error-6);
}
.modal-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.ui-text {
  font-size: 13px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.75);
}
.ui-text b {
  color: var(--palette-error-6);
  font-family: var(--font-number);
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.record-empty {
  padding: 24px 0;
  text-align: center;
}
.ui-alert--warning {
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--info {
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
</style>
