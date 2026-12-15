<template>
  <div>
    <div class="pv-page-head">
      <div>
        <h1 class="pv-page-head__title">{{ cat }}</h1>
        <div class="pv-page-head__desc">{{ headDesc }}</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="ui-tabs ap-type-tabs" role="tablist">
          <button
            v-for="t in tabs"
            :key="t.key"
            type="button"
            class="ui-tabs__tab"
            role="tab"
            :aria-selected="tab === t.key"
            @click="switchTab(t.key)"
          >{{ t.label }}（{{ counts[t.key] }}）</button>
        </div>

        <div class="ap-subchips">
          <button type="button" class="ap-subchip" :class="{ 'is-active': !sub }" @click="sub = ''">
            全部<b>{{ catPool.length }}</b>
          </button>
          <button
            v-for="s in subTypes"
            :key="s"
            type="button"
            class="ap-subchip"
            :class="{ 'is-active': sub === s }"
            @click="sub = s"
          >{{ s }}<b>{{ catPool.filter((a) => a.sub === s).length }}</b></button>
        </div>

        <!-- 待处理 -->
        <template v-if="tab === 'pending'">
          <div class="pv-toolbar ap-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <div class="pv-filter__ctrl">
                  <input v-model="kwPending" class="ui-input ap-w-200" placeholder="搜索标题 / 申请人" />
                </div>
              </div>
            </div>
            <div class="ui-space">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!selected.length" @click="bulkApprove(true)">批量通过</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!selected.length" @click="bulkApprove(false)">批量驳回</button>
            </div>
          </div>
          <div class="ap-bulkbar">
            <span v-if="selected.length">已选 <b>{{ selected.length }}</b> 条审批单</span>
            <span v-else>勾选后可按审批单批量处理</span>
            <span class="ap-bulkbar__sp"></span>
            <span class="ap-bulkbar__hint">批量单的明细级审批请点「批量审批」逐条处理</span>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr>
                  <th class="pv-checkcol">
                    <label class="ui-check">
                      <input type="checkbox" :checked="allChecked" @change="toggleAll($event.target.checked)" />
                      <span class="ui-check__box">✓</span>
                    </label>
                  </th>
                  <th>申请编号</th>
                  <th>类型</th>
                  <th>子类</th>
                  <th>申请标题</th>
                  <th style="width: 64px">明细</th>
                  <th>申请人</th>
                  <th>申请日期</th>
                  <th style="width: 96px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in pageRows" :key="a.id">
                  <td class="pv-checkcol">
                    <label class="ui-check">
                      <input v-model="selected" type="checkbox" :value="a.id" />
                      <span class="ui-check__box">✓</span>
                    </label>
                  </td>
                  <td class="ap-nowrap ap-num">{{ a.id }}</td>
                  <td class="ap-nowrap">{{ a.cat }}<span v-if="isBatch(a)" class="ap-chip">批量</span></td>
                  <td class="ap-nowrap">{{ a.sub }}</td>
                  <td>
                    <div class="ap-title">{{ a.title }}</div>
                    <div v-if="isBatch(a)" class="ap-subline">
                      <span class="ap-warn">{{ batchStat(a) }}</span> · 审批通过后按明细逐条生效
                    </div>
                  </td>
                  <td class="ap-nowrap ap-num">{{ isBatch(a) ? batchCount(a) : 1 }}</td>
                  <td class="ap-nowrap">{{ a.applicant }}</td>
                  <td class="ap-nowrap ap-num">{{ a.date }}</td>
                  <td class="ap-nowrap">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openHandle(a)">{{ isBatch(a) ? '批量审批' : '审批' }}</button>
                  </td>
                </tr>
                <tr v-if="!pageRows.length">
                  <td colspan="9"><div class="pv-empty-cell">暂无数据</div></td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
        </template>

        <!-- 已处理 -->
        <template v-else-if="tab === 'done'">
          <div class="pv-toolbar ap-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <div class="pv-filter__ctrl">
                  <input v-model="kwDone" class="ui-input ap-w-200" placeholder="搜索标题 / 申请人" />
                </div>
              </div>
              <div class="pv-filter">
                <div class="pv-filter__ctrl">
                  <select v-model="doneRes" class="ui-select ap-w-140">
                    <option value="">全部结果</option>
                    <option v-for="o in DONE_RESULTS" :key="o" :value="o">{{ o }}</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <div class="pv-filter__ctrl ap-range">
                  <input v-model="doneFrom" class="ui-input ap-w-140" type="date" aria-label="处理日期起" />
                  <span class="ap-sep">至</span>
                  <input v-model="doneTo" class="ui-input ap-w-140" type="date" aria-label="处理日期止" />
                </div>
              </div>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>申请编号</th>
                  <th>类型</th>
                  <th>子类</th>
                  <th>申请标题</th>
                  <th style="width: 64px">明细</th>
                  <th>申请人</th>
                  <th>处理日期</th>
                  <th>处理结果</th>
                  <th style="width: 72px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in pageRows" :key="a.id">
                  <td class="ap-nowrap ap-num">{{ a.id }}</td>
                  <td class="ap-nowrap">{{ a.cat }}<span v-if="isBatch(a)" class="ap-chip">批量</span></td>
                  <td class="ap-nowrap">{{ a.sub }}</td>
                  <td>
                    <div class="ap-title">{{ a.title }}</div>
                    <div v-if="isBatch(a)" class="ap-subline">
                      通过 <b class="ap-ok">{{ a.passed || 0 }}</b> · 驳回 <b>{{ a.rejected || 0 }}</b>　按明细逐条回写
                    </div>
                  </td>
                  <td class="ap-nowrap ap-num">{{ isBatch(a) ? (a.detailCount || batchCount(a)) : 1 }}</td>
                  <td class="ap-nowrap">{{ a.applicant }}</td>
                  <td class="ap-nowrap ap-num">{{ a.date }}</td>
                  <td><UiTag :text="a.status" :type="statusType(a.status)" /></td>
                  <td class="ap-nowrap">
                    <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="openView(a)">查看</button>
                  </td>
                </tr>
                <tr v-if="!pageRows.length">
                  <td colspan="9"><div class="pv-empty-cell">暂无数据</div></td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
        </template>

        <!-- 抄送我的 -->
        <template v-else>
          <div class="pv-toolbar ap-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <div class="pv-filter__ctrl">
                  <input v-model="kwCc" class="ui-input ap-w-200" placeholder="搜索标题 / 申请人" />
                </div>
              </div>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>申请编号</th>
                  <th>类型</th>
                  <th>子类</th>
                  <th>申请标题</th>
                  <th style="width: 64px">明细</th>
                  <th>申请人</th>
                  <th>抄送日期</th>
                  <th>审批状态</th>
                  <th style="width: 72px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in pageRows" :key="a.id">
                  <td class="ap-nowrap ap-num">{{ a.id }}</td>
                  <td class="ap-nowrap">{{ a.cat }}<span v-if="isBatch(a)" class="ap-chip">批量</span></td>
                  <td class="ap-nowrap">{{ a.sub }}</td>
                  <td>
                    <div class="ap-title">{{ a.title }}</div>
                    <div v-if="a.node" class="ap-subline">当前节点：{{ a.node }}</div>
                  </td>
                  <td class="ap-nowrap ap-num">{{ isBatch(a) ? (a.detailCount || batchCount(a)) : 1 }}</td>
                  <td class="ap-nowrap">{{ a.applicant }}</td>
                  <td class="ap-nowrap ap-num">{{ a.date }}</td>
                  <td><UiTag :text="a.status" :type="statusType(a.status)" /></td>
                  <td class="ap-nowrap">
                    <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="openView(a)">查看</button>
                  </td>
                </tr>
                <tr v-if="!pageRows.length">
                  <td colspan="9"><div class="pv-empty-cell">暂无数据</div></td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
        </template>
      </div>
    </div>

    <ApprovalDetail
      v-model="detailOpen"
      :app="current"
      :mode="mode"
      @submit="onHandled"
    />

    <BatchApproval
      v-model="batchOpen"
      :app="batchApp"
      @submit="onBatchSubmit"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ApprovalDetail from '../components/ApprovalDetail.vue'
