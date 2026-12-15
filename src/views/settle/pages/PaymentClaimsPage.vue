<template>
  <div>
    <PageHead title="到款认领">
      <button type="button" class="ui-btn ui-btn--default" @click="exportList">导出认领台账</button>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">到款合计</div>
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
        <div class="ui-stat__value" :class="{ 'stat-warning': stats.unclaimed > 0.005 }">{{ moneyC(stats.unclaimed) }}</div>
        <div class="stat-hint">待匹配到发票的到款金额</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">待认领笔数</div>
        <div class="ui-stat__value">{{ stats.pendingCount }}<span class="stat-unit">笔</span></div>
        <div class="stat-hint">含部分认领</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="table-meta">
        <div class="table-meta__title">到款单（{{ filtered.length }}）</div>
        <div class="table-meta__extra">到款单由财务导入，客服侧只做认领</div>
      </div>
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
              <span class="pv-filter__label">到款日期</span>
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

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>到款单号 / 银行</th><th>客户 / 服务方案</th><th>到款日期</th>
              <th class="pv-num">到款金额</th><th class="pv-num">已认领</th><th class="pv-num">未认领</th>
              <th>认领状态</th><th style="width: 160px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.no">
              <td>
                <button type="button" class="ui-btn ui-btn--link pv-num pv-strong" @click="openRecords(p)">{{ p.no }}</button>
                <div class="pv-cell__sub">{{ p.bank || '—' }}</div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ finance.customerById(p.customerId)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ planOf(p.customerId) }}</div>
                </div>
              </td>
              <td class="pv-num">{{ p.date }}</td>
              <td class="pv-num pv-strong">{{ money(p.amount) }}</td>
              <td class="pv-num">{{ money(claimedOf(p)) }}</td>
              <td class="pv-num" :class="{ 'text-danger': !p.flag && remainingOfPayment(p) > 0.005 }">{{ money(remainingOfPayment(p)) }}</td>
              <td>
                <UiTag :text="finance.payStatus(p)" :type="payStatusType(p)" />
                <div class="pv-cell__sub">{{ p.source }}</div>
                <div v-if="p.flagNote" class="pv-cell__sub text-danger">{{ p.flagNote }}</div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" :disabled="!canClaim(p)" @click="openClaim(p)">认领</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openRecords(p)">认领记录</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="8">
                <div v-if="!finance.payments.length" class="pv-empty-cell">
                  <div class="pv-cell__main">还没有到款单</div>
                  <div class="pv-cell__sub">财务导入银行流水后会自动出现在这里</div>
                </div>
                <div v-else class="pv-empty-cell">没有符合条件的到款记录</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <div class="ui-alert ui-alert--info bottom-banner">
      认领挂到发票上、再汇总回组合单：客户是按票付款的，一张组合单可能拆成多张票，按组合单认领会对不上票。
    </div>

    <!-- 认领弹窗 -->
    <UiModal v-model="claimVisible" title="到款认领" size="lg">
      <template v-if="activePayment">
        <div class="modal-sub">
          {{ activePayment.no }} · {{ customerName(activePayment) }} · 到款 {{ moneyC(activePayment.amount) }} · 未认领 {{ moneyC(paymentRemaining) }}
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">到款日期</div><div class="ui-desc__value pv-num">{{ activePayment.date }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">到款金额</div><div class="ui-desc__value pv-num">{{ moneyC(activePayment.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已认领</div><div class="ui-desc__value pv-num">{{ moneyC(claimedOf(activePayment)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">未认领</div><div class="ui-desc__value pv-num pv-strong">{{ moneyC(paymentRemaining) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">收款银行</div><div class="ui-desc__value">{{ activePayment.bank || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">摘要</div><div class="ui-desc__value">{{ activePayment.summary || '—' }}</div></div>
        </div>

        <template v-if="claimable.length">
          <div class="sec-head">
            <div class="sec-head__left">
              <span class="sec-title">该客户可认领的发票</span>
              <span class="muted">只列已开票且未回款的部分</span>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="autoAllocate">按开票先后自动分配</button>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>发票 / 组合单</th><th class="pv-num">价税合计</th><th class="pv-num">已回款</th>
                  <th class="pv-num">未回款</th><th class="pv-num" style="width: 170px">本次认领</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in claimable" :key="v.no">
                  <td>
                    <div class="pv-strong pv-num">{{ v.invoiceNo }}</div>
                    <div class="pv-cell__sub">组合单 {{ v.batchNo }} · {{ v.type }}</div>
                    <div class="pv-cell__sub">{{ v.month }} 账单 · {{ v.invoiceDate }}</div>
                  </td>
                  <td class="pv-num">{{ money(v.amount) }}</td>
                  <td class="pv-num">{{ money(v.paid) }}</td>
                  <td class="pv-num pv-strong">{{ money(remainingOf(v)) }}</td>
                  <td class="pv-num">
                    <input
                      v-model="alloc[v.no]"
                      type="number"
                      min="0"
                      :max="maxOf(v)"
                      class="ui-input claim-input"
                      :placeholder="`最多 ${money(maxOf(v))}`"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="claim-sum">
            <span>本次认领合计</span>
            <b :class="{ 'text-danger': allocateTotal > paymentRemaining }">{{ moneyC(allocateTotal) }}</b>
            <span class="muted">未认领 {{ moneyC(paymentRemaining) }}</span>
          </div>
          <div class="ui-alert ui-alert--info" style="margin-top: 12px">
            本次认领合计不能超过未认领金额 <b>{{ moneyC(paymentRemaining) }}</b>；每行不能超过该票的未回款金额。
          </div>
        </template>
        <div v-else class="ui-alert ui-alert--warning" style="margin-top: 16px">
          该客户还没有「已开票」的发票，无法认领。请先在实收账单的组合单发起开票，等财务审核回填票号后再来认领。
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="claimVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!canSubmit || !claimable.length" @click="submitClaim">确认认领</button>
      </template>
    </UiModal>

    <!-- 认领记录 -->
    <UiModal v-model="recordsVisible" :title="`到款单 · ${activePayment?.no || ''}`" size="lg">
      <template v-if="activePayment">
        <div class="modal-sub">
          {{ customerName(activePayment) }} · {{ activePayment.date }}
          <UiTag :text="finance.payStatus(activePayment)" :type="payStatusType(activePayment)" />
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">到款金额</div><div class="ui-desc__value pv-num">{{ moneyC(activePayment.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已认领</div><div class="ui-desc__value pv-num">{{ moneyC(claimedOf(activePayment)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">未认领</div><div class="ui-desc__value pv-num">{{ moneyC(remainingOfPayment(activePayment)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">收款银行</div><div class="ui-desc__value">{{ activePayment.bank || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ activePayment.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">认领笔数</div><div class="ui-desc__value">{{ (activePayment.claims || []).length }} 笔</div></div>
        </div>
        <div v-if="activePayment.flag" class="ui-alert ui-alert--warning" style="margin-top: 12px">
          {{ activePayment.flag }}：{{ activePayment.flagNote }}（{{ activePayment.flagAt }}）
        </div>
        <div class="sec-title">认领记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>发票号</th><th>账单月份</th><th>费用类型</th><th class="pv-num">认领金额</th><th>认领人</th><th>认领时间</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in activePayment.claims" :key="i">
                <td class="pv-num pv-strong">{{ finance.invoiceByNo(c.invNo)?.invoiceNo || c.invNo }}</td>
                <td class="pv-num">{{ finance.invoiceByNo(c.invNo)?.month || '—' }}</td>
                <td>{{ finance.claimFeeType(c) }}</td>
                <td class="pv-num">{{ money(c.amount) }}</td>
                <td>{{ c.by || '—' }}</td>
                <td class="pv-num">{{ c.at }}</td>
              </tr>
              <tr v-if="!activePayment.claims.length">
                <td colspan="6">
                  <div class="pv-empty-cell">
                    <div class="pv-cell__main">还没有认领记录</div>
                    <div class="pv-cell__sub">点「认领」把到款匹配到发票</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="recordsVisible = false">关闭</button>
        <button v-if="activePayment && canClaim(activePayment)" type="button" class="ui-btn ui-btn--primary" @click="goClaimFromRecords">去认领</button>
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
import { useSettleStore } from '@/stores/settle'

const finance = useFinanceStore()
const settle = useSettleStore()

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function moneyC(n) {
  return `¥${money(n)}`
}
function customerName(p) {
  return finance.customerById(p?.customerId)?.name || '—'
}
function planOf(customerId) {
  const customer = finance.customerById(customerId)
  const account = settle.accounts.find((a) => a.customer === customer?.name)
  return account?.plan || customer?.contractNo || '—'
}
function payStatusType(p) {
  const s = finance.payStatus(p)
  if (s === '已认领') return 'success'
  if (s === '部分认领') return 'primary'
  if (s === '待认领') return 'warning'
  return 'error'
}
function claimedOf(p) {
  return finance.claimedOfPay(p)
}
function remainingOfPayment(p) {
  return Math.max(0, Number((p.amount - claimedOf(p)).toFixed(2)))
}
function remainingOf(v) {
  return Math.max(0, Number((v.amount - (v.paid || 0)).toFixed(2)))
}
function canClaim(p) {
  if (!p || p.flag) return false
  return remainingOfPayment(p) > 0.005
}

// 筛选
const draft = reactive({ kw: '', customerId: '', status: '', from: '', to: '' })
const applied = reactive({ kw: '', customerId: '', status: '', from: '', to: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  finance.payments
    .filter((p) => {
      const c = finance.customerById(p.customerId)
      if (applied.customerId && p.customerId !== applied.customerId) return false
      if (applied.status && finance.payStatus(p) !== applied.status) return false
      if (applied.from && p.date < applied.from) return false
      if (applied.to && p.date > applied.to) return false
      if (applied.kw) {
        const kw = applied.kw.trim()
        if (
          !p.no.includes(kw) &&
          !(c?.name || '').includes(kw) &&
          !(p.summary || '').includes(kw) &&
          !(p.bank || '').includes(kw)
        )
          return false
      }
      return true
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const stats = computed(() => {
  const total = finance.payments.reduce((s, p) => s + p.amount, 0)
  const claimed = finance.payments.reduce((s, p) => s + claimedOf(p), 0)
  const open = finance.payments.filter((p) => canClaim(p))
  return {
    count: finance.payments.length,
    total,
    claimed,
    unclaimed: Math.max(0, Number((total - claimed).toFixed(2))),
    pendingCount: open.length
  }
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', customerId: '', status: '', from: '', to: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

// 认领
const claimVisible = ref(false)
const activePayment = ref(null)
const alloc = ref({})

const claimable = computed(() =>
  activePayment.value ? finance.claimableInvoices(activePayment.value.customerId) : []
)
const paymentRemaining = computed(() => (activePayment.value ? remainingOfPayment(activePayment.value) : 0))
const allocateTotal = computed(() =>
  Number(
    Object.values(alloc.value)
      .reduce((s, n) => s + (Number(n) || 0), 0)
      .toFixed(2)
  )
)
const canSubmit = computed(
  () => allocateTotal.value > 0 && allocateTotal.value <= paymentRemaining.value + 0.005
)
function maxOf(v) {
  return Math.min(remainingOf(v), paymentRemaining.value)
}

function openClaim(p) {
  activePayment.value = p
  alloc.value = {}
  finance.claimableInvoices(p.customerId).forEach((v) => {
    alloc.value[v.no] = ''
  })
  claimVisible.value = true
}
function autoAllocate() {
  let left = paymentRemaining.value
  const next = {}
  claimable.value.forEach((v) => {
    const take = Math.min(left, remainingOf(v))
    next[v.no] = take > 0 ? Number(take.toFixed(2)) : ''
    left = Number((left - take).toFixed(2))
  })
  alloc.value = next
}
function submitClaim() {
  if (!claimable.value.length) return toastErr('该客户还没有已开票的发票，无法认领')
  for (const v of claimable.value) {
    const raw = alloc.value[v.no]
    if (raw === '' || raw === null || raw === undefined) continue
    const n = Number(raw)
    if (Number.isNaN(n) || n < 0) return toastErr('认领金额必须是不小于 0 的数字')
    if (n > remainingOf(v) + 0.005) return toastErr(`${v.invoiceNo} 本次认领超过未回款 ${moneyC(remainingOf(v))}`)
  }
  const rows = claimable.value
    .map((v) => ({ invoiceNo: v.no, amount: Number(alloc.value[v.no]) || 0 }))
    .filter((r) => r.amount > 0)
  if (!rows.length) return toastErr('请填写本次认领金额')
  if (allocateTotal.value > paymentRemaining.value + 0.005) {
    return toastErr(`本次认领合计超过到款未认领金额 ${moneyC(paymentRemaining.value)}`)
  }
  const sum = allocateTotal.value
  const res = finance.claimPayment(activePayment.value.no, rows)
  if (!res) return toastErr('认领失败，请检查认领金额')
  toastOk(`已认领 ${moneyC(sum)}，涉及 ${rows.length} 张发票`)
  claimVisible.value = false
}

const recordsVisible = ref(false)
function openRecords(p) {
  activePayment.value = p
  recordsVisible.value = true
}
function goClaimFromRecords() {
  const p = activePayment.value
  recordsVisible.value = false
  if (p) openClaim(p)
}
function exportList() {
  toastInfo('已导出到款认领台账')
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
.table-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px 0;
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
.ui-table td .ui-btn--link {
  white-space: nowrap;
}
.ui-table td:first-child {
  white-space: nowrap;
}
.ui-btn--link:disabled {
  color: rgba(0, 0, 0, 0.25);
  cursor: not-allowed;
}
.date-range span {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.4);
}
.bottom-banner {
  margin-top: var(--space-md);
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
}
.modal-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 8px;
}
.sec-head__left {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.sec-head .sec-title {
  margin: 0;
}
.claim-input {
  width: 132px;
  text-align: right;
}
.claim-sum {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 12px;
  font-size: 13px;
}
.claim-sum b {
  font-family: var(--font-number);
  font-size: 20px;
}
.muted {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}
.text-danger {
  color: var(--palette-error-6);
}
.ui-alert--info {
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--warning {
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
</style>
