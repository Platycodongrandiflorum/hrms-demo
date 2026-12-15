<template>
  <div>
    <PageHead title="资金台账">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('账龄及资金台账导出任务已生成')">导出账龄</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openRecharge">充值登记</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 14px">
      <p class="pv-section__title" style="margin-top: 0">一、客户预收</p>
      <p class="pv-section__hint">客户预收是负债不是收入；消耗时按履约冲减。余额低于 5 万元触发预警。</p>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>客户</th>
              <th class="pv-num">期初</th>
              <th class="pv-num">本期充值</th>
              <th class="pv-num">本期消耗</th>
              <th class="pv-num">期末余额</th>
              <th class="pv-num">授信额度</th>
              <th>预警</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in store.prepay" :key="p.customerId">
              <td class="pv-strong">{{ clientName(p.customerId) }}</td>
              <td class="pv-num">{{ money0(p.begin) }}</td>
              <td class="pv-num">{{ money0(p.add) }}</td>
              <td class="pv-num">{{ money0(p.use) }}</td>
              <td class="pv-num pv-strong">{{ money0(balance(p)) }}</td>
              <td class="pv-num">{{ money0(credit(p.customerId)) }}</td>
              <td><UiTag :text="balance(p) < 50000 ? '余额不足' : '正常'" :type="balance(p) < 50000 ? 'error' : 'success'" /></td>
            </tr>
            <tr v-if="!store.prepay.length"><td colspan="7" class="pv-empty-cell">暂无客户预收记录</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: 14px">
      <p class="pv-section__title" style="margin-top: 0">二、供应商应付</p>
      <p class="pv-section__hint">供应商应付与客户应收分账管理；付款单推送财务中心，本模块不记账、不生成凭证。</p>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>供应商</th>
              <th>业务线</th>
              <th class="pv-num">本期发生</th>
              <th class="pv-num">已付</th>
              <th class="pv-num">应付余额</th>
              <th>账期</th>
              <th>结算方式</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in supplierRows" :key="s.name">
              <td class="pv-strong">{{ s.name }}</td>
              <td><UiTag :text="s.line" type="primary" /></td>
              <td class="pv-num">{{ money0(s.occurred) }}</td>
              <td class="pv-num">{{ money0(s.paid) }}</td>
              <td class="pv-num pv-strong">{{ money0(s.rest) }}</td>
              <td>{{ s.term }}</td>
              <td>{{ s.settle }}</td>
              <td>
                <div class="pv-ops">
                  <button v-if="s.rest > 0" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPay(s)">发起付款</button>
                  <span v-else class="pv-muted">已结清</span>
                </div>
              </td>
            </tr>
            <tr v-if="!supplierRows.length"><td colspan="8" class="pv-empty-cell">暂无供应商应付</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="ui-card">
      <p class="pv-section__title" style="margin-top: 0">三、资金流水</p>
      <p class="pv-section__hint">登记客户充值与供应商付款后自动写入流水，按发生顺序倒序展示。</p>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>流水号</th>
              <th>类型</th>
              <th>对象</th>
              <th class="pv-num">金额</th>
              <th>日期</th>
              <th>银行流水号 / 付款账户</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in pageRows" :key="f.id">
              <td class="pv-strong">{{ f.id }}</td>
              <td><UiTag :text="f.type" :type="f.type === '客户充值' ? 'success' : 'primary'" /></td>
              <td>{{ f.type === '客户充值' ? clientName(f.customerId) : f.vendor }}</td>
              <td class="pv-num pv-strong">{{ money0(f.amount) }}</td>
              <td>{{ f.date }}</td>
              <td>{{ f.type === '客户充值' ? (f.bankSerial || '—') : (f.bankAccount || '—') }}</td>
              <td>{{ f.note || '—' }}</td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="7" class="pv-empty-cell">暂无资金流水，点击「充值登记」或「发起付款」后生成</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="store.fundLogs.length" />
    </div>

    <!-- 充值登记 -->
    <UiModal v-model="rechargeOpen" title="充值登记" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">客户</span>
          <select v-model="rechargeForm.customerId" class="ui-select">
            <option v-for="p in store.prepay" :key="p.customerId" :value="p.customerId">{{ clientName(p.customerId) }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">充值金额</span>
          <input v-model="rechargeForm.amount" type="number" class="ui-input" placeholder="如：100000" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">到账日期</span>
          <input v-model="rechargeForm.date" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">银行流水号</span>
          <input v-model="rechargeForm.bankSerial" class="ui-input" placeholder="如：BOC-20261111-001" />
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">备注</span>
          <input v-model="rechargeForm.note" class="ui-input" placeholder="选填，如：2026 年度福利预付款" />
        </label>
      </div>
      <p v-if="rechargePrepay" class="pv-section__hint" style="margin-top: 8px">
        当前期末余额 {{ money0(balance(rechargePrepay)) }}；本次入账后余额 {{ money0(balance(rechargePrepay) + (Number(rechargeForm.amount) || 0)) }}。
      </p>
      <div class="pv-note" style="margin-top: 8px">充值进客户预收池，是负债不是收入；消耗时按履约冲减。</div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="rechargeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRecharge">确认入账</button>
      </template>
    </UiModal>

    <!-- 发起付款 -->
    <UiModal v-model="payOpen" :title="payTarget ? `发起付款 · ${payTarget.name}` : '发起付款'" size="lg">
      <template v-if="payTarget">
        <div class="ui-desc pv-kv pv-kv--2" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value">{{ payTarget.term }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结算方式</div><div class="ui-desc__value">{{ payTarget.settle }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">本期发生</div><div class="ui-desc__value">{{ money0(payTarget.occurred) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已付 / 应付余额</div><div class="ui-desc__value">{{ money0(payTarget.paid) }} / <b>{{ money0(payTarget.rest) }}</b></div></div>
        </div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">本次付款金额</span>
            <input v-model="payForm.amount" type="number" class="ui-input" placeholder="按应付余额" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">付款账户</span>
            <select v-model="payForm.bankAccount" class="ui-select">
              <option>基本户 · 招商银行</option>
              <option>一般户 · 工商银行</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">付款日期</span>
            <input v-model="payForm.date" type="date" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">备注</span>
            <input v-model="payForm.note" class="ui-input" placeholder="选填，如：2026-11 月结" />
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">付款单推送财务中心；本模块不记账、不生成凭证。付款后可抵扣本期供应商应付。</div>
      </template>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="payOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPay">推送付款单</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import { useWelfareStore } from '@/stores/welfare'
import { money0, todayStr } from '../status'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const err = ref('')
const page = ref(1)
const size = ref(10)
const clientName = (id) => store.clientById(id)?.short || '—'
const balance = (p) => p.begin + p.add - p.use
function credit(customerId) {
  return store.contracts.find((c) => c.customerId === customerId)?.credit || 0
}

const supplierRows = computed(() =>
  store.suppliers.map((s) => {
    const comms = store.commissions.filter((c) => c.vendor === s.name)
    const occurred = comms.reduce((n, c) => n + c.base, 0)
    const commPaid = comms.filter((c) => c.state === '已支付').reduce((n, c) => n + c.base, 0)
    const logPaid = store.fundLogs
      .filter((f) => f.type === '供应商付款' && f.vendor === s.name)
      .reduce((n, f) => n + (Number(f.amount) || 0), 0)
    const paid = Math.min(occurred, Math.max(commPaid, logPaid))
    return { ...s, occurred, paid, rest: Math.max(0, occurred - paid) }
  })
)

const prepayTotal = computed(() => store.prepay.reduce((s, p) => s + balance(p), 0))
const supplierRestTotal = computed(() => supplierRows.value.reduce((s, x) => s + x.rest, 0))
const logPaidTotal = computed(() => store.fundLogs.filter((f) => f.type === '供应商付款').reduce((s, f) => s + f.amount, 0))
const logRechargeTotal = computed(() => store.fundLogs.filter((f) => f.type === '客户充值').reduce((s, f) => s + f.amount, 0))
const statItems = computed(() => [
  { label: '客户预收余额', value: money0(prepayTotal.value), foot: `授信总额 ${money0(store.contracts.reduce((s, c) => s + (c.credit || 0), 0))}`, tone: 'primary' },
  { label: '供应商应付余额', value: money0(supplierRestTotal.value), foot: `本期发生 ${money0(supplierRows.value.reduce((s, x) => s + x.occurred, 0))}`, tone: supplierRestTotal.value ? 'warn' : '' },
  { label: '本期登记充值', value: money0(logRechargeTotal.value), foot: `${store.fundLogs.filter((f) => f.type === '客户充值').length} 笔` },
  { label: '本期付款', value: money0(logPaidTotal.value), foot: `${store.fundLogs.filter((f) => f.type === '供应商付款').length} 笔` }
])

const pageRows = computed(() => store.fundLogs.slice((page.value - 1) * size.value, page.value * size.value))

/* ---------- 充值 ---------- */
const rechargeOpen = ref(false)
const rechargeForm = reactive({ customerId: 'C-01', amount: '', date: todayStr(), bankSerial: '', note: '' })
const rechargePrepay = computed(() => store.prepay.find((p) => p.customerId === rechargeForm.customerId))
function openRecharge() {
  Object.assign(rechargeForm, {
    customerId: store.prepay[0]?.customerId || 'C-01',
    amount: '',
    date: todayStr(),
    bankSerial: '',
    note: ''
  })
  err.value = ''
  rechargeOpen.value = true
}
function submitRecharge() {
  const n = Number(rechargeForm.amount) || 0
  if (n <= 0) { err.value = '充值金额必须大于 0'; return }
  if (!rechargeForm.date) { err.value = '请选择到账日期'; return }
  if (!rechargeForm.bankSerial.trim()) { err.value = '请填写银行流水号'; return }
  store.recharge(rechargeForm.customerId, n, {
    date: rechargeForm.date,
    bankSerial: rechargeForm.bankSerial.trim(),
    note: rechargeForm.note.trim()
  })
  const p = store.prepay.find((x) => x.customerId === rechargeForm.customerId)
  rechargeOpen.value = false
  toastOk(`已登记充值 ${money0(n)}，${clientName(rechargeForm.customerId)} 期末余额 ${money0(p ? balance(p) : 0)}`)
}

/* ---------- 付款 ---------- */
const payOpen = ref(false)
const payTarget = ref(null)
const payForm = reactive({ amount: '', bankAccount: '基本户 · 招商银行', date: todayStr(), note: '' })
function openPay(row) {
  payTarget.value = row
  Object.assign(payForm, {
    amount: row.rest,
    bankAccount: '基本户 · 招商银行',
    date: todayStr(),
    note: ''
  })
  err.value = ''
  payOpen.value = true
}
function submitPay() {
  if (!payTarget.value) return
  const n = Number(payForm.amount) || 0
  if (n <= 0) { err.value = '付款金额必须大于 0'; return }
  if (n > payTarget.value.rest) { err.value = `付款金额不能超过应付余额 ${money0(payTarget.value.rest)}`; return }
  if (!payForm.date) { err.value = '请选择付款日期'; return }
  const ok = store.paySupplier(payTarget.value.name, n, {
    date: payForm.date,
    bankAccount: payForm.bankAccount,
    note: payForm.note.trim()
  })
  if (!ok) { err.value = '付款金额必须大于 0'; return }
  payOpen.value = false
  toastOk(`付款单已推送财务中心：${payTarget.value.name} ${money0(n)}`)
}
</script>

<style scoped>
.pv-muted {
  color: #8c8c8c;
  font-size: 12px;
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
