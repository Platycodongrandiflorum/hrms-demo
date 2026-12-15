<template>
  <div class="plan-page">
    <!-- 列表 -->
    <template v-if="view === 'list' || (view === 'detail' && !current)">
      <PageHead title="我的服务方案">
        <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          新建
        </button>
      </PageHead>

      <PlanTabs active="plans" @select="onTab" />

      <div class="ui-card plan-filter-card">
        <div class="ui-card__body" style="padding-bottom: 16px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">服务配置名称</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入服务配置名称" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">合同编号</span>
                <input v-model="draft.contractNo" class="ui-input pv-filter__ctrl" placeholder="如 HT-2026-0012" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部状态</option>
                    <option v-for="s in PLAN_STATUS" :key="s" :value="s">{{ s }}</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card plan-list-card">
        <div class="ui-card__head">
          <span>服务方案列表</span>
          <span class="plan-list-extra">共 {{ filtered.length }} 条</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>服务配置名称</th>
                <th>业务类型</th>
                <th>客户</th>
                <th>计价方式</th>
                <th>计价周期</th>
                <th>状态</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pageRows" :key="p.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.name }}</div>
                    <div class="pv-cell__sub pv-num">{{ p.contractNo }} · {{ p.owner }}</div>
                  </div>
                </td>
                <td><UiTag :text="p.bizType" :type="tagType(p.bizType)" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.customer }}</div>
                    <div class="pv-cell__sub">{{ (p.cities || []).length }} 个城市 · 阶梯 {{ (p.tiers || []).length }} 档</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.priceMode }}</div>
                    <div class="pv-cell__sub">{{ priceText(p) }}</div>
                  </div>
                </td>
                <td>{{ p.cycle }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main"><UiTag :text="p.status" /></div>
                    <div class="pv-cell__sub">{{ p.bills ? `已出 ${p.bills} 期账单` : '未出账' }}</div>
                  </div>
                </td>
                <td class="pv-num plan-nowrap">{{ p.createdAt || '—' }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(p)">编辑</button>
                    <button v-if="p.status === '启用'" type="button" class="ui-btn ui-btn--link" @click="requestStop(p)">停用</button>
                    <button v-else type="button" class="ui-btn ui-btn--link" @click="startPlan(p)">启用</button>
                    <button type="button" class="ui-btn ui-btn--link plan-link-danger" @click="requestRemove(p)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="8">
                  <div class="pv-empty-cell">{{ hasFilter ? '没有符合条件的服务方案' : '还没有服务方案，点右上角「新建」建立第一条报价方案' }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <!-- 详情 -->
    <template v-else-if="view === 'detail' && current">
      <button type="button" class="pv-detail-back" @click="goList">← 返回服务方案</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div style="min-width: 0">
          <div class="pv-detail-name">{{ current.name }}　<UiTag :text="current.status" /></div>
        </div>
        <div class="plan-head-actions">
          <button type="button" class="ui-btn ui-btn--default" @click="goList">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            返回列表
          </button>
          <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">编辑</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openCopy(current)">复制为新方案</button>
        </div>
      </div>
      <PlanTabs active="plans" @select="onTab" />
      <PlanDetail
        :plan="current"
        :projects="relatedProjects"
        @stop="requestStop(current)"
        @start="startPlan(current)"
        @remove="requestRemove(current)"
      />
    </template>

    <!-- 表单 -->
    <template v-else>
      <PageHead :title="formMode === 'edit' ? '编辑服务方案' : '新建服务方案'">
        <button type="button" class="ui-btn ui-btn--default" @click="goList">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          返回列表
        </button>
      </PageHead>
      <PlanTabs active="plans" @select="onTab" />
      <PlanForm
        :key="formKey"
        :mode="formMode"
        :edit-id="formId"
        :initial="formInitial"
        @cancel="goList"
        @dirty="formDirty = true"
        @saved="onSaved"
      />
    </template>

    <!-- 停用确认 -->
    <UiModal v-model="stopOpen" title="停用服务方案" size="sm">
      <div v-if="stopTarget" class="plan-modal-sub">{{ stopTarget.name }}</div>
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>停用后该方案不再生成新账单，历史账单与员工归属保留；可随时重新启用。</span>
      </div>
      <div class="plan-modal-tip">如果只是调整价格，建议直接编辑方案，不必停用。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="stopOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmStop">确认停用</button>
      </template>
    </UiModal>

    <!-- 已有账单，不能删除 -->
    <UiModal v-model="billsOpen" title="该方案已有账单，不能删除" size="sm">
      <div v-if="blockedPlan" class="plan-modal-sub">{{ blockedPlan.name }}</div>
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>该方案已产生 {{ blockedPlan ? blockedPlan.bills : 0 }} 期账单，删除会导致历史账单失去计价依据。请改用「停用」，停用后不再出新账单。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="billsOpen = false">知道了</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="stopFromBlocked">去停用</button>
      </template>
    </UiModal>

    <!-- 删除确认 -->
    <UiModal v-model="removeOpen" title="删除服务方案" size="sm">
      <div v-if="removeTarget" class="plan-modal-sub">{{ removeTarget.name }}</div>
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>删除后无法恢复。该方案尚未出账，删除不影响历史数据。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="removeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmRemove">确认删除</button>
      </template>
    </UiModal>

    <!-- 放弃未保存修改 -->
    <UiModal v-model="leaveOpen" title="放弃未保存的修改？" size="sm">
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>当前方案有未保存的内容，离开后填写的信息会丢失。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="leaveOpen = false">继续编辑</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmLeave">放弃修改</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import PlanTabs from '../components/PlanTabs.vue'
import PlanForm from '../components/PlanForm.vue'
import PlanDetail from '../components/PlanDetail.vue'
import { usePlanStore } from '@/stores/plan'
import { PLAN_STATUS } from '@/data/plan'
import { priceText, tagType } from '../helpers'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'

const store = usePlanStore()
const router = useRouter()

const view = ref('list')
const detailId = ref(null)
const current = computed(() => (detailId.value ? store.planById(detailId.value) || null : null))
const relatedProjects = computed(() => store.projects.filter((x) => x.planId === detailId.value))

const draft = reactive({ kw: '', contractNo: '', status: '' })
const applied = reactive({ kw: '', contractNo: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.plans
    .filter((p) => {
      if (applied.kw && !String(p.name || '').includes(applied.kw)) return false
      if (applied.contractNo && !String(p.contractNo || '').toLowerCase().includes(applied.contractNo.toLowerCase())) return false
      if (applied.status && p.status !== applied.status) return false
      return true
    })
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const hasFilter = computed(() => !!(applied.kw || applied.contractNo || applied.status))
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / size.value)))
watch(totalPages, (t) => {
  if (page.value > t) page.value = t
})

function apply() {
  applied.kw = draft.kw.trim()
  applied.contractNo = draft.contractNo.trim()
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.contractNo = ''
  draft.status = ''
  apply()
}

const formMode = ref('new')
const formId = ref('')
const formInitial = ref({})
const formDirty = ref(false)
const formKey = ref(0)

function clone(v) {
  return JSON.parse(JSON.stringify(v))
}
function openNew() {
  formMode.value = 'new'
  formId.value = ''
  formInitial.value = {}
  formDirty.value = false
  formKey.value += 1
  view.value = 'form'
  window.scrollTo(0, 0)
}
function openEdit(p) {
  if (!p) return
  formMode.value = 'edit'
  formId.value = p.id
  formInitial.value = clone(p)
  formDirty.value = false
  formKey.value += 1
  view.value = 'form'
  window.scrollTo(0, 0)
}
function openCopy(p) {
  if (!p) return
  const n = clone(p)
  n.id = ''
  n.name = `${p.name}（副本）`
  n.bills = 0
  n.status = '停用'
  n.createdAt = ''
  formMode.value = 'new'
  formId.value = ''
  formInitial.value = n
  formDirty.value = true
  formKey.value += 1
  view.value = 'form'
  window.scrollTo(0, 0)
  toastOk('已复制为一条新方案，确认名称与价格后保存')
}
function openDetail(p) {
  detailId.value = p.id
  view.value = 'detail'
  window.scrollTo(0, 0)
}
function onSaved(id) {
  formDirty.value = false
  detailId.value = id
  view.value = 'detail'
  window.scrollTo(0, 0)
}

const pendingAction = ref('list')
const leaveOpen = ref(false)

function goList() {
  if (view.value === 'form' && formDirty.value) {
    pendingAction.value = 'list'
    leaveOpen.value = true
    return
  }
  view.value = 'list'
  formDirty.value = false
  formId.value = ''
  window.scrollTo(0, 0)
}
function confirmLeave() {
  leaveOpen.value = false
  formDirty.value = false
  const act = pendingAction.value
  pendingAction.value = 'list'
  if (act === 'charges') {
    router.push({ name: 'module-page', params: { module: 'plan', page: '收费项字典' } })
  } else {
    view.value = 'list'
    formId.value = ''
    window.scrollTo(0, 0)
  }
}
function onTab(key) {
  if (key === 'plans') {
    goList()
    return
  }
  if (key === 'charges') {
    if (view.value === 'form' && formDirty.value) {
      pendingAction.value = 'charges'
      leaveOpen.value = true
      return
    }
    router.push({ name: 'module-page', params: { module: 'plan', page: '收费项字典' } })
  }
}

const stopOpen = ref(false)
const stopTarget = ref(null)
const billsOpen = ref(false)
const blockedPlan = ref(null)
const removeOpen = ref(false)
const removeTarget = ref(null)

function requestStop(p) {
  if (!p) return
  stopTarget.value = p
  stopOpen.value = true
}
function confirmStop() {
  const p = stopTarget.value
  stopOpen.value = false
  if (!p) return
  store.updatePlan(p.id, { status: '停用' })
  toastWarn('方案已停用，不再生成新账单')
}
function startPlan(p) {
  if (!p) return
  store.updatePlan(p.id, { status: '启用' })
  toastOk('方案已启用，可参与本月账单计算')
}
function requestRemove(p) {
  if (!p) return
  if (Number(p.bills) > 0) {
    blockedPlan.value = p
    billsOpen.value = true
    return
  }
  removeTarget.value = p
  removeOpen.value = true
}
function stopFromBlocked() {
  const p = blockedPlan.value
  billsOpen.value = false
  if (p) {
    stopTarget.value = p
    stopOpen.value = true
  }
}
function confirmRemove() {
  const p = removeTarget.value
  if (!p) return
  const r = store.removePlan(p.id)
  removeOpen.value = false
  if (!r.ok) {
    if (r.reason === 'bills') {
      blockedPlan.value = p
      billsOpen.value = true
    } else if (r.reason === 'used') {
      toastErr('该方案已被员工或项目引用，不能删除，可改为停用')
    }
    return
  }
  if (detailId.value === p.id) {
    detailId.value = null
    view.value = 'list'
  }
  toastOk('服务方案已删除')
}
</script>

<style scoped>
.plan-filter-card {
  margin-bottom: 16px;
}
.plan-list-extra {
  font-size: 12px;
  font-weight: 400;
  color: var(--muted-foreground);
}
.plan-nowrap {
  white-space: nowrap;
}
.plan-link-danger {
  color: var(--destructive) !important;
}
.plan-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex: none;
}
.plan-modal-sub {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--muted-foreground);
  word-break: break-word;
}
.plan-modal-tip {
  margin-top: 10px;
  font-size: 13px;
  color: var(--muted-foreground);
  line-height: 1.7;
}
.ui-alert + .ui-alert,
.ui-alert + .plan-modal-tip {
  margin-top: 8px;
}
@media (max-width: 720px) {
  .pv-detail-head {
    flex-wrap: wrap;
  }
}
</style>
