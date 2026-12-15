<template>
  <div>
    <PageHead title="福利计划">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">新建福利计划</button>
    </PageHead>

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
              <span class="pv-filter__label">业务线</span>
              <select v-model="filters.line" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="l in LINES" :key="l" :value="l">{{ l }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>生效</option><option>草稿</option>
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
              <th>计划号</th>
              <th>项目 / 客户</th>
              <th>计划名称</th>
              <th>业务线</th>
              <th class="pv-num">覆盖</th>
              <th>有效期</th>
              <th>交付对象</th>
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
              <td>{{ p.name }}</td>
              <td><UiTag :text="p.line" type="primary" /></td>
              <td class="pv-num">{{ p.headcount }} 人</td>
              <td>{{ p.start }} ~ {{ p.end }}</td>
              <td>{{ delivery(p) }}</td>
              <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(p)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="goProject(p)">项目</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">没有符合条件的福利计划</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建福利计划" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">福利项目</span>
          <select v-model="form.project" class="ui-select" @change="onProject">
            <option v-for="p in store.projects.filter((x) => x.kind === '项目')" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">业务线</span>
          <select v-model="form.line" class="ui-select">
            <option v-for="l in availLines" :key="l" :value="l">{{ l }}</option>
            <option v-if="!availLines.length" value="">该项目的业务线均已建计划</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label ui-field__label--required">计划名称</span>
          <input v-model="form.name" class="ui-input" placeholder="如：2027 年度补充医疗" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">覆盖人数</span>
          <input v-model="form.headcount" type="number" class="ui-input" :max="projectHeadcount" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">开始日期</span>
          <input v-model="form.start" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结束日期</span>
          <input v-model="form.end" type="date" class="ui-input" />
        </label>
      </div>
      <p v-if="project" class="pv-section__hint" style="margin-top: 8px">同一项目下同一业务线只能创建一个计划；覆盖人数不能超过项目覆盖人数（{{ project.headcount }} 人）。</p>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">创建</button>
      </template>
    </UiModal>

    <PlanDetailModal
      v-model="detailOpen"
      :plan="current"
      @primary="onPrimary"
      @view-project="onViewProject"
      @view-policy="openPolicy"
      @view-purchase="openPurchase"
      @view-health="openHealth"
    />
    <PolicyDetailModal v-model="policyOpen" :policy="policyCurrent" />
    <PurchaseDetailModal
      v-model="purchaseOpen"
      :purchase="purchaseCurrent"
      @order="goPurchaseAction(purchaseCurrent, 'order')"
      @return="goPurchaseAction(purchaseCurrent, 'return')"
    />
    <HealthDetailModal v-model="healthOpen" :hp="healthCurrent" @action="onHealthAction" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import PlanDetailModal from '../components/PlanDetailModal.vue'
import PolicyDetailModal from '../components/PolicyDetailModal.vue'
import PurchaseDetailModal from '../components/PurchaseDetailModal.vue'
import HealthDetailModal from '../components/HealthDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import { LINES, tagType, todayStr } from '../status'
import { schemeOf } from '../welfare'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const route = useRoute()
const router = useRouter()
const filters = reactive({ customerId: '', line: '', status: '' })
const applied = reactive({ customerId: '', line: '', status: '' })
const page = ref(1)
const size = ref(10)

function clientName(projectId) {
  const p = store.projectById(projectId)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
}
function delivery(p) {
  if (p.line === '商业险') return `${store.policies.filter((x) => x.plan === p.id).length} 张保单`
  if (p.line === '弹性福利') return `${store.purchases.filter((x) => x.plan === p.id).length} 个采购批次`
  return `${store.healthPlan.filter((x) => x.plan === p.id).length} 份体检名额`
}

const filtered = computed(() => {
  let list = store.plans.slice()
  if (applied.customerId) {
    list = list.filter((p) => store.projectById(p.project)?.customerId === applied.customerId)
  }
  if (applied.line) list = list.filter((p) => p.line === applied.line)
  if (applied.status) list = list.filter((p) => p.status === applied.status)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { customerId: '', line: '', status: '' })
  apply()
}

const createOpen = ref(false)
const err = ref('')
const form = reactive({ project: 'WJ-2026-0007', line: '商业险', name: '', headcount: 100, start: todayStr(), end: todayStr() })
const project = computed(() => store.projectById(form.project))
const projectHeadcount = computed(() => project.value?.headcount || 0)
const availLines = computed(() => {
  const p = project.value
  if (!p) return []
  const lines = p.lines && p.lines.length ? p.lines : LINES
  return lines.filter((l) => !store.plans.some((x) => x.project === p.id && x.line === l))
})

function openCreate() {
  const proj = store.projects.find((x) => x.kind === '项目') || store.projects[0]
  Object.assign(form, { project: proj?.id || '', line: '', name: '', headcount: proj?.headcount || 100, start: todayStr(), end: todayStr() })
  if (proj) {
    const lines = proj.lines && proj.lines.length ? proj.lines : LINES
    form.line = lines.find((l) => !store.plans.some((x) => x.project === proj.id && x.line === l)) || ''
  }
  err.value = ''
  createOpen.value = true
}
function onProject() {
  const p = project.value
  if (!p) return
  const lines = p.lines && p.lines.length ? p.lines : LINES
  form.line = lines.find((l) => !store.plans.some((x) => x.project === p.id && x.line === l)) || ''
  form.headcount = p.headcount
}
function submitCreate() {
  if (!form.project) {
    err.value = '请选择福利项目'
    return
  }
  if (!form.name.trim()) {
    err.value = '请填写计划名称'
    return
  }
  if (!form.line) {
    err.value = '请选择业务线'
    return
  }
  if (store.plans.some((x) => x.project === form.project && x.line === form.line)) {
    err.value = `项目 ${form.project} 已存在「${form.line}」业务线计划，不能重复创建`
    return
  }
  if (Number(form.headcount) > Number(project.value?.headcount || 0)) {
    err.value = `覆盖人数不能超过项目覆盖人数（${project.value?.headcount || 0} 人）`
    return
  }
  if (!form.headcount || Number(form.headcount) <= 0) {
    err.value = '覆盖人数必须大于 0'
    return
  }
  store.addPlan({ ...form, headcount: Number(form.headcount) })
  createOpen.value = false
  toastOk('福利计划已创建，请继续配置交付对象')
}

const detailOpen = ref(false)
const current = ref(null)
function openDetail(p) {
  current.value = p
  detailOpen.value = true
}
function goProject(p) {
  router.push({ name: 'module-page', params: { module: 'welfare', page: '福利项目' }, query: { open: p.project } })
}
function onViewProject(pl) {
  detailOpen.value = false
  goProject(pl)
}
function onPrimary(pl) {
  detailOpen.value = false
  if (pl.line === '商业险') {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '商业险保单' }, query: { new: '1', project: pl.project, plan: pl.id } })
  } else if (pl.line === '弹性福利') {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '采购批次' }, query: { new: '1', project: pl.project, plan: pl.id } })
  } else {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '健康服务名单' }, query: { new: '1', project: pl.project, plan: pl.id } })
  }
}
const policyOpen = ref(false)
const policyCurrent = ref(null)
function openPolicy(po) { policyCurrent.value = po; policyOpen.value = true }
const purchaseOpen = ref(false)
const purchaseCurrent = ref(null)
function openPurchase(pu) { purchaseCurrent.value = pu; purchaseOpen.value = true }
const healthOpen = ref(false)
const healthCurrent = ref(null)
function openHealth(h) { healthCurrent.value = h; healthOpen.value = true }
function goPurchaseAction(pu, action) {
  if (!pu) return
  purchaseOpen.value = false
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'welfare', page: '采购批次' }, query: { open: pu.id, action } })
}
function onHealthAction(payload) {
  if (payload.type === 'export') {
    toastOk('当前页签导出任务已生成')
    return
  }
  healthOpen.value = false
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'welfare', page: '健康服务名单' }, query: { hp: payload.hp?.id || '', open: '1' } })
}

onMounted(() => {
  if (route.query.open) {
    const pl = store.planById(String(route.query.open))
    if (pl) openDetail(pl)
  } else if (route.query.new === '1') {
    openCreate()
  }
})
</script>
