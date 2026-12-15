<template>
  <div class="answer-sheet">
    <div v-if="!exam" class="as-empty">未找到对应试卷</div>
    <template v-else>
      <div class="as-summary">
        <span v-if="!legacyRecord">客观题得分 <b>{{ objectiveScore }}</b> 分</span>
        <span v-if="hasSubjective && record?.status !== '待阅卷' && !legacyRecord">
          主观题得分 <b>{{ subjectiveScore }}</b> 分
        </span>
        <span>
          最终成绩 <b>{{ record?.status === '待阅卷' ? '待评定' : record?.score ?? '—' }}</b>
          <template v-if="record?.status !== '待阅卷'"> 分</template>
        </span>
        <span v-if="record?.status !== '待阅卷'" class="as-pass" :class="passed ? 'is-ok' : 'is-bad'">
          {{ passed ? '合格' : '不合格' }}
        </span>
      </div>

      <div v-for="item in objectiveItems" :key="item.idx" class="as-card">
        <div class="as-card__head">
          <span class="ui-tag ui-tag--outline">{{ item.q.type }}</span>
          <span class="as-score">{{ item.q.score }} 分</span>
        </div>
        <div class="as-q">{{ item.idx + 1 }}、{{ item.q.q }}</div>
        <div class="as-line">考生答案：{{ answerText(item) }}</div>
        <div class="as-line as-line--ok">
          正确答案：{{ correctText(item.q) }}
          <span class="as-muted"> · 系统自动判分</span>
        </div>
      </div>

      <div v-for="(item, si) in subjectiveItems" :key="'s' + si" class="as-card">
        <div class="as-card__head">
          <span class="ui-tag" :type="record?.status === '待阅卷' ? 'warning' : 'outline'">
            {{ item.type }}{{ record?.status === '待阅卷' ? '·待人工判' : '' }}
          </span>
          <span class="as-score">满分 {{ item.full }} 分</span>
        </div>
        <div class="as-q">{{ item.q }}</div>
        <div class="as-line">考生答案：{{ item.ans || '（未作答）' }}</div>
        <div v-if="item.ref" class="as-line as-ref">参考答案（判分要点）：{{ item.ref }}</div>
        <div class="as-line" :class="record?.status === '待阅卷' ? 'as-line--warn' : 'as-line--ok'">
          <template v-if="record?.status === '待阅卷'">
            满分 {{ item.full }} 分 · <b>待阅卷人打分</b>
          </template>
          <template v-else-if="legacyRecord">
            已评分（成绩计入总分）
          </template>
          <template v-else>
            已人工评分：{{ item.score ?? 0 }} / {{ item.full }} 分
          </template>
        </div>
      </div>

      <div v-if="!objectiveItems.length && !subjectiveItems.length" class="as-empty">该试卷暂无题目明细</div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  exam: { type: Object, default: null },
  record: { type: Object, default: null }
})

function isObj(q) {
  return q.type !== '简答题' && q.type !== '论述题'
}

const objectiveItems = computed(() => {
  if (!props.exam) return []
  return props.exam.questions
    .map((q, idx) => ({ q, idx }))
    .filter((item) => isObj(item.q))
})

const subjectiveExamQs = computed(() => {
  if (!props.exam) return []
  return props.exam.questions
    .map((q, idx) => ({ q, idx }))
    .filter((item) => !isObj(item.q))
})

const subjectiveItems = computed(() => {
  const rec = props.record || {}
  const examSubs = subjectiveExamQs.value
  if (rec.subjectiveQ) {
    const first = examSubs[0]
    return [
      {
        type: first?.q.type || '简答题',
        q: rec.subjectiveQ,
        full: first?.q.score || 20,
        ref: stripRef(first?.q.answer),
        ans: rec.subjectiveA || '',
        score: rec.subjectiveScore
      }
    ]
  }
  return examSubs.map(({ q, idx }, n) => ({
    type: q.type,
    q: q.q,
    full: q.score,
    ref: stripRef(q.answer),
    ans: Array.isArray(rec.answers) ? formatAnswer(q, rec.answers[idx]) : '',
    score: rec.subjectiveScore != null && (n === 0 || examSubs.length === 1) ? rec.subjectiveScore : undefined
  }))
})

