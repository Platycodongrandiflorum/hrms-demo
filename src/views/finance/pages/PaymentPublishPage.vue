<template>
  <div>
    <PageHead title="到款发布">
      <button type="button" class="ui-btn ui-btn--default" @click="exportList">导出</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openManual">单笔录入</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openImport">导入到款</button>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">本月到款</div>
        <div class="ui-stat__value">{{ moneyC(stats.month) }}</div>
        <div class="stat-hint">按到款日期统计</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">待认领金额</div>
        <div class="ui-stat__value stat-warning">{{ moneyC(stats.pending) }}</div>
        <div class="stat-hint">含部分认领的剩余金额</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">已认领金额</div>
        <div class="ui-stat__value stat-success">{{ moneyC(stats.claimed) }}</div>
        <div class="stat-hint">已匹配到发票</div>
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
              <span class="pv-filter__label">到款日期</span>
              <div class="pv-filter__ctrl date-range">
                <input v-model="draft.from" type="date" class="ui-input" @change="apply" />
                <span>至</span>
                <input v-model="draft.to" type="date" class="ui-input" @change="apply" />
              </div>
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
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="table-meta">
        <div class="table-meta__title">到款单</div>
        <div class="table-meta__extra">
          共 {{ filtered.length }} 笔 · 到款合计 {{ moneyC(filteredTotal) }} · 待认领与部分认领可删除后重新导入
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>到款单号</th><th>付款方</th><th>收款账户</th><th class="pv-num">到款金额</th><th>摘要</th>
              <th>导入信息</th><th>认领状态</th><th style="width: 130px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.no">
              <td>
                <button type="button" class="ui-btn ui-btn--link pv-num pv-strong" @click="openDetail(p)">{{ p.no }}</button>
                <div class="pv-cell__sub">到款 {{ p.date }}</div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ finance.customerById(p.customerId)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ finance.customerById(p.customerId)?.contractNo }}</div>
                </div>
              </td>
              <td>{{ p.bank || '—' }}</td>
              <td class="pv-num">
                <div class="pv-strong">{{ money(p.amount) }}</div>
                <div class="pv-cell__sub">{{ p.currency || 'CNY' }}</div>
              </td>
              <td>{{ p.summary || '—' }}</td>
              <td>
                <div class="pv-cell__main">{{ p.source }}</div>
                <div class="pv-cell__sub">{{ p.importedAt }} · {{ p.importer }}</div>
              </td>
              <td>
                <UiTag :text="finance.payStatus(p)" :type="payStatusType(p)" />
                <div v-if="finance.claimedOfPay(p) > 0" class="pv-cell__sub pv-num">已认领 {{ money(finance.claimedOfPay(p)) }}</div>
                <div v-if="p.flagNote" class="pv-cell__sub text-danger">{{ p.flagNote }}</div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">查看</button>
                  <button v-if="canRemove(p)" type="button" class="ui-btn ui-btn--link link-danger" @click="askRemove(p)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="8">
                <div v-if="!finance.payments.length" class="pv-empty-cell">
                  <div class="pv-cell__main">还没有到款单</div>
                  <div class="pv-cell__sub">点击右上角「导入到款」按模板批量导入银行流水</div>
                </div>
                <div v-else class="pv-empty-cell">没有符合条件的到款记录</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 导入到款 -->
    <UiModal v-model="importVisible" title="导入到款" size="lg">
      <div class="modal-sub">按模板导入银行流水，系统自动校验重复单号</div>
      <div class="import-steps">
        <div class="import-step">
          <div class="import-step__idx">1</div>
          <div class="import-step__body">
            <div class="import-step__title">下载到款导入模板</div>
            <div class="import-step__desc">模板含到款日期、付款方名称、金额、收款账户、摘要五个必填列</div>
          </div>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadTemplate">下载模板</button>
        </div>
        <div class="import-step">
          <div class="import-step__idx">2</div>
          <div class="import-step__body">
            <div class="import-step__title">选择填好的文件</div>
            <div class="import-step__desc">{{ importFile ? `已选择：${importFile}` : '支持 .xlsx / .xls，单次不超过 500 行' }}</div>
          </div>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="pickFile">选择文件</button>
        </div>
        <div class="import-step">
          <div class="import-step__idx">3</div>
          <div class="import-step__body">
            <div class="import-step__title">解析结果确认</div>
            <div class="import-step__desc">
              共 {{ importRows.length }} 行，可导入 {{ importableCount }} 行，重复 {{ dupCount }} 行（灰色行不可导入）
            </div>
          </div>
        </div>
      </div>
      <div class="pv-table-wrap" style="margin-top: 16px">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 40px"></th><th>到款日期</th><th>付款方</th><th class="pv-num">到款金额</th><th>收款账户</th><th>摘要</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in importRows" :key="i" :class="{ 'row-muted': r.dup }">
              <td>
                <input v-model="r.checked" type="checkbox" class="row-check" :disabled="r.dup" aria-label="选择该行" />
              </td>
              <td class="pv-num">{{ r.date }}</td>
              <td>
                <div class="pv-cell__main">{{ finance.customerById(r.customerId)?.name || '—' }}</div>
                <div v-if="r.dup" class="pv-cell__sub text-danger">{{ r.dupNote || '同客户、同日期、同金额的到款已存在' }}</div>
              </td>
              <td class="pv-num">{{ money(r.amount) }}</td>
              <td>{{ r.bank }}</td>
              <td>{{ r.summary || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        系统按「同客户 + 到款日期 + 到款金额」自动判重，重复行不可导入；导入后到款进入待认领状态，由客服在「到款认领」中匹配发票。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmImport">确认导入</button>
      </template>
    </UiModal>

    <!-- 单笔录入 -->
    <UiModal v-model="manualVisible" title="单笔录入到款">
      <div class="modal-sub">用于银行流水未覆盖的到款，如客户预付款、跨行到账</div>
      <div class="pv-form-grid">
        <label class="ui-field pv-span-2">
          <span class="ui-field__label ui-field__label--required">付款方</span>
          <select v-model="manualForm.customerId" class="ui-select">
            <option v-for="c in finance.customers" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">到款日期</span>
          <input v-model="manualForm.date" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">到款金额（元）</span>
          <input v-model.number="manualForm.amount" type="number" class="ui-input" placeholder="请输入到款金额" />
        </label>
        <label class="ui-field pv-span-2">
          <span class="ui-field__label ui-field__label--required">收款账户</span>
          <input v-model="manualForm.bank" class="ui-input" placeholder="如 招商银行上海分行 · 1219****901" />
        </label>
        <label class="ui-field pv-span-2">
          <span class="ui-field__label">摘要</span>
          <input v-model="manualForm.summary" class="ui-input" placeholder="如 9 月服务费预付款" />
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="manualVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveManual">确认录入</button>
      </template>
    </UiModal>

    <!-- 到款详情 -->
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

    <UiModal v-model="confirmVisible" title="删除到款单">
      <div class="ui-text">{{ confirmText }}</div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 12px">
        删除后客服将看不到该笔到款，也就不再能认领；如只是信息有误，建议删除后重新导入。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="runRemove">确认删除</button>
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
const filteredTotal = computed(() => filtered.value.reduce((s, p) => s + (Number(p.amount) || 0), 0))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const stats = computed(() => {
  const month = finance.payments.filter((p) => p.date.startsWith('2026-12'))
  const open = finance.payments.filter((p) => !p.flag && remainOf(p) > 0.005)
  return {
    month: month.reduce((s, p) => s + p.amount, 0),
    pending: open.reduce((s, p) => s + remainOf(p), 0),
    claimed: finance.payments.reduce((s, p) => s + finance.claimedOfPay(p), 0),
    flagged: finance.payments.filter((p) => !!p.flag).length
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

// 导入
const importVisible = ref(false)
const importFile = ref('')
const importRows = ref([])

function baseImportRows() {
  return [
    { date: '2026-12-13', customerId: 'C02', amount: 268000, bank: '中国银行北京分行 · 3410****220', summary: '10 月外包服务尾款', dup: false, checked: true, dupNote: '' },
    { date: '2026-12-13', customerId: 'C11', amount: 145000, bank: '中国银行武汉分行 · 2211****906', summary: '人事代理服务费', dup: false, checked: true, dupNote: '' },
    { date: '2026-12-10', customerId: 'C02', amount: 500000, bank: '中国银行北京分行 · 3410****220', summary: '预付款（重复流水）', dup: false, checked: true, dupNote: '' }
  ]
}
function markDuplicates() {
  const seen = []
  importRows.value.forEach((r) => {
    const hit = finance.payments.find(
      (p) => p.customerId === r.customerId && p.date === r.date && Math.abs(p.amount - r.amount) <= 0.005
    )
    const dupInFile = seen.some((x) => x.customerId === r.customerId && x.date === r.date && Math.abs(x.amount - r.amount) <= 0.005)
    seen.push({ customerId: r.customerId, date: r.date, amount: r.amount })
    r.dup = !!hit || dupInFile
    r.dupNote = hit ? `与 ${hit.no} 重复（同客户、同日期、同金额）` : dupInFile ? '与本次导入的上一行重复' : ''
    if (r.dup) r.checked = false
  })
}
const dupCount = computed(() => importRows.value.filter((r) => r.dup).length)
const importableCount = computed(() => importRows.value.filter((r) => !r.dup).length)

function openImport() {
  importFile.value = ''
  importRows.value = baseImportRows()
  markDuplicates()
  importVisible.value = true
}
function downloadTemplate() {
  toastOk('模板已下载：到款导入模板.xlsx')
}
function pickFile() {
  importFile.value = '银行流水_20261214.xlsx'
  toastInfo(`已选择文件：${importFile.value}`)
}
function confirmImport() {
  const rows = importRows.value.filter((r) => r.checked && !r.dup)
  if (!rows.length) return toastErr('请至少选择一行可导入的到款')
  rows.forEach((r) => {
    finance.addPayment({
      customerId: r.customerId,
      date: r.date,
      amount: Number(r.amount),
      currency: 'CNY',
      bank: r.bank,
      source: '银行流水导入',
      summary: r.summary,
      fileName: importFile.value || '银行流水_20261214.xlsx'
    })
  })
  importVisible.value = false
  page.value = 1
  toastOk(`已导入 ${rows.length} 笔到款，客服可在「到款认领」中匹配账单`)
}

// 单笔录入
const manualVisible = ref(false)
const manualForm = reactive({ customerId: 'C01', date: '', amount: null, bank: '', summary: '' })
function openManual() {
  manualForm.customerId = 'C01'
  manualForm.date = new Date().toISOString().slice(0, 10)
  manualForm.amount = null
  manualForm.bank = '招商银行上海分行 · 1219****901'
  manualForm.summary = ''
  manualVisible.value = true
}
function saveManual() {
  const amount = Number(manualForm.amount)
  if (!manualForm.customerId) return toastErr('请选择付款方')
  if (!manualForm.date) return toastErr('请选择到款日期')
  if (!amount || amount <= 0) return toastErr('请输入大于 0 的到款金额')
  if (!manualForm.bank.trim()) return toastErr('请填写收款账户')
  finance.addPayment({
    customerId: manualForm.customerId,
    date: manualForm.date,
    amount,
    currency: 'CNY',
    bank: manualForm.bank.trim(),
    source: '手工录入',
    summary: manualForm.summary.trim()
  })
  toastOk(`已录入到款 ${moneyC(amount)}，等待客服认领`)
  manualVisible.value = false
  page.value = 1
}

// 详情 / 删除
const detailVisible = ref(false)
const active = ref(null)
function openDetail(p) {
  active.value = p
  detailVisible.value = true
}
function canRemove(p) {
  return !p.flag && finance.claimedOfPay(p) <= 0.005
}
const confirmVisible = ref(false)
const confirmText = ref('')
let removeTarget = null
function askRemove(p) {
  removeTarget = p
  confirmText.value = `确定删除 ${p.no}（${finance.customerById(p.customerId)?.name || '—'} · ${moneyC(p.amount)}）？`
  confirmVisible.value = true
}
function runRemove() {
  if (removeTarget) {
    const ok = finance.removePayment(removeTarget.no)
    if (!ok) {
      toastErr('已认领或已处置的到款不能删除')
    } else {
      toastOk(`已删除 ${removeTarget.no}`)
    }
  }
  confirmVisible.value = false
}
function exportList() {
  toastInfo(`已导出到款单_${new Date().toISOString().slice(0, 10)}.xlsx`)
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
.date-range span {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.4);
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
.link-danger {
  color: var(--palette-error-6);
}
.text-danger {
  color: var(--palette-error-6);
}
.muted {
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
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.record-empty {
  padding: 24px 0;
  text-align: center;
}
.import-steps {
  display: grid;
  gap: 10px;
}
.import-step {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
  background: var(--palette-neutral-1, #fafafa);
}
.import-step__idx {
  flex: none;
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}
.import-step__body {
  flex: 1;
  min-width: 0;
}
.import-step__title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.85);
}
.import-step__desc {
  margin-top: 2px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}
.row-check {
  width: 15px;
  height: 15px;
  cursor: pointer;
}
.row-muted {
  opacity: 0.55;
  background: var(--palette-neutral-1, #fafafa);
}
.row-muted .row-check {
  cursor: not-allowed;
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
