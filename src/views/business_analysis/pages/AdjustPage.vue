<template>
  <div>
    <PageHead title="调整审核">
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!stat.pending" :title="stat.pending ? '' : '当前没有待审核的调整'" @click="openBatch">
        批量通过（{{ stat.pending }}）
      </button>
    </PageHead>

    <div class="statline">
      <div class="statline__item">
        <span class="statline__k">待审核</span>
        <span class="statline__v" :class="{ 'statline__v--warn': stat.pending }">{{ stat.pending }} 笔</span>
        <span class="statline__foot">{{ stat.pending ? '需尽快处理' : '已清空' }}</span>
      </div>
      <div class="statline__item"><span class="statline__k">已通过</span><span class="statline__v statline__v--primary">{{ stat.approved }} 笔</span></div>
      <div class="statline__item"><span class="statline__k">已驳回</span><span class="statline__v">{{ stat.rejected }} 笔</span></div>
      <div class="statline__item">
        <span class="statline__k">待审调整规模</span>
        <span class="statline__v">{{ money(scaleDelta) }}</span>
        <span class="statline__foot">正向与反向调整的绝对值之和</span>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">单据状态</span>
              <div class="pv-filter__ctrl" style="width: 140px">
                <select v-model="draft.status" class="ui-select">
                  <option value="">全部状态</option>
                  <option value="pending">待审核</option>
                  <option value="approved">已通过</option>
                  <option value="rejected">已驳回</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">账期年份</span>
              <div class="pv-filter__ctrl" style="width: 140px">
                <select v-model="draft.year" class="ui-select">
                  <option value="">全部年份</option>
                  <option v-for="y in years" :key="y" :value="y">{{ y }} 年</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          </div>
        </div>
      </div>

      <div class="table-card" style="margin-top: 0; border: 0; border-radius: 0">
        <div class="table-card__head">
          <div class="table-card__title">调整单据（{{ filtered.length }}）</div>
          <div class="table-card__extra">修改需成对：调增一处必然调减另一处，总额保持不变</div>
        </div>
        <div class="table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>账期</th>
                <th>提交人</th>
                <th>费用类型</th>
                <th>分摊对象</th>
                <th class="cell-num">系统值</th>
                <th class="cell-num">调整额</th>
                <th class="cell-num">调整后</th>
                <th>调整原因</th>
                <th>状态</th>
                <th class="cell-op">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in pageRows" :key="a.id">
                <td>{{ a.month }}</td>
                <td>
                  {{ a.createdBy || '—' }}
                  <span v-if="a.createdBy === store.currentUser" class="adj-self" title="该单由当前账号提交，超管可自审">本人提交</span>
                  <span class="cell-sub">{{ (a.createdAt || '').slice(5, 16) }}</span>
                </td>
                <td>{{ a.categoryName }}<span class="cell-sub">{{ a.expenseId || '—' }}</span></td>
                <td>{{ a.targetName }}<span class="cell-sub">{{ a.targetId }}</span></td>
                <td class="cell-num">{{ moneySC(a.systemAmount) }}</td>
                <td class="cell-num">{{ a.delta >= 0 ? '+' : '' }}{{ money(a.delta) }}</td>
                <td class="cell-num">{{ moneySC(round2(a.systemAmount + a.delta)) }}</td>
                <td><span class="adj-reason__t" :title="a.reason">{{ a.reason }}</span></td>
                <td>
                  <UiTag :text="a.status" :type="adjStatusType(a.status)" />
                  <span v-if="a.approvedBy" class="cell-sub">{{ a.approvedBy }} · {{ (a.approvedAt || '').slice(5, 16) }}</span>
                </td>
                <td class="cell-op">
                  <div class="row-actions">
                    <template v-if="a.status === '待审批'">
                      <button type="button" class="ui-btn ui-btn--link" @click="openApprove(a)">通过</button>
                      <span class="row-actions__divider"></span>
                      <button type="button" class="ui-btn ui-btn--link link-danger" @click="openReject(a)">驳回</button>
                    </template>
                    <template v-else-if="a.status === '已批准'">
                      <button type="button" class="ui-btn ui-btn--link" @click="openRevoke(a)">撤销</button>
                    </template>
                    <span v-else class="cell-empty">—</span>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="10">
                  <div class="empty-block">
                    <div class="empty-block__title">{{ applied.status === 'pending' ? '没有待审核的调整' : '没有符合条件的记录' }}</div>
                    <div class="empty-block__desc">{{ applied.status === 'pending' ? '当前所有手工调整都已处理完毕' : '换个状态或年份看看' }}</div>
                    <button v-if="applied.status || applied.year" type="button" class="ui-btn ui-btn--soft" @click="showAll">查看全部</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" :total="filtered.length" :size="10" />
      </div>
    </div>

    <UiModal v-model="confirmOpen" :title="confirmTitle" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 10px">{{ confirmSub }}</div>
      <template v-if="confirmKind === 'approve'">
        <div class="ui-text">确认后该调整计入项目成本。</div>
        <div class="impact-box" style="margin-top: 12px">
          <div class="impact-row"><span>分摊对象</span><b>{{ confirmTarget.targetName }}</b></div>
          <div class="impact-row"><span>系统值 → 调整后</span><b>{{ moneySC(confirmTarget.systemAmount) }} → {{ moneySC(round2(confirmTarget.systemAmount + confirmTarget.delta)) }}</b></div>
          <div class="impact-row"><span>调整原因</span><b>{{ confirmTarget.reason }}</b></div>
        </div>
      </template>
      <template v-else-if="confirmKind === 'reject'">
        <div class="ui-text">驳回后该调整不计入成本，系统分摊值仍然有效。</div>
        <div class="impact-box" style="margin-top: 12px">
          <div class="impact-row"><span>涉及金额</span><b>{{ confirmTarget.delta >= 0 ? '+' : '' }}{{ money(confirmTarget.delta) }}</b></div>
        </div>
      </template>
      <template v-else-if="confirmKind === 'revoke'">
        <div class="ui-text">撤销后该行回到系统分摊值，调整记录仍保留。</div>
        <div class="impact-box" style="margin-top: 12px">
          <div class="impact-row"><span>将回退金额</span><b>{{ confirmTarget.delta >= 0 ? '−' : '+' }}{{ money(Math.abs(confirmTarget.delta)) }}</b></div>
          <div class="impact-row"><span>回退后数值</span><b>{{ moneySC(confirmTarget.systemAmount) }}</b></div>
        </div>
        <div class="form-hint">如果本期已结账，撤销调整会让合计再次不等于费用总额，系统将提示重算。</div>
      </template>
      <template v-else>
        <div class="impact-box">
          <div v-for="a in confirmPending.slice(0, 10)" :key="a.id" class="impact-row">
            <span>{{ a.month }} · {{ a.targetName }} · {{ a.categoryName }}</span>
            <b>{{ a.delta >= 0 ? '+' : '' }}{{ money(a.delta) }}</b>
          </div>
          <div v-if="confirmPending.length > 10" class="impact-row">
            <span>另有 {{ confirmPending.length - 10 }} 笔…</span><b></b>
          </div>
        </div>
        <div class="ui-text" style="margin-top: 10px">通过后调整额计入当期分摊结果，合计仍须等于费用总额。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmOpen = false">取消</button>
        <button type="button" class="ui-btn" :class="confirmKind === 'approve' || confirmKind === 'batch' ? 'ui-btn--primary' : 'ui-btn--danger'" @click="confirmDo">
          {{ confirmOkText }}
        </button>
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
import { useBusinessStore } from '@/stores/business'
import { round2 } from '@/data/business'
import { money, moneySC } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useBusinessStore()

