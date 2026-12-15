<template>
  <div>
    <PageHead title="我的学习" />

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="ui-tabs">
          <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'records' ? 'true' : 'false'" @click="tab = 'records'">学习记录</button>
          <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'exams' ? 'true' : 'false'" @click="tab = 'exams'">我的考试</button>
          <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'certs' ? 'true' : 'false'" @click="tab = 'certs'">我的证书</button>
        </div>
      </div>

      <template v-if="tab === 'records'">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>课程</th><th>类别</th><th>学习进度</th><th>上次学习</th><th style="width: 130px">操作</th></tr></thead>
            <tbody>
              <tr v-for="r in recordsView" :key="r.courseId">
                <td class="pv-strong">{{ r.course?.name || '—' }}</td>
                <td>{{ r.course?.cat || '—' }}</td>
                <td>
                  <div class="progress-cell">
                    <div class="ui-progress"><div class="ui-progress__bar" :style="{ width: r.progress + '%' }"></div></div>
                    <span class="pv-num">{{ r.progress }}%</span>
                    <UiTag :text="r.done ? '已完成' : '学习中'" :type="r.done ? 'success' : 'primary'" />
                  </div>
                </td>
                <td class="pv-num">{{ r.last }}</td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link" @click="continueCourse(r.courseId)">
                    {{ r.done ? '再次学习' : '继续学习' }}
                  </button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openCourse(r.courseId)">详情</button>
                </td>
              </tr>
              <tr v-if="!records.length"><td colspan="5"><div class="pv-empty-cell">暂无学习记录，进入课程中心开始学习</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="recordPage" v-model:size="recordSize" :total="records.length" />
      </template>

      <template v-else-if="tab === 'exams'">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>考试名称</th><th>关联课程</th><th>考试时间</th><th>成绩</th><th>状态</th><th style="width: 140px">操作</th></tr></thead>
            <tbody>
              <tr v-for="row in myExamRowsView" :key="row.id">
                <td class="pv-strong">{{ row.name }}</td>
                <td>{{ row.courseName }}</td>
                <td class="pv-num">{{ row.start }} 至 {{ row.end }}</td>
                <td class="pv-num">{{ row.record ? (row.record.status === '待阅卷' ? '—' : row.record.score) : '—' }}</td>
                <td>
                  <UiTag v-if="!row.record" text="待考" type="warning" />
                  <UiTag v-else-if="row.record.status === '待阅卷'" text="待人工阅卷" type="warning" />
                  <UiTag v-else :text="row.record.passed ? '已通过' : '未通过'" :type="row.record.passed ? 'success' : 'error'" />
                </td>
                <td>
                  <button
                    v-if="!row.record && row.status === '已发布'"
                    type="button"
                    class="ui-btn ui-btn--link"
                    @click="takeExam(row.exam)"
                  >
                    去考试
                  </button>
                  <span v-else-if="row.record && row.record.status === '待阅卷'" class="muted">阅卷中…</span>
                  <button
                    v-else-if="row.record"
                    type="button"
                    class="ui-btn ui-btn--link"
                    @click="openMySheet(row.exam, row.record)"
                  >
                    查看答卷
                  </button>
                  <span v-else class="muted">已结束</span>
                </td>
              </tr>
              <tr v-if="!myExamRows.length"><td colspan="6"><div class="pv-empty-cell">暂无考试任务</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="examPage" v-model:size="examSize" :total="myExamRows.length" />
      </template>

      <template v-else>
        <div class="cert-grid">
          <div v-for="c in myCerts" :key="c.id" class="cert-card">
            <div class="cert-inner">
              <div class="cert-brand">正华中天 · 企业培训</div>
              <div class="cert-title">{{ c.title }}</div>
              <div class="cert-name">授予学习表现优异的员工</div>
              <div class="cert-course">{{ c.course }}</div>
              <div class="cert-foot">
                <span>证书编号 {{ c.no }}</span>
                <span>{{ c.date }}</span>
              </div>
            </div>
            <div class="cert-actions">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastInfo('正在生成并下载证书 PDF')">下载证书</button>
              <span class="muted">{{ c.name }}</span>
            </div>
          </div>
          <div v-if="!myCerts.length" class="ui-card" style="grid-column: 1 / -1">
            <div class="pv-empty-cell">完成课程或考试达标后，证书会自动颁发到这里</div>
          </div>
        </div>
      </template>
    </div>

    <ExamTakeModal v-model="examVisible" :exam="activeExam" @submitted="onSubmitted" />

    <UiModal v-model="sheetVisible" :title="`答卷详情 · ${sheetExam?.name || ''}`" size="lg">
      <template v-if="sheetExam">
        <div class="sheet-meta">
          <span>考生：我</span>
          <span>提交时间：{{ sheetRecord?.submittedAt || '—' }}</span>
          <span v-if="sheetRecord?.passed !== undefined && sheetRecord?.status !== '待阅卷'">
            评定结果：{{ sheetRecord.passed ? '合格' : '不合格' }}
          </span>
          <span v-else-if="sheetRecord?.status === '待阅卷'">评定结果：待人工阅卷</span>
        </div>
        <AnswerSheetPanel :exam="sheetExam" :record="sheetRecord" />
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="sheetVisible = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="courseVisible" title="课程详情" size="lg">
      <template v-if="activeCourse">
        <div class="course-head">
          <div>
            <div class="course-name">{{ activeCourse.name }}</div>
            <div class="muted">{{ activeCourse.cat }} · {{ activeCourse.lecturer }} · {{ activeCourse.chapters.length }} 章</div>
          </div>
          <UiTag :text="activeRecord?.done ? '已完成' : '学习中'" :type="activeRecord?.done ? 'success' : 'primary'" />
        </div>
        <div class="progress-line">
          <div class="ui-progress"><div class="ui-progress__bar" :style="{ width: (activeRecord?.progress || 0) + '%' }"></div></div>
          <span class="muted">{{ activeRecord?.progress || 0 }}%</span>
        </div>
        <div class="muted" style="margin-top: 12px; line-height: 1.8">{{ activeCourse.desc }}</div>
        <div class="sec-title">课程章节</div>
        <div v-for="(ch, i) in activeCourse.chapters" :key="i" class="chapter-row">
          <span class="muted pv-num">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="chapter-title">{{ ch.title }}</span>
          <UiTag :text="ch.uploaded ? '已上传' : '未上传'" :type="ch.uploaded ? 'success' : 'default'" />
          <button type="button" class="ui-btn ui-btn--link" :disabled="!ch.uploaded" @click="playChapter(ch)">
            {{ ch.uploaded ? '播放' : '待上传' }}
          </button>
        </div>
        <div class="muted" style="margin-top: 10px">{{ activeCourse.certRule ? '完成课程后自动颁发电子证书。' : '本课程不颁发证书。' }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="courseVisible = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="completeActive">标记完成</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ExamTakeModal from '../components/ExamTakeModal.vue'
import AnswerSheetPanel from '../components/AnswerSheetPanel.vue'
import { toastOk, toastInfo, toastWarn } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'

const store = useLearnStore()
const router = useRouter()
const tab = ref('records')

const records = computed(() =>
  store.myLearning
    .map((r) => ({ ...r, course: store.courseById(r.courseId) }))
    .filter((r) => r.course)
)

const recordPage = ref(1)
const recordSize = ref(10)
const pagedRecords = computed(() => records.value.slice((recordPage.value - 1) * recordSize.value, recordPage.value * recordSize.value))
// keep template simple: show paged slice
const recordsView = pagedRecords

const myExamRows = computed(() =>
  store.exams
    .filter((e) => e.status === '已发布' || e.status === '进行中')
    .map((e) => {
      const record = store.myExamRecords.find((r) => r.examId === e.id)
      return {
        id: e.id,
        exam: e,
        name: e.name,
        courseName: store.courseById(e.courseId)?.name || '—',
        start: e.start,
        end: e.end,
        status: e.status,
        record
      }
    })
)

const examPage = ref(1)
const examSize = ref(10)
const myExamRowsView = computed(() => myExamRows.value.slice((examPage.value - 1) * examSize.value, examPage.value * examSize.value))

const myCerts = computed(() => store.myCerts)

watch([records, recordSize], () => {
  const p = Math.max(1, Math.ceil(records.value.length / recordSize.value))
  if (recordPage.value > p) recordPage.value = p
})
watch([myExamRows, examSize], () => {
  const p = Math.max(1, Math.ceil(myExamRows.value.length / examSize.value))
  if (examPage.value > p) examPage.value = p
})

function continueCourse(courseId) {
  const rec = store.bumpProgress(courseId, 10)
  toastInfo(`已打开课程，学习进度更新为 ${rec.progress}%`)
  openCourse(courseId)
}

const courseVisible = ref(false)
const activeCourseId = ref('')
const activeCourse = computed(() => store.courseById(activeCourseId.value))
const activeRecord = computed(() => store.myLearning.find((r) => r.courseId === activeCourseId.value))

function openCourse(id) {
  activeCourseId.value = id
  courseVisible.value = true
}

function playChapter(ch) {
  const rec = store.bumpProgress(activeCourseId.value, 15)
  toastInfo(`正在播放《${activeCourse.value.name}》${ch.title}，进度 ${rec.progress}%`)
}

function completeActive() {
  const cert = store.completeCourse(activeCourseId.value)
  if (cert) toastOk(`课程已完成，已颁发「${cert.title}」`)
  else toastOk('课程已标记完成')
}

const examVisible = ref(false)
const activeExam = ref(null)

function takeExam(exam) {
  activeExam.value = exam
  examVisible.value = true
}

const sheetVisible = ref(false)
const sheetExam = ref(null)
const sheetRecord = ref(null)
function openMySheet(exam, record) {
  sheetExam.value = exam
  sheetRecord.value = record
  sheetVisible.value = true
}

function onSubmitted(rec) {
  if (rec?.status === '待阅卷') toastWarn('试卷已提交，含主观题，等待人工阅卷')
  else if (rec?.passed) toastOk('考试已通过，成绩已记录')
  examVisible.value = false
}

function goCourseCenter() {
  router.push({ name: 'module-page', params: { module: 'learn', page: '课程中心' } })
}
</script>

<style scoped>
.tabs-row {
  display: flex;
  gap: 4px;
}
.sheet-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.progress-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 180px;
}
.progress-cell .ui-progress {
  flex: 1;
}
.cert-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  padding: 16px;
  background: #f7f8fa;
}
.cert-card {
  background: #fff;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  overflow: hidden;
}
.cert-inner {
  padding: 18px;
  background: linear-gradient(160deg, #fffdf5, #f7edcf);
  border-bottom: 3px solid #c9a44a;
}
.cert-brand {
  font-size: 11px;
  color: #8c6d2f;
  letter-spacing: 1px;
}
.cert-title {
  font-size: 20px;
  font-weight: 700;
  color: #7a5a17;
  margin-top: 14px;
}
.cert-name {
  font-size: 11px;
  color: #9c834e;
  margin-top: 6px;
}
.cert-course {
  margin-top: 16px;
  font-size: 13px;
  font-weight: 600;
  color: #543f10;
}
.cert-foot {
  display: flex;
  justify-content: space-between;
  margin-top: 16px;
  font-size: 10px;
  color: #9c834e;
}
.cert-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  font-size: 12px;
}
.course-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.course-name {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}
.progress-line {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
}
.progress-line .ui-progress {
  flex: 1;
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.chapter-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  margin-bottom: 8px;
}
.chapter-title {
  flex: 1;
  font-size: 13px;
}
@media (max-width: 1200px) {
  .cert-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
