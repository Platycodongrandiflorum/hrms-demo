<template>
  <div>
    <PageHead title="商务合同台账">
      <button type="button" class="ui-btn ui-btn--default" @click="goSign">去合同签署</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-tabs cl-tabs">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          class="ui-tabs__tab"
          :aria-selected="tab === t.key"
          @click="switchTab(t.key)"
        >{{ t.label }}（{{ countOf(t.key) }}）</button>
      </div>
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.customer" class="ui-input" placeholder="输入客户名称" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">合同编号</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.code" class="ui-input" placeholder="如 HT-2026-2001" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">业务类型</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.business" class="ui-select">
                  <option value="">全部业务</option>
                  <option v-for="b in BIZ_TYPES" :key="b" :value="b">{{ b }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">签署状态</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.stage" class="ui-select">
                  <option value="">全部状态</option>
                  <option v-for="s in stageFilters" :key="s.value" :value="s.value">{{ s.label }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">签署方式</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.way" class="ui-select">
                  <option value="">全部方式</option>
                  <option v-for="w in SIGN_WAYS" :key="w" :value="w">{{ w }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="query">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 108px">合同编号</th>
              <th>客户</th>
              <th style="width: 80px">业务类型</th>
              <th style="width: 96px">合同金额</th>
              <th style="width: 64px">负责人</th>
              <th style="width: 168px">起止日期</th>
              <th style="width: 92px">剩余天数</th>
              <th style="width: 112px">签署状态</th>
              <th style="width: 80px">履约状态</th>
              <th style="width: 160px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td class="pv-num cl-strong cl-nowrap">{{ c.code }}</td>
              <td class="cl-name cl-nowrap" :title="c.customer">{{ c.customer }}</td>
              <td><UiTag :text="c.business" type="outline" /></td>
              <td class="pv-num cl-nowrap">{{ money(c.amount) }}</td>
              <td>{{ c.owner }}</td>
              <td class="pv-num cl-nowrap">{{ c.start }} ~ {{ c.end }}</td>
              <td class="pv-num cl-nowrap" :class="daysClass(c)">{{ daysText(c) }}</td>
              <td><UiTag :text="stageText(c)" :type="stageTone(c.stage)" /></td>
              <td><UiTag :text="effectOf(c)" :type="effectTone(effectOf(c))" /></td>
              <td>
                <div class="cl-ops">
                  <button v-if="c.stage === '待发起'" type="button" class="ui-btn ui-btn--link" @click="goSign">去签署</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(c)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link" :disabled="!canRenew(c)" :title="canRenew(c) ? '' : '仅「即将到期」「已到期且未续签」的合同可续签'" @click="renew(c)">续签</button>
                  <button type="button" class="ui-btn ui-btn--link cl-danger" :disabled="!canTerminate(c)" :title="canTerminate(c) ? '' : '未归档、已终止或已被续签取代的合同不可终止'" @click="terminate(c)">终止</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="10"><div class="pv-empty-cell">暂无商务合同</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <ContractDetail v-model="detailOpen" :contract="current" />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ContractDetail from '../components/ContractDetail.vue'
import { BIZ_TYPES, SIGN_WAYS, daysLeft, effectOf, effectTone, stageText, stageTone, useContractStore } from '@/stores/contracts'
import { toastOk, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const router = useRouter()
const store = useContractStore()

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'audit', label: '待审核' },
  { key: 'signing', label: '签署中' },
  { key: 'performing', label: '履约中' },
  { key: 'expiring', label: '即将到期' },
  { key: 'terminated', label: '已终止' }
]
const tab = ref('all')
const filters = reactive({ customer: '', code: '', business: '', stage: '', way: '' })
const applied = reactive({ customer: '', code: '', business: '', stage: '', way: '' })
const page = ref(1)
const size = ref(10)

const stageFilters = [
  { label: '待发起', value: '待发起' },
  { label: '待法务审核', value: '待法务审核' },
  { label: '审核驳回', value: '审核驳回' },
  { label: '待客户签署', value: '待员工签署' },
  { label: '待我方盖章', value: '待企业盖章' },
  { label: '待上传签署件', value: '待上传签署文件' },
  { label: '已归档', value: '已归档' }
]

function inTab(c, key) {
  if (key === 'audit') return c.stage === '待法务审核' || c.stage === '审核驳回'
  if (key === 'signing') return ['待发起', '待员工签署', '待企业盖章', '待上传签署文件'].includes(c.stage)
  if (key === 'performing') return effectOf(c) === '生效中'
  if (key === 'expiring') return effectOf(c) === '即将到期'
  if (key === 'terminated') return effectOf(c) === '已终止'
  return true
}
const filtered = computed(() => {
  let list = store.biz.filter((c) => inTab(c, tab.value))
  const f = applied
  if (f.customer) list = list.filter((c) => c.customer.includes(f.customer))
  if (f.code) list = list.filter((c) => c.code.includes(f.code))
  if (f.business) list = list.filter((c) => c.business === f.business)
  if (f.stage) list = list.filter((c) => c.stage === f.stage)
  if (f.way) list = list.filter((c) => c.way === f.way)
  return list.slice().sort((a, b) => (a.createTime < b.createTime ? 1 : a.createTime > b.createTime ? -1 : 0))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function countOf(key) {
  return store.biz.filter((c) => inTab(c, key)).length
}
function switchTab(key) {
  tab.value = key
  page.value = 1
}
function query() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { customer: '', code: '', business: '', stage: '', way: '' })
  query()
}
watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})