const draft = reactive({ status: 'pending', year: '' })
const applied = reactive({ status: 'pending', year: '' })
const page = ref(1)

const all = computed(() => {
  store.revision
  return store.adjustments.slice()
})
const stat = computed(() => {
  const s = { pending: 0, approved: 0, rejected: 0 }
  all.value.forEach((a) => {
    if (a.status === '待审批') s.pending++
    else if (a.status === '已批准') s.approved++
    else if (a.status === '已驳回') s.rejected++
  })
  return s
})
const scaleDelta = computed(() => round2(
  all.value.filter((a) => a.status === '待审批').reduce((s, a) => s + Math.abs(Number(a.delta) || 0), 0)
))
const years = computed(() => [...new Set(all.value.map((a) => String(a.month || '').slice(0, 4)).filter(Boolean))].sort())

const filtered = computed(() => {
  const weight = { 待审批: 0, 已批准: 1, 已驳回: 2 }
  return all.value.filter((a) => {
    if (applied.status === 'pending' && a.status !== '待审批') return false
    if (applied.status === 'approved' && a.status !== '已批准') return false
    if (applied.status === 'rejected' && a.status !== '已驳回') return false
    if (applied.year && String(a.month).slice(0, 4) !== applied.year) return false
    return true
  }).sort((a, b) => {
    if (weight[a.status] !== weight[b.status]) return weight[a.status] - weight[b.status]
    return a.createdAt < b.createdAt ? 1 : -1
  })
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { status: '', year: '' })
  apply()
}
function showAll() {
  Object.assign(draft, { status: '', year: '' })
  apply()
}

