<template>
  <div>
    <PageHead title="Offer 与谈薪">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        登记 Offer
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="候选人 / Offer 号" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option>
                  <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 条</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>Offer</th>
              <th>候选人 / 客户</th>
              <th>年薪 / 试用</th>
              <th>预计到岗</th>
              <th>状态</th>
              <th>客户确认</th>
              <th>预计服务费</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in pageRows" :key="o.id">
              <td class="pv-num">{{ o.id }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ store.candidateById(o.candidate)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ custShort(store, pjOf(o)?.customerId) }} · {{ o.position }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">￥{{ money(o.annual) }}</div>
                  <div class="pv-cell__sub">{{ o.trial }}</div>
                </div>
              </td>
              <td class="pv-num">{{ o.onboard }}</td>
              <td><UiTag :text="o.status" :type="tagOf(o.status)" /></td>
              <td>
                <UiTag v-if="o.confirmed" :text="o.confirmed" type="success" />
                <UiTag v-else text="未确认" type="warning" />
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ estOf(o) ? '￥' + money(estOf(o)) : '—' }}</div>
                  <div class="pv-cell__sub">{{ estHint(o) }}</div>
                  <div v-if="o.billingBase && o.billingBase !== o.annual" class="pv-cell__sub">计费基数 ￥{{ money(o.billingBase) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(o)">详情</button>
                  <button v-if="o.status === '待发放'" type="button" class="ui-btn ui-btn--link" @click="openConfirm(o)">客户确认</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的 Offer</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`Offer 详情 · ${target.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">Offer 编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">候选人</div><div class="ui-desc__value">{{ store.candidateById(target.candidate)?.name || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ custName(store, pjOf(target)?.customerId) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value pv-num">{{ target.project }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">职位</div><div class="ui-desc__value pv-num">{{ target.position }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">年薪</div><div class="ui-desc__value pv-num">￥{{ money(target.annual) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">试用期</div><div class="ui-desc__value">{{ target.trial }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">预计到岗</div><div class="ui-desc__value pv-num">{{ target.onboard }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">发放方</div><div class="ui-desc__value">{{ target.issuer }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">有效期至</div><div class="ui-desc__value pv-num">{{ target.valid }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户确认</div><div class="ui-desc__value pv-num">{{ target.confirmed || '未确认' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计费基数</div><div class="ui-desc__value pv-num">￥{{ money(target.billingBase) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">预计服务费</div><div class="ui-desc__value pv-num">{{ estOf(target) ? '￥' + money(estOf(target)) : '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">附件</div><div class="ui-desc__value">{{ target.attach || '—' }}</div></div>
        <div class="ui-desc__item pv-span-2"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ target.note || '—' }}</div></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="target.status === '待发放'" type="button" class="ui-btn ui-btn--primary" @click="openConfirm(target)">客户确认</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmOpen" title="客户确认 Offer" :sub="`${store.candidateById(confirmTarget.candidate)?.name || ''} · ${confirmTarget.id || ''}`" size="lg">
      <div class="info-banner" style="margin-bottom: 12px">客户确认接受 Offer 后，将锁定计费基数并通知候选人进入待入职。</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">确认日期</label>
          <input v-model="confirmForm.confirmed" type="date" class="ui-input" :class="{ 'ui-input--error': confirmErr.confirmed }" />
          <div v-if="confirmErr.confirmed" class="ui-field__error">{{ confirmErr.confirmed }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">计费基数（元）</label>
          <input v-model.number="confirmForm.billingBase" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': confirmErr.billingBase }" />
          <div v-if="confirmErr.billingBase" class="ui-field__error">{{ confirmErr.billingBase }}</div>
          <div v-else class="ui-field__help">默认采用 Offer 年薪，可按实际谈薪结果调整</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">有效期至</label>
          <input v-model="confirmForm.valid" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">预计服务费</label>
          <div class="ui-desc__value pv-num">￥{{ money(confirmEst) }}</div>
          <div class="ui-field__help">{{ confirmPlanText }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">谈薪 / 确认备注</label>
          <textarea v-model="confirmForm.note" class="ui-textarea" rows="2" placeholder="客户确认时间、附加条件或特殊约定"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doConfirm">确认接受</button>
      </template>
    </UiModal>

    <UiModal v-model="formOpen" title="登记 Offer" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">候选人</label>
          <select v-model="form.candidate" class="ui-select" :class="{ 'ui-input--error': errors.candidate }" @change="onCandidate">
            <option value="">请选择候选人</option>
            <option v-for="c in store.candidates.filter((x) => x.status !== '淘汰')" :key="c.id" :value="c.id">{{ c.name }} · {{ c.title }}</option>
          </select>
          <div v-if="errors.candidate" class="ui-field__error">{{ errors.candidate }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">项目</label>
          <select v-model="form.project" class="ui-select" :class="{ 'ui-input--error': errors.project }">
            <option value="">请选择项目</option>
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}</option>
          </select>
          <div v-if="errors.project" class="ui-field__error">{{ errors.project }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">职位</label>
          <select v-model="form.position" class="ui-select" :class="{ 'ui-input--error': errors.position }">
            <option value="">请选择职位</option>
            <option v-for="p in positionOptions" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
          <div v-if="errors.position" class="ui-field__error">{{ errors.position }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">年薪（元）</label>
          <input v-model.number="form.annual" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': errors.annual }" placeholder="如：456000" />
          <div v-if="errors.annual" class="ui-field__error">{{ errors.annual }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">试用期</label>
          <input v-model="form.trial" class="ui-input" placeholder="如：3 个月 · 80%" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">预计到岗</label>
          <input v-model="form.onboard" type="date" class="ui-input" :class="{ 'ui-input--error': errors.onboard }" />
          <div v-if="errors.onboard" class="ui-field__error">{{ errors.onboard }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">发放方</label>
          <select v-model="form.issuer" class="ui-select"><option>客户</option><option>我方</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">有效期至</label>
          <input v-model="form.valid" type="date" class="ui-input" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="form.note" class="ui-textarea" rows="2" placeholder="谈薪要点、特殊约定"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存 Offer</button>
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
import { useRecruitStore } from '@/stores/recruit'
import { money, today } from '@/utils/bizFormat'
import { toastErr, toastOk } from '@/utils/toast'
import { tagOf } from '../tag'
import { custName, custShort, dayAdd, offerPlanTotal, planPriceText } from '../util'

const STATUSES = ['待发放', '已接受', '已拒绝', '已过期']
const store = useRecruitStore()
const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.offers.filter((o) => {
    if (applied.status && o.status !== applied.status) return false
    if (applied.kw && ![o.id, store.candidateById(o.candidate)?.name].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function pjOf(o) {
  return store.projectById(o?.project)
}
function planOf(o) {
  return store.planById(pjOf(o)?.planId)
}
function estOf(o) {
  const plan = planOf(o)
  if (!plan) return 0
  return offerPlanTotal(plan, o)
}
function estHint(o) {
  if (estOf(o)) return planPriceText(planOf(o))
  return pjOf(o)?.billTo === 'biz' ? '随主业务计费' : '按方案未定价'
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', status: '' })
  apply()
}

const viewOpen = ref(false)
const target = ref({})
function openView(o) {
  target.value = o
  viewOpen.value = true
}
const confirmOpen = ref(false)
const confirmTarget = ref({})
const confirmForm = reactive({ confirmed: '', billingBase: '', valid: '', note: '' })
const confirmErr = reactive({ confirmed: '', billingBase: '' })
const confirmEst = computed(() => {
  const o = confirmTarget.value
  const plan = planOf(o)
  const temp = { ...o, billingBase: confirmForm.billingBase, annual: confirmForm.billingBase }
  return offerPlanTotal(plan, temp)
})
const confirmPlanText = computed(() => planPriceText(planOf(confirmTarget.value)))
function openConfirm(o) {
  confirmTarget.value = o
  Object.assign(confirmForm, {
    confirmed: today(),
    billingBase: Number(o.billingBase || o.annual || 0),
    valid: dayAdd(today(), 7),
    note: ''
  })
  confirmErr.confirmed = ''
  confirmErr.billingBase = ''
  viewOpen.value = false
  confirmOpen.value = true
}
function doConfirm() {
  confirmErr.confirmed = confirmForm.confirmed ? '' : '请选择确认日期'
  confirmErr.billingBase = Number(confirmForm.billingBase) > 0 ? '' : '请输入大于 0 的计费基数'
  if (confirmErr.confirmed || confirmErr.billingBase) {
    toastErr('请完善确认信息')
    return
  }
  const r = store.confirmOffer(confirmTarget.value.id, {
    confirmed: confirmForm.confirmed,
    billingBase: Number(confirmForm.billingBase),
    valid: confirmForm.valid,
    note: confirmForm.note
  })
  if (!r.ok) {
    toastErr('确认失败')
    return
  }
  confirmOpen.value = false
  toastOk('客户已确认 Offer，候选人状态更新为待入职')
}

const formOpen = ref(false)
const form = reactive({})
const errors = reactive({})
const positionOptions = computed(() => (form.project ? store.positions.filter((p) => p.project === form.project) : []))
function openNew() {
  Object.assign(form, {
    candidate: '',
    project: '',
    position: '',
    annual: '',
    trial: '3 个月 · 80%',
    onboard: '',
    issuer: '客户',
    valid: today(),
    note: ''
  })
  Object.keys(errors).forEach((k) => delete errors[k])
  formOpen.value = true
}
function onCandidate() {
  const c = store.candidateById(form.candidate)
  if (c) {
    form.project = c.project || ''
    form.position = c.position || ''
    form.annual = c.expect ? Number(String(c.expect).replace(/[^\d]/g, '')) * 1000 || '' : ''
  }
}
function save() {
  errors.candidate = form.candidate ? '' : '请选择候选人'
  errors.project = form.project ? '' : '请选择项目'
  errors.position = form.position ? '' : '请选择职位'
  errors.annual = form.annual > 0 ? '' : '请输入年薪'
  errors.onboard = form.onboard ? '' : '请选择预计到岗日'
  if (Object.keys(errors).length) {
    toastErr('请完善必填信息')
    return
  }
  store.addOffer({
    candidate: form.candidate,
    project: form.project,
    position: form.position,
    annual: Number(form.annual),
    trial: form.trial || '—',
    onboard: form.onboard,
    issuer: form.issuer,
    valid: form.valid || today(),
    note: form.note
  })
  formOpen.value = false
  toastOk('Offer 已登记')
}
</script>

<style scoped>
.info-banner {
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
  font-size: 12px;
  line-height: 1.6;
}
</style>