import BatchApproval from '../components/BatchApproval.vue'
import { SUB_TYPES, useApprovalStore } from '@/stores/approval'
import { toastOk, toastWarn } from '@/utils/toast'

const props = defineProps({
  cat: { type: String, default: '假勤审批' }
})

const store = useApprovalStore()
const DONE_RESULTS = ['已通过', '部分通过', '已拒绝', '已驳回']
const tabs = [
  { key: 'pending', label: '待处理' },
  { key: 'done', label: '已处理' },
  { key: 'cc', label: '抄送我的' }
]
const HEAD_META = {
  pending: '当前用户在该类型下待处理的审批事项',
  done: '当前用户在该类型下已处理的审批记录',
  cc: '该类型下抄送给当前用户的审批通知，仅查看不参与审批'
}

const tab = ref('pending')
const sub = ref('')
const kwPending = ref('')
const kwDone = ref('')
const kwCc = ref('')
const doneRes = ref('')
const doneFrom = ref('')
const doneTo = ref('')
const page = ref(1)
const size = ref(10)
const selected = ref([])

const headDesc = computed(() => HEAD_META[tab.value] || '')

const catPool = computed(() => {
  const list = tab.value === 'pending' ? store.pending : tab.value === 'done' ? store.done : store.cc
  return list.filter((a) => a.cat === props.cat)
})

