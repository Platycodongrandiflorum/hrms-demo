<template>
  <div class="sv-fillpage">
    <div class="sv-fill-bar">
      <div class="sv-fill-brand">
        <span class="sv-fill-logo">HRM</span>
        <b>员工问卷填写端</b>
      </div>
      <div class="sv-fill-bar__right">
        <div class="ui-segmented" role="tablist" aria-label="填写宽度">
          <button type="button" role="tab" :aria-selected="device === 'phone'" @click="device = 'phone'">
            <SurveyIcon name="smartphone" :size="14" />手机 375px
          </button>
          <button type="button" role="tab" :aria-selected="device === 'desktop'" @click="device = 'desktop'">
            <SurveyIcon name="monitor" :size="14" />桌面 560px
          </button>
        </div>
        <button type="button" class="ui-btn ui-btn--default" @click="askExit">
          <SurveyIcon name="arrow-left" :size="14" />退出
        </button>
      </div>
    </div>

    <div class="sv-fill-stage">
      <div v-if="!done" class="sv-fill-card" :class="{ 'is-phone': device === 'phone' }">
        <div v-if="showResumeTip" class="sv-resume-tip">
          <span class="sv-resume-tip__ico"><SurveyIcon name="info" :size="15" /></span>
          <span class="sv-resume-tip__text">检测到您上次未提交的作答，已自动恢复进度</span>
          <button type="button" class="sv-resume-tip__close" aria-label="关闭续答提示" @click="showResumeTip = false">
            <SurveyIcon name="x" :size="13" />
          </button>
        </div>

        <div class="sv-fill-head">
          <h1>{{ survey?.title }}</h1>
          <p v-if="survey?.desc">{{ survey.desc }}</p>
          <span class="sv-note">{{ anonymous ? '匿名收集：隐藏填写者身份' : '实名收集：提交时记录填写者身份' }}</span>
        </div>

        <div class="sv-fill-progress">
          <div class="sv-fill-progress__text">
            <span>已作答 {{ answeredCount }} / {{ questions.length }} 题</span>
            <span>{{ progress }}%</span>
          </div>
          <div class="sv-progress"><span class="sv-progress__bar" :style="{ width: progress + '%' }"></span></div>
        </div>

        <div class="sv-questions">
          <div
            v-for="q in visibleQuestions"
            :key="q.id"
            class="sv-question"
            :class="{ 'has-error': errors[q.id] }"
            :data-q="q.id"
          >
            <div class="sv-question__title">
              <span class="sv-qno">Q{{ indexOfQ(q.id) + 1 }}</span>
              <span>{{ displayTitle(q) }}<span v-if="q.required" class="sv-req">*</span></span>
            </div>
            <QuestionInput :question="q" :answers="answers" @change="onAnswerChange" />
            <div v-if="errors[q.id]" class="sv-error">{{ errors[q.id] }}</div>
          </div>
          <div v-if="!questions.length" class="sv-note">该问卷暂未配置题目，请联系问卷发起人。</div>
        </div>

        <div v-if="questions.length" class="sv-fill-submit">
          <button
            type="button"
            class="ui-btn ui-btn--primary sv-btn-lg sv-submit-btn"
            :disabled="submitting"
            @click="submit"
          >{{ submitting ? '提交中…' : '提交问卷' }}</button>
        </div>
        <div class="sv-fill-note">{{ anonymous ? '匿名提交' : '实名提交' }} · 问卷数据仅用于统计分析</div>
      </div>

      <div v-else class="sv-fill-card sv-thanks" :class="{ 'is-phone': device === 'phone' }">
        <div class="sv-thanks__icon"><SurveyIcon name="check-circle" :size="34" /></div>
        <h2>提交成功</h2>
        <p>感谢您的参与！</p>
        <button type="button" class="ui-btn ui-btn--primary sv-btn-lg sv-thanks__btn" @click="emit('done')">
          返回我的问卷
        </button>
      </div>
    </div>

    <UiModal v-model="exitModal" title="退出填写">
      <div class="sv-note">退出后当前作答将自动保存，返回我的问卷</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" :disabled="savingExit" @click="exitModal = false">继续填写</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="savingExit" @click="saveAndExit">
          {{ savingExit ? '正在保存…' : '保存并退出' }}
        </button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import SurveyIcon from './SurveyIcon.vue'
import QuestionInput from './QuestionInput.vue'
import { useSurveyStore } from '@/stores/survey'
import { answerValid, hasAnswer } from '../utils'
import { toastInfo, toastOk, toastWarn } from '@/utils/toast'

const props = defineProps({ surveyId: { type: Number, required: true } })
const emit = defineEmits(['exit', 'done'])
const st = useSurveyStore()