function money(n) {
  return `¥${Number(n || 0).toLocaleString()}`
}
function daysText(c) {
  if (c.stage !== '已归档' || c.terminated || c.supersededBy) return '—'
  const d = daysLeft(c.end)
  if (d < 0) return `已逾期 ${-d} 天`
  return `剩余 ${d} 天`
}
function daysClass(c) {
  if (c.stage !== '已归档' || c.terminated || c.supersededBy) return ''
  const d = daysLeft(c.end)
  if (d < 0) return 'cl-error'
  if (d <= 30) return 'cl-warning'
  return ''
}
function canRenew(c) {
  return c.stage === '已归档' && !c.terminated && !c.supersededBy && ['生效中', '即将到期', '已到期'].includes(effectOf(c))
}
function canTerminate(c) {
  return c.stage === '已归档' && !c.terminated && !c.supersededBy && effectOf(c) !== '已到期'
}

const detailOpen = ref(false)
const current = ref({})
function openDetail(c) {
  current.value = c
  detailOpen.value = true
}
function goSign() {
  router.push('/m/contractcenter/合同签署')
}

async function renew(c) {
  if (!canRenew(c)) return
  try {
    await ElMessageBox.confirm(`确认为「${c.customer}」的商务合同发起续签？系统将生成一份待发起的续签合同。`, '续签确认', {
      confirmButtonText: '发起续签', cancelButtonText: '取消'
    })
    store.renewContract(c.id)
    toastOk('已生成续签合同，请到「合同签署」中发起')
  } catch {}
}
async function terminate(c) {
  if (!canTerminate(c)) return
  try {
    const { value } = await ElMessageBox.prompt(`确认终止「${c.customer}」的商务合同？`, '终止合同', {
      confirmButtonText: '确认终止', cancelButtonText: '取消',
      inputPlaceholder: '请输入终止原因',
      inputValidator: (v) => (v && v.trim() ? true : '请输入终止原因')
    })
    store.terminateContract(c.id, value.trim())
    toastOk('合同已终止')
  } catch {}
}
</script>

<style scoped>
.cl-tabs { padding: 0 16px; }
.ui-table { table-layout: fixed; }
.cl-strong { font-weight: 600; }
.cl-name { font-size: 13px; }
.cl-nowrap { white-space: nowrap; }
.cl-ops { display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; white-space: nowrap; }
.cl-ops .ui-btn--link { padding: 0; font-size: 12px; }
.cl-ops .ui-btn--link:disabled { color: var(--muted-foreground); opacity: .45; cursor: not-allowed; }
.cl-danger { color: var(--palette-error-6); }
.cl-error { color: var(--palette-error-6); }
.cl-warning { color: var(--palette-warning-6); }
</style>
