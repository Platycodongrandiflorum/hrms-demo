<template>
  <UiModal
    :model-value="modelValue"
    :title="result ? '考试结果' : `在线考试 · ${exam?.name || ''}`"
    :size="result ? 'lg' : '2xl'"
    @update:model-value="close"
  >
    <template v-if="exam && !result">
      <div class="tk-wrap">
        <div class="tk-main">
          <div class="wj-warn-note tk-note">
            <template v-if="subjectiveCount > 0">
              <b>本场含主观题（{{ subjectiveCount }} 道）：</b>客观题系统自动判分；简答题等非客观题交卷后进入人工阅卷，成绩由阅卷人评定后生效。
            </template>
            <template v-else>
              <b>本场全为客观题：</b>系统自动判分，交卷后立即出成绩。
            </template>
          </div>

          <template v-if="currentQ">
            <div class="tk-head">
              <span>第 {{ current + 1 }} / {{ questions.length }} 题 · {{ currentQ.type }}</span>
              <span class="tk-head__score">{{ currentQ.score }} 分</span>
            </div>
            <div class="q-item">
              <div class="q-text">{{ currentQ.q }}</div>
              <div v-if="currentQ.type === '填空题'" class="q-opts">
                <input
                  v-model="answers[current]"
                  class="ui-input"
                  style="max-width: 420px"
                  placeholder="请输入答案"
                />
              </div>
              <div v-else-if="currentQ.type !== '简答题' && currentQ.type !== '论述题'" class="q-opts">
                <button
                  v-for="(opt, oi) in currentQ.opts"
                  :key="oi"
                  type="button"
                  class="tk-opt"
                  :class="{ 'is-on': isOptionSelected(oi) }"
                  @click="chooseOption(oi)"
                >
                  <span class="tk-opt__mark">{{ currentQ.type === '多选题' ? (isOptionSelected(oi) ? '☑' : '☐') : (isOptionSelected(oi) ? '◉' : '○') }}</span>
                  <span>{{ letter(oi) }}. {{ opt }}</span>
                </button>
                <div v-if="currentQ.type === '多选题'" class="tk-opt-hint">多选题：可选择多个选项，选全且无错选才得分</div>
              </div>
              <textarea
                v-if="currentQ.type === '简答题' || currentQ.type === '论述题'"
                v-model="answers[current]"
                class="ui-textarea"
                rows="5"
                style="margin-top: 8px; width: 100%"
                placeholder="请输入你的答案，本题由阅卷人评分"
              ></textarea>
            </div>
            <div class="tk-info">
              <span>共 {{ questions.length }} 道题 · 满分 {{ totalScore }} 分 · 及格 {{ exam.passScore }} 分</span>
              <span>考试时间 {{ exam.start }} 至 {{ exam.end }}</span>
            </div>
          </template>
        </div>

        <aside class="tk-sheet">
          <div class="tk-sheet__title">答题卡</div>
          <div class="tk-sheet__meta">
            <span><i class="tk-dot tk-dot--done"></i>已做</span>
            <span><i class="tk-dot"></i>未做</span>
            <span class="tk-sheet__count">{{ answeredCount }}/{{ questions.length }}</span>
          </div>
          <div v-for="g in answerGroups" :key="g.name" class="tk-group">
            <div class="tk-group__title">{{ g.name }}题（{{ g.items.length }}）</div>
            <div class="tk-group__grid">
              <button
                v-for="it in g.items"
                :key="it.i"
                type="button"
                class="tk-no"
                :class="{ 'is-done': it.done, 'is-cur': it.i === current }"
                @click="goTo(it.i)"
              >
                {{ it.i + 1 }}
              </button>
            </div>
          </div>
          <div class="tk-sheet__save">
            <button type="button" class="ui-btn ui-btn--default" style="width: 100%" @click="saveProgress">保存进度</button>
          </div>
        </aside>
      </div>
    </template>

    <template v-else-if="result">
      <div class="result-box">
        <div class="result-score" :class="{ pass: result.passed, pending: result.status === '待阅卷' }">{{ result.score }}</div>
        <div class="result-title">
          {{ result.status === '待阅卷' ? '客观题得分，待人工阅卷' : result.passed ? '考试通过' : '未达到及格线' }}
        </div>
        <div class="muted">及格线 {{ exam?.passScore }} 分 · 提交时间 {{ result.submittedAt }}</div>
        <div v-if="result.status === '待阅卷'" class="pending-note">本场考试包含简答题，最终成绩以阅卷结果为准。</div>
      </div>
    </template>

    <template #footer>
      <template v-if="!result">
        <button type="button" class="ui-btn ui-btn--default" @click="close(false)">取消</button>
        <span class="tk-foot-gap"></span>
        <button type="button" class="ui-btn ui-btn--default" :disabled="current <= 0" @click="prev">上一题</button>
        <button type="button" class="ui-btn ui-btn--default" :disabled="current >= questions.length - 1" @click="next">下一题</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit">交卷</button>
      </template>
      <button v-else type="button" class="ui-btn ui-btn--primary" @click="close(false)">完成</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastErr, toastInfo, toastWarn } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  exam: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue', 'submitted'])
const store = useLearnStore()

const answers = ref([])
const result = ref(null)
const current = ref(0)

const questions = computed(() => props.exam?.questions || [])
const currentQ = computed(() => questions.value[current.value] || null)
const totalScore = computed(() => questions.value.reduce((s, q) => s + (Number(q.score) || 0), 0))
const subjectiveCount = computed(() => questions.value.filter((q) => q.type === '简答题' || q.type === '论述题').length)