const device = ref('phone')
const startedAt = Date.now()
const done = ref(false)
const submitting = ref(false)
const exitModal = ref(false)
const savingExit = ref(false)
const errors = reactive({})

const survey = computed(() => st.surveyById(props.surveyId))
const anonymous = computed(() => survey.value?.anonymous !== false)
const questions = computed(() => st.questionsOf(props.surveyId))

const initialDraft = st.drafts[props.surveyId] ? JSON.parse(JSON.stringify(st.drafts[props.surveyId])) : {}
const answers = reactive(initialDraft)
const showResumeTip = ref(Object.keys(initialDraft).length > 0)

const visibleQuestions = computed(() =>
  questions.value.filter((q) => !q.showWhen || answers[q.showWhen.q] === q.showWhen.eq)
)
const answeredCount = computed(() => visibleQuestions.value.filter((q) => hasAnswer(q, answers[q.id])).length)
const progress = computed(() => {
  const total = questions.value.length
  return total ? Math.round((answeredCount.value / total) * 100) : 0
})

function indexOfQ(id) {
  return questions.value.findIndex((q) => q.id === Number(id))
}
function displayTitle(q) {
  const title = q.title || ''
  if (!q.pipe) return title
  const val = answers[q.pipe]
  if (val === undefined || val === null || val === '') return title
  return title.replace(`{question_${q.pipe}_answer}`, String(val))
}

function onAnswerChange(q) {
  if (errors[q.id]) delete errors[q.id]
  if (q.jump) {
    const target = q.jump[answers[q.id]]
    if (target === 'end') toastInfo('根据逻辑跳转至结束页')
    else if (target !== undefined && target !== null && target !== '') {
      const idx = indexOfQ(target)
      toastInfo(`根据逻辑跳转至第 ${idx >= 0 ? idx + 1 : target} 题`)
    }
  }
  // 清理被条件隐藏题目的作答
  questions.value.forEach((other) => {
    const visible = !other.showWhen || answers[other.showWhen.q] === other.showWhen.eq
    if (!visible && Object.prototype.hasOwnProperty.call(answers, other.id)) {
      delete answers[other.id]
      if (errors[other.id]) delete errors[other.id]
    }
  })
}

watch(
  answers,
  (val) => {
    if (done.value) return
    st.saveDraft(props.surveyId, JSON.parse(JSON.stringify(val)))
  },
  { deep: true }
)

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k])
  const missing = []
  visibleQuestions.value.forEach((q) => {
    const no = indexOfQ(q.id) + 1
    if (q.required && !hasAnswer(q, answers[q.id])) {
      errors[q.id] = q.type === 'matrix' ? '请完成全部维度评分' : '此题为必答题'
      missing.push(no)
    } else if (!answerValid(q, answers[q.id])) {
      if (q.type === 'fill' && q.regex === 'phone') errors[q.id] = '请输入 1 开头 11 位手机号'
      else errors[q.id] = '请输入正确的邮箱地址'
      missing.push(no)
    }
  })
  return missing
}

let submitTimer = null
let exitTimer = null

function submit() {
  if (submitting.value || done.value) return
  const missing = validate()
  if (missing.length) {
    toastWarn(`请完成第 ${missing.join('、')} 题后再提交`)
    nextTick(() => {
      const el = document.querySelector('.sv-fill-card .sv-question.has-error')
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
    return
  }
  submitting.value = true
  const elapsed = Math.max(30, Math.round((Date.now() - startedAt) / 1000))
  const mm = Math.floor(elapsed / 60)
  const ss = elapsed % 60
  const duration = mm ? `${mm}分${String(ss).padStart(2, '0')}秒` : `${ss}秒`
  const snapshot = JSON.parse(JSON.stringify(answers))
  submitTimer = setTimeout(() => {
    submitTimer = null
    st.submitResponse(props.surveyId, snapshot, {
      anonymous: anonymous.value,
      user: '杨帆',
      dept: '市场部',
      empNo: 'E1016',
      duration
    })
    submitting.value = false
    done.value = true
    toastOk('问卷已提交，感谢您的参与')
  }, 800)
}

function askExit() {
  exitModal.value = true
}
function saveAndExit() {
  if (savingExit.value) return
  savingExit.value = true
  st.saveDraft(props.surveyId, JSON.parse(JSON.stringify(answers)))
  exitTimer = setTimeout(() => {
    exitTimer = null
    savingExit.value = false
    exitModal.value = false
    toastOk('已自动保存作答进度')
    emit('exit')
  }, 450)
}

onBeforeUnmount(() => {
  if (submitTimer) clearTimeout(submitTimer)
  if (exitTimer) clearTimeout(exitTimer)
})
</script>
