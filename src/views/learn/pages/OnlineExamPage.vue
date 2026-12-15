<template>
  <div>
    <PageHead title="在线考试" />

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">考试名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入考试名称" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>考试名称</th><th>关联课程</th><th>考试时间</th><th>及格线</th><th>状态</th><th style="width: 140px">操作</th></tr></thead>
          <tbody>
            <tr v-for="e in pageRows" :key="e.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                  <div class="pv-cell__sub">{{ e.questions.length }} 题 · 限时 {{ e.duration }} 分钟</div>
                </div>
              </td>
              <td>{{ courseName(e) }}</td>
              <td class="pv-num">{{ e.start }} 至 {{ e.end }}</td>
              <td class="pv-num">{{ e.passScore }} 分</td>
              <td>
                <UiTag
                  :text="recordOf(e) ? (recordOf(e).status === '待阅卷' ? '待人工阅卷' : '已交卷') : e.status"
                  :type="recordOf(e)?.status === '待阅卷' ? 'warning' : ''"
                />
              </td>
              <td>
                <button
                  v-if="!recordOf(e) && e.status === '已发布'"
                  type="button"
                  class="ui-btn ui-btn--primary ui-btn--sm"
                  @click="take(e)"
                >
                  开始考试
                </button>
                <div v-else-if="recordOf(e)" class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="showResult(e)">查看成绩</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="showSheet(e)">查看答卷</button>
                </div>
                <span v-else class="muted">不可参加</span>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="6"><div class="pv-empty-cell">没有可参加的考试</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <ExamTakeModal v-model="examVisible" :exam="activeExam" @submitted="handleSubmitted" />

    <UiModal v-model="resultVisible" title="考试成绩">
      <template v-if="resultRecord">
        <div class="result-line">
          <span>成绩</span>
          <b :class="resultRecord.passed ? 'pass' : 'fail'">{{ resultRecord.score }} 分</b>
        </div>
        <div class="ui-desc" style="margin-top: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">考试状态</div><div class="ui-desc__value">{{ resultRecord.status }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">是否通过</div><div class="ui-desc__value">{{ resultRecord.status === '待阅卷' ? '待阅卷' : resultRecord.passed ? '通过' : '未通过' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">提交时间</div><div class="ui-desc__value pv-num">{{ resultRecord.submittedAt }}</div></div>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="resultVisible = false">关闭</button></template>
    </UiModal>

    <UiModal v-model="sheetVisible" :title="`答卷详情 · ${sheetExam?.name || ''}`" size="lg">
      <template v-if="sheetExam">
        <div class="sheet-meta">
          <span>考生：我</span>
          <span>提交时间：{{ sheetRecord?.submittedAt || '—' }}</span>
          <span v-if="sheetRecord?.status === '待阅卷'">评定结果：待人工阅卷</span>
          <span v-else-if="sheetRecord">评定结果：{{ sheetRecord.passed ? '合格' : '不合格' }}</span>
        </div>
        <AnswerSheetPanel :exam="sheetExam" :record="sheetRecord" />
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="sheetVisible = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ExamTakeModal from '../components/ExamTakeModal.vue'
import AnswerSheetPanel from '../components/AnswerSheetPanel.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'

const store = useLearnStore()
const draft = reactive({ kw: '' })
const applied = reactive({ kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.exams.filter(
    (e) => (e.status === '已发布' || e.status === '进行中') && (!applied.kw || e.name.includes(applied.kw.trim()))
  )
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

function apply() {
  applied.kw = draft.kw
  page.value = 1
}
function resetFilters() {
  draft.kw = ''
  apply()
}
function courseName(e) {
  return store.courseById(e.courseId)?.name || '—'
}
function recordOf(e) {
  return store.myExamRecords.find((r) => r.examId === e.id)
}

const examVisible = ref(false)
const activeExam = ref(null)

function take(e) {
  activeExam.value = e
  examVisible.value = true
}

function handleSubmitted(rec) {
  examVisible.value = false
  if (rec?.status === '待阅卷') toastWarn('试卷已提交，含主观题，等待人工阅卷')
  else if (rec?.passed) toastOk('考试已通过，成绩已记录')
}

const resultVisible = ref(false)
const resultRecord = ref(null)

function showResult(e) {
  resultRecord.value = recordOf(e)
  resultVisible.value = true
}

const sheetVisible = ref(false)
const sheetExam = ref(null)
const sheetRecord = ref(null)
function showSheet(e) {
  sheetExam.value = e
  sheetRecord.value = recordOf(e)
  sheetVisible.value = true
}
</script>

<style scoped>
.result-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: var(--palette-neutral-2, #fafafa);
  border-radius: 6px;
}
.result-line b {
  font-family: var(--font-number);
  font-size: 24px;
}
.result-line b.pass {
  color: var(--palette-success-6);
}
.result-line b.fail {
  color: var(--palette-error-6);
}
.sheet-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
</style>
