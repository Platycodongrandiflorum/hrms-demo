<template>
  <div>
    <PageHead title="采购批次">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('批次清单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openReturnFirst">回传核销</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate()">新建采购批次</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <select v-model="filters.customerId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in store.clients" :key="c.id" :value="c.id">{{ c.short }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.state" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>待下单</option><option>已下单</option><option>已结算</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">福利包</span>
              <select v-model="filters.pkgId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in packages" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">结算口径</span>
              <select v-model="filters.settle" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>发放包干不退</option><option>按实际核销</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>批次号</th>
              <th>项目 / 客户</th>
              <th>福利包</th>
              <th class="pv-num">人数</th>
              <th class="pv-num">人均</th>
              <th class="pv-num">采购额</th>
              <th class="pv-num">已核销</th>
              <th>结算口径</th>
              <th>下单 / 回传</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td class="pv-strong">{{ p.id }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ p.project }}</div>
                  <div class="pv-cell__sub">{{ clientName(p.project) }}</div>
                </div>
              </td>
              <td>{{ pkgName(p.pkgId) }}</td>
              <td class="pv-num">{{ p.people }}</td>
              <td class="pv-num">{{ money0(p.unit) }}</td>
              <td class="pv-num">{{ money0(p.amount) }}</td>
              <td class="pv-num">{{ p.redeemed || '—' }}</td>
              <td>{{ p.settle }}</td>
              <td>{{ p.ordered }} / {{ p.ret }}</td>
              <td><UiTag :text="p.state" :type="tagType(p.state)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(p)">批次详情</button>
                  <button v-if="p.state === '待下单'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openOrder(p)">下单</button>
                  <button v-if="p.state === '已下单'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openReturn(p)">回传</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="11" class="pv-empty-cell">没有符合条件的采购批次</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建采购批次" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">福利项目</span>
          <select v-model="form.project" class="ui-select" @change="onProject">
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">福利计划</span>
          <select v-model="form.plan" class="ui-select">
            <option value="">不关联计划</option>
            <option v-for="pl in planOptions" :key="pl.id" :value="pl.id">{{ pl.id }} · {{ pl.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">福利包</span>
          <select v-model="form.pkgId" class="ui-select" @change="onPkg">
            <option v-for="c in packages" :key="c.id" :value="c.id">{{ c.name }} · {{ money0(c.price) }}/份</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结算口径</span>
          <select v-model="form.settle" class="ui-select">
            <option>按实际核销</option><option>发放包干不退</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">人数</span>
          <input v-model="form.people" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">人均单价</span>
          <input v-model="form.unit" type="number" class="ui-input" />
        </label>
      </div>
      <p class="form-hint">采购金额 {{ money0((Number(form.people) || 0) * (Number(form.unit) || 0)) }}；批次金额 = 名单人数 × 人均额度，实际结算按结算口径取数。</p>
      <p v-if="err" class="ui-field__error">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">创建</button>
      </template>
    </UiModal>

    <UiModal v-model="orderOpen" :title="orderTarget ? `登记下单 · ${orderTarget.id}` : '登记下单'" size="lg">
      <template v-if="orderTarget">
        <p class="modal-lead">{{ pkgName(orderTarget.pkgId) }} · {{ orderTarget.people }} 份 · {{ money0(orderTarget.amount) }} · {{ pkgVendor(orderTarget.pkgId) }}</p>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">供应商回单号</span>
            <input v-model="orderForm.receiptNo" class="ui-input" placeholder="如：JD-202612-0088" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">下单日期</span>
            <input v-model="orderForm.date" type="date" class="ui-input" />
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">登记下单后批次进入「已下单」，关联交付凭证状态变为「已提交」，凭证内容记为“已下单 日期，待回传”；无核销回传不得确认履约，也不得对账。</div>
        <p v-if="err" class="ui-field__error">{{ err }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="orderOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitOrder">确认下单</button>
      </template>
    </UiModal>

    <UiModal v-model="returnOpen" :title="returnTarget ? `回传核销 · ${returnTarget.id}` : '回传核销'" size="lg">
      <template v-if="returnTarget">
        <p class="modal-lead">{{ pkgName(returnTarget.pkgId) }} · 发放 {{ returnTarget.people }} 份 · 结算口径 {{ returnTarget.settle }}</p>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">已核销份数</span>
            <input v-model="returnForm.redeemed" type="number" min="0" :max="returnTarget.people" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">回传日期</span>
            <input v-model="returnForm.date" type="date" class="ui-input" />
          </label>
          <label class="ui-field" style="grid-column: span 2">
            <span class="ui-field__label ui-field__label--required">数据来源</span>
            <select v-model="returnForm.source" class="ui-select">
              <option>供应商系统接口</option>
              <option>供应商回执导入</option>
              <option>人工核对</option>
            </select>
          </label>
        </div>
        <div class="calc-box">
          <span>核销率：<b>{{ pct(returnTarget.people ? (Number(returnForm.redeemed) || 0) / returnTarget.people : 0) }}</b></span>
          <span>未核销：<b>{{ Math.max(0, returnTarget.people - (Number(returnForm.redeemed) || 0)) }} 份</b></span>
          <span>按口径结算：<b>{{ money0(returnTarget.settle === '发放包干不退' ? returnTarget.amount : (Number(returnForm.redeemed) || 0) * returnTarget.unit) }}</b></span>
        </div>
        <div class="pv-note" style="margin-top: 8px">回传后批次置为「已结算」；关联凭证状态 {{ returnFulfillState }}。回传后不可修改，核销差异在账单成本差异中体现。</div>
        <p v-if="err" class="ui-field__error">{{ err }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="returnOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitReturn">确认回传</button>
      </template>
    </UiModal>

    <PurchaseDetailModal
      v-model="detailOpen"
      :purchase="current"
      @order="onDetailOrder"
      @return="onDetailReturn"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import PurchaseDetailModal from '../components/PurchaseDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import { tagType, money0, pct, todayStr } from '../status'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const route = useRoute()
const filters = reactive({ customerId: '', state: '', pkgId: '', settle: '' })
const applied = reactive({ customerId: '', state: '', pkgId: '', settle: '' })
const page = ref(1)
const size = ref(10)
const err = ref('')

const packages = computed(() => store.catalog.filter((c) => c.type === '福利包' && c.status === '启用'))
const clientName = (projectId) => {
  const p = store.projectById(projectId)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
}
const pkgName = (id) => store.catalogById(id)?.name || '—'
const pkgVendor = (id) => store.catalogById(id)?.vendor || '—'

const filtered = computed(() => {
  let list = store.purchases.slice()
  if (applied.customerId) list = list.filter((p) => store.projectById(p.project)?.customerId === applied.customerId)
  if (applied.state) list = list.filter((p) => p.state === applied.state)
  if (applied.pkgId) list = list.filter((p) => p.pkgId === applied.pkgId)
  if (applied.settle) list = list.filter((p) => p.settle === applied.settle)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { customerId: '', state: '', pkgId: '', settle: '' })
  apply()
}

const ordered = computed(() => store.purchases.filter((p) => p.state !== '待下单'))
const statItems = computed(() => {
  const people = ordered.value.reduce((s, p) => s + p.people, 0)
  const redeemed = ordered.value.reduce((s, p) => s + p.redeemed, 0)
  return [
    { label: '采购批次 / 金额', value: `${store.purchases.length} 批 / ${money0(store.purchases.reduce((s, p) => s + p.amount, 0))}` },
    { label: '待下单', value: `${store.purchases.filter((p) => p.state === '待下单').length}<span style="font-size:12px;font-weight:400"> 批</span>`, tone: 'warn' },
    { label: '已下单份数', value: `${people}<span style="font-size:12px;font-weight:400"> 份</span>`, foot: `已核销 ${redeemed} 份` },
    { label: '核销率', value: pct(people ? redeemed / people : 0), tone: 'success' },
    { label: '待回传批次', value: `${store.purchases.filter((p) => p.state === '已下单').length}<span style="font-size:12px;font-weight:400"> 批</span>`, tone: 'warn' }
  ]
})

/* ---------- 新建 ---------- */
const createOpen = ref(false)
const form = reactive({ project: 'WJ-2026-0007', plan: 'BF-2026-003', pkgId: 'FP-02', people: 120, unit: 800, settle: '按实际核销' })
const planOptions = computed(() => store.plans.filter((p) => p.project === form.project && p.line === '弹性福利'))
function openCreate(projId, planId) {
  const proj = store.projectById(projId || store.projects[0]?.id)
  const pkg = packages.value[0]
  const pl = planId
    ? store.planById(planId)
    : store.plans.find((p) => p.project === proj?.id && p.line === '弹性福利')
  Object.assign(form, {
    project: proj?.id || '',
    plan: pl?.id || '',
    pkgId: pkg?.id || '',
    people: pl?.headcount || proj?.headcount || 100,
    unit: pkg?.price || 0,
    settle: '按实际核销'
  })
  err.value = ''
  createOpen.value = true
}
function onProject() {
  const pl = store.plans.find((p) => p.project === form.project && p.line === '弹性福利')
  form.plan = pl?.id || ''
  const proj = store.projectById(form.project)
  if (proj) form.people = proj.headcount
}
function onPkg() {
  const pkg = store.catalogById(form.pkgId)
  if (pkg) form.unit = pkg.price
}
function submitCreate() {
  if (!form.project) { err.value = '请选择福利项目'; return }
  if (!form.pkgId) { err.value = '请选择福利包'; return }
  if (!(Number(form.people) > 0)) { err.value = '人数必须大于 0'; return }
  if (!(Number(form.unit) > 0)) { err.value = '人均单价必须大于 0'; return }
  store.addPurchase({ ...form, people: Number(form.people), unit: Number(form.unit) })
  createOpen.value = false
  toastOk('采购批次已创建（待下单）')
}

/* ---------- 下单 ---------- */
const orderOpen = ref(false)
const orderTarget = ref(null)
const orderForm = reactive({ receiptNo: '', date: todayStr() })
function openOrder(p) {
  orderTarget.value = p
  Object.assign(orderForm, { receiptNo: '', date: todayStr() })
  err.value = ''
  orderOpen.value = true
}
function submitOrder() {
  if (!orderForm.receiptNo.trim()) { err.value = '请填写供应商回单号'; return }
  if (!orderForm.date) { err.value = '请选择下单日期'; return }
  store.placePurchase(orderTarget.value.id, { receiptNo: orderForm.receiptNo.trim(), date: orderForm.date })
  orderOpen.value = false
  toastOk(`采购批次已下单，关联凭证已提交待回传`)
}

/* ---------- 回传 ---------- */
const returnOpen = ref(false)
const returnTarget = ref(null)
const returnForm = reactive({ redeemed: 0, date: todayStr(), source: '供应商系统接口' })
const returnFulfillState = computed(() => {
  const p = returnTarget.value
  if (!p) return '—'
  const n = Number(returnForm.redeemed) || 0
  return n < p.people && p.settle !== '发放包干不退' ? '「异常」（未全部核销且非包干不退）' : '「已完成」'
})
function openReturn(p) {
  returnTarget.value = p
  Object.assign(returnForm, { redeemed: p.people, date: todayStr(), source: '供应商系统接口' })
  err.value = ''
  returnOpen.value = true
}
function openReturnFirst() {
  const p = store.purchases.find((x) => x.state === '已下单')
  if (!p) {
    toastOk('暂无待回传批次')
    return
  }
  openReturn(p)
}
function submitReturn() {
  const n = Number(returnForm.redeemed) || 0
  if (n < 0 || n > returnTarget.value.people) {
    err.value = `已核销份数必须在 0 ~ ${returnTarget.value.people} 之间`
    return
  }
  if (!returnForm.date) { err.value = '请选择回传日期'; return }
  store.returnPurchase(returnTarget.value.id, n, { date: returnForm.date, source: returnForm.source })
  returnOpen.value = false
  toastOk(`核销回传已确认（${n}/${returnTarget.value.people}），批次已结算`)
}

const place = (p) => {
  openOrder(p)
}

const detailOpen = ref(false)
const current = ref(null)
function openDetail(p) {
  current.value = p
  detailOpen.value = true
}
function onDetailOrder(p) {
  detailOpen.value = false
  openOrder(p)
}
function onDetailReturn(p) {
  detailOpen.value = false
  openReturn(p)
}

onMounted(() => {
  if (route.query.new === '1') {
    openCreate(route.query.project ? String(route.query.project) : '', route.query.plan ? String(route.query.plan) : '')
  } else if (route.query.open) {
    const p = store.purchases.find((x) => x.id === String(route.query.open))
    if (p) {
      openDetail(p)
      if (route.query.action === 'return' && p.state === '已下单') {
        detailOpen.value = false
        openReturn(p)
      } else if (route.query.action === 'order' && p.state === '待下单') {
        detailOpen.value = false
        openOrder(p)
      }
    }
  }
})
</script>

<style scoped>
.form-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #8c8c8c;
}
.modal-lead {
  margin: 0 0 12px;
  color: #595959;
  font-size: 13px;
}
.calc-box {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  padding: 9px 12px;
  margin-top: 10px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  font-size: 13px;
  color: #595959;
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
