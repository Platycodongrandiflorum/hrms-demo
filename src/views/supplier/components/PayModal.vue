<template>
  <UiModal :model-value="modelValue" title="付款" size="lg" @update:model-value="close">
    <template v-if="bill">
      <div class="sp-pay-summary">
        <div class="sp-pay-summary__item">应付金额<b>{{ moneySC(st.net) }}</b></div>
        <div class="sp-pay-summary__item">已付累计<b>{{ moneySC(st.paid) }}</b></div>
        <div class="sp-pay-summary__item">待付<b>{{ moneySC(Math.max(0, st.remain)) }}</b></div>
        <div class="sp-pay-summary__item">账单状态<b>{{ bill.status }}</b></div>
      </div>

      <div class="sp-mb">
        <div class="sp-sub-title" style="margin-bottom: 6px">历史付款记录</div>
        <div v-if="history.length" class="sp-desc-rows">
          <div v-for="x in history" :key="x.id" class="sp-desc-row">
            <span class="sp-desc-row__k">{{ x.id }} · {{ x.payAt }} · {{ x.way }}</span>
            <span class="sp-desc-row__v">{{ moneySC(x.amount) }}</span>
          </div>
        </div>
        <div v-else class="sp-muted">尚无付款记录</div>
      </div>

      <div class="form-section">
        <div class="form-section__title">本次付款信息</div>
        <div class="form-section__grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">本次付款</label>
            <input
              v-model="form.amount"
              type="number"
              min="0"
              step="0.01"
              class="ui-input"
              :class="{ 'ui-input--error': error }"
              placeholder="可小于待付金额"
            />
            <div v-if="error" class="ui-field__error">{{ error }}</div>
            <div v-else class="sp-muted" style="margin-top: 4px">默认为待付全额；小于待付即为部分付款</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">付款方式</label>
            <select v-model="form.way" class="ui-select">
              <option v-for="w in PAY_WAYS" :key="w" :value="w">{{ w }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">付款日期</label>
            <input v-model="form.payAt" type="date" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">付款账户</label>
            <select v-model="form.account" class="ui-select">
              <option v-for="a in PAY_ACCOUNTS" :key="a" :value="a">{{ a }}</option>
            </select>
          </div>
        </div>
        <div class="soft-box sp-mt">
          <template v-if="willClose">
            付款后累计将变为 <b>{{ moneySC(st.net) }}</b> / {{ moneySC(st.net) }}，状态转为「已结清」。
          </template>
          <template v-else>
            付款后累计将变为 <b>{{ moneySC(st.paid + validAmt) }}</b> / {{ moneySC(st.net) }}，剩余 <b class="sp-money-danger">{{ moneySC(Math.max(0, st.net - st.paid - validAmt)) }}</b> 待补付，状态保持「待付款」。
          </template>
        </div>
      </div>

      <div class="info-banner info-banner--warning sp-mt">
        <span class="info-banner__ico">!</span>
        <span>付款后不可撤回，只能红冲或追款。未取票不影响付款，但会影响进项税抵扣，付完请及时催票。</span>
      </div>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="close">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="submit">确认付款</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useSupplierStore } from '@/stores/supplier'
import { PAY_WAYS, PAY_ACCOUNTS } from '@/data/supplier'
import { today } from '@/utils/bizFormat'
import { toastOk, toastErr } from '@/utils/toast'
import { moneySC } from '../shared'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  billId: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'paid'])

const store = useSupplierStore()
const error = ref('')
const paidFlag = ref(false)

const form = reactive({
  amount: '',
  way: '对公转账',
  payAt: today(),
  account: PAY_ACCOUNTS[0]
})

const bill = computed(() => store.payableById(props.billId))
const st = computed(() => store.payStateOf(props.billId))
const history = computed(() => store.payOfBill(props.billId).filter((x) => x.status === '已付'))
const validAmt = computed(() => {
  const v = Number(form.amount)
  return Number.isFinite(v) && v > 0 ? v : 0
})
const willClose = computed(() => st.value.paid + validAmt.value >= st.value.net - 0.005)

watch(
  () => [props.modelValue, props.billId],
  ([open]) => {
    if (!open) {
      paidFlag.value = false
      return
    }
    const state = store.payStateOf(props.billId)
    form.amount = String(Math.max(0, state.remain))
    form.way = '对公转账'
    form.payAt = today()
    form.account = PAY_ACCOUNTS[0]
    error.value = ''
  },
  { immediate: true }
)

function close() {
  emit('update:modelValue', false)
}

function submit() {
  error.value = ''
  const amt = Number(form.amount)
  if (!Number.isFinite(amt) || amt <= 0) {
    error.value = '付款金额必须大于 0'
    toastErr('付款金额必须大于 0')
    return
  }
  if (amt > st.value.remain + 0.005) {
    error.value = `本次付款不能超过待付 ${moneySC(st.value.remain)}`
    toastErr(`本次付款不能超过待付 ${moneySC(st.value.remain)}`)
    return
  }
  const res = store.payBill(props.billId, {
    amount: amt,
    way: form.way,
    payAt: form.payAt || today(),
    account: form.account
  })
  if (!res.ok) {
    if (res.field === 'amount') error.value = res.msg
    toastErr(res.msg || '付款失败')
    return
  }
  paidFlag.value = true
  if (res.closed) {
    toastOk(`付款成功 ${moneySC(amt)}，付款单 ${res.payment.id}，该账单已结清`)
  } else {
    toastOk(`付款成功 ${moneySC(amt)}，付款单 ${res.payment.id}，剩余 ${moneySC(res.remain)} 待补付`)
  }
  emit('paid', res)
  close()
}
</script>
