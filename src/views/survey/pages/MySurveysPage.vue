<template>
  <div>
    <div class="ui-card">
      <div class="pv-toolbar sv-my-toolbar">
        <div class="sv-sub-line" style="padding: 0">
          共 {{ all.length }} 份问卷 · 待填写 {{ todoCount }} 份，已提交 {{ doneCount }} 份
        </div>
        <div class="sv-my-filter">
          <span class="sv-muted">{{ filtered.length }} 份</span>
          <div class="ui-segmented" role="tablist" aria-label="问卷状态筛选">
            <button
              v-for="f in filters"
              :key="f.key"
              type="button"
              role="tab"
              :aria-selected="filter === f.key"
              @click="filter = f.key"
            >{{ f.label }}</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 320px">问卷名称</th>
              <th style="width: 96px">状态</th>
              <th style="width: 80px">题目数</th>
              <th style="width: 120px">发布时间</th>
              <th style="width: 120px">截止时间</th>
              <th style="width: 100px">预计用时</th>
              <th style="width: 120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="x in rows" :key="x.survey.id">
              <td>
                <div class="pv-cell__main">{{ x.survey.title }}</div>
                <div v-if="x.view.status === 'todo' && x.view.resumeTip" class="pv-cell__sub sv-resume">
                  {{ x.view.resumeTip }}
                </div>
                <div v-else-if="x.view.submittedAt" class="pv-cell__sub">
                  已于 {{ submittedDate(x.view.submittedAt) }} 提交
                </div>
              </td>
              <td>
                <UiTag
                  :text="x.view.status === 'todo' ? '待填写' : '已提交'"
                  :type="x.view.status === 'todo' ? 'primary' : 'success'"
                />
              </td>
              <td>{{ qnOf(x) }} 题</td>
              <td class="sv-num">{{ x.survey.start || '—' }}</td>
              <td class="sv-num">{{ x.survey.end || '—' }}</td>
              <td>{{ minutesOf(x) }} 分钟</td>
              <td>
                <button
                  v-if="x.view.status === 'todo'"
                  type="button"
                  class="ui-btn ui-btn--text ui-btn--sm"
                  @click="emit('fill', x.survey.id)"
                >
                  <SurveyIcon :name="x.view.resumeTip ? 'edit' : 'file-text'" :size="13" />
                  {{ x.view.resumeTip ? '继续填写' : '去填写' }}
                </button>
                <button v-else type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="view(x)">
                  <SurveyIcon name="eye" :size="13" />查看
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!filtered.length" class="pv-empty-cell">暂无相关问卷</div>
      </div>

      <UiPager :total="filtered.length" :page="page" :size="size" @update:page="page = $event" @update:size="onSize" />
    </div>

    <UiModal v-model="viewModal" title="我的作答" size="lg">
      <template v-if="current">
        <div class="sv-detail-head">
          <div><span class="sv-muted">问卷名称</span><b>{{ current.survey.title }}</b></div>
          <div><span class="sv-muted">提交时间</span><b class="sv-num">{{ current.view.submittedAt || '—' }}</b></div>
          <div><span class="sv-muted">题目数</span><b>{{ qnOf(current) }} 题</b></div>
          <div><span class="sv-muted">预计用时</span><b>{{ minutesOf(current) }} 分钟</b></div>
        </div>
        <div v-if="answersOf(current)" class="sv-qa-list">
          <div v-for="qa in answersOf(current)" :key="qa.q" class="sv-qa-item">
            <div class="sv-qa-item__q">{{ qa.q }}</div>
            <div class="sv-qa-item__a" :class="{ 'sv-answer-empty': qa.a === '未作答' }">{{ qa.a }}</div>
          </div>
        </div>
        <div v-else class="sv-note">该问卷为历史提交，仅可查看提交记录。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewModal = false">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import SurveyIcon from './SurveyIcon.vue'
import { useSurveyStore } from '@/stores/survey'
import { answerText, hasAnswer } from '../utils'

const emit = defineEmits(['fill'])
const st = useSurveyStore()

const filters = [
  { key: 'all', label: '全部' },
  { key: 'todo', label: '待填写' },
  { key: 'done', label: '已提交' }
]
const filter = ref('all')
const page = ref(1)
const size = ref(10)
const viewModal = ref(false)
const current = ref(null)

const all = computed(() =>
  Object.keys(st.myViews)
    .map((id) => ({ survey: st.surveyById(id), view: st.myViews[id] }))
    .filter((x) => x.survey)
    .sort((a, b) => Number(a.survey.id) - Number(b.survey.id))
)
const todoCount = computed(() => all.value.filter((x) => x.view.status === 'todo').length)
const doneCount = computed(() => all.value.filter((x) => x.view.status === 'done').length)
const filtered = computed(() => all.value.filter((x) => filter.value === 'all' || x.view.status === filter.value))
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch(filter, () => {
  page.value = 1
})

function onSize(v) {
  size.value = v
  page.value = 1
}
function qnOf(x) {
  const qs = st.questionsOf(x.survey.id)
  return qs.length || x.view.qn || 0
}
function minutesOf(x) {
  return x.survey.minutes || x.view.minutes || 3
}
function submittedDate(v) {
  return String(v || '').slice(0, 10) || '—'
}
function view(x) {
  current.value = x
  viewModal.value = true
}
function answersOf(x) {
  const rec = st.myAnswers[x.survey.id]
  if (!rec) return null
  const qs = st.questionsOf(x.survey.id)
  return qs.map((q, idx) => {
    const a = rec.answers[q.id]
    const text = hasAnswer(q, a) ? answerText(q, a) : '未作答'
    let title = q.title
    if (q.pipe) {
      const pv = rec.answers[q.pipe]
      title = title.replace(`{question_${q.pipe}_answer}`, pv ? String(pv) : '')
    }
    return { q: `${idx + 1}. ${title}`, a: text || '未作答' }
  })
}
</script>