const subTypes = computed(() => {
  const base = (SUB_TYPES[props.cat] || []).slice()
  catPool.value.forEach((a) => {
    if (a.sub && !base.includes(a.sub)) base.push(a.sub)
  })
  return base
})

function isBatch(a) {
  return !!(a && (a.mode === 'batch' || (a.items && a.items.length) || (a.detailCount && a.detailCount > 1)))
}
function batchCount(a) {
  return (a.items && a.items.length) || a.detailCount || 0
}
function batchStat(a) {
  const items = a.items || []
  const w = items.filter((it) => it.level === 'warn').length
  const b = items.filter((it) => it.level === 'block').length
  return `${items.length} 人 · 警告 ${w} · 阻断 ${b}`
}

function matchKw(a, kw) {
  if (!kw) return true
  const k = kw.trim().toLowerCase()
  if (!k) return true
  return String(a.title || '').toLowerCase().includes(k) || String(a.applicant || '').toLowerCase().includes(k)
}

const filtered = computed(() => {
  return catPool.value.filter((a) => {
    if (sub.value && a.sub !== sub.value) return false
    if (tab.value === 'pending') return matchKw(a, kwPending.value)
    if (tab.value === 'done') {
      if (!matchKw(a, kwDone.value)) return false
      if (doneRes.value && a.status !== doneRes.value) return false
      const d = String(a.date || '').slice(0, 10)
      if (doneFrom.value && d < doneFrom.value) return false
      if (doneTo.value && d > doneTo.value) return false
      return true
    }
    return matchKw(a, kwCc.value)
  })
})

const counts = computed(() => {
  const p = store.pending.filter((a) => a.cat === props.cat && (!sub.value || a.sub === sub.value) && matchKw(a, kwPending.value)).length
  const d = store.done.filter((a) => {
    if (a.cat !== props.cat) return false
    if (sub.value && a.sub !== sub.value) return false
    if (!matchKw(a, kwDone.value)) return false
    if (doneRes.value && a.status !== doneRes.value) return false
    const day = String(a.date || '').slice(0, 10)
    if (doneFrom.value && day < doneFrom.value) return false
    if (doneTo.value && day > doneTo.value) return false
    return true
  }).length
  const c = store.cc.filter((a) => a.cat === props.cat && (!sub.value || a.sub === sub.value) && matchKw(a, kwCc.value)).length
  return { pending: p, done: d, cc: c }
})

const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const allChecked = computed(() => filtered.value.length > 0 && filtered.value.every((a) => selected.value.includes(a.id)))

watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})

watch([tab, sub, kwPending, kwDone, kwCc, doneRes, doneFrom, doneTo], () => {
  page.value = 1
  selected.value = []
})

watch(
  () => props.cat,
  () => {
    tab.value = 'pending'
    sub.value = ''
    kwPending.value = ''
    kwDone.value = ''
    kwCc.value = ''
    doneRes.value = ''
    doneFrom.value = ''
    doneTo.value = ''
    page.value = 1
    selected.value = []
  }
)

function switchTab(key) {
  if (tab.value === key) return
  tab.value = key
  sub.value = ''
}

function toggleAll(checked) {
  selected.value = checked ? filtered.value.map((a) => a.id) : []
}