function stripRef(text) {
  return String(text || '').replace(/^参考答案（判分要点）：/, '')
}

function formatAnswer(q, a) {
  if (a === undefined || a === null || a === '') return ''
  if (q.type === '多选题') return Array.isArray(a) ? a.map(letter).join('、') : String(a)
  if (q.type === '单选题' || q.type === '判断题') return `${letter(Number(a))}. ${q.opts?.[Number(a)] ?? ''}`
  return String(a)
}
function letter(i) {
  return String.fromCharCode(65 + Number(i))
}
function answerText(item) {
  const rec = props.record || {}
  if (Array.isArray(rec.answers) && rec.answers.length) {
    const a = rec.answers[item.idx]
    return formatAnswer(item.q, a) || '（未作答）'
  }
  return '已作答（自动判分）'
}
function correctText(q) {
  if (q.type === '多选题') {
    const arr = Array.isArray(q.answer) ? q.answer : [q.answer]
    return arr.map((i) => `${letter(i)}. ${q.opts?.[i] ?? ''}`).join('；')
  }
  if (q.type === '单选题' || q.type === '判断题') {
    const i = Number(q.answer)
    return `${letter(i)}. ${q.opts?.[i] ?? ''}`
  }
  return String(q.answer ?? '—')
}

const objectiveScore = computed(() => {
  const rec = props.record || {}
  if (rec.objectiveScore != null) return rec.objectiveScore
  if (rec.subjectiveQ) return rec.score ?? 0
  return rec.score ?? '—'
})
const hasSubjective = computed(() => subjectiveItems.value.length > 0)
const legacyRecord = computed(() => {
  const rec = props.record || {}
  return (
    rec.status !== '待阅卷' &&
    rec.objectiveScore == null &&
    rec.subjectiveScore == null &&
    !(Array.isArray(rec.answers) && rec.answers.length)
  )
})
const subjectiveScore = computed(() => {
  const rec = props.record || {}
  return rec.subjectiveScore ?? 0
})
const passed = computed(() => {
  const rec = props.record || {}
  if (!props.exam) return false
  if (rec.status === '待阅卷') return false
  if (typeof rec.passed === 'boolean') return rec.passed
  return Number(rec.score || 0) >= Number(props.exam.passScore || 0)
})
</script>

<style scoped>
.answer-sheet {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.as-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 18px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--palette-neutral-2, #fafafa);
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.as-summary b {
  font-family: var(--font-number);
  font-size: 15px;
  color: var(--foreground);
}
.as-pass {
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
}
.as-pass.is-ok {
  color: var(--palette-success-7, #067647);
  background: var(--palette-success-1, #ecfdf3);
}
.as-pass.is-bad {
  color: var(--palette-error-7, #b42318);
  background: var(--palette-error-1, #fef0f0);
}
.as-card {
  padding: 12px 14px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
  background: #fff;
}
.as-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.as-score {
  font-size: 12px;
  color: var(--muted-foreground);
}
.as-q {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.7;
  margin-bottom: 6px;
}
.as-line {
  font-size: 12px;
  line-height: 1.8;
  color: rgba(0, 0, 0, 0.68);
}
.as-line--ok {
  color: var(--palette-success-7, #067647);
}
.as-line--warn {
  color: var(--palette-warning-7, #a15c07);
}
.as-line--warn b {
  font-weight: 600;
}
.as-ref {
  padding: 6px 8px;
  margin: 4px 0;
  border-radius: 5px;
  background: var(--palette-neutral-1, #fafafa);
  color: rgba(0, 0, 0, 0.58);
}
.as-muted {
  color: var(--muted-foreground);
}
.as-empty {
  padding: 24px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--muted-foreground);
}
</style>