function isAnswered(i) {
  const q = questions.value[i]
  const a = answers.value[i]
  if (!q) return false
  if (q.type === '多选题') return Array.isArray(a) && a.length > 0
  return a !== undefined && a !== null && a !== ''
}
const answeredCount = computed(() => questions.value.filter((_, i) => isAnswered(i)).length)

const answerGroups = computed(() => {
  const groups = {}
  questions.value.forEach((q, i) => {
    const name = (q.type || '题').replace(/题$/, '')
    if (!groups[name]) groups[name] = []
    groups[name].push({ i, done: isAnswered(i) })
  })
  return Object.keys(groups).map((name) => ({ name, items: groups[name] }))
})

watch(
  () => props.modelValue,
  (v) => {
    if (v) {
      answers.value = []
      result.value = null
      current.value = 0
    }
  }
)

function letter(i) {
  return String.fromCharCode(65 + i)
}

function isOptionSelected(oi) {
  const q = currentQ.value
  if (!q) return false
  const a = answers.value[current.value]
  if (q.type === '多选题') return Array.isArray(a) && a.includes(oi)
  return a === oi
}

function chooseOption(oi) {
  const q = currentQ.value
  if (!q) return
  if (q.type === '多选题') {
    const cur = Array.isArray(answers.value[current.value]) ? [...answers.value[current.value]] : []
    const idx = cur.indexOf(oi)
    if (idx >= 0) cur.splice(idx, 1)
    else cur.push(oi)
    answers.value[current.value] = cur
  } else {
    answers.value[current.value] = oi
  }
}

function goTo(i) {
  if (i < 0 || i >= questions.value.length) return
  current.value = i
}
function prev() {
  if (current.value > 0) current.value -= 1
}
function next() {
  if (current.value < questions.value.length - 1) current.value += 1
}

function saveProgress() {
  toastInfo(`已保存答题进度（已答 ${answeredCount.value} / ${questions.value.length} 题）`)
}

function submit() {
  if (!props.exam) return
  const missing = questions.value.findIndex((q, i) => !isAnswered(i))
  if (missing >= 0) {
    current.value = missing
    return toastErr(`第 ${missing + 1} 题尚未作答`)
  }
  result.value = store.submitExam(props.exam.id, answers.value)
  if (result.value?.status === '待阅卷') toastWarn('已交卷，简答题待人工阅卷')
  else if (result.value?.passed) emit('submitted', result.value)
  else emit('submitted', result.value)
}

function close(v = false) {
  emit('update:modelValue', v)
}
</script>

<style scoped>
.tk-wrap {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 18px;
  align-items: start;
}
.tk-note {
  margin-bottom: 12px;
  padding: 9px 12px;
  border-radius: 6px;
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  font-size: 12px;
  line-height: 1.7;
}
.tk-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 12px;
  color: var(--palette-primary-7);
  border-bottom: 1px solid var(--divider-color);
}
.tk-head__score {
  color: rgba(0, 0, 0, 0.45);
}
.q-item {
  padding: 14px 0 14px;
}
.q-text {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.7;
  margin-bottom: 12px;
}
.q-opts {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tk-opt {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  text-align: left;
  color: var(--foreground);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.tk-opt:hover {
  border-color: var(--primary);
  background: var(--palette-primary-1);
}
.tk-opt.is-on {
  border-color: var(--primary);
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  font-weight: 500;
}
.tk-opt__mark {
  flex: none;
  font-size: 13px;
}
.tk-opt-hint {
  font-size: 11px;
  color: var(--muted-foreground);
}
.tk-info {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  background: var(--palette-neutral-2, #fafafa);
  border-radius: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.tk-sheet {
  padding: 12px;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  background: var(--palette-neutral-1, #fafafa);
}
.tk-sheet__title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}
.tk-sheet__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 11px;
  color: rgba(0, 0, 0, 0.55);
  margin-bottom: 10px;
}
.tk-sheet__count {
  margin-left: auto;
  font-family: var(--font-number);
  color: var(--foreground);
}
.tk-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: #fff;
  margin-right: 3px;
  vertical-align: middle;
}
.tk-dot--done {
  background: var(--palette-primary-6);
  border-color: var(--palette-primary-6);
}
.tk-group {
  margin-bottom: 10px;
}
.tk-group__title {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
  margin-bottom: 5px;
}
.tk-group__grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}
.tk-no {
  height: 28px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: #fff;
  font-family: var(--font-number);
  font-size: 12px;
  color: var(--foreground);
  cursor: pointer;
}
.tk-no:hover {
  border-color: var(--primary);
}
.tk-no.is-done {
  background: var(--palette-primary-1);
  border-color: var(--palette-primary-3);
  color: var(--palette-primary-7);
}
.tk-no.is-cur {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
  font-weight: 600;
}
.tk-sheet__save {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--divider-color);
}
.tk-foot-gap {
  flex: 1;
}
.result-box {
  text-align: center;
  padding: 20px 0 8px;
}
.result-score {
  font-family: var(--font-number);
  font-size: 54px;
  font-weight: 700;
  color: var(--palette-error-6);
  line-height: 1.1;
}
.result-score.pass {
  color: var(--palette-success-6);
}
.result-score.pending {
  color: var(--palette-warning-6);
}
.result-title {
  font-size: 16px;
  font-weight: 600;
  margin: 8px 0 4px;
}
.pending-note {
  margin-top: 14px;
  padding: 8px 12px;
  background: var(--palette-warning-1);
  border-radius: 6px;
  font-size: 12px;
  color: var(--palette-warning-7);
}
@media (max-width: 760px) {
  .tk-wrap {
    grid-template-columns: 1fr;
  }
}
</style>
