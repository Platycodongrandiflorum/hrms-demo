<template>
  <div>
    <SpPageHead desc="付款单与账单是多对多：一笔付款可合并同供应商多张账单，一张账单也可分多次付。所以「已付」必须累计求和，不能读单值付款日期——否则部分付款一付完，账面就变成已结清。">
      <template #title>
        供应商付款
        <span class="sp-head-sub">只付已核对通过的</span>
      </template>
      <button type="button" class="ui-btn ui-btn--default" @click="openFail">付款失败 / 退回处理</button>
      <button type="button" class="ui-btn ui-btn--default" @click="doExport">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="doBatch">生成付款单</button>
    </SpPageHead>

    <div class="sp-statline">
      <div class="sp-statline__item">
        <span class="sp-statline__k">应付合计</span>
        <span class="sp-statline__v sp-statline__v--primary">{{ moneySC(agg.net) }}</span>
        <span class="sp-statline__foot">{{ pool.length }} 张在付款池</span>
      </div>
      <div class="sp-statline__item">
        <span class="sp-statline__k">已付累计</span>
        <span class="sp-statline__v">{{ moneySC(agg.paid) }}</span>
        <span class="sp-statline__foot">按付款单累计求和</span>
      </div>
      <div class="sp-statline__item">
        <span class="sp-statline__k">待付</span>
        <span class="sp-statline__v" :class="{ 'sp-statline__v--warn': agg.remain > 0.005 }">{{ moneySC(agg.remain) }}</span>
        <span class="sp-statline__foot">{{ remainCount }} 张未结清</span>
      </div>
      <div class="sp-statline__item">
        <span class="sp-statline__k">部分付款</span>
        <span class="sp-statline__v">{{ agg.partial }} 张</span>
        <span class="sp-statline__foot">已付一部分，仍需补付</span>
      </div>
      <div class="sp-statline__item">
        <span class="sp-statline__k">已结清</span>
        <span class="sp-statline__v">{{ agg.done }} 张</span>
        <span class="sp-statline__foot">待付为 0</span>
      </div>
    </div>

    <div class="sp-chip-row">
      <span class="sp-muted" style="margin-right: 4px">付款状态</span>
      <button
        v-for="c in chips"
        :key="c.key"
        type="button"
        class="ui-tag ui-tag--checkable"
        :class="filter === c.key ? 'ui-tag--primary' : 'ui-tag--outline'"
        @click="pickFilter(c.key)"
      >{{ c.label }} · {{ c.n }}</button>
    </div>

    <div class="sp-hint">
      <span class="sp-hint__ico">i</span>
      <span>差异未裁决 = 应付金额未定 = 不能付。差异清掉、金额锁定后才会从「核对」流到这一页。</span>
    </div>

    <div class="sp-card sp-mb" style="padding: 12px 14px">
      <div class="sp-filter-grid">
        <div class="pv-filter" style="flex: 1 1 260px">
          <span class="pv-filter__label">账单号 / 供应商 / 账期</span>
          <input v-model="kwDraft" class="ui-input pv-filter__ctrl" style="width: 100%" placeholder="账单号、供应商名称" @keyup.enter="applyKw" />
        </div>
        <button type="button" class="ui-btn ui-btn--primary" @click="applyKw">查询</button>
        <button type="button" class="ui-btn ui-btn--soft" @click="resetKw">重置</button>
      </div>
    </div>

    <div class="sp-card">
      <div class="sp-card__head">
        <span class="sp-card__title">{{ listTitle }}</span>
        <span class="sp-card__extra">{{ filtered.length }} 张 · 待付 {{ moneySC(listRemain) }}</span>
      </div>
      <div class="sp-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>账单号</th>
              <th>供应商 / 账期</th>
              <th class="num">应付</th>
              <th class="num">已付累计</th>
              <th class="num">待付</th>
              <th>到期日</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in pageRows" :key="row.p.id">
              <td class="cell-nowrap">
                <div class="sp-cell-main sp-strong">{{ row.p.id }}</div>
                <div class="sp-cell-sub">{{ row.p.paymentNo ? '付款单 ' + row.p.paymentNo : '未生成付款单' }}</div>
              </td>
              <td>
                <div class="sp-cell-main sp-strong">{{ row.p.vendorName }}</div>
                <div class="sp-cell-sub">{{ row.p.month }} · {{ row.p.source }}<span v-if="!isArchived(row.p)" class="sp-muted-danger"> · 未归档不可付款</span></div>
              </td>
              <td class="num sp-num sp-strong">{{ moneySC(row.s.net) }}</td>
              <td class="num">
                <div class="sp-num">{{ moneySC(row.s.paid) }}</div>
                <div class="sp-progress" style="width: 56px; margin: 4px 0 0 auto" :title="'已付 ' + moneySC(row.s.paid) + ' / 应付 ' + moneySC(row.s.net)">
                  <div class="sp-progress__bar sp-progress__bar--ok" :style="{ width: paidPct(row.s) }"></div>
                </div>
              </td>
              <td class="num sp-num" :class="{ 'sp-strong': row.s.remain > 0.005 }">
                {{ row.s.remain > 0.005 ? moneySC(row.s.remain) : '0.00' }}
              </td>
              <td class="cell-nowrap">{{ row.p.dueDate || '—' }}</td>
              <td><SpTag :text="row.tag" :type="tagType(row.tag)" /></td>
              <td class="cell-nowrap">
                <span class="sp-ops">
                  <template v-if="!isArchived(row.p)">
                    <span class="sp-muted-danger">未归档，不可付款</span>
                  </template>
                  <template v-else-if="row.tag === '付款失败'">
                    <button type="button" class="ui-btn ui-btn--link sp-link-danger" @click="doRetry(row.p.id)">重试</button>
                  </template>
                  <template v-else-if="row.s.remain > 0.005">
                    <button type="button" class="ui-btn ui-btn--link" @click="openPay(row.p.id)">{{ row.s.paid > 0 ? '补付' : '付款' }}</button>
                  </template>
                  <span v-else class="sp-muted">—</span>
                  <span style="color: #d9d9d9">|</span>
                  <button type="button" class="ui-btn ui-btn--link" @click="openRecords(row.p.id)">付款记录</button>
                </span>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="8"><div class="pv-empty-cell">没有符合条件的账单，切换状态或清空关键词后重试</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 付款记录 -->
    <UiModal v-model="recordsOpen" title="付款记录" size="lg">
      <template v-if="recordsBill">
        <div class="sp-muted sp-mb">{{ recordsBill.id }} · {{ recordsBill.vendorName }} · {{ recordsBill.month }}</div>
        <div class="desc-grid desc-grid--3 sp-mb">
          <div class="desc-item"><div class="desc-item__label">应付金额</div><div class="desc-item__value sp-num">{{ moneySC(recState.net) }}</div></div>
          <div class="desc-item"><div class="desc-item__label">已付累计</div><div class="desc-item__value sp-num">{{ moneySC(recState.paid) }}</div></div>
          <div class="desc-item"><div class="desc-item__label">待付</div><div class="desc-item__value sp-num">{{ moneySC(Math.max(0, recState.remain)) }}</div></div>
          <div class="desc-item"><div class="desc-item__label">付款状态</div><div class="desc-item__value"><SpTag :text="recordsTag" :type="tagType(recordsTag)" /></div></div>
          <div class="desc-item"><div class="desc-item__label">到期日</div><div class="desc-item__value sp-num">{{ recordsBill.dueDate || '—' }}</div></div>
          <div class="desc-item"><div class="desc-item__label">账单状态</div><div class="desc-item__value"><SpTag :text="recordsBill.status" /></div></div>
        </div>
        <div v-if="recordsList.length" class="sp-table-wrap">
          <table class="mini-table">
            <thead>
              <tr>
                <th>付款单号</th>
                <th class="num">金额</th>
                <th>付款日期</th>
                <th>方式</th>
                <th>经办</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="x in recordsList" :key="x.id">
                <td>{{ x.id }}<div v-if="x.serial" class="sp-cell-sub">流水 {{ x.serial }}</div></td>
                <td class="num sp-num">{{ moneySC(x.amount) }}</td>
                <td>{{ x.payAt }}</td>
                <td>{{ x.way }}</td>
                <td>{{ x.operator }}</td>
                <td>
                  <SpTag :text="x.status" />
                  <div v-if="x.failReason" class="sp-cell-sub">{{ x.failReason }}{{ x.failNote ? ' · ' + x.failNote : '' }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="info-banner">
          <span class="info-banner__ico">i</span>
          <span>还没有付款记录，点「付款」生成第一笔。</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="recordsOpen = false">关闭</button>
        <button v-if="recordsBill" type="button" class="ui-btn ui-btn--primary" @click="goBill(recordsBill.id)">查看账单详情</button>
      </template>
    </UiModal>

    <!-- 付款失败 / 退回处理 -->
    <UiModal v-model="failOpen" title="付款失败 / 退回处理" size="lg">
      <div class="sp-muted sp-mb">退回的钱必须能追到原付款单，否则账面会多出一笔已付</div>
      <div class="sp-muted sp-mb">失败原因决定后续动作：账户信息错 → 改档案重付；对方拒收 → 转争议；我方撤销 → 付款单作废并释放账单。</div>
      <template v-if="eligibleBills.length">
        <div class="form-section__grid">
          <div class="ui-field span2">
            <label class="ui-field__label ui-field__label--required">退回账单</label>
            <select v-model="failForm.billId" class="ui-select">
              <option v-for="x in eligibleBills" :key="x.p.id" :value="x.p.id">{{ x.p.id }} · {{ x.p.vendorName }} · 已付 {{ moneySC(x.paid) }} · {{ x.p.status }}</option>
            </select>
            <div class="sp-muted" style="margin-top: 3px">登记后退回账单的已付付款单置为「失败」，账单标记「付款失败」，可重试后重新发起付款</div>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label ui-field__label--required">失败原因</label>
            <select v-model="failForm.reason" class="ui-select">
              <option v-for="r in FAIL_REASONS" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">处理说明</label>
            <input v-model="failForm.note" class="ui-input" placeholder="如：账号少一位，已通知供应商更正" />
          </div>
        </div>
        <div v-if="failError" class="sp-form-error">{{ failError }}</div>
      </template>
      <div v-else class="info-banner info-banner--warning">
        <span class="info-banner__ico">!</span>
        <span>当前付款池中没有已付款的账单可登记退回。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="failOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!eligibleBills.length" @click="submitFail">确定</button>
      </template>
    </UiModal>

    <PayModal v-model="payOpen" :bill-id="payBillId" />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import UiModal from '@/components/ui/UiModal.vue'
import UiPager from '@/components/ui/UiPager.vue'
import SpPageHead from '../components/SpPageHead.vue'
import SpTag from '../components/SpTag.vue'
import PayModal from '../components/PayModal.vue'
import { useSupplierStore } from '@/stores/supplier'
import { FAIL_REASONS } from '@/data/supplier'
import { toastOk, toastWarn } from '@/utils/toast'
import { moneySC, round2 } from '../shared'

const store = useSupplierStore()
const router = useRouter()

/* ------------------------------ 付款池与统计 ------------------------------ */
const pool = computed(() => store.payPoolList)
const poolRows = computed(() => pool.value.map((p) => {
  const s = store.payStateOf(p.id)
  const tag = store.payTagOf(p.id)
  return { p, s, tag }
}))
const agg = computed(() => {
  const o = { net: 0, paid: 0, remain: 0, partial: 0, fail: 0, done: 0 }
  poolRows.value.forEach(({ p, s }) => {
    o.net = round2(o.net + s.net)
    o.paid = round2(o.paid + s.paid)
    o.remain = round2(o.remain + Math.max(0, s.remain))
    if (s.state === '部分付款') o.partial += 1
    if (p.status === '付款失败') o.fail += 1
    if (s.remain <= 0.005) o.done += 1
  })
  return o
})
const remainCount = computed(() => poolRows.value.filter(({ s }) => s.remain > 0.005).length)

const filter = ref('待付')
const chips = computed(() => [
  { key: '', label: '全部', n: pool.value.length },
  { key: '待付', label: '待付', n: remainCount.value },
  { key: '部分付款', label: '部分付款', n: agg.value.partial },
  { key: '付款失败', label: '付款失败', n: agg.value.fail },
  { key: '已结清', label: '已结清', n: agg.value.done }
])
function pickFilter(k) {
  filter.value = k
  page.value = 1
}

const kwDraft = ref('')
const kw = ref('')
function applyKw() {
  kw.value = kwDraft.value.trim()
  page.value = 1
}
function resetKw() {
  kwDraft.value = ''
  kw.value = ''
  filter.value = '待付'
  page.value = 1
}

const filtered = computed(() => {
  const f = filter.value
  const k = kw.value
  return poolRows.value
    .filter(({ p, s, tag }) => {
      if (f === '待付' && !(s.remain > 0.005)) return false
      if (f === '部分付款' && tag !== '部分付款') return false
      if (f === '付款失败' && tag !== '付款失败') return false
      if (f === '已结清' && tag !== '已结清') return false
      if (k) {
        const hay = p.id + p.vendorName + (p.month || '')
        if (hay.indexOf(k) < 0) return false
      }
      return true
    })
    .slice()
    .sort((a, b) => b.s.remain - a.s.remain)
})
const listRemain = computed(() => round2(filtered.value.reduce((a, r) => a + Math.max(0, r.s.remain), 0)))
const listTitle = computed(() => {
  if (filter.value === '') return '全部账单'
  if (filter.value === '待付') return '待付账单'
  return filter.value
})

const page = ref(1)
const size = ref(10)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function paidPct(s) {
  if (!s.net) return '0%'
  const w = Math.max(0, Math.min(100, (s.paid / s.net) * 100))
  return w.toFixed(1) + '%'
}
function tagType(tag) {
  if (tag === '待付款') return 'primary'
  if (tag === '部分付款') return 'warning'
  if (tag === '付款失败') return 'error'
  if (tag === '已结清') return 'success'
  return ''
}

/* ------------------------------ 行内操作 ------------------------------ */
function isArchived(p) {
  return !!(p && p.supplierId && store.supplierById(p.supplierId))
}
const payOpen = ref(false)
const payBillId = ref('')
function openPay(id) {
  const p = store.payableById(id)
  if (!isArchived(p)) {
    toastWarn('供应商未归档，不允许进入付款流程')
    return
  }
  payBillId.value = id
  payOpen.value = true
}
function doRetry(id) {
  const res = store.retryPayment(id)
  if (!res.ok) {
    toastWarn(res.msg)
    return
  }
  toastOk('已重置为待付款，可重新发起')
}

/* 付款记录 */
const recordsOpen = ref(false)
const recordsBillId = ref('')
const recordsBill = computed(() => (recordsBillId.value ? store.payableById(recordsBillId.value) : null))
const recordsList = computed(() => (recordsBillId.value ? store.payOfBill(recordsBillId.value) : []))
const recState = computed(() => store.payStateOf(recordsBillId.value))
const recordsTag = computed(() => store.payTagOf(recordsBillId.value))
function openRecords(id) {
  recordsBillId.value = id
  recordsOpen.value = true
}
function goBill(id) {
  recordsOpen.value = false
  store.requestOpenBill(id, 'pay')
  router.push('/m/supplier/供应商账单')
}

/* ------------------------------ 顶部操作 ------------------------------ */
function doBatch() {
  const res = store.generatePaymentBatch()
  if (!res.count) {
    toastWarn('没有待生成付款单的已核对账单')
    return
  }
  toastOk(`已按供应商 + 账期生成付款批次，共 ${res.count} 张账单，合计 ${moneySC(res.amount)}，已转入待付款`)
  page.value = 1
}
function doExport() {
  toastOk(`已导出应付台账 ${pool.value.length} 张，含三单匹配与进项税列`)
}

/* 付款失败 / 退回处理 */
const failOpen = ref(false)
const failError = ref('')
const failForm = reactive({ billId: '', reason: FAIL_REASONS[0], note: '' })
const eligibleBills = computed(() => {
  const out = []
  store.payables.forEach((p) => {
    if (p.status === '已作废') return
    const paid = store.paidOf(p.id)
    if (paid > 0.005) out.push({ p, paid })
  })
  return out
})
function openFail() {
  failError.value = ''
  const first = eligibleBills.value[0]
  failForm.billId = first ? first.p.id : ''
  failForm.reason = FAIL_REASONS[0]
  failForm.note = ''
  failOpen.value = true
}
function submitFail() {
  failError.value = ''
  if (!failForm.billId) {
    failError.value = '请选择要登记退回的账单'
    return
  }
  const res = store.markPaymentFailed(failForm.billId, { reason: failForm.reason, note: failForm.note })
  if (!res.ok) {
    failError.value = res.msg
    toastWarn(res.msg)
    return
  }
  failOpen.value = false
  toastWarn(`已登记退回：原付款单置「失败」，账单 ${failForm.billId} 标记为付款失败，可重试后重新发起`)
}
</script>
