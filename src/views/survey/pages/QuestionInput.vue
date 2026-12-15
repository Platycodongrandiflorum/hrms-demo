<template>
  <div class="sv-qinput">
    <!-- 单选 -->
    <div v-if="q.type === 'single'" class="sv-opts">
      <label
        v-for="(opt, oi) in (q.options || [])"
        :key="oi"
        class="sv-opt"
        :class="{ 'is-on': answers[q.id] === opt }"
      >
        <input
          type="radio"
          :name="'sq-' + q.id"
          :value="opt"
          :checked="answers[q.id] === opt"
          @change="setSingle(opt)"
        />
        <span class="sv-opt__dot"></span>{{ opt }}
      </label>
    </div>

    <!-- 多选 -->
    <div v-else-if="q.type === 'multi'" class="sv-opts">
      <label
        v-for="(opt, oi) in (q.options || [])"
        :key="oi"
        class="sv-opt"
        :class="{ 'is-on': (answers[q.id] || []).includes(opt) }"
      >
        <input
          type="checkbox"
          :checked="(answers[q.id] || []).includes(opt)"
          @change="toggleMulti(opt)"
        />
        <span class="sv-opt__box"></span>{{ opt }}
      </label>
      <span v-if="q.max" class="sv-hint">最多选择 {{ q.max }} 项</span>
    </div>

    <!-- 下拉 -->
    <div v-else-if="q.type === 'dropdown'" class="sv-qinput__select">
      <select
        class="ui-select"
        :value="answers[q.id] ?? ''"
        @change="onSelect"
      >
        <option value="" disabled>{{ q.placeholder || '请选择' }}</option>
        <option v-for="(opt, oi) in (q.options || [])" :key="oi" :value="opt">{{ opt }}</option>
      </select>
    </div>

    <!-- 文本 -->
    <div v-else-if="q.type === 'textarea'" class="sv-textwrap">
      <textarea
        v-model="answers[q.id]"
        class="ui-input sv-textarea"
        :maxlength="q.charLimit || 500"
        rows="4"
        :placeholder="q.placeholder || '请输入您的意见与建议…'"
        @input="emit('change', q)"
      ></textarea>
      <div class="sv-charcount">已输入 {{ (answers[q.id] || '').length }} / {{ q.charLimit || 500 }} 字</div>
    </div>

    <!-- 填空 -->
    <div v-else-if="q.type === 'fill'" class="sv-textwrap">
      <input
        v-model="answers[q.id]"
        class="ui-input"
        :class="{ 'sv-input-invalid': regex.invalid }"
        :maxlength="q.charLimit || undefined"
        :placeholder="q.placeholder || '请输入'"
        @input="emit('change', q)"
      />
      <template v-if="regex.kind === 'phone'">
        <div v-if="regex.ok" class="sv-valid-ok">手机号格式正确</div>
        <div v-else-if="regex.invalid" class="sv-valid-err">手机号格式不正确，请输入 1 开头 11 位手机号</div>
        <div v-else class="sv-hint">手机号格式（1 开头 11 位）</div>
      </template>
      <template v-else-if="regex.kind === 'email'">
        <div v-if="regex.ok" class="sv-valid-ok">邮箱格式正确</div>
        <div v-else-if="regex.invalid" class="sv-valid-err">邮箱格式不正确，请输入正确的邮箱地址</div>
        <div v-else class="sv-hint">邮箱格式（name@example.com）</div>
      </template>
      <div v-else-if="q.charLimit" class="sv-charcount">已输入 {{ (answers[q.id] || '').length }} / {{ q.charLimit }} 字</div>
    </div>

    <!-- 评分 -->
    <div v-else-if="q.type === 'rating'" class="sv-rating">
      <div class="sv-rating__stars">
        <button
          v-for="n in maxScore"
          :key="n"
          type="button"
          class="sv-rate-btn"
          :class="{ 'is-on': Number(answers[q.id] || 0) >= n }"
          :aria-label="n + ' 分'"
          @click="setRating(q, n)"
        >
          <SurveyIcon name="star" :size="22" />
        </button>
      </div>
      <div class="sv-rating__labels">
        <span>{{ q.lowLabel || '很不满意' }}</span>
        <b v-if="answers[q.id]">{{ answers[q.id] }} 分</b>
        <span>{{ q.highLabel || '很满意' }}</span>
      </div>
    </div>

    <!-- 矩阵 -->
    <div v-else-if="q.type === 'matrix'" class="sv-matrix-wrap">
      <table class="sv-matrix">
        <thead>
          <tr>
            <th>维度</th>
            <th v-for="(c, ci) in (q.cols || [])" :key="ci">{{ c }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, ri) in (q.rows || [])" :key="ri">
            <td>{{ row }}</td>
            <td v-for="(c, ci) in (q.cols || [])" :key="ci">
              <button
                type="button"
                class="sv-dot"
                :class="{ 'is-on': (answers[q.id] || {})[row] === c }"
                :aria-label="row + ' ' + c"
                @click="setMatrix(q, row, c)"
              ></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 兜底 -->
    <div v-else class="sv-textwrap">
      <input v-model="answers[q.id]" class="ui-input" placeholder="请输入答案" @input="emit('change', q)" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import SurveyIcon from './SurveyIcon.vue'
import { regexState } from '../utils'
import { toastWarn } from '@/utils/toast'

const props = defineProps({
  question: { type: Object, required: true },
  answers: { type: Object, required: true }
})
const emit = defineEmits(['change'])

const q = computed(() => props.question)
const answers = computed(() => props.answers)
const maxScore = computed(() => Number(q.value.ratingMax) || 5)
const regex = computed(() => regexState(q.value, answers.value[q.value.id]))

function setSingle(opt) {
  answers.value[q.value.id] = opt
  emit('change', q.value)
}
function toggleMulti(opt) {
  if (!Array.isArray(answers.value[q.value.id])) answers.value[q.value.id] = []
  const arr = answers.value[q.value.id]
  const i = arr.indexOf(opt)
  if (i >= 0) {
    arr.splice(i, 1)
  } else {
    if (q.value.max && arr.length >= q.value.max) {
      toastWarn(`最多选择 ${q.value.max} 项`)
      return
    }
    arr.push(opt)
  }
  emit('change', q.value)
}
function onSelect(e) {
  const val = e.target.value
  if (val === '') delete answers.value[q.value.id]
  else answers.value[q.value.id] = val
  emit('change', q.value)
}
function setRating(question, n) {
  answers.value[question.id] = n
  emit('change', question)
}
function setMatrix(question, row, col) {
  if (!answers.value[question.id] || typeof answers.value[question.id] !== 'object') {
    answers.value[question.id] = {}
  }
  answers.value[question.id][row] = col
  emit('change', question)
}
</script>
