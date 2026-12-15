<template>
  <UiModal :model-value="modelValue" title="新建测评项目" size="2xl" @update:model-value="close">
    <div class="wiz">
      <div class="wiz__item" :class="{ 'is-active': step === 1, 'is-done': step > 1 }"><span class="wiz__idx">1</span>选择服务方案</div>
      <span class="wiz__line"></span>
      <div class="wiz__item" :class="{ 'is-active': step === 2, 'is-done': step > 2 }"><span class="wiz__idx">2</span>确认项目信息</div>
      <span class="wiz__line"></span>
      <div class="wiz__item" :class="{ 'is-active': step === 3 }"><span class="wiz__idx">3</span>选择量表与点数</div>
    </div>

    <!-- 第一步 -->
    <template v-if="step === 1">
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <p class="wiz-card__title">第一步 · 选择服务方案</p>
          <p class="wiz-card__sub">客户 → 合同 → 方案逐级收敛，方案多时也只需三次下拉</p>
          <div class="pv-form-grid">
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">客户</span>
              <select v-model="form.customerId" class="ui-select" @change="onCustomer">
                <option value="">请选择客户</option>
                <option v-for="c in customerOpts" :key="c.id" :value="c.id">{{ c.id }}　{{ c.name }}</option>
              </select>
              <span class="pv-muted-note">只列有人才测评合同的客户</span>
            </label>
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">合同</span>
              <select v-model="form.contractNo" class="ui-select" :disabled="!form.customerId" @change="onContract">
                <option value="">{{ form.customerId ? '请选择合同' : '请先选择客户' }}</option>
                <option v-for="ct in contractOpts" :key="ct.no" :value="ct.no">
                  {{ ct.no }}　{{ ct.business }} · {{ ct.status }} · 剩余 {{ money0(ct.amount - ct.used) }}
                </option>
              </select>
              <span class="pv-muted-note">只列该客户的人才测评合同</span>
            </label>
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">服务方案</span>
              <select v-model="form.planId" class="ui-select" :disabled="!form.contractNo">
                <option value="">{{ !form.contractNo ? '请先选择合同' : planOpts.length ? '请选择方案' : '该合同下无启用方案' }}</option>
                <option v-for="pl in planOpts" :key="pl.id" :value="pl.id">{{ pl.id }} {{ pl.version }}　{{ pl.name }}</option>
              </select>
              <span class="pv-muted-note">只列该合同下启用的人才测评方案</span>
            </label>
          </div>
          <div v-if="form.customerId && !contractOpts.length" class="ui-alert ui-alert--warning" style="margin-top: 10px">
            该客户尚无可用的人才测评合同（可能未签或已过期）。请先在商务合同新建或续签，不允许先建项目后补合同。
          </div>
          <div v-if="form.contractNo && !planOpts.length" class="ui-alert ui-alert--warning" style="margin-top: 10px">
            该合同下没有启用的人才测评方案。请先在服务方案中启用方案并配置计价，再回到此处立项。
          </div>
        </div>
      </div>

      <div v-if="plan" class="ui-card">
        <div class="ui-card__body">
          <p class="wiz-card__title">方案确认卡</p>
          <p class="wiz-card__sub">价格、税点、账期一律取方案快照，立项后调价不回溯</p>
          <div class="wiz-plan-head">
            <div>
              <div class="pv-cell__sub">{{ plan.id }} · {{ plan.version }} · {{ plan.code }}</div>
              <div class="pv-strong" style="font-size: 15px">{{ plan.name }}</div>
            </div>
            <div class="pv-ops">
              <UiTag :text="plan.status" :type="tagType(plan.status)" />
              <UiTag :text="planAvail.ok ? '可用' : '不可用'" :type="planAvail.ok ? 'success' : 'warning'" />
            </div>
          </div>
          <div class="ui-desc pv-kv pv-kv--4" style="margin: 10px 0">
            <div class="ui-desc__item"><div class="ui-desc__label">签约客户</div><div class="ui-desc__value">{{ plan.customerId }} {{ customerName(plan.customerId) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">业务负责人</div><div class="ui-desc__value">{{ plan.owner }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value">{{ plan.contractNo }} · {{ planAvail.ct?.status || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">合同剩余</div><div class="ui-desc__value">{{ money0(planAvail.left) }} / {{ money0(planAvail.ct?.amount) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">结算账期</div><div class="ui-desc__value">{{ plan.settleCycle }} · 税 {{ plan.taxRate }}% · {{ plan.invoiceEntity }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">起订 / 保底</div><div class="ui-desc__value">{{ plan.minQty }} 人次 · {{ plan.wholeFee ? money0(plan.wholeFee) + ' / 账期' : '不设整户保底' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">生效日期</div><div class="ui-desc__value">{{ plan.effective || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">已立项</div><div class="ui-desc__value">{{ plan.projects || 0 }} 个</div></div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>收费项</th><th>单位</th><th class="pv-num">销售价</th><th class="pv-num">成本价</th><th>说明</th></tr></thead>
              <tbody>
                <tr v-for="row in chargeRows" :key="row.key">
                  <td :style="row.indent ? 'padding-left: 24px; color: #595959' : ''">{{ row.label }}</td>
                  <td>{{ row.unit }}</td>
                  <td class="pv-num">{{ row.price }}</td>
                  <td class="pv-num">{{ row.cost }}</td>
                  <td>{{ row.note }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="plan.tiers && plan.tiers.length" class="pv-muted-note" style="margin-top: 8px">
            阶梯：{{ plan.tiers.map((t) => `${t.from}${t.to ? '–' + t.to : ' 以上'} → ${money(t.price)}`).join('　') }}（按 CH-01 量表人次分档）
          </p>
        </div>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 10px">{{ err }}</p>
    </template>

    <!-- 第二步 -->
    <template v-else-if="step === 2 && plan">
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <p class="wiz-card__title">方案带出（只读）</p>
          <p class="wiz-card__sub">客户、合同、价格、税点、账期一律取方案快照，本页不提供覆盖入口</p>
          <div class="ui-desc pv-kv pv-kv--4">
            <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ customerName(plan.customerId) }}（{{ plan.customerId }}）</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value">{{ plan.contractNo }} · {{ contract?.status || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">合同金额 / 剩余</div><div class="ui-desc__value">{{ money0(contract?.amount) }} / {{ money0((contract?.amount || 0) - (contract?.used || 0)) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ plan.id }} {{ plan.version }} · {{ plan.name }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">结算账期</div><div class="ui-desc__value">{{ plan.settleCycle }} · 税 {{ plan.taxRate }}% · {{ plan.invoiceEntity }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">起订量</div><div class="ui-desc__value">{{ plan.minQty }} 人次（计划人数低于此数将拦截）</div></div>
          </div>
        </div>
      </div>
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <p class="wiz-card__title">项目信息</p>
          <p class="wiz-card__sub">周期不得超出合同有效期（{{ contract?.start }} ~ {{ contract?.end }}）</p>
          <div class="pv-form-grid">
            <label class="ui-field" style="grid-column: span 2">
              <span class="ui-field__label ui-field__label--required">项目名称</span>
              <input v-model="form.name" class="ui-input" placeholder="如：2027 届校招筛选" />
            </label>
            <label class="ui-field">
              <span class="ui-field__label">测评场景</span>
              <select v-model="form.scene" class="ui-select">
                <option>校园招聘</option><option>社会招聘</option><option>干部选拔</option><option>人才盘点</option><option>培训前测</option><option>组织诊断</option>
              </select>
            </label>
            <label class="ui-field">
              <span class="ui-field__label">项目负责人</span>
              <select v-model="form.head" class="ui-select">
                <option>李静</option><option>王恺</option><option>孙悦</option>
              </select>
            </label>
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">计划人数</span>
              <input v-model.number="form.size" type="number" min="1" class="ui-input" placeholder="参评总人数" />
              <span class="pv-muted-note">低于起订量 {{ plan.minQty }} 人次将被拦截</span>
            </label>
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">开始日期</span>
              <input v-model="form.start" type="date" class="ui-input" :min="contract?.start" :max="contract?.end" />
            </label>
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">结束日期</span>
              <input v-model="form.end" type="date" class="ui-input" :min="contract?.start" :max="contract?.end" />
            </label>
          </div>
        </div>
      </div>
      <p v-if="err" class="ui-field__error">{{ err }}</p>
    </template>

    <!-- 第三步 -->
    <template v-else-if="plan">
      <div class="ui-card">
        <div class="ui-card__body">
          <p class="wiz-card__title">第三步 · 选择量表与点数批次</p>
          <p class="wiz-card__sub">点数按「供应商 × 量表 × 批次」预占，到期不结转；剩余不足则该量表不可选</p>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr>
                  <th style="width: 40px">选</th>
                  <th>量表</th>
                  <th class="pv-num">销售价</th>
                  <th class="pv-num">采购价</th>
                  <th class="pv-num">单件毛利</th>
                  <th>预占批次</th>
                  <th class="pv-num">批次剩余</th>
                  <th>校验</th>
                  <th class="pv-num">预计金额</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in scaleRows" :key="r.name">
                  <td>
                    <input
                      type="checkbox"
                      :checked="form.scales.includes(r.name)"
                      :disabled="!r.enough"
                      @change="toggleScale(r.name, $event.target.checked)"
                    />
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ r.name }}</div>
                      <div class="pv-cell__sub">{{ r.level }}</div>
                    </div>
                  </td>
                  <td class="pv-num">{{ money(r.price) }}</td>
                  <td class="pv-num">{{ money(r.cost) }}</td>
                  <td class="pv-num">
                    {{ money(r.price - r.cost) }}
                    <div class="pv-cell__sub">{{ r.price ? Math.round(((r.price - r.cost) / r.price) * 100) : 0 }}%</div>
                  </td>
                  <td>{{ r.batchId }}</td>
                  <td class="pv-num">
                    {{ num(r.left) }}
                    <div class="pv-cell__sub">到期 {{ r.due }}</div>
                  </td>
                  <td><UiTag :text="r.enough ? '充足' : '不足'" :type="r.enough ? 'success' : 'danger'" /></td>
                  <td class="pv-num">{{ money(r.price * (Number(form.size) || 0)) }}</td>
                </tr>
                <tr v-if="!scaleRows.length"><td colspan="9" class="pv-empty-cell">该方案未配置可选的量表</td></tr>
              </tbody>
            </table>
          </div>
          <div class="ui-desc pv-kv pv-kv--4" style="margin-top: 12px">
            <div class="ui-desc__item"><div class="ui-desc__label">计划人数 / 起订量</div><div class="ui-desc__value">{{ form.size }} / {{ plan.minQty }} 人次</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">已选量表</div><div class="ui-desc__value">{{ form.scales.length ? form.scales.join(' + ') : '未选择' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">预计金额（含税）</div><div class="ui-desc__value pv-strong">{{ money(expectAmount) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">整户保底</div><div class="ui-desc__value">{{ plan.wholeFee ? money0(plan.wholeFee) + ' / 账期' : '不设' }}</div></div>
          </div>
          <div class="ui-alert ui-alert--info" style="margin-top: 12px">
            立项即预占，发放前再校验一次；项目结算后自动释放剩余预占。整户保底 {{ plan.wholeFee ? money0(plan.wholeFee) + ' / 账期' : '不设' }}。
          </div>
        </div>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 10px">{{ err }}</p>
    </template>

    <template #footer>
      <button v-if="step === 2" type="button" class="ui-btn ui-btn--default" @click="step = 1">上一步</button>
      <button v-if="step === 3" type="button" class="ui-btn ui-btn--default" @click="step = 2">上一步</button>
      <button type="button" class="ui-btn ui-btn--default" @click="close">取消</button>
      <button v-if="step === 1" type="button" class="ui-btn ui-btn--primary" :disabled="!form.planId" @click="next1">下一步：确认项目</button>
      <button v-if="step === 2" type="button" class="ui-btn ui-btn--primary" @click="next2">下一步：选择量表</button>
      <button v-if="step === 3" type="button" class="ui-btn ui-btn--primary" @click="submit">创建项目</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, money, money0, num, todayStr } from '../status'
import { toastOk, toastErr } from '@/utils/toast'

const props = defineProps({ modelValue: { type: Boolean, default: false } })
const emit = defineEmits(['update:modelValue', 'created'])

const store = useAssessmentStore()
const CI_NAME = { 'CH-01': '量表测评', 'CH-02': '个人报告', 'CH-04': '汇总报告', 'CH-06': '解读会·本地', 'CH-07': '解读会·异地' }
function ciName(code) {
  return CI_NAME[code] || code
}
function unitOf(code) {
  if (code === 'CH-04' || code === 'CH-02') return '份'
  if (code === 'CH-06' || code === 'CH-07') return '场'
  return '项'
}

const step = ref(1)
const err = ref('')
const form = reactive({
  customerId: '',
  contractNo: '',
  planId: '',
  name: '',
  scene: '校园招聘',
  head: '李静',
  size: 150,
  start: '',
  end: '',
  scales: []
})

const customerOpts = computed(() =>
  store.customers.filter((c) => store.contracts.some((ct) => ct.customerId === c.id && ct.business === '人才测评'))
)
const contractOpts = computed(() =>
  store.contracts.filter((ct) => ct.customerId === form.customerId && ct.business === '人才测评')
)
const planOpts = computed(() =>
  store.plans.filter((p) => p.contractNo === form.contractNo && p.bizType === '人才测评' && p.status === '启用')
)
const plan = computed(() => store.planById(form.planId))
const chargeRows = computed(() => {
  const pl = plan.value
  if (!pl) return []
  const rows = []
  ;(pl.items || []).forEach((it) => {
    if (it.code === 'CH-01' && it.sub && it.sub.length) {
      rows.push({ key: it.code, label: it.code + ' ' + ciName(it.code), unit: '人次', price: '按量表', cost: '按量表', note: it.sub.length + ' 个量表' })
      it.sub.forEach((sub) => {
        rows.push({ key: it.code + '-' + sub.name, indent: true, label: '└ ' + sub.name, unit: '人次', price: money(sub.price), cost: money(sub.cost), note: sub.level + (sub.inc ? ' · 含个人报告' : '') })
      })
    } else {
      rows.push({ key: it.code, label: it.code + ' ' + ciName(it.code), unit: unitOf(it.code), price: it.mode === '比例' ? it.price + '%' : money(it.price), cost: money(it.cost), note: it.mode || '单价' })
    }
  })
  return rows
})
const contract = computed(() => store.contractByNo(form.contractNo))
const planAvail = computed(() => {
  const pl = plan.value
  const ct = pl ? store.contractByNo(pl.contractNo) : null
  return { ok: !!pl && !!ct && pl.status === '启用' && ct.status === '履约中', ct, left: ct ? ct.amount - ct.used : 0 }
})
function customerName(id) {
  const c = store.customerById(id)
  return c ? c.name : id || '—'
}

function applyPlan() {
  const pl = plan.value
  if (!pl) return
  const ct = store.contractByNo(pl.contractNo)
  const sub0 = (pl.items || []).find((i) => i.code === 'CH-01')
  form.name = `${pl.name.split('-').pop()} ${new Date().getFullYear()}`
  form.scene = '校园招聘'
  form.head = ['李静', '王恺', '孙悦'].includes(pl.owner) ? pl.owner : '李静'
  form.size = 150
  form.start = ct && todayStr() >= ct.start && todayStr() <= ct.end ? todayStr() : (ct ? ct.start : todayStr())
  form.end = ct ? ct.end : todayStr()
  form.scales = (sub0?.sub || []).map((s) => s.name)
}
function onCustomer() {
  form.contractNo = ''
  form.planId = ''
  err.value = ''
}
function onContract() {
  form.planId = ''
  err.value = ''
}
watch(
  () => form.planId,
  () => {
    err.value = ''
    applyPlan()
  }
)
watch(
  () => props.modelValue,
  (v) => {
    if (!v) return
    step.value = 1
    err.value = ''
    form.customerId = ''
    form.contractNo = ''
    form.planId = ''
    form.name = ''
    form.scales = []
  }
)

function close() {
  emit('update:modelValue', false)
}
function toggleScale(name, on) {
  if (on) {
    if (!form.scales.includes(name)) form.scales.push(name)
  } else {
    form.scales = form.scales.filter((x) => x !== name)
  }
}
const scaleRows = computed(() => {
  const pl = plan.value
  if (!pl) return []
  const sub0 = (pl.items || []).find((i) => i.code === 'CH-01')
  const qty = Number(form.size) || 0
  return (sub0?.sub || []).map((s) => {
    const list = store.batches.filter((b) => b.scale === s.name).sort((a, b) => (a.due < b.due ? -1 : 1))
    const best = store.bestBatch(s.name, qty)
    const batch = best || list[0] || {}
    return {
      name: s.name,
      level: s.level,
      price: s.price,
      cost: s.cost,
      batchId: batch.id || '—',
      left: batch.left || 0,
      due: batch.due || '—',
      enough: !!best
    }
  })
})
const expectAmount = computed(() => {
  const total = scaleRows.value
    .filter((r) => form.scales.includes(r.name))
    .reduce((s, r) => s + r.price * (Number(form.size) || 0), 0)
  return total
})

function next1() {
  if (!form.planId) {
    err.value = '请先选择服务方案'
    return
  }
  err.value = ''
  step.value = 2
}
function next2() {
  const pl = plan.value
  const ct = contract.value
  if (!pl || !ct) return
  if (!String(form.name || '').trim()) {
    err.value = '请填写项目名称'
    return
  }
  if (!form.size || Number(form.size) <= 0) {
    err.value = '请填写计划人数'
    return
  }
  if (form.start < ct.start || form.end > ct.end) {
    err.value = `项目周期须在合同有效期 ${ct.start} ~ ${ct.end} 内`
    return
  }
  if (form.end <= form.start) {
    err.value = '结束日期须晚于开始日期'
    return
  }
  err.value = ''
  form.size = Number(form.size) || 0
  step.value = 3
}
function submit() {
  if (!form.scales.length) {
    toastErr('请至少选择一个量表')
    return
  }
  const res = store.createProjectWizard({ ...form })
  if (!res.ok) {
    err.value = res.msg
    toastErr(res.msg)
    return
  }
  const totalQty = (res.reserve || []).reduce((s, r) => s + r.qty, 0)
  toastOk(`已创建 ${res.id}，预占 ${num(totalQty)} 人次点数`)
  emit('update:modelValue', false)
  emit('created', res.id)
}
</script>

<style scoped>
.wiz {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.wiz__item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #8c8c8c;
  white-space: nowrap;
}
.wiz__item.is-active {
  color: #1677ff;
  font-weight: 600;
}
.wiz__item.is-done {
  color: #52c41a;
}
.wiz__idx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font-size: 12px;
  background: #f0f0f0;
  color: #8c8c8c;
}
.wiz__item.is-active .wiz__idx {
  background: #1677ff;
  color: #fff;
}
.wiz__item.is-done .wiz__idx {
  background: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}
.wiz__line {
  flex: 1;
  height: 1px;
  background: #e8e8e8;
}
.wiz-card__title {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.wiz-card__sub {
  margin: 0 0 12px;
  font-size: 12px;
  color: #8c8c8c;
}
.wiz-plan-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}
</style>
