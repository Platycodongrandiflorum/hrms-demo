<template>
  <div>
    <PageHead title="我的开票申请">
      <button type="button" class="ui-btn ui-btn--default" @click="exportList">导出台账</button>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">申请总数</div>
        <div class="ui-stat__value">{{ stats.total }}<span class="stat-unit">张</span></div>
        <div class="stat-hint">含审核中与已退票</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">审核中</div>
        <div class="ui-stat__value stat-warning">{{ stats.auditing }}<span class="stat-unit">张</span></div>
        <div class="stat-hint">含待审核与待回填票号</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">已开票</div>
        <div class="ui-stat__value stat-success">{{ stats.issued }}<span class="stat-unit">张</span></div>
        <div class="stat-hint">可下载发票</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">开票金额</div>
        <div class="ui-stat__value">{{ money(stats.amount) }}<span class="stat-unit">元</span></div>
        <div class="stat-hint">申请价税合计</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">已回款</div>
        <div class="ui-stat__value">{{ money(stats.paid) }}<span class="stat-unit">元</span></div>
        <div class="stat-hint">未回款 {{ money(stats.unpaid) }} 元</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="ui-tabs">
          <button
            v-for="t in STATUS_TABS"
            :key="t.key"
            type="button"
            class="ui-tabs__tab"
            :aria-selected="tab === t.key ? 'true' : 'false'"
            @click="tab = t.key; page = 1"
          >
            {{ t.label }}<span class="tab-num">{{ countOf(t.key) }}</span>
          </button>
        </div>
      </div>

      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">申请单号 / 发票号</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入单号" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <select v-model="draft.customerId" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="c in finance.customers" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">账单月份</span>
              <select v-model="draft.month" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="table-meta">
        <span class="table-meta__title">开票申请（{{ filtered.length }}）</span>
        <span class="table-meta__extra">申请只由组合单发起，本页不手工新建</span>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>开票申请号 / 组合单</th><th>客户 / 服务方案</th><th>账单月份</th><th>发票类型</th>
              <th class="pv-num">价税合计</th><th class="pv-num">已回款</th><th>开票状态</th><th>回款状态</th><th style="width: 160px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="v in pageRows" :key="v.no">
              <td>
                <button type="button" class="ui-btn ui-btn--link pv-num" @click="openDetail(v)">{{ v.no }}</button>
                <div class="pv-cell__sub">组合单 {{ v.batchNo }}</div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ finance.customerById(v.customerId)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ finance.customerById(v.customerId)?.contractNo || '—' }} · {{ finance.customerById(v.customerId)?.no || '' }}</div>
                </div>
              </td>
              <td class="pv-num">{{ v.month }}</td>
              <td>
                {{ v.type }}
                <div class="pv-cell__sub">税率 {{ rateText(v) }} · {{ v.groups.length }} 个开票项目</div>
              </td>
              <td class="pv-num pv-strong" :class="{ 'is-negative': v.amount < 0 }">{{ money(v.amount) }}</td>
              <td class="pv-num">
                <template v-if="v.status === '已开票'">
                  {{ money(v.paid || 0) }}
                  <div class="pv-cell__sub">未回款 {{ money(Math.max(0, v.amount - (v.paid || 0))) }}</div>
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td>
                <UiTag :text="displayStatus(v.status)" :type="statusTagType(v.status)" />
                <div v-if="v.invoiceNo" class="pv-cell__sub pv-num">票号 {{ v.invoiceNo }}</div>
                <div v-else-if="v.status === '已驳回'" class="pv-cell__sub text-danger">{{ v.rejectReason }}</div>
                <div v-else-if="v.status === '已退票'" class="pv-cell__sub">已退票</div>
              </td>
              <td>
                <template v-if="v.status === '已开票'">
                  <UiTag :text="finance.paidStatus(v)" :type="paidTagType(v)" />
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(v)">详情</button>
                  <button
                    v-if="v.status === '待审核' || v.status === '待回填票号'"
                    type="button"
                    class="ui-btn ui-btn--link link-danger"
                    @click="askWithdraw(v)"
                  >撤回</button>
                  <button v-if="v.status === '已开票'" type="button" class="ui-btn ui-btn--link" @click="download(v)">下载发票</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="9">
                <div class="pv-empty-cell">
                  这一类还没有开票申请
                  <div class="pv-cell__sub">到「实收账单 - 组合单」对已组合的账单发起开票</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <div class="ui-alert ui-alert--info" style="margin-top: 12px">
      开票申请与账单一一对应：组合单拆几张票，这里就有几条记录。撤回只对「审核中」有效，已开票要走退票流程。
    </div>

    <UiModal v-model="detailVisible" :title="`开票申请 · ${detail?.no || ''}`" size="lg">
      <template v-if="detail">
        <div class="modal-sub">
          {{ finance.customerById(detail.customerId)?.name || '—' }} · 组合单 {{ detail.batchNo }} ·
          <UiTag :text="displayStatus(detail.status)" :type="statusTagType(detail.status)" />
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">申请单号</div><div class="ui-desc__value pv-num">{{ detail.no }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">组合单号</div><div class="ui-desc__value pv-num">{{ detail.batchNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户名称</div><div class="ui-desc__value">{{ finance.customerById(detail.customerId)?.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ finance.customerById(detail.customerId)?.contractNo || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单月份</div><div class="ui-desc__value pv-num">{{ detail.month }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">发票类型</div><div class="ui-desc__value">{{ detail.type }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税率</div><div class="ui-desc__value pv-num">{{ rateText(detail) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">纳税人识别号</div><div class="ui-desc__value pv-num">{{ detail.taxNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票主体</div><div class="ui-desc__value">{{ finance.customerById(detail.customerId)?.entity }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">价税合计</div><div class="ui-desc__value pv-num" :class="{ 'is-negative': detail.amount < 0 }">{{ money(detail.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">不含税金额</div><div class="ui-desc__value pv-num">{{ money(finance.netOf(detail)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税额</div><div class="ui-desc__value pv-num">{{ money(finance.taxOf(detail)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">发票号</div><div class="ui-desc__value pv-num">{{ detail.invoiceNo || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票日期</div><div class="ui-desc__value pv-num">{{ detail.invoiceDate || '—' }}</div></div>
          <div class="ui-desc__item">
            <div class="ui-desc__label">回款状态</div>
            <div class="ui-desc__value">
              <template v-if="detail.status === '已开票'"><UiTag :text="finance.paidStatus(detail)" :type="paidTagType(detail)" /></template>
              <span v-else class="muted">—</span>
            </div>
          </div>
          <div class="ui-desc__item"><div class="ui-desc__label">已回款 / 未回款</div><div class="ui-desc__value pv-num">{{ money(detail.paid || 0) }} / {{ money(Math.max(0, detail.amount - (detail.paid || 0))) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">提交人 / 时间</div><div class="ui-desc__value">{{ detail.submitter }} · {{ detail.submitAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">审核人 / 时间</div><div class="ui-desc__value">{{ detail.auditor || '—' }}<template v-if="detail.auditAt"> · {{ detail.auditAt }}</template></div></div>
        </div>

        <div class="sec-title">按开票项目拆票（{{ detail.groups.length }} 张）</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>开票项目</th><th class="pv-num">含账单</th><th class="pv-num">税率</th><th class="pv-num">不含税金额</th><th class="pv-num">税额</th><th class="pv-num">价税合计</th></tr></thead>
            <tbody>
              <tr v-for="g in detail.groups" :key="g.taxItem">
                <td>{{ g.taxItem }}</td>
                <td class="pv-num">{{ g.count || 1 }} 条</td>
                <td class="pv-num">{{ g.rate ?? detail.taxRate }}%</td>
                <td class="pv-num">{{ money(g.amount / (1 + (g.rate ?? detail.taxRate) / 100)) }}</td>
                <td class="pv-num">{{ money(g.amount - g.amount / (1 + (g.rate ?? detail.taxRate) / 100)) }}</td>
                <td class="pv-num pv-strong" :class="{ 'is-negative': g.amount < 0 }">{{ money(g.amount) }}</td>
              </tr>
              <tr>
                <td class="pv-strong">合计</td><td></td><td></td>
                <td class="pv-num">{{ money(finance.netOf(detail)) }}</td>
                <td class="pv-num">{{ money(finance.taxOf(detail)) }}</td>
                <td class="pv-num pv-strong" :class="{ 'is-negative': detail.amount < 0 }">{{ money(detail.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="sec-title">流转记录</div>
        <ul class="flow-list">
          <li>
            <span class="flow-dot"></span>
            <div><b>提交开票申请</b><div class="flow-sub">{{ detail.submitter }} · {{ detail.submitAt }}</div></div>
          </li>
          <li v-if="detail.auditAt">
            <span class="flow-dot" :class="{ 'is-danger': detail.status === '已驳回' }"></span>
            <div>
              <b>{{ detail.status === '已驳回' ? '审核驳回' : '财务审核通过' }}</b>
              <div class="flow-sub">{{ detail.auditor }} · {{ detail.auditAt }}</div>
              <div v-if="detail.rejectReason" class="flow-sub text-danger">{{ detail.rejectReason }}</div>
            </div>
          </li>
          <li v-if="detail.invoiceNo">
            <span class="flow-dot is-success"></span>
            <div><b>回填发票号 {{ detail.invoiceNo }}</b><div class="flow-sub">开票日期 {{ detail.invoiceDate }}</div></div>
          </li>
          <li v-if="detail.refundAt">
            <span class="flow-dot is-danger"></span>
            <div><b>发票已退票</b><div class="flow-sub">{{ detail.refundAt }}</div><div v-if="detail.refundReason" class="flow-sub">{{ detail.refundReason }}</div></div>
          </li>
          <li v-if="!detail.auditAt">
            <span class="flow-dot is-pending"></span>
            <div><b>等待财务审核</b><div class="flow-sub">可在财务中心「开票申请」跟踪进度</div></div>
          </li>
        </ul>
        <div v-if="detail.remark" class="ui-alert ui-alert--info" style="margin-top: 12px">备注：{{ detail.remark }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailVisible = false">关闭</button>
        <button
          v-if="detail && (detail.status === '待审核' || detail.status === '待回填票号')"
          type="button"
          class="ui-btn ui-btn--default"
          @click="askWithdraw(detail)"
        >撤回申请</button>
        <button
          v-if="detail && detail.status === '已开票'"
          type="button"
          class="ui-btn ui-btn--primary"
          @click="download(detail)"
        >下载发票</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmVisible" title="撤回申请">
      <div>{{ confirmText }}</div>
      <div class="confirm-note">撤回只在财务回填票号前有效；已开票的申请不能撤回，只能由财务退票。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="runWithdraw">确认撤回</button>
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

const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12']
const STATUS_TABS = [
  { key: 'all', label: '全部' },
  { key: '审核中', label: '审核中' },
  { key: '已开票', label: '已开票' },
  { key: '已退票', label: '已退票' }
]

const tab = ref('all')
const draft = reactive({ kw: '', customerId: '', month: '' })
const applied = reactive({ kw: '', customerId: '', month: '' })
const page = ref(1)
const size = ref(10)

function displayStatus(st) {
  if (st === '待审核' || st === '待回填票号') return '审核中'
  if (st === '已驳回') return '已退票'
  return st
}
function statusTagType(st) {
  const s = displayStatus(st)
  if (s === '审核中') return 'warning'
  if (s === '已开票') return 'success'
  return 'outline'
}
function paidTagType(v) {
  const s = finance.paidStatus(v)
  if (s === '已回款') return 'success'
  if (s === '部分回款') return 'primary'
  if (s === '未回款') return 'warning'
  return 'outline'
}
function rateText(v) {
  const rates = [...new Set((v.groups || []).map((g) => g.rate ?? v.taxRate))]
  if (!rates.length) return `${v.taxRate}%`
  return rates.map((r) => `${r}%`).join(' / ')
}
function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function isAuditing(v) {
  return v.status === '待审核' || v.status === '待回填票号'
}

function countOf(key) {
  if (key === 'all') return finance.invoices.length
  if (key === '审核中') return finance.invoices.filter(isAuditing).length
  if (key === '已退票') return finance.invoices.filter((v) => v.status === '已退票' || v.status === '已驳回').length
  return finance.invoices.filter((v) => v.status === key).length
}

const filtered = computed(() =>
  finance.invoices
    .filter((v) => {
      if (tab.value === '审核中') {
        if (!isAuditing(v)) return false
      } else if (tab.value === '已退票') {
        if (v.status !== '已退票' && v.status !== '已驳回') return false
      } else if (tab.value !== 'all' && v.status !== tab.value) return false
      if (applied.customerId && v.customerId !== applied.customerId) return false
      if (applied.month && v.month !== applied.month) return false
      if (applied.kw) {
        const kw = applied.kw.trim()
        if (!v.no.includes(kw) && !v.batchNo.includes(kw) && !(v.invoiceNo || '').includes(kw)) return false
      }
      return true
    })
    .sort((a, b) => (a.submitAt < b.submitAt ? 1 : -1))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const stats = computed(() => {
  const list = finance.invoices
  const amount = list.reduce((s, v) => s + v.amount, 0)
  const paid = list.reduce((s, v) => s + (v.paid || 0), 0)
  return {
    total: list.length,
    auditing: list.filter(isAuditing).length,
    issued: list.filter((v) => v.status === '已开票').length,
    amount,
    paid,
    unpaid: Math.max(0, amount - paid)
  }
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', customerId: '', month: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

const detailVisible = ref(false)
const detail = ref(null)
function openDetail(v) {
  detail.value = v
  detailVisible.value = true
}

const confirmVisible = ref(false)
const confirmText = ref('')
let pendingWithdraw = null
function askWithdraw(v) {
  if (!isAuditing(v)) return toastErr('只有审核中的申请可以撤回；已开票请走退票流程')
  pendingWithdraw = v
  confirmText.value = `确认撤回申请「${v.no}」（${money(v.amount)}）？撤回后组合单回到「待开票」，可以重新发起。`
  confirmVisible.value = true
}
function runWithdraw() {
  const v = pendingWithdraw
  if (v) {
    const removed = finance.withdrawInvoice(v.no)
    if (!removed) {
      toastErr('只有审核中的申请可以撤回；已开票请走退票流程')
      confirmVisible.value = false
      return
    }
    const batch = settle.batchByNo(v.batchNo)
    if (batch) {
      batch.status = '待开票'
      batch.invoiceNo = ''
    }
    toastOk(`已撤回 ${v.no}，组合单 ${v.batchNo} 已回到待开票`)
    if (detail.value?.no === v.no) detailVisible.value = false
  }
  confirmVisible.value = false
}
function download(v) {
  toastInfo(`已生成 ${v.no} 的发票文件（${v.invoiceNo || '—'}）`)
}
function exportList() {
  toastInfo('已导出我的开票申请台账')
}
</script>

<style scoped>
.stat-strip {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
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
  font-size: 11px;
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
.tab-num {
  margin-left: 6px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.05);
  font-size: 11px;
  color: rgba(0, 0, 0, 0.55);
}
.ui-tabs__tab[aria-selected='true'] .tab-num {
  background: var(--palette-primary-1);
  color: var(--primary);
}
.table-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px 8px;
}
.table-meta__title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.table-meta__extra {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.modal-sub {
  margin: -4px 0 14px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.confirm-note {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.link-danger,
.text-danger {
  color: var(--palette-error-6);
}
.is-negative {
  color: var(--palette-error-6);
}
.muted {
  color: rgba(0, 0, 0, 0.35);
}
.flow-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.flow-list li {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 0 0 16px 4px;
}
.flow-list li:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 8px;
  top: 16px;
  bottom: 0;
  width: 1px;
  background: var(--divider-color, #eee);
}
.flow-dot {
  position: relative;
  z-index: 1;
  flex: none;
  width: 9px;
  height: 9px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--primary);
}
.flow-dot.is-success {
  background: var(--palette-success-6);
}
.flow-dot.is-danger {
  background: var(--palette-error-6);
}
.flow-dot.is-pending {
  background: #fff;
  border: 1.5px solid rgba(0, 0, 0, 0.2);
}
.flow-list b {
  font-size: 13px;
  font-weight: 600;
}
.flow-sub {
  margin-top: 2px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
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
