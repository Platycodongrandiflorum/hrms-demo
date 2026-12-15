<template>
  <div>
    <PageHead title="面试管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        安排面试
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="候选人 / 面试官" @keyup.enter="apply" />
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
            <div class="pv-filter">
              <span class="pv-filter__label">结论</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.result" class="ui-select" @change="apply">
                  <option value="">全部结论</option>
                  <option v-for="s in RESULTS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 场 · 待落定 {{ pendingCount }} 场 · 待反馈 {{ feedCount }} 场</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>编号 / 轮次</th>
              <th>候选人 / 客户</th>
              <th>时间 / 地点</th>
              <th>参与人</th>
              <th>状态</th>
              <th>结论 / 评分</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in pageRows" :key="i.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ i.id }}</div>
                  <div class="pv-cell__sub">{{ i.round }} · {{ i.mode }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ store.candidateById(i.candidate)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ custShort(store, pjOf(i)?.customerId) }} · {{ i.position }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ i.time }}</div>
                  <div class="pv-cell__sub">{{ i.place }}</div>
                </div>
              </td>
              <td>{{ i.who }}</td>
              <td><UiTag :text="i.status" :type="tagOf(i.status)" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="i.result || '未反馈'" :type="tagOf(i.result || '未反馈')" /></div>
                  <div class="pv-cell__sub pv-num">{{ i.score ? i.score + ' 分' : '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(i)">{{ i.status === '已面试' ? '记录' : '详情' }}</button>
                  <button v-if="i.status === '待确认'" type="button" class="ui-btn ui-btn--link" @click="confirm(i)">确认</button>
                  <button v-if="i.status === '待面试'" type="button" class="ui-btn ui-btn--link" @click="openFinish(i)">登记结果</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="7"><div class="pv-empty-cell">没有匹配的面试，调整筛选条件，或安排一场面试</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`面试 · ${store.candidateById(target.candidate)?.name || ''} · ${target.round || ''}`" :sub="`${target.id || ''} · ${target.time || ''} · ${target.place || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">面试编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">候选人</div><div class="ui-desc__value">{{ store.candidateById(target.candidate)?.name || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value pv-num">{{ target.project }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">职位</div><div class="ui-desc__value pv-num">{{ target.position }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">轮次 / 形式</div><div class="ui-desc__value">{{ target.round }} · {{ target.mode }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">时间</div><div class="ui-desc__value pv-num">{{ target.time }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">地点</div><div class="ui-desc__value">{{ target.place }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">参与人</div><div class="ui-desc__value">{{ target.who }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结论</div><div class="ui-desc__value"><UiTag :text="target.result || '未反馈'" :type="tagOf(target.result || '未反馈')" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">评分</div><div class="ui-desc__value pv-num">{{ target.score ? target.score + ' / 5' : '—' }}</div></div>
        <div class="ui-desc__item pv-span-2"><div class="ui-desc__label">面试反馈</div><div class="ui-desc__value">{{ target.fb || '—' }}</div></div>
        <div v-if="target.note" class="ui-desc__item pv-span-2"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ target.note }}</div></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="target.status === '待确认'" type="button" class="ui-btn ui-btn--default" @click="confirm(target)">确认</button>
        <button v-if="target.status !== '已面试'" type="button" class="ui-btn ui-btn--primary" @click="openFinish(target)">登记结果</button>
      </template>
    </UiModal>

    <UiModal v-model="finishOpen" :title="`登记面试结果 · ${store.candidateById(finishTarget.candidate)?.name || ''} · ${finishTarget.round || ''}`" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">结论</label>
          <select v-model="finish.result" class="ui-select" :class="{ 'ui-input--error': finishErr.result }">
            <option value="">请选择结论</option>
            <option>通过</option><option>待定</option><option>淘汰</option>
          </select>
          <div v-if="finishErr.result" class="ui-field__error">{{ finishErr.result }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">评分（1-5）</label>
          <input v-model.number="finish.score" type="number" min="1" max="5" class="ui-input" placeholder="如：4" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">反馈摘要</label>
          <textarea v-model="finish.fb" class="ui-textarea" rows="3" placeholder="专业能力、沟通、稳定性等"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="finishOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doFinish">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="formOpen" title="安排面试" sub="同一面试官同一时段不可重复安排" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">候选人</label>
          <select v-model="form.candidate" class="ui-select" :class="{ 'ui-input--error': errors.candidate }" @change="onCandidate">
            <option value="">请选择候选人</option>
            <option v-for="c in candidateOptions" :key="c.id" :value="c.id">{{ c.name }} · {{ c.title }}（{{ c.status }}）</option>
          </select>
          <div v-if="errors.candidate" class="ui-field__error">{{ errors.candidate }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">轮次</label>
          <select v-model="form.round" class="ui-select"><option>一面</option><option>二面</option><option>终面</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">形式</label>
          <select v-model="form.mode" class="ui-select"><option>视频</option><option>现场</option><option>电话</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">时间</label>
          <input v-model="form.time" type="datetime-local" class="ui-input" :class="{ 'ui-input--error': errors.time }" />
          <div v-if="errors.time" class="ui-field__error">{{ errors.time }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">参与人</label>
          <input v-model="form.who" class="ui-input" placeholder="客户：刘总 / 我方：王婷" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">地点 / 会议号</label>
          <input v-model="form.place" class="ui-input" placeholder="腾讯会议 880-112" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">所属项目</label>
          <select v-model="form.project" class="ui-select">
            <option value="">请选择项目</option>
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">职位</label>
          <select v-model="form.position" class="ui-select">
            <option value="">请选择职位</option>
            <option v-for="p in positionOptions" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="form.note" class="ui-textarea" rows="2" placeholder="面试重点、需规避的话题"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">创建面试</button>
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
import { toastErr, toastOk } from '@/utils/toast'
import { tagOf } from '../tag'
import { custShort } from '../util'

const STATUSES = ['待安排', '待确认', '待面试', '已面试', '爽约', '取消']
const RESULTS = ['未反馈', '通过', '待定', '淘汰']
const store = useRecruitStore()
const draft = reactive({ kw: '', status: '', result: '' })
const applied = reactive({ kw: '', status: '', result: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.interviews.filter((i) => {
    const c = store.candidateById(i.candidate)
    if (applied.status && i.status !== applied.status) return false
    if (applied.result && (i.result || '未反馈') !== applied.result) return false
    if (applied.kw && ![i.id, c?.name, i.who].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const pendingCount = computed(() => store.interviews.filter((i) => ['待面试', '待确认'].includes(i.status)).length)
const feedCount = computed(() => store.interviews.filter((i) => i.status === '已面试' && (i.result === '未反馈' || !i.result)).length)

function pjOf(i) {
  return store.projectById(i?.project)
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', status: '', result: '' })
  apply()
}

const viewOpen = ref(false)
const target = ref({})
function openView(i) {
  target.value = i
  viewOpen.value = true
}
function confirm(i) {
  store.confirmInterview(i.id)
  viewOpen.value = false
  toastOk('候选人已确认面试时间')
}

const finishOpen = ref(false)
const finishTarget = ref({})
const finish = reactive({ result: '通过', score: 4, fb: '' })
const finishErr = reactive({ result: '' })
function openFinish(i) {
  finishTarget.value = i
  finish.result = i.result && ['通过', '待定', '淘汰'].includes(i.result) ? i.result : '通过'
  finish.score = i.score || 4
  finish.fb = i.fb || ''
  finishErr.result = ''
  finishOpen.value = true
  viewOpen.value = false
}
function doFinish() {
  finishErr.result = finish.result ? '' : '请选择面试结论'
  if (finishErr.result) return
  const sc = Number(finish.score)
  const score = sc >= 1 && sc <= 5 ? sc : 4
  store.finishInterview(finishTarget.value.id, {
    result: finish.result,
    score,
    fb: finish.fb
  })
  finishOpen.value = false
  toastOk('面试结果已登记')
}

const formOpen = ref(false)
const form = reactive({})
const errors = reactive({})
const candidateOptions = computed(() =>
  store.candidates.filter((c) => ['已推荐', '筛选中', '面试中', '背调中', '新简历'].includes(c.status))
)
const positionOptions = computed(() => (form.project ? store.positions.filter((p) => p.project === form.project) : []))
function openNew() {
  Object.assign(form, {
    candidate: '',
    project: '',
    position: '',
    round: '一面',
    mode: '视频',
    time: '',
    place: '',
    who: '',
    note: ''
  })
  Object.keys(errors).forEach((k) => delete errors[k])
  formOpen.value = true
}
function onCandidate() {
  const c = store.candidateById(form.candidate)
  if (c) {
    form.project = c.project || ''
    form.position = c.position || ''
  }
}
function save() {
  errors.candidate = form.candidate ? '' : '请选择候选人'
  errors.time = form.time ? '' : '请填写时间'
  if (errors.candidate || errors.time) {
    toastErr('请完善必填信息')
    return
  }
  store.scheduleInterview({
    candidate: form.candidate,
    project: form.project,
    position: form.position,
    round: form.round,
    mode: form.mode,
    time: form.time.replace('T', ' '),
    who: form.who || '待定',
    place: form.place || '待定',
    note: form.note
  })
  formOpen.value = false
  toastOk('面试已创建，等待候选人确认')
}
</script>
