<template>
  <div>
    <PageHead title="背调与测评">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        发起背调 / 测评
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="候选人 / 供应商" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.type" class="ui-select" @change="apply">
                  <option value="">全部类型</option><option>背调</option><option>测评</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">执行方式</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.mode" class="ui-select" @change="apply">
                  <option value="">全部方式</option><option>供应商</option><option>自主</option>
                </select>
              </div>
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
              <th>编号</th>
              <th>候选人</th>
              <th>类型</th>
              <th>执行方式 / 范围</th>
              <th>状态</th>
              <th>结论</th>
              <th>费用</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in pageRows" :key="b.id">
              <td class="pv-num">{{ b.id }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ store.candidateById(b.candidate)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ store.candidateById(b.candidate)?.title || '' }}</div>
                </div>
              </td>
              <td>{{ b.type }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ b.mode === '自主' ? '自主 · ' + (b.by || '—') : (b.vendor || '—') }}</div>
                  <div class="pv-cell__sub">{{ (b.scope || []).join('、') }}</div>
                </div>
              </td>
              <td><UiTag :text="b.status" :type="tagOf(b.status)" /></td>
              <td><UiTag v-if="b.result" :text="b.result" :type="tagOf(b.result)" /><span v-else class="ui-text--tertiary">—</span></td>
              <td class="pv-num">{{ b.fee ? '￥' + money(b.fee) : '内部工时' }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(b)">详情</button>
                  <button v-if="b.status === '待发起'" type="button" class="ui-btn ui-btn--link" @click="start(b)">发起</button>
                  <button v-if="b.status === '进行中'" type="button" class="ui-btn ui-btn--link" @click="openFinish(b)">录入结论</button>
                  <button v-if="b.status === '已完成' && !b.pushedTo" type="button" class="ui-btn ui-btn--link" @click="askPush(b)">推送客户</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`背调详情 · ${target.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">候选人</div><div class="ui-desc__value">{{ store.candidateById(target.candidate)?.name || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">类型</div><div class="ui-desc__value">{{ target.type }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">执行方式</div><div class="ui-desc__value">{{ target.mode }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">执行方</div><div class="ui-desc__value">{{ target.mode === '自主' ? target.by || '—' : target.vendor || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">核查范围</div><div class="ui-desc__value">{{ (target.scope || []).join('、') || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结论</div><div class="ui-desc__value"><UiTag :text="target.result || '待出结论'" :type="tagOf(target.result || '待出结论')" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">费用</div><div class="ui-desc__value pv-num">{{ target.fee ? '￥' + money(target.fee) : '内部工时' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">起止日期</div><div class="ui-desc__value pv-num">{{ target.start || '—' }} ~ {{ target.end || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">报告文件</div><div class="ui-desc__value">{{ target.report || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">授权书</div><div class="ui-desc__value">{{ target.auth || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">推送客户</div><div class="ui-desc__value">{{ target.pushedTo || '未推送' }}<template v-if="target.pushedAt"> · {{ target.pushedAt }}</template></div></div>
        <div class="ui-desc__item pv-span-2"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ target.note || '—' }}</div></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="target.status === '进行中'" type="button" class="ui-btn ui-btn--primary" @click="openFinish(target)">录入结论</button>
        <button v-if="target.status === '已完成' && !target.pushedTo" type="button" class="ui-btn ui-btn--primary" @click="askPush(target)">推送客户</button>
      </template>
    </UiModal>

    <UiModal v-model="finishOpen" :title="`录入结论 · ${finishTarget.id || ''}`" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">结论</label>
          <select v-model="finishResult" class="ui-select" :class="{ 'ui-input--error': finishErr }">
            <option value="">请选择结论</option><option>通过</option><option>有风险</option><option>不通过</option>
          </select>
          <div v-if="finishErr" class="ui-field__error">{{ finishErr }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">说明</label>
          <textarea v-model="finishNote" class="ui-textarea" rows="2" placeholder="风险点描述（仅内部可见）"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="finishOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doFinish">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="formOpen" title="发起背调 / 测评" sub="候选人授权后才可发起；供应商出报告按份计成本" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">候选人</label>
          <select v-model="form.candidate" class="ui-select" :class="{ 'ui-input--error': errors.candidate }">
            <option value="">请选择候选人</option>
            <option v-for="c in candidatePool" :key="c.id" :value="c.id">{{ c.name }} · {{ c.title }}</option>
          </select>
          <div v-if="errors.candidate" class="ui-field__error">{{ errors.candidate }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">类型</label>
          <select v-model="form.type" class="ui-select"><option>背调</option><option>测评</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">执行方式</label>
          <select v-model="form.mode" class="ui-select"><option>供应商</option><option>自主</option></select>
        </div>
        <div v-if="form.mode === '供应商'" class="ui-field">
          <label class="ui-field__label">供应商</label>
          <select v-model="form.vendor" class="ui-select">
            <option v-for="v in VENDORS" :key="v" :value="v">{{ v }}</option>
          </select>
        </div>
        <div v-else class="ui-field">
          <label class="ui-field__label">自主执行人</label>
          <input v-model="form.by" class="ui-input" placeholder="我方顾问姓名" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">费用（元）</label>
          <input v-model.number="form.fee" type="number" min="0" class="ui-input" placeholder="自主执行填 0" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">期望完成日期</label>
          <input v-model="form.due" type="date" class="ui-input" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">核查范围</label>
          <div class="scope-row">
            <label v-for="s in SCOPES" :key="s" class="scope-row__item"><input v-model="form.scope" type="checkbox" :value="s" /> {{ s }}</label>
          </div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="form.note" class="ui-textarea" rows="2" placeholder="授权情况、特殊要求等"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">发起</button>
      </template>
    </UiModal>

    <UiConfirm v-model="pushOpen" title="推送客户" :text="`确定将「${pushTarget.id || ''}」的结论摘要推送给客户吗？`" extra="仅推送结论摘要，报告原文不对外发送。" ok-text="推送" @confirm="doPush" />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { useRecruitStore } from '@/stores/recruit'
import { money, today } from '@/utils/bizFormat'
import { toastErr, toastOk } from '@/utils/toast'
import { tagOf } from '../tag'
import { dayAdd } from '../util'

const STATUSES = ['待发起', '进行中', '已完成']
const SCOPES = ['身份', '学历', '履历', '司法', '竞业']
const VENDORS = ['S012 太和鼎信', 'S010 智鼎优源']
const store = useRecruitStore()
const draft = reactive({ kw: '', type: '', mode: '', status: '' })
const applied = reactive({ kw: '', type: '', mode: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.checks.filter((b) => {
    if (applied.type && b.type !== applied.type) return false
    if (applied.mode && b.mode !== applied.mode) return false
    if (applied.status && b.status !== applied.status) return false
    if (applied.kw && ![b.id, store.candidateById(b.candidate)?.name, b.vendor].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', type: '', mode: '', status: '' })
  apply()
}

const viewOpen = ref(false)
const target = ref({})
function openView(b) {
  target.value = b
  viewOpen.value = true
}
function start(b) {
  store.startCheck(b.id)
  toastOk('背调已发起')
}

const finishOpen = ref(false)
const finishTarget = ref({})
const finishResult = ref('')
const finishNote = ref('')
const finishErr = ref('')
function openFinish(b) {
  finishTarget.value = b
  finishResult.value = b.result && ['通过', '有风险', '不通过'].includes(b.result) ? b.result : '通过'
  finishNote.value = b.note || ''
  finishErr.value = ''
  finishOpen.value = true
  viewOpen.value = false
}
function doFinish() {
  finishErr.value = finishResult.value ? '' : '请选择结论'
  if (finishErr.value) return
  store.finishCheck(finishTarget.value.id, finishResult.value, finishNote.value)
  finishOpen.value = false
  toastOk('背调结论已录入')
}

const pushOpen = ref(false)
const pushTarget = ref({})
function askPush(b) {
  pushTarget.value = b
  pushOpen.value = true
}
function doPush() {
  const r = store.pushCheck(pushTarget.value.id, '客户 HR')
  if (!r.ok) {
    toastErr('仅已完成的背调可推送')
    return
  }
  viewOpen.value = false
  toastOk('已向客户推送结论摘要（报告原文不出我方）')
}

const candidatePool = computed(() => store.candidates.filter((c) => ['面试中', '已推荐', '待入职'].includes(c.status)))
const formOpen = ref(false)
const form = reactive({})
const errors = reactive({})
function openNew() {
  Object.assign(form, {
    candidate: '',
    type: '背调',
    mode: '供应商',
    vendor: VENDORS[0],
    by: '王静',
    fee: 280,
    scope: ['身份', '学历', '履历'],
    due: dayAdd(today(), 3),
    note: ''
  })
  errors.candidate = ''
  formOpen.value = true
}
function save() {
  errors.candidate = form.candidate ? '' : '请选择候选人'
  if (errors.candidate) return
  store.addCheck({
    candidate: form.candidate,
    type: form.type,
    mode: form.mode,
    vendor: form.mode === '供应商' ? form.vendor || '待指定供应商' : '',
    by: form.mode === '自主' ? form.by || '我方顾问' : '',
    way: form.mode === '自主' ? '电话核实 + 材料审核' : '',
    scope: form.scope,
    fee: form.mode === '供应商' ? Number(form.fee) || 0 : 0,
    start: today(),
    due: form.due,
    end: '',
    auth: `授权书-${store.candidateById(form.candidate)?.name || ''}.pdf`,
    note: form.note
  })
  formOpen.value = false
  toastOk('背调任务已创建，待发起')
}
</script>

<style scoped>
.scope-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  font-size: var(--font-size-sm);
}
.scope-row__item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
</style>
