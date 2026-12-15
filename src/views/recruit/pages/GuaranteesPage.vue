<template>
  <div>
    <PageHead title="保证期管理" />

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="候选人 / 保证期编号" @keyup.enter="apply" />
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
          <span class="ui-text--tertiary">共 {{ filtered.length }} 条 · 保障中 {{ activeCount }} 条</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>编号</th>
              <th>候选人 / 客户</th>
              <th>起保 / 保障期</th>
              <th>状态</th>
              <th>离职</th>
              <th>替换人</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in pageRows" :key="g.id">
              <td class="pv-num">{{ g.id }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ store.candidateById(g.candidate)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ custShort(store, pjOf(g)?.customerId) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ g.start }}</div>
                  <div class="pv-cell__sub pv-num">{{ g.days }} 天 · 至 {{ endOf(g) }}</div>
                </div>
              </td>
              <td><UiTag :text="g.status" :type="tagOf(g.status)" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ g.leave || '—' }}</div>
                  <div class="pv-cell__sub">{{ g.reason || '' }}</div>
                </div>
              </td>
              <td>{{ g.replace ? store.candidateById(g.replace)?.name || g.replace : '—' }}</td>
              <td>
                <div class="pv-ops">
                  <button v-if="g.status === '保障中'" type="button" class="ui-btn ui-btn--link" @click="openLeave(g)">登记离职</button>
                  <button v-if="g.status === '保障中' && canPass(g)" type="button" class="ui-btn ui-btn--link" @click="pass(g)">确认过保</button>
                  <button v-if="g.status === '保障中' && !canPass(g)" type="button" class="ui-btn ui-btn--link" disabled :title="`${endOf(g)} 才届满`">未到期</button>
                  <button v-if="g.status === '替换中'" type="button" class="ui-btn ui-btn--link" @click="openReplace(g)">安排替换</button>
                  <button v-if="g.status === '替换中'" type="button" class="ui-btn ui-btn--link" @click="finishReplace(g)">完成替换</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(g)">详情</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的保证期记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`保证期记录 · ${target.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">保证期编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">候选人</div><div class="ui-desc__value">{{ store.candidateById(target.candidate)?.name || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ custName(store, pjOf(target)?.customerId) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value pv-num">{{ target.project }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">到岗单</div><div class="ui-desc__value pv-num">{{ target.onboard }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">起保日期</div><div class="ui-desc__value pv-num">{{ target.start }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">保障期</div><div class="ui-desc__value pv-num">{{ target.days }} 天 · 至 {{ endOf(target) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">离职日期</div><div class="ui-desc__value pv-num">{{ target.leave || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">离职原因</div><div class="ui-desc__value">{{ target.reason || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">替换人</div><div class="ui-desc__value">{{ target.replace ? store.candidateById(target.replace)?.name || target.replace : '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">处理方式</div><div class="ui-desc__value">{{ target.way || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">退款 / 冲抵</div><div class="ui-desc__value pv-num">{{ target.refund ? '￥' + money(Number(target.refund)) : '—' }}</div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">替换记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>记录</th><th>离职人</th><th>离职日期</th><th>处理方式</th><th>替换人</th><th>计划到岗</th><th>状态</th><th>说明</th></tr></thead>
            <tbody>
              <tr v-for="r in replaceHistory" :key="r.id">
                <td class="pv-num">{{ r.id }}</td>
                <td>{{ store.candidateById(r.from)?.name || r.from }}</td>
                <td class="pv-num">{{ r.leave }}</td>
                <td><UiTag :text="r.way || '免费替换'" :type="r.way === '按比例退款' ? 'warning' : 'primary'" /></td>
                <td>{{ r.to ? store.candidateById(r.to)?.name || r.to : '—' }}</td>
                <td class="pv-num">{{ r.plan || '—' }}</td>
                <td><UiTag :text="r.status" :type="tagOf(r.status)" /></td>
                <td>{{ r.note || '—' }}</td>
              </tr>
              <tr v-if="!replaceHistory.length"><td colspan="8"><div class="pv-empty-cell">暂无替换记录</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="target.status === '替换中'" type="button" class="ui-btn ui-btn--default" @click="openReplace(target)">安排替换</button>
        <button v-if="target.status === '替换中'" type="button" class="ui-btn ui-btn--primary" @click="finishReplace(target)">标记替换完成</button>
      </template>
    </UiModal>

    <UiModal v-model="leaveOpen" :title="`登记离职 · ${leaveTarget.id || ''}`" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">离职日期</label>
          <input v-model="leave.date" type="date" class="ui-input" :class="{ 'ui-input--error': leaveErr.date }" />
          <div v-if="leaveErr.date" class="ui-field__error">{{ leaveErr.date }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">离职原因</label>
          <input v-model="leave.reason" class="ui-input" :class="{ 'ui-input--error': leaveErr.reason }" placeholder="如：个人原因离职" />
          <div v-if="leaveErr.reason" class="ui-field__error">{{ leaveErr.reason }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">处理方式</label>
          <div class="radio-row">
            <label class="radio-pill" :class="{ 'is-on': leave.way === '免费替换' }"><input v-model="leave.way" type="radio" value="免费替换" /> 免费替换</label>
            <label class="radio-pill" :class="{ 'is-on': leave.way === '按比例退款' }"><input v-model="leave.way" type="radio" value="按比例退款" /> 按比例退款</label>
          </div>
          <div class="ui-field__help">{{ leave.way === '免费替换' ? '在保证期内免费推荐替代候选人；原候选人未触达的尾期计费事件将在替换完成后作废。' : '按剩余保障期比例计算退款金额，生成负向计费事件并进入待红冲。' }}</div>
        </div>
        <div v-if="leave.way === '免费替换'" class="ui-field pv-span-2">
          <label class="ui-field__label">替换候选人（可选）</label>
          <select v-model="leave.candidateId" class="ui-select">
            <option value="">暂不指定，稍后安排</option>
            <option v-for="c in leaveCandidateOptions" :key="c.id" :value="c.id">{{ c.name }} · {{ c.title }} · {{ c.status }}</option>
          </select>
        </div>
        <div v-if="leave.way === '按比例退款'" class="ui-field pv-span-2">
          <div class="ui-alert ui-alert--warning">
            <span class="ui-alert__icon">!</span>
            <span>预计退款比例约 {{ refundRatioHint }}%，实际金额按剩余保障天数计算并生成红冲事件。</span>
          </div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">说明</label>
          <textarea v-model="leave.note" class="ui-textarea" rows="2" placeholder="补充离职情况、沟通记录或替换安排"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="leaveOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doLeave">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="replaceOpen" :title="`安排替换 · ${replaceTarget.id || ''}`" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">替换候选人</label>
          <select v-model="replace.candidateId" class="ui-select" :class="{ 'ui-input--error': replaceErr.candidateId }">
            <option value="">请选择候选人</option>
            <option v-for="c in replaceOptions" :key="c.id" :value="c.id">{{ c.name }} · {{ c.title }} · {{ c.city }}</option>
          </select>
          <div v-if="replaceErr.candidateId" class="ui-field__error">{{ replaceErr.candidateId }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">计划到岗</label>
          <input v-model="replace.planDate" type="date" class="ui-input" :class="{ 'ui-input--error': replaceErr.planDate }" />
          <div v-if="replaceErr.planDate" class="ui-field__error">{{ replaceErr.planDate }}</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="replaceOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doReplace">生成替换到岗单</button>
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
import { custName, custShort, dayAdd } from '../util'

const STATUSES = ['保障中', '已过保', '替换中', '已替换', '已退款']
const store = useRecruitStore()
const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.guarantees.filter((g) => {
    if (applied.status && g.status !== applied.status) return false
    if (applied.kw && ![g.id, store.candidateById(g.candidate)?.name].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const activeCount = computed(() => store.guarantees.filter((g) => g.status === '保障中').length)

function pjOf(g) {
  return store.projectById(g?.project)
}
function endOf(g) {
  return dayAdd(g?.start, g?.days)
}
function canPass(g) {
  return endOf(g) !== '—' && endOf(g) <= today()
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', status: '' })
  apply()
}
function pass(g) {
  if (!canPass(g)) {
    toastErr(`${endOf(g)} 才届满`)
    return
  }
  const r = store.passGuarantee(g.id)
  if (!r.ok) {
    toastErr(r.reason || '操作失败')
    return
  }
  toastOk('已确认过保')
}
function finishReplace(g) {
  const r = store.finishReplacement(g.id)
  if (!r.ok) {
    toastErr(r.reason || '暂不能完成替换')
    return
  }
  toastOk(r.tailRemoved?.length ? `替换已完成，已作废 ${r.tailRemoved.length} 条未触达尾期事件` : '替换已完成')
}

const viewOpen = ref(false)
const target = ref({})
const replaceHistory = computed(() => store.replacements.filter((r) => r.guarantee === target.value.id))
function openView(g) {
  target.value = g
  viewOpen.value = true
}

const leaveOpen = ref(false)
const leaveTarget = ref({})
const leave = reactive({ date: '', reason: '', way: '免费替换', candidateId: '', note: '' })
const leaveErr = reactive({ date: '', reason: '' })
const leaveCandidateOptions = computed(() =>
  store.candidates.filter(
    (c) => ['人才库', '筛选中', '新简历'].includes(c.status) && c.id !== leaveTarget.value.candidate
  )
)
const refundRatioHint = computed(() => {
  const g = leaveTarget.value
  const total = Number(g.days || 0)
  if (!total || !leave.date) return 100
  const elapsed = Math.max(
    0,
    Math.floor(
      (new Date(leave.date.replace(/-/g, '/')) - new Date(String(g.start || leave.date).replace(/-/g, '/'))) / 86400000
    )
  )
  return Math.round(Math.max(0, Math.min(1, (total - elapsed) / total)) * 100)
})
function openLeave(g) {
  leaveTarget.value = g
  Object.assign(leave, { date: today(), reason: '', way: '免费替换', candidateId: '', note: '' })
  leaveErr.date = ''
  leaveErr.reason = ''
  leaveOpen.value = true
}
function doLeave() {
  leaveErr.date = leave.date ? '' : '请选择离职日期'
  leaveErr.reason = leave.reason.trim() ? '' : '请输入离职原因'
  if (leaveErr.date || leaveErr.reason) {
    toastErr('请完善离职信息')
    return
  }
  const r = store.recordGuaranteeLeave(leaveTarget.value.id, {
    date: leave.date,
    reason: leave.reason.trim(),
    way: leave.way,
    candidateId: leave.way === '免费替换' ? leave.candidateId : '',
    note: leave.note.trim()
  })
  if (!r.ok) {
    toastErr(r.reason || '登记失败')
    return
  }
  if (leave.way === '免费替换' && leave.candidateId) {
    store.replaceGuarantee(leaveTarget.value.id, { candidateId: leave.candidateId, planDate: leave.date })
  }
  leaveOpen.value = false
  if (leave.way === '按比例退款') {
    toastOk(`离职已登记，按比例退款 ￥${money(r.refund || 0)}，已生成待红冲事件`)
  } else {
    toastOk(leave.candidateId ? '离职已登记，已生成替换到岗单' : '离职已登记，可安排替换')
  }
}

const replaceOpen = ref(false)
const replaceTarget = ref({})
const replace = reactive({ candidateId: '', planDate: '' })
const replaceErr = reactive({ candidateId: '', planDate: '' })
const replaceOptions = computed(() => store.candidates.filter((c) => c.status !== '淘汰' && c.id !== replaceTarget.value.candidate))
function openReplace(g) {
  replaceTarget.value = g
  replace.candidateId = ''
  replace.planDate = today()
  replaceErr.candidateId = ''
  replaceErr.planDate = ''
  replaceOpen.value = true
  viewOpen.value = false
}
function doReplace() {
  replaceErr.candidateId = replace.candidateId ? '' : '请选择替换候选人'
  replaceErr.planDate = replace.planDate ? '' : '请选择计划到岗'
  if (replaceErr.candidateId || replaceErr.planDate) return
  store.replaceGuarantee(replaceTarget.value.id, {
    candidateId: replace.candidateId,
    planDate: replace.planDate
  })
  replaceOpen.value = false
  toastOk('替换到岗单已生成')
}
</script>

<style scoped>
.radio-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.radio-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: 1px solid var(--divider-color, #dcdfe6);
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}
.radio-pill input {
  margin: 0;
}
.radio-pill.is-on {
  border-color: var(--palette-primary-5, #4096ff);
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
}
</style>
