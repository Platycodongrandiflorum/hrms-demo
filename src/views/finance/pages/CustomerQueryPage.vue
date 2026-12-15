<template>
  <div>
    <PageHead title="客户查询">
      <button type="button" class="ui-btn ui-btn--primary" @click="openExport">余额导出</button>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">客户总数</div>
        <div class="ui-stat__value">{{ rows.length }}<span class="stat-unit">家</span></div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">本月开票</div>
        <div class="ui-stat__value">{{ moneyC(stats.monthInvoice) }}</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">未回款金额</div>
        <div class="ui-stat__value stat-danger">{{ moneyC(stats.unpaid) }}</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">客户账户余额</div>
        <div class="ui-stat__value">{{ moneyC(stats.balance) }}</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称 / 编号 / 合同</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入关键词" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">业务类型</span>
              <select v-model="draft.biz" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="b in BIZ_LIST" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">负责人</span>
              <select v-model="draft.owner" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">城市</span>
              <select v-model="draft.city" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="c in CITIES" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="table-meta">
        <div class="table-meta__title">客户财务概览</div>
        <div class="table-meta__extra">
          共 {{ filteredStats.count }} 个客户 · 开票 {{ moneyC(filteredStats.amount) }} · 已回款 {{ moneyC(filteredStats.paid) }} · 未回款 {{ moneyC(filteredStats.unpaid) }} · 余额 {{ moneyC(filteredStats.balance) }}
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>客户名称</th><th>业务类型</th><th>合同编号</th><th>业务负责人</th><th class="pv-num">账单笔数</th>
              <th class="pv-num">开票金额</th><th class="pv-num">已回款</th><th class="pv-num">未回款</th>
              <th class="pv-num">客户余额</th><th>最近回款日</th><th style="width: 120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.id">
              <td>
                <button type="button" class="ui-btn ui-btn--link pv-strong" @click="openDetail(r)">{{ r.name }}</button>
                <div class="pv-cell__sub">{{ r.no }}</div>
              </td>
              <td>{{ r.biz }}</td>
              <td class="pv-num">{{ r.contractNo }}</td>
              <td>{{ r.owner }}</td>
              <td class="pv-num">{{ r.stats.count }} 笔</td>
              <td class="pv-num">{{ money(r.stats.amount) }}</td>
              <td class="pv-num">{{ money(r.stats.paid) }}</td>
              <td class="pv-num" :class="{ 'is-unpaid': r.stats.unpaid > 0 }">{{ r.stats.unpaid ? money(r.stats.unpaid) : '0' }}</td>
              <td class="pv-num" :class="{ 'pv-strong': r.stats.balance > 0 }">{{ r.stats.balance ? money(r.stats.balance) : '0' }}</td>
              <td class="pv-num">{{ lastPayDate(r) }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(r)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="exportOne(r)">导出</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="11">
                <div class="pv-empty-cell">
                  <div class="pv-cell__main">没有符合条件的客户</div>
                  <div class="pv-cell__sub">调整筛选条件后重新查询</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailVisible" :title="`客户财务概览 · ${active?.name || ''}`" size="xl">
      <template v-if="active">
        <div class="modal-sub">
          {{ active.no }} · {{ active.biz }} · 业务负责人 {{ active.owner }}
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">客户编号</div><div class="ui-desc__value pv-num">{{ active.no }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ active.biz }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务城市</div><div class="ui-desc__value">{{ active.city }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务负责人</div><div class="ui-desc__value">{{ active.owner }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ active.contractNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票主体</div><div class="ui-desc__value">{{ active.entity }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">纳税人识别号</div><div class="ui-desc__value pv-num">{{ active.taxNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单笔数</div><div class="ui-desc__value">{{ active.stats.count }} 笔</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">最近回款日</div><div class="ui-desc__value pv-num">{{ lastPayDate(active) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户余额</div><div class="ui-desc__value pv-num pv-strong">{{ moneyC(active.stats.balance) }}</div></div>
        </div>

        <div class="mini-stats">
          <div><span>账单笔数</span><b>{{ active.stats.count }}</b></div>
          <div><span>开票金额</span><b>{{ money(active.stats.amount) }}</b></div>
          <div><span>已回款</span><b>{{ money(active.stats.paid) }}</b></div>
          <div><span>未回款</span><b class="is-unpaid">{{ money(active.stats.unpaid) }}</b></div>
        </div>

        <div class="ui-tabs" style="margin-top: 8px">
          <button type="button" class="ui-tabs__tab" :aria-selected="detailTab === 'invoice' ? 'true' : 'false'" @click="detailTab = 'invoice'">
            开票记录<span class="tab-num">{{ activeInvoices.length }}</span>
          </button>
          <button type="button" class="ui-tabs__tab" :aria-selected="detailTab === 'payment' ? 'true' : 'false'" @click="detailTab = 'payment'">
            到款记录<span class="tab-num">{{ activePayments.length }}</span>
          </button>
        </div>

        <div v-if="detailTab === 'invoice'" class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>开票申请号</th><th>账单年月</th><th>发票类型</th><th class="pv-num">价税合计</th><th class="pv-num">已回款</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="v in activeInvoices" :key="v.no">
                <td>
                  <div class="pv-num pv-strong">{{ v.no }}</div>
                  <div v-if="v.invoiceNo" class="pv-cell__sub pv-num">票号 {{ v.invoiceNo }}<template v-if="v.invoiceDate"> · {{ v.invoiceDate }}</template></div>
                </td>
                <td class="pv-num">{{ v.month }}</td>
                <td>{{ v.type }}</td>
                <td class="pv-num">{{ money(v.amount) }}</td>
                <td class="pv-num">{{ money(v.paid || 0) }}<div v-if="v.status === '已开票'" class="pv-cell__sub">{{ finance.paidStatus(v) }}</div></td>
                <td><UiTag :text="v.status" :type="statusType(v.status)" /></td>
              </tr>
              <tr v-if="!activeInvoices.length"><td colspan="6"><div class="pv-empty-cell">暂无开票记录</div></td></tr>
            </tbody>
          </table>
        </div>

        <div v-else class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>到款单号</th><th>到款日期</th><th class="pv-num">到款金额</th><th class="pv-num">已认领</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="p in activePayments" :key="p.no">
                <td>
                  <div class="pv-num pv-strong">{{ p.no }}</div>
                  <div class="pv-cell__sub">{{ p.source }}</div>
                </td>
                <td class="pv-num">{{ p.date }}</td>
                <td class="pv-num">{{ money(p.amount) }}</td>
                <td class="pv-num">{{ money(finance.claimedOfPay(p)) }}</td>
                <td><UiTag :text="finance.payStatus(p)" :type="payStatusType(p)" /></td>
              </tr>
              <tr v-if="!activePayments.length"><td colspan="5"><div class="pv-empty-cell">暂无到款记录</div></td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailVisible = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--default" @click="exportOne(active)">导出该客户</button>
      </template>
    </UiModal>

    <UiModal v-model="exportVisible" title="余额导出" size="sm">
      <div class="ui-text ui-text--secondary">选择需要导出的内容，导出文件包含所选范围的全部客户数据。</div>
      <div class="export-picks">
        <label><input v-model="picks.sum" type="checkbox" /><span>客户汇总信息（开票、回款、未回款、余额）</span></label>
        <label><input v-model="picks.bill" type="checkbox" /><span>账单信息（开票申请与账单明细）</span></label>
        <label><input v-model="picks.pay" type="checkbox" /><span>回款信息（到款单与认领明细）</span></label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="exportVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmExport">确认导出</button>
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
import { toastOk, toastErr } from '@/utils/toast'
import { useFinanceStore } from '@/stores/finance'

const finance = useFinanceStore()

const BIZ_LIST = ['劳务派遣', '外包服务', '招聘服务', '人事代理']
const OWNERS = ['李静', '王强', '赵敏']
const CITIES = ['上海', '北京', '广州', '南京', '杭州', '苏州', '济南', '武汉']

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function moneyC(n) {
  return `¥${money(n)}`
}
function lastPayDate(r) {
  const at = r?.stats?.lastPayAt || ''
  return at ? at.slice(0, 10) : '—'
}
function statusType(status) {
  if (status === '已开票') return 'success'
  if (status === '待回填票号') return 'primary'
  if (status === '待审核') return 'warning'
  if (status === '已驳回' || status === '已退票') return 'error'
  return 'outline'
}
function payStatusType(p) {
  const s = finance.payStatus(p)
  if (s === '已认领') return 'success'
  if (s === '部分认领') return 'primary'
  if (s === '待认领') return 'warning'
  return 'error'
}

const rows = computed(() =>
  finance.customers.map((c) => ({ ...c, stats: finance.customerStats(c.id) }))
)

const draft = reactive({ kw: '', biz: '', owner: '', city: '' })
const applied = reactive({ kw: '', biz: '', owner: '', city: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  rows.value.filter((r) => {
    if (applied.biz && r.biz !== applied.biz) return false
    if (applied.owner && r.owner !== applied.owner) return false
    if (applied.city && r.city !== applied.city) return false
    if (applied.kw) {
      const kw = applied.kw.trim()
      if (!r.name.includes(kw) && !r.no.includes(kw) && !r.contractNo.includes(kw)) return false
    }
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const filteredStats = computed(() => {
  const list = filtered.value
  return {
    count: list.length,
    amount: list.reduce((s, r) => s + r.stats.amount, 0),
    paid: list.reduce((s, r) => s + r.stats.paid, 0),
    unpaid: list.reduce((s, r) => s + r.stats.unpaid, 0),
    balance: list.reduce((s, r) => s + r.stats.balance, 0)
  }
})

const stats = computed(() => ({
  monthInvoice: finance.invoices
    .filter((v) => v.status === '已开票' && (v.invoiceDate || '').startsWith('2026-12'))
    .reduce((s, v) => s + v.amount, 0),
  unpaid: finance.invoices
    .filter((v) => v.status === '已开票')
    .reduce((s, v) => s + Math.max(0, v.amount - (v.paid || 0)), 0),
  balance: finance.customers.reduce((s, c) => s + (c.balance || 0), 0)
}))

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', biz: '', owner: '', city: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

const detailVisible = ref(false)
const detailTab = ref('invoice')
const active = ref(null)

const activeInvoices = computed(() =>
  active.value ? finance.invoices.filter((v) => v.customerId === active.value.id).sort((a, b) => (a.no < b.no ? 1 : -1)) : []
)
const activePayments = computed(() =>
  active.value ? finance.payments.filter((p) => p.customerId === active.value.id).sort((a, b) => (a.date < b.date ? 1 : -1)) : []
)

function openDetail(r) {
  active.value = r
  detailTab.value = 'invoice'
  detailVisible.value = true
}

const exportVisible = ref(false)
const picks = reactive({ sum: true, bill: true, pay: true })
function openExport() {
  picks.sum = true
  picks.bill = true
  picks.pay = true
  exportVisible.value = true
}
function confirmExport() {
  const count = [picks.sum, picks.bill, picks.pay].filter(Boolean).length
  if (!count) return toastErr('请至少选择一项导出内容')
  exportVisible.value = false
  toastOk(`已导出 ${count} 项内容：客户余额明细_${new Date().toISOString().slice(0, 10)}.xlsx`)
}
function exportOne(c) {
  toastOk(`已导出 ${c?.name || '客户'} 的账单与回款明细.xlsx`)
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
.stat-danger {
  color: var(--palette-error-6);
}
.is-unpaid {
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
.modal-sub {
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.ui-text {
  font-size: 13px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.75);
}
.ui-text--secondary {
  color: rgba(0, 0, 0, 0.6);
}
.export-picks {
  display: grid;
  gap: 10px;
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
}
.export-picks label {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  line-height: 1.5;
  cursor: pointer;
}
.export-picks input {
  margin-top: 2px;
}
.mini-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin: 14px 0 4px;
}
.mini-stats > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--palette-neutral-1, #fafafa);
}
.mini-stats span {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.mini-stats b {
  font-family: var(--font-number);
  font-size: 17px;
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
</style>
