<template>
  <div>
    <PageHead title="福利项目">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('项目清单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openAddon">＋ 新建附加项</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">新建福利项目</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 10px">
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
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>草稿</option><option>交付中</option><option>已结束</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">业务类型</span>
              <select v-model="filters.bizType" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>员工福利</option><option>灵活用工</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">收费模式</span>
              <select v-model="filters.chargeMode" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>单独收费</option><option>含在主项目报价</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
        <div class="tabs-line">
          <span class="tabs-line__tab" :class="{ 'is-on': kind === 'all' }" @click="setKind('all')">全部 {{ counts.all }}</span>
          <span class="tabs-line__tab" :class="{ 'is-on': kind === '项目' }" @click="setKind('项目')">独立福利项目 {{ counts.project }}</span>
          <span class="tabs-line__tab" :class="{ 'is-on': kind === '附加项' }" @click="setKind('附加项')">附加项 {{ counts.addon }}</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>项目号</th>
              <th>形态</th>
              <th>客户</th>
              <th>项目名称</th>
              <th>父项目</th>
              <th>收费模式</th>
              <th>业务类型</th>
              <th class="pv-num">覆盖</th>
              <th class="pv-num">合同预算</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td class="pv-strong">{{ p.id }}</td>
              <td><UiTag :text="p.kind" :type="p.kind === '附加项' ? 'primary' : 'default'" /></td>
              <td>{{ clientName(p.customerId) }}</td>
              <td>{{ p.name }}</td>
              <td>{{ p.parentId || '—' }}</td>
              <td><UiTag :text="p.chargeMode" :type="p.chargeMode === '单独收费' ? 'success' : 'warning'" /></td>
              <td>{{ p.bizType }}</td>
              <td class="pv-num">{{ p.headcount }} 人</td>
              <td class="pv-num">{{ p.budget == null ? '按实结算' : money0(p.budget) }}</td>
              <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(p)">主档</button>

                  <button v-if="p.status === '草稿'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="activate(p)">立项</button>
                  <button v-if="p.kind === '项目'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openBudget(p)">改预算</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="11" class="pv-empty-cell">没有符合条件的福利项目</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建福利项目" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">客户</span>
          <select v-model="form.customerId" class="ui-select">
            <option v-for="c in store.clients" :key="c.id" :value="c.id">{{ c.short }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">业务类型</span>
          <select v-model="form.bizType" class="ui-select">
            <option>员工福利</option><option>灵活用工</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">服务方案（只读继承费率与福利包）</span>
          <select v-model="form.schemeCode" class="ui-select" @change="onScheme">
            <option value="">不关联服务方案</option>
            <option v-for="s in schemeOptions" :key="s.code" :value="s.code">{{ s.planId }} · {{ s.code }} · {{ s.name }}（{{ s.ver }}）</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label ui-field__label--required">项目名称</span>
          <input v-model="form.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">覆盖人数</span>
          <input v-model="form.headcount" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">合同预算</span>
          <input v-model="form.budget" type="number" class="ui-input" placeholder="留空为按实结算" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">开始日期</span>
          <input v-model="form.start" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结束日期</span>
          <input v-model="form.end" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">收费模式</span>
          <select v-model="form.chargeMode" class="ui-select">
            <option>单独收费</option><option>含在主项目报价</option>
          </select>
        </label>
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label">业务线</span>
        <div style="display: flex; gap: 20px; margin-top: 8px">
          <label v-for="l in LINES" :key="l" class="ui-check">
            <input v-model="form.lines" type="checkbox" :value="l" />
            <span class="ui-check__box"></span><span>{{ l }}</span>
          </label>
        </div>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">创建</button>
      </template>
    </UiModal>

    <UiModal v-model="addonOpen" title="新建附加项" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">父项目</span>
          <select v-model="addonForm.parentId" class="ui-select">
            <option v-for="p in store.projects.filter((x) => x.kind === '项目')" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">附加服务目录（决定目录价与成本）</span>
          <select v-model="addonForm.addonId" class="ui-select" @change="onAddonCat">
            <option value="">不关联目录</option>
            <option v-for="a in store.addonCatalog.filter((x) => x.state === '启用')" :key="a.id" :value="a.id">{{ a.id }} · {{ a.name }}（{{ money0(a.price) }}）</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">业务线</span>
          <select v-model="addonForm.line" class="ui-select">
            <option v-for="l in LINES" :key="l" :value="l">{{ l }}</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label ui-field__label--required">附加项名称</span>
          <input v-model="addonForm.name" class="ui-input" placeholder="如：恒运物流 · 雇主责任险" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">覆盖人数</span>
          <input v-model="addonForm.headcount" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">收费模式</span>
          <select v-model="addonForm.chargeMode" class="ui-select">
            <option>单独收费</option><option>含在主项目报价</option>
          </select>
        </label>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="addonOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAddon">创建</button>
      </template>
    </UiModal>

    <UiModal v-model="budgetOpen" :title="budgetProject ? `调整预算 · ${budgetProject.id}` : '调整预算'" size="lg">
      <label class="ui-field">
        <span class="ui-field__label">合同预算</span>
        <input v-model="budgetVal" type="number" class="ui-input" placeholder="留空为按实结算" />
      </label>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="budgetOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitBudget">保存</button>
      </template>
    </UiModal>

    <ProjectDetailModal v-model="detailOpen" :project-id="currentId" @navigate="onNavigate" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import ProjectDetailModal from '../components/ProjectDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import { LINES, tagType, money0, todayStr } from '../status'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const route = useRoute()
const router = useRouter()
const kind = ref('all')
const filters = reactive({ customerId: '', status: '', bizType: '', chargeMode: '' })
const applied = reactive({ customerId: '', status: '', bizType: '', chargeMode: '' })
const page = ref(1)
const size = ref(10)

const clientName = (id) => store.clientById(id)?.short || '—'
const counts = computed(() => ({
  all: store.projects.length,
  project: store.projects.filter((p) => p.kind === '项目').length,
  addon: store.projects.filter((p) => p.kind === '附加项').length
}))
const filtered = computed(() => {
  let list = store.projects.slice()
  if (kind.value !== 'all') list = list.filter((p) => p.kind === kind.value)
  if (applied.customerId) list = list.filter((p) => p.customerId === applied.customerId)
  if (applied.status) list = list.filter((p) => p.status === applied.status)
  if (applied.bizType) list = list.filter((p) => p.bizType === applied.bizType)
  if (applied.chargeMode) list = list.filter((p) => p.chargeMode === applied.chargeMode)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { customerId: '', status: '', bizType: '', chargeMode: '' })
  apply()
}
function setKind(k) {
  kind.value = k
  page.value = 1
}
const statItems = computed(() => [
  { label: '福利项目', value: `${counts.value.project}<span style="font-size:12px;font-weight:400"> 个</span>` },
  { label: '附加项', value: `${counts.value.addon}<span style="font-size:12px;font-weight:400"> 个</span>` },
  { label: '覆盖人数', value: `${store.projects.reduce((s, p) => s + p.headcount, 0)}<span style="font-size:12px;font-weight:400"> 人</span>` },
  { label: '交付中', value: `${store.projects.filter((p) => p.status === '交付中').length}<span style="font-size:12px;font-weight:400"> 个</span>`, tone: 'primary' },
  { label: '草稿', value: `${store.projects.filter((p) => p.status === '草稿').length}<span style="font-size:12px;font-weight:400"> 个</span>`, tone: 'warn' }
])

const createOpen = ref(false)
const addonOpen = ref(false)
const err = ref('')
const form = reactive({ customerId: 'C-01', name: '', bizType: '员工福利', headcount: 100, budget: '', start: todayStr(), end: todayStr(), chargeMode: '单独收费', lines: ['商业险', '弹性福利', '健康服务'], schemeCode: '', planId: '', scheme: '', ver: '', contract: '' })
const addonForm = reactive({ parentId: 'WJ-2026-0015', name: '', line: '商业险', headcount: 312, chargeMode: '单独收费', addonId: '' })
const schemeOptions = computed(() => store.schemes.filter((s) => s.customerId === form.customerId && s.status === '启用'))

function onScheme() {
  const s = store.schemes.find((x) => x.code === form.schemeCode)
  if (!s) {
    Object.assign(form, { planId: '', scheme: '', ver: '', contract: '' })
    return
  }
  Object.assign(form, { planId: s.planId, scheme: s.code, ver: s.ver, contract: s.contractNo, lines: [...new Set((s.pkgs || []).map((x) => x.line))] })
}
function onAddonCat() {
  const a = store.addonCatalog.find((x) => x.id === addonForm.addonId)
  if (!a) return
  const parent = store.projectById(addonForm.parentId)
  const short = parent ? parent.name.split(' ')[0] : ''
  addonForm.name = `${short} · ${a.name}`
  addonForm.line = a.line
}
function openCreate() {
  Object.assign(form, { customerId: 'C-01', name: '', bizType: '员工福利', headcount: 100, budget: '', start: todayStr(), end: todayStr(), chargeMode: '单独收费', lines: ['商业险', '弹性福利', '健康服务'], schemeCode: '', planId: '', scheme: '', ver: '', contract: '' })
  const s = schemeOptions.value[0]
  if (s) {
    form.schemeCode = s.code
    onScheme()
  }
  err.value = ''
  createOpen.value = true
}
function submitCreate() {
  if (!form.name.trim()) {
    err.value = '请填写项目名称'
    return
  }
  store.addProject({ ...form, lines: [...form.lines], budget: form.budget === '' ? null : Number(form.budget) })
  createOpen.value = false
  toastOk('福利项目已创建')
}
function openAddon() {
  Object.assign(addonForm, { parentId: 'WJ-2026-0015', name: '', line: '商业险', headcount: 312, chargeMode: '单独收费', addonId: '' })
  err.value = ''
  addonOpen.value = true
}
function submitAddon() {
  if (!addonForm.name.trim()) {
    err.value = '请填写附加项名称'
    return
  }
  store.addAddon({ ...addonForm })
  addonOpen.value = false
  toastOk('附加项已创建')
}

const budgetOpen = ref(false)
const budgetProject = ref(null)
const budgetVal = ref('')
function openBudget(p) {
  budgetProject.value = p
  budgetVal.value = p.budget ?? ''
  budgetOpen.value = true
}
function submitBudget() {
  store.updateProject(budgetProject.value.id, { budget: budgetVal.value === '' ? null : Number(budgetVal.value) })
  budgetOpen.value = false
  toastOk('预算已更新')
}

const detailOpen = ref(false)
const current = ref(null)
const currentId = computed(() => current.value?.id || '')
function openDetail(p) {
  current.value = p
  detailOpen.value = true
}
function activate(p) {
  store.activateProject(p.id)
  toastOk('项目已立项')
}
function onNavigate({ page, query }) {
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'welfare', page }, query: query || {} })
}
function applyRouteQuery() {
  if (route.query.open) {
    const p = store.projectById(String(route.query.open))
    if (p) openDetail(p)
    router.replace({ name: 'module-page', params: { module: 'welfare', page: '福利项目' } })
  }
}
onMounted(applyRouteQuery)
watch(() => route.fullPath, () => {
  if (route.params.module === 'welfare' && route.params.page === '福利项目') applyRouteQuery()
})
</script>

<style scoped>
.tabs-line {
  display: flex;
  gap: 26px;
  margin-top: 6px;
  border-top: 1px solid #f0f0f0;
  padding-top: 12px;
}
.tabs-line__tab {
  font-size: 13px;
  color: #595959;
  cursor: pointer;
  padding-bottom: 4px;
  border-bottom: 2px solid transparent;
}
.tabs-line__tab.is-on {
  color: #1677ff;
  border-bottom-color: #1677ff;
  font-weight: 600;
}
</style>
