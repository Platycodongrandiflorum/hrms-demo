<template>
  <div>
    <template v-if="detailId">
      <div class="pv-detail-head">
        <div>
          <button type="button" class="ui-btn ui-btn--link pv-detail-back" @click="closeDetail">‹ 项目管理</button>
          <div class="pv-detail-name">{{ detail.name }}</div>
          <div class="pv-detail-sub">{{ detail.projectId }} · {{ detail.customer }}</div>
        </div>
        <div class="pv-page-head__act">
          <button type="button" class="ui-btn ui-btn--default" @click="openEdit(detail)">编辑</button>
          <UiTag :text="detail.status" />
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="pv-kv pv-kv--4">
            <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ detail.bizType }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">项目负责人</div><div class="ui-desc__value">{{ detail.owner }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">在岗人数</div><div class="ui-desc__value pv-num">{{ detail.headcount }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">合同金额</div><div class="ui-desc__value pv-num">{{ moneyC(detail.contractAmt) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ planName(detail.planId) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">项目组</div><div class="ui-desc__value">{{ detail.groupId || '独立核算' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">开始日期</div><div class="ui-desc__value pv-num">{{ detail.start || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">结束日期</div><div class="ui-desc__value pv-num">{{ detail.end || '—' }}</div></div>
          </div>
        </div>
      </div>

      <div class="ui-card" style="margin-top: var(--space-md)">
        <div class="ui-card__body">
          <div class="pv-page-head__title" style="font-size: var(--font-size-md); margin-bottom: var(--space-md)">本月经营</div>
          <div class="pl-grid">
            <div class="pl-item"><div class="pl-item__k">自营收入</div><div class="pl-item__v">{{ moneySC(pl.rev) }}</div></div>
            <div class="pl-item"><div class="pl-item__k">直接成本</div><div class="pl-item__v">{{ moneySC(pl.directCost) }}</div></div>
            <div class="pl-item"><div class="pl-item__k">毛利</div><div class="pl-item__v" :style="pl.gross < 0 ? 'color: var(--palette-error-6)' : ''">{{ moneySC(pl.gross) }}</div></div>
            <div class="pl-item"><div class="pl-item__k">分摊费用</div><div class="pl-item__v">{{ moneySC(pl.alloc) }}</div></div>
            <div class="pl-item"><div class="pl-item__k">全成本利润</div><div class="pl-item__v" :style="pl.fullCost < 0 ? 'color: var(--palette-error-6)' : ''">{{ moneySC(pl.fullCost) }}</div></div>
          </div>
          <div style="margin-top: var(--space-sm); font-size: var(--font-size-xs); color: rgba(0,0,0,.45)">
            统计期间 {{ DEFAULT_MONTH }}<template v-if="pl.flag"> · {{ pl.flag.text }}</template>
          </div>
        </div>
      </div>
    </template>

    <template v-else>
      <PageHead title="项目管理">
        <button type="button" class="ui-btn ui-btn--primary" @click="openAdd">新增项目</button>
      </PageHead>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">项目</span>
                <input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="项目名称 / 编号" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">客户</span>
                <input v-model="draft.customer" class="ui-input pv-filter__ctrl" placeholder="客户名称" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">业务类型</span>
                <div class="pv-filter__ctrl" style="width: 140px">
                  <select v-model="draft.bizType" class="ui-select" @change="apply">
                    <option value="">全部业务</option>
                    <option v-for="b in BIZ_LINES" :key="b" :value="b">{{ b }}</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl" style="width: 130px">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部状态</option>
                    <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>项目</th>
                <th>客户</th>
                <th>业务类型</th>
                <th class="cell-num">在岗人数</th>
                <th class="cell-num">合同金额</th>
                <th>负责人</th>
                <th>周期</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pageRows" :key="p.projectId">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.name }}</div>
                    <div class="pv-cell__sub">{{ p.projectId }}<template v-if="p.groupId"> · {{ p.groupId }}</template></div>
                  </div>
                </td>
                <td>{{ p.customer }}</td>
                <td><span class="ui-tag ui-tag--outline">{{ p.bizType }}</span></td>
                <td class="cell-num">{{ p.headcount }}</td>
                <td class="cell-num">{{ moneyC(p.contractAmt) }}</td>
                <td>{{ p.owner }}</td>
                <td class="cell-num">{{ p.start }} ~ {{ p.end }}</td>
                <td><UiTag :text="p.status" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(p)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="askRemove(p)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="9"><div class="pv-empty-cell">没有符合条件的项目</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="padding: 0 var(--space-lg) var(--space-md)">
          <UiPager v-model:page="page" :total="filtered.length" :size="10" />
        </div>
      </div>

      <UiModal v-model="formOpen" :title="formMode === 'add' ? '新增项目' : '编辑项目'" size="lg">
        <div class="pv-form-grid">
          <div class="ui-field">
            <span class="ui-field__label ui-field__label--required">项目名称</span>
            <input v-model="form.name" class="ui-input" placeholder="请输入项目名称" />
          </div>
          <div class="ui-field">
            <span class="ui-field__label ui-field__label--required">客户</span>
            <input v-model="form.customer" class="ui-input" placeholder="请输入客户名称" />
          </div>
          <div class="ui-field">
            <span class="ui-field__label">业务类型</span>
            <select v-model="form.bizType" class="ui-select">
              <option v-for="b in BIZ_LINES" :key="b" :value="b">{{ b }}</option>
            </select>
          </div>
          <div class="ui-field">
            <span class="ui-field__label">服务方案</span>
            <select v-model="form.planId" class="ui-select">
              <option value="">请选择</option>
              <option v-for="p in people.plans" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
          <div class="ui-field">
            <span class="ui-field__label">在岗人数</span>
            <input v-model="form.headcount" class="ui-input" type="number" min="0" />
          </div>
          <div class="ui-field">
            <span class="ui-field__label">合同金额（元）</span>
            <input v-model="form.contractAmt" class="ui-input" type="number" min="0" />
          </div>
          <div class="ui-field">
            <span class="ui-field__label">负责人</span>
            <input v-model="form.owner" class="ui-input" placeholder="请输入负责人" />
          </div>
          <div class="ui-field">
            <span class="ui-field__label">状态</span>
            <select v-model="form.status" class="ui-select">
              <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
          <div class="ui-field">
            <span class="ui-field__label">开始日期</span>
            <input v-model="form.start" class="ui-input" type="date" />
          </div>
          <div class="ui-field">
            <span class="ui-field__label">结束日期</span>
            <input v-model="form.end" class="ui-input" type="date" />
          </div>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
        </template>
      </UiModal>

      <UiModal v-model="removeOpen" title="删除项目" size="sm">
        <div>确定删除「{{ removeTarget?.name }}」？删除后该项目的历史经营数据仍会保留在报表中。</div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="removeOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--danger" @click="doRemove">删除</button>
        </template>
      </UiModal>
    </template>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useBusinessStore } from '@/stores/business'
import { usePeopleStore } from '@/stores/people'
import { BIZ_LINES, DEFAULT_MONTH, plOfProject } from '@/data/business'
import { moneyC, moneySC } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const route = useRoute()
const router = useRouter()
const store = useBusinessStore()
const people = usePeopleStore()

const STATUSES = ['执行中', '待启动', '已暂停', '已结算', '已终止']
const draft = reactive({ keyword: '', customer: '', bizType: '', status: '' })
const applied = reactive({ ...draft })
const page = ref(1)

const filtered = computed(() => store.projects.filter((p) => {
  if (applied.keyword && !`${p.name}${p.projectId}`.includes(applied.keyword.trim())) return false
  if (applied.customer && !p.customer.includes(applied.customer.trim())) return false
  if (applied.bizType && p.bizType !== applied.bizType) return false
  if (applied.status && p.status !== applied.status) return false
  return true
}))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { keyword: '', customer: '', bizType: '', status: '' })
  apply()
}