const STATUS_MAP = { 待处理: 'warning', 已通过: 'success', 部分通过: 'warning', 已拒绝: 'error', 已驳回: 'error', 已抄送: 'default', 审批中: 'warning' }
function statusType(s) {
  return STATUS_MAP[s] || 'default'
}

/* 批量审批弹窗 / 详情弹窗 */
const batchOpen = ref(false)
const batchApp = ref({})
const detailOpen = ref(false)
const current = ref({})
const mode = ref('view')

function openHandle(a) {
  if (isBatch(a)) {
    batchApp.value = a
    batchOpen.value = true
    return
  }
  current.value = a
  mode.value = 'handle'
  detailOpen.value = true
}

function openView(a) {
  current.value = a
  mode.value = 'view'
  detailOpen.value = true
}

function onHandled({ pass, comment }) {
  store.handle(current.value.id, pass, comment)
  detailOpen.value = false
  selected.value = selected.value.filter((id) => id !== current.value.id)
  toastOk(pass ? '审批已通过' : '审批已拒绝')
}

function onBatchSubmit(payload) {
  const app = store.handleBatch(batchApp.value.id, payload)
  batchOpen.value = false
  selected.value = selected.value.filter((id) => id !== batchApp.value.id)
  const passed = app ? app.passed : 0
  const rejected = app ? app.rejected : 0
  toastOk(`审批完成：通过 ${passed} 人 / 驳回 ${rejected} 人，结果已按明细回写异动记录`)
}

function bulkApprove(pass) {
  const ids = selected.value.filter((id) => filtered.value.some((a) => a.id === id))
  if (!ids.length) {
    toastWarn('请先勾选审批单')
    return
  }
  let batchN = 0
  let detailN = 0
  ids.forEach((id) => {
    const a = store.pending.find((x) => x.id === id)
    if (a && isBatch(a)) {
      batchN++
      detailN += batchCount(a)
    }
  })
  store.bulkHandle(ids, pass, '')
  selected.value = []
  toastOk(
    `已批量${pass ? '通过' : '驳回'} ${ids.length} 条审批单` +
    (detailN ? `（含 ${batchN} 张批量单共 ${detailN} 条明细）` : '')
  )
}
</script>

<style scoped>
.ap-type-tabs { margin-bottom: var(--space-md); }
.ap-subchips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.ap-subchip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
  color: var(--foreground);
  background: var(--background);
  border: 1px solid var(--border);
  border-radius: 14px;
  cursor: pointer;
}
.ap-subchip b { font-weight: 500; color: var(--muted-foreground); }
.ap-subchip:hover { border-color: var(--primary); color: var(--primary); }
.ap-subchip.is-active { color: var(--primary); background: var(--palette-primary-1); border-color: var(--palette-primary-3); }
.ap-subchip.is-active b { color: var(--primary); }
.ap-toolbar { margin-bottom: 10px; align-items: center; gap: 10px; }
.ap-w-200 { width: 200px; max-width: 100%; }
.ap-w-140 { width: 140px; }
.ap-range { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.ap-sep { font-size: 12px; color: var(--muted-foreground); }
.ap-bulkbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 12px;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--foreground);
  background: var(--palette-neutral-1, #fafafa);
  border: 1px solid var(--divider-color);
  border-radius: 6px;
}
.ap-bulkbar b { color: var(--primary); font-weight: 600; }
.ap-bulkbar__sp { flex: 1; }
.ap-bulkbar__hint { font-size: var(--font-size-xs, 12px); color: var(--muted-foreground); }
.ap-nowrap { white-space: nowrap; }
.ap-num { font-variant-numeric: tabular-nums; }
.ap-title { min-width: 0; line-height: 1.5; }
.ap-subline { display: block; font-size: 12px; color: var(--muted-foreground); margin-top: 2px; line-height: 1.5; }
.ap-warn { color: var(--palette-warning-7, var(--palette-warning-6)); }
.ap-ok { color: var(--palette-success-6); }
.ap-chip {
  display: inline-block;
  margin-left: 6px;
  padding: 0 5px;
  font-size: 11px;
  line-height: 17px;
  color: var(--palette-warning-7, var(--palette-warning-6));
  background: var(--palette-warning-1, #fffbe6);
  border: 1px solid var(--palette-warning-3, #ffe58f);
  border-radius: 4px;
}
</style>