function adjStatusType(status) {
  if (status === '已批准') return 'success'
  if (status === '已驳回') return 'error'
  return 'warning'
}

const confirmOpen = ref(false)
const confirmKind = ref('approve')
const confirmTarget = ref({})
const confirmPending = ref([])

const confirmTitle = computed(() => {
  if (confirmKind.value === 'approve') return '批准手工调整'
  if (confirmKind.value === 'reject') return '驳回手工调整'
  if (confirmKind.value === 'revoke') return '撤销已批准的调整'
  return `批量通过 ${confirmPending.value.length} 笔调整`
})
const confirmSub = computed(() => {
  if (confirmKind.value === 'batch') {
    const d = round2(confirmPending.value.reduce((s, a) => s + a.delta, 0))
    return `合计调整额 ${d >= 0 ? '+' : '−'}${money(Math.abs(d))}`
  }
  const a = confirmTarget.value
  if (confirmKind.value === 'approve') return `${a.id} · ${a.categoryName}`
  return a.id || ''
})
const confirmOkText = computed(() => {
  if (confirmKind.value === 'approve') return '确认批准'
  if (confirmKind.value === 'reject') return '确认驳回'
  if (confirmKind.value === 'revoke') return '确认撤销'
  return '全部通过'
})

function openApprove(a) {
  confirmKind.value = 'approve'
  confirmTarget.value = a
  confirmOpen.value = true
}
function openReject(a) {
  confirmKind.value = 'reject'
  confirmTarget.value = a
  confirmOpen.value = true
}
function openRevoke(a) {
  confirmKind.value = 'revoke'
  confirmTarget.value = a
  confirmOpen.value = true
}
function openBatch() {
  const pend = all.value.filter((a) => a.status === '待审批')
  if (!pend.length) { toastWarn('没有待审核的调整'); return }
  confirmKind.value = 'batch'
  confirmPending.value = pend
  confirmOpen.value = true
}
function confirmDo() {
  const kind = confirmKind.value
  if (kind === 'approve') {
    const a = confirmTarget.value
    store.approveAdjustment(a.id, store.currentUser)
    toastOk(`已批准调整 ${a.id}`)
  } else if (kind === 'reject') {
    const a = confirmTarget.value
    store.rejectAdjustment(a.id, store.currentUser)
    toastWarn(`已驳回调整 ${a.id}`)
  } else if (kind === 'revoke') {
    const a = confirmTarget.value
    store.revokeAdjustment(a.id, store.currentUser)
    toastWarn(`已撤销调整 ${a.id}`)
  } else {
    const pend = confirmPending.value.slice()
    pend.forEach((a) => store.approveAdjustment(a.id, store.currentUser))
    toastOk(`已通过 ${pend.length} 笔调整`)
  }
  confirmOpen.value = false
}
</script>