function planName(id) {
  return (people.plans.find((p) => p.id === id) || {}).name || (id || '—')
}

const detailId = ref('')
const detail = computed(() => store.projects.find((p) => p.projectId === detailId.value) || {})
const pl = computed(() => detailId.value ? plOfProject(DEFAULT_MONTH, detailId.value) : {})

function openDetail(p) {
  router.replace({ query: { ...route.query, project: p.projectId } })
}
function closeDetail() {
  const q = { ...route.query }
  delete q.project
  router.replace({ query: q })
}
watch(() => route.query.project, (id) => { detailId.value = id || '' }, { immediate: true })

const formOpen = ref(false)
const formMode = ref('add')
const editingId = ref('')
const form = reactive({
  name: '', customer: '', bizType: '劳务派遣', planId: '', headcount: '', contractAmt: '',
  owner: '', status: '执行中', start: '', end: ''
})

function openAdd() {
  formMode.value = 'add'
  editingId.value = ''
  Object.assign(form, {
    name: '', customer: '', bizType: '劳务派遣', planId: '', headcount: '', contractAmt: '',
    owner: '', status: '执行中', start: '', end: ''
  })
  formOpen.value = true
}
function openEdit(p) {
  formMode.value = 'edit'
  editingId.value = p.projectId
  Object.assign(form, {
    name: p.name, customer: p.customer, bizType: p.bizType, planId: p.planId || '',
    headcount: p.headcount, contractAmt: p.contractAmt, owner: p.owner,
    status: p.status, start: p.start, end: p.end
  })
  formOpen.value = true
}

function save() {
  if (!form.name.trim()) { toastWarn('请填写项目名称'); return }
  if (!form.customer.trim()) { toastWarn('请填写客户'); return }
  if (formMode.value === 'add') {
    store.addProject({ ...form })
    toastOk('项目已创建')
  } else {
    store.updateProject(editingId.value, { ...form })
    toastOk('项目已保存')
  }
  formOpen.value = false
}

const removeOpen = ref(false)
const removeTarget = ref(null)
function askRemove(p) {
  removeTarget.value = p
  removeOpen.value = true
}
function doRemove() {
  store.removeProject(removeTarget.value.projectId)
  removeOpen.value = false
  toastOk('项目已删除')
}
</script>

<style scoped>
.pl-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-md);
}
.pl-item {
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  padding: var(--space-md);
}
.pl-item__k {
  font-size: var(--font-size-xs);
  color: rgba(0, 0, 0, 0.45);
}
.pl-item__v {
  margin-top: 4px;
  font-size: 18px;
  font-weight: var(--font-weight-strong);
  font-variant-numeric: tabular-nums;
}
</style>
