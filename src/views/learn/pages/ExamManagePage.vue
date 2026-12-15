<template>
  <div>
    <PageHead title="考试管理" />

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="ui-tabs">
          <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'exams' ? 'true' : 'false'" @click="tab = 'exams'">考试列表</button>
          <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'mark' ? 'true' : 'false'" @click="tab = 'mark'">阅卷</button>
          <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'data' ? 'true' : 'false'" @click="tab = 'data'">考试数据</button>
        </div>
      </div>

      <!-- 考试列表 -->
      <template v-if="tab === 'exams'">
        <div class="ui-card__body" style="padding-bottom: var(--space-md)">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">考试名称</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入考试名称" @keyup.enter="apply" />
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
              <button type="button" class="ui-btn ui-btn--primary" style="margin-left: auto" @click="openExamForm()">新建考试</button>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>考试名称</th><th>关联课程</th><th>题目数</th><th>状态</th><th style="width: 230px">操作</th></tr></thead>
            <tbody>
              <tr v-for="e in pageRows" :key="e.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                    <div class="pv-cell__sub">{{ e.start }} 至 {{ e.end }}</div>
                  </div>
                </td>
                <td>{{ courseName(e) }}</td>
                <td class="pv-num">{{ e.questions.length }} 题</td>
                <td><UiTag :text="e.status" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openExamForm(e)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openExamForm(e)">试题</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="togglePublish(e)">
                      {{ e.status === '待发布' || e.status === '已停用' ? '发布' : '停用' }}
                    </button>
                    <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemove(e)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="5"><div class="pv-empty-cell">没有符合条件的考试</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </template>

      <!-- 阅卷 -->
      <template v-else-if="tab === 'mark'">
        <!-- 场次列表 -->
        <template v-if="!markExamId">
          <div class="ui-card__body mk-intro">
            <div class="mk-intro__title">考试阅卷</div>
            <div class="mk-intro__desc">展示所有需要人工阅卷的考试场次；点击「开始阅卷」进入该场三栏阅卷工作台，逐位打分后保存并发布成绩。</div>
          </div>
          <div class="mk-sessions">
            <div class="mk-sessions__head">待阅场次（{{ markSessions.length }}）</div>
            <div v-if="!markSessions.length" class="pv-empty-cell">暂无需要阅卷的考试场次</div>
            <div v-else class="mk-grid">
              <div v-for="(s, i) in markSessions" :key="s.exam.id" class="mk-card">
                <div class="mk-card__title">{{ s.exam.name }}</div>
                <div class="mk-card__sub">
                  第 {{ i + 1 }} 场次 · {{ courseName(s.exam) }} · 主观题 {{ subjectiveCount(s.exam) }} 道（人工阅卷） · 开考 {{ s.exam.start }}
                </div>
                <div class="mk-card__meta">
                  <span>应考 <b>{{ s.target }}</b> 人</span>
                  <span>实考 <b>{{ s.attended }}</b> 人</span>
                  <span>需阅 <b>{{ s.pending.length }}</b> 人</span>
                </div>
                <div class="mk-card__prog">
                  <div class="mk-card__prog-top"><span>阅卷进度</span><b>{{ s.progress }}%</b></div>
                  <div class="ui-progress"><div class="ui-progress__bar" :style="{ width: s.progress + '%' }"></div></div>
                </div>
                <div class="mk-card__foot">
                  <UiTag :text="publishedExams[s.exam.id] ? '已发布' : '未发布'" :type="publishedExams[s.exam.id] ? 'success' : 'default'" />
                  <button type="button" class="ui-btn ui-btn--primary" @click="enterWorkspace(s.exam.id)">
                    {{ s.pending.length ? '开始阅卷' : '查看阅卷' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 三栏阅卷工作台 -->
        <template v-else-if="markExam">
          <div class="mk-ws">
            <div class="mk-ws__top">
              <div class="mk-ws__title">开始阅卷 · {{ markExam.name }}</div>
              <UiTag :text="`已阅 ${markGradedCount} / ${markCandidates.length}`" type="primary" />
              <UiTag v-if="publishedExams[markExam.id]" text="已发布" type="success" />
              <div class="mk-ws__actions">
                <button type="button" class="ui-btn ui-btn--default" @click="leaveWorkspace">返回</button>
                <button type="button" class="ui-btn ui-btn--primary" @click="saveMarkScore">保存成绩</button>
                <button type="button" class="ui-btn ui-btn--default" @click="publishMark">发布</button>
              </div>
            </div>

            <div class="mk-ws__grid">
              <!-- 左：考生列表 -->
              <div class="ui-card mk-col mk-col--left">
                <div class="mk-col__head">考生（{{ markCandidates.length }}）</div>
                <input v-model="markKey" class="ui-input mk-search" placeholder="姓名/部门" />
                <div class="mk-cand-list">
                  <button
                    v-for="r in markFilteredCandidates"
                    :key="r.id"
                    type="button"
                    class="mk-cand"
                    :class="{ 'is-cur': markCurrent && r.id === markCurrent.id }"
                    @click="markCurId = r.id"
                  >
                    <span class="mk-cand__info">
                      <span class="mk-cand__name">{{ r.employee }}</span>
                      <span class="mk-cand__dept">{{ r.dept }}</span>
                    </span>
                    <UiTag :text="r.status === '已评' ? '已阅' : '待阅'" :type="r.status === '已评' ? 'success' : 'default'" />
                  </button>
                  <div v-if="!markFilteredCandidates.length" class="mk-empty">未找到匹配考生</div>
                </div>
              </div>

              <!-- 中：考生信息与打分情况 -->
              <div class="ui-card mk-col mk-col--mid">
                <template v-if="markCurrent">
                  <div class="mk-col__head">考生信息</div>
                  <div class="mk-kv">
                    <div class="mk-kv__row"><span>考生姓名</span><b>{{ markCurrent.employee }}</b></div>
                    <div class="mk-kv__row"><span>所属部门</span><b>{{ markCurrent.dept }}</b></div>
                    <div class="mk-kv__row"><span>考试时间</span><b class="pv-num">{{ markCurrent.submittedAt || '—' }}</b></div>
                  </div>
                  <div class="mk-col__head mk-mt">打分情况</div>
                  <div v-for="(sq, si) in markSubQuestions" :key="si" class="mk-sub-row">
                    <span>第 {{ si + 1 }} 题（满分 {{ sq.full }}）</span>
                    <b>已给 {{ markSubNum(markCurrent) }} 分</b>
                  </div>
                  <div class="mk-total">
                    <div class="mk-total__row"><span>客观题（系统已判）</span><b>{{ objectiveOf(markCurrent) }} 分</b></div>
                    <div class="mk-total__row"><span>主观题小计</span><b>{{ markSubNum(markCurrent) }} 分</b></div>
                    <div class="mk-total__sum">
                      <span class="mk-muted">汇总分值</span>
                      <b class="mk-total__score">{{ markTotalOf(markCurrent) }}<span>/ {{ markExamTotal }}</span></b>
                      <UiTag :text="markTotalOf(markCurrent) >= markExam.passScore ? '合格' : '不合格'" :type="markTotalOf(markCurrent) >= markExam.passScore ? 'success' : 'error'" />
                    </div>
                    <div class="ui-progress mk-total__bar">
                      <div class="ui-progress__bar" :style="{ width: Math.min(100, markTotalOf(markCurrent)) + '%' }"></div>
                    </div>
                  </div>
                </template>
                <div v-else class="mk-empty">请选择左侧考生</div>
              </div>

              <!-- 右：试题详情与打分 -->
              <div class="ui-card mk-col mk-col--right">
                <template v-if="markCurrent">
                  <div class="mk-col__head mk-col__head--between">
                    <span>试题详情 · {{ markExam.name }}</span>
                    <span class="mk-muted">总分 {{ markExamTotal }} 分</span>
                  </div>
                  <div class="mk-note">客观题已自动判分（{{ objectiveOf(markCurrent) }} 分）；请为主观题逐题给分，保存后生效。</div>
                  <div v-for="(oq, oi) in markObjectiveQuestions" :key="'o' + oi" class="mk-obj-q">
                    <span class="ui-tag ui-tag--outline">{{ oq.type }}</span>
                    <span class="mk-obj-q__text">{{ oi + 1 }}、{{ oq.q }}</span>
                    <span class="mk-obj-q__score">{{ oq.score }} 分 · 自动判分</span>
                  </div>
                  <div v-for="(sq, si) in markSubQuestions" :key="'s' + si" class="mk-mk-q">
                    <div class="mk-mk-q__head">
                      <span>{{ si + 1 }}、{{ sq.q }}</span>
                      <span class="mk-muted">满分 {{ sq.full }} 分</span>
                    </div>
                    <div v-if="sq.ref" class="mk-mk-q__ref">参考答案（判分要点）：{{ sq.ref }}</div>
                    <div class="mk-mk-q__ans">考生作答：{{ sq.ans || '（未作答）' }}</div>
                    <div class="mk-mk-q__score">
                      <span>本题得分</span>
                      <input
                        type="number"
                        min="0"
                        :max="sq.full"
                        class="ui-input mk-score-input"
                        :placeholder="`0 ~ ${sq.full}`"
                        :value="subScoreOf(markCurrent)"
                        @input="onSubScoreInput($event)"
                      />
                      <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="fillFullScore(sq.full)">满分</button>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </template>
      </template>

      <!-- 考试数据 -->
      <template v-else>
        <template v-if="dataView === 'list'">
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>考试名称</th><th>关联课程</th><th>题目数</th><th>参考 / 应考</th><th>通过率</th><th>平均分</th><th>待人工阅卷</th><th style="width: 100px">操作</th></tr></thead>
              <tbody>
                <tr v-for="row in dataRowsView" :key="row.exam.id">
                  <td class="pv-strong">{{ row.exam.name }}</td>
                  <td>{{ courseName(row.exam) }}</td>
                  <td class="pv-num">{{ row.exam.questions.length }} 题</td>
                  <td class="pv-num">{{ row.attended }} / {{ row.target }}</td>
                  <td class="pv-num">{{ row.passRate }}%</td>
                  <td class="pv-num">{{ row.avg }}</td>
                  <td class="pv-num">{{ row.pendingMark }} 人</td>
                  <td><button type="button" class="ui-btn ui-btn--link" @click="openPapers(row)">查看明细</button></td>
                </tr>
                <tr v-if="!dataRows.length"><td colspan="8"><div class="pv-empty-cell">暂无考试数据</div></td></tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="dataPage" v-model:size="size" :total="dataRows.length" />
        </template>

        <!-- 试卷明细 -->
        <template v-else-if="dataView === 'papers' && dataExam">
          <div class="ed-sub">
            <div class="ed-sub__head">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="backToDataList">返回</button>
              <div>
                <div class="ed-sub__title">{{ dataExam.name }} · 试卷明细</div>
                <div class="ed-sub__sub">{{ courseName(dataExam) }} · {{ dataExam.start }} 至 {{ dataExam.end }}</div>
              </div>
            </div>
            <div class="ed-stats">
              <div class="ui-stat">
                <div class="ui-stat__title">参考 / 应考</div>
                <div class="ui-stat__value">{{ dataExamStats.attended }} / {{ dataExamStats.target }}</div>
              </div>
              <div class="ui-stat">
                <div class="ui-stat__title">通过率</div>
                <div class="ui-stat__value">{{ dataExamStats.passRate }}%</div>
              </div>
              <div class="ui-stat">
                <div class="ui-stat__title">平均分</div>
                <div class="ui-stat__value">{{ dataExamStats.avg }}</div>
              </div>
              <div class="ui-stat">
                <div class="ui-stat__title">待人工阅卷</div>
                <div class="ui-stat__value">{{ dataExamStats.pendingMark }}<span class="ed-unit">人</span></div>
              </div>
            </div>
            <div class="ed-toolbar">
              <span class="ed-toolbar__label">考生姓名</span>
              <input v-model="dataKw" class="ui-input ed-toolbar__input" placeholder="输入考生姓名" />
            </div>
            <div class="pv-table-wrap">
              <table class="ui-table ui-table--wide">
                <thead><tr><th>考生</th><th>部门</th><th>得分</th><th>是否合格</th><th>评分状态</th><th>提交时间</th><th style="width: 160px">操作</th></tr></thead>
                <tbody>
                  <tr v-for="r in dataPaperRows" :key="r.id">
                    <td class="pv-strong">{{ r.employee }}</td>
                    <td>{{ r.dept }}</td>
                    <td class="pv-num">{{ r.status === '待阅卷' ? '—' : r.score }}</td>
                    <td>
                      <UiTag v-if="r.status === '待阅卷'" text="待评" type="warning" />
                      <UiTag v-else :text="r.score >= dataExam.passScore ? '合格' : '不合格'" :type="r.score >= dataExam.passScore ? 'success' : 'error'" />
                    </td>
                    <td>
                      <UiTag v-if="r.status === '待阅卷'" text="待评分" type="warning" />
                      <UiTag v-else :text="r.subjectiveQ ? '人工·已评' : '自动·已评'" type="success" />
                    </td>
                    <td class="pv-num">{{ r.submittedAt }}</td>
                    <td>
                      <div class="pv-ops">
                        <button v-if="r.status === '待阅卷'" type="button" class="ui-btn ui-btn--link" @click="goMarkFor(r)">人工阅卷</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="openSheet(r)">查看答卷</button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!dataPaperRows.length"><td colspan="7"><div class="pv-empty-cell">暂无考生答卷</div></td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>

        <!-- 答卷明细 -->
        <template v-else-if="dataView === 'sheet' && dataExam">
          <div class="ed-sub">
            <div class="ed-sub__head">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="backToPapers">返回</button>
              <div>
                <div class="ed-sub__title">试卷答题明细 · {{ dataRecord?.employee || '考生' }} · {{ dataExam.name }}</div>
                <div class="ed-sub__sub">{{ dataRecord?.dept || '—' }} · 提交时间 {{ dataRecord?.submittedAt || '—' }}</div>
              </div>
            </div>
            <AnswerSheetPanel :exam="dataExam" :record="dataRecord" />
          </div>
        </template>
      </template>
    </div>

    <!-- 新建 / 编辑考试 -->
    <UiModal v-model="examVisible" :title="editingExam ? `编辑考试 · ${editingExam.name}` : '新建考试'" size="2xl">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">考试名称</span>
          <input v-model="examForm.name" class="ui-input" placeholder="请输入考试名称" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">关联课程</span>
          <select v-model="examForm.courseId" class="ui-select">
            <option v-for="c in courseOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">考试开始时间</span>
          <input v-model="examForm.start" type="datetime-local" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">考试结束时间</span>
          <input v-model="examForm.end" type="datetime-local" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">答题时间限制（分钟）</span>
          <input v-model.number="examForm.minutes" type="number" min="1" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">及格线（分）</span>
          <input v-model.number="examForm.passScore" type="number" min="0" max="100" class="ui-input" />
        </label>
      </div>

      <div class="ui-field ex-field">
        <span class="ui-field__label">达标颁发证书（可选）</span>
        <div class="ex-cert-row">
          <label class="ex-check">
            <input v-model="certEnabled" type="checkbox" />
            成绩超过
            <input v-model.number="certThreshold" type="number" min="0" max="100" class="ui-input ex-num" :disabled="!certEnabled" />
            分自动颁发证书
          </label>
          <label class="ex-check ex-template">
            模板
            <select v-model="certTemplate" class="ui-select" :disabled="!certEnabled || !certTemplates.length">
              <option v-for="t in certTemplates" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
          </label>
        </div>
      </div>

      <div class="ui-field ex-field">
        <span class="ui-field__label ui-field__label--required">考试人员</span>
        <div class="ex-person-row">
          <button type="button" class="ui-btn ui-btn--default" @click="pickPerson('all')">选择人员</button>
          <button type="button" class="ui-btn ui-btn--default" @click="pickPerson('dept')">按部门选择</button>
          <span class="ex-person" :class="{ 'is-selected': !!examPerson }">{{ examPerson || '尚未选择考试人员' }}</span>
        </div>
      </div>

      <div class="ex-note">
        <span class="ex-note__icon">i</span>
        <span>客观题（选择题/判断题/填空题）在题型设置时同步设置答案，交卷后由系统自动判分；简答题等非客观题仅设置分值，交卷后进入人工阅卷判分，无需另行选择判分方式。</span>
      </div>

      <div class="ex-editor">
        <div class="ex-types">
          <div class="ex-types__title">题型（点击添加）</div>
          <button v-for="d in Q_TYPES" :key="d.t" type="button" class="ex-type-btn" @click="addQuestion(d)">
            <span>{{ d.t }}</span>
            <UiTag :text="d.obj ? '自动判分' : '人工判分'" :type="d.obj ? 'success' : 'warning'" />
          </button>
        </div>
        <div class="ex-qs">
          <div class="ex-qhead">
            <span class="ex-qsum">共 <b>{{ editQs.length }}</b> 题 · 总分 <b>{{ totalQScore }}</b> 分</span>
            <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="addQuestion(Q_TYPES[0])">+ 添加试题</button>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th style="width: 54px">序号</th><th style="width: 82px">题型</th><th>题干</th><th style="width: 56px">分值</th><th style="width: 110px">答案 / 判分</th><th style="width: 108px">操作</th></tr></thead>
              <tbody>
                <tr v-for="(q, i) in editQs" :key="i">
                  <td class="pv-num">{{ i + 1 }}</td>
                  <td>{{ q.type }}</td>
                  <td class="ex-qtext">{{ q.q }}</td>
                  <td class="pv-strong pv-num">{{ q.score }}</td>
                  <td>
                    <template v-if="isObj(q)">
                      <UiTag text="已设答案" type="success" />
                      <div class="ex-ans-sub is-ok">交卷自动判分</div>
                    </template>
                    <template v-else>
                      <UiTag text="待阅卷判分" type="warning" />
                      <div class="ex-ans-sub is-warn">人工评分</div>
                    </template>
                  </td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="editQuestion(q)">编辑</button>
                      <button type="button" class="ui-btn ui-btn--link link-danger" @click="removeQuestion(i)">删除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!editQs.length"><td colspan="6"><div class="pv-empty-cell">暂无试题，请点击左侧题型或在右上角「添加试题」</div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="examVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--default" @click="saveExam(false)">保存草稿</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveExam(true)">发布考试</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmVisible" title="删除考试">
      <div>{{ confirmText }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doRemove">删除</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastErr, toastInfo, toastWarn } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'
import { buildEmployees } from '@/data/seed'
import AnswerSheetPanel from '@/views/learn/components/AnswerSheetPanel.vue'

const store = useLearnStore()
const tab = ref('exams')
const size = ref(10)

const employees = buildEmployees()
const deptPeople = employees.filter((e) => ['人力资源部', '销售部', '财务部'].includes(e.dept))

// 考试列表
const draft = reactive({ kw: '' })
const applied = reactive({ kw: '' })
const page = ref(1)
const filtered = computed(() => store.exams.filter((e) => !applied.kw || e.name.includes(applied.kw.trim())))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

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
function examName(id) {
  return store.exams.find((e) => e.id === id)?.name || '—'
}

// 阅卷
const markExamId = ref('')
const markCurId = ref('')
const markKey = ref('')
const markDrafts = reactive({})
const publishedExams = reactive({})

function isObj(q) {
  return q.type !== '简答题' && q.type !== '论述题'
}
function subjectiveCount(exam) {
  return (exam.questions || []).filter((q) => !isObj(q)).length
}

const markSessions = computed(() =>
  store.exams
    .map((exam) => {
      const all = store.examRecords.filter((r) => r.examId === exam.id)
      const candidates = all.filter((r) => r.status === '待阅卷' || r.subjectiveQ)
      const pending = candidates.filter((r) => r.status === '待阅卷')
      const graded = candidates.length - pending.length
      const target = Math.max(20, all.length + 8)
      return {
        exam,
        attended: all.length,
        target,
        pending,
        candidates,
        progress: candidates.length ? Math.round((graded / candidates.length) * 100) : 0
      }
    })
    .filter((s) => s.candidates.length > 0)
)

const markExam = computed(() => store.exams.find((e) => e.id === markExamId.value) || null)
const markCandidates = computed(() =>
  markExamId.value
    ? store.examRecords.filter(
        (r) => r.examId === markExamId.value && (r.status === '待阅卷' || r.subjectiveQ)
      )
    : []
)
const markGradedCount = computed(() => markCandidates.value.filter((r) => r.status === '已评').length)
const markFilteredCandidates = computed(() => {
  const k = markKey.value.trim()
  if (!k) return markCandidates.value
  return markCandidates.value.filter((r) => r.employee.includes(k) || (r.dept || '').includes(k))
})
const markCurrent = computed(
  () => markCandidates.value.find((r) => r.id === markCurId.value) || markCandidates.value[0] || null
)
const markExamTotal = computed(() => {
  const sum = (markExam.value?.questions || []).reduce((s, q) => s + (Number(q.score) || 0), 0)
  return sum || 100
})
const markObjectiveQuestions = computed(() => (markExam.value?.questions || []).filter(isObj))
const markSubQuestions = computed(() => {
  const rec = markCurrent.value
  const exam = markExam.value
  if (!rec || !exam) return []
  const subs = exam.questions.filter((q) => !isObj(q))
  if (!subs.length) return []
  const first = subs[0]
  return [
    {
      q: rec.subjectiveQ || first.q,
      full: Number(first.score) || 20,
      ref: (first.answer || '').replace(/^参考答案（判分要点）：/, ''),
      ans: rec.subjectiveA || ''
    }
  ]
})

function markSubFull() {
  const q = markExam.value?.questions.find((x) => !isObj(x))
  return Number(q?.score) || 20
}
function objectiveOf(rec) {
  if (!rec) return 0
  return Number(rec.objectiveScore != null ? rec.objectiveScore : rec.score) || 0
}
function subScoreOf(rec) {
  if (!rec) return ''
  const draft = markDrafts[rec.id]
  if (draft !== undefined) return draft
  return rec.status === '已评' ? rec.subjectiveScore ?? 0 : ''
}
function markSubNum(rec) {
  if (!rec) return 0
  const raw = subScoreOf(rec)
  const n = Number(raw)
  if (raw === '' || raw === null || raw === undefined || Number.isNaN(n)) return 0
  return Math.max(0, Math.min(markSubFull(), n))
}
function markTotalOf(rec) {
  return objectiveOf(rec) + markSubNum(rec)
}
function onSubScoreInput(e) {
  if (markCurrent.value) markDrafts[markCurrent.value.id] = e.target.value
}
function fillFullScore(full) {
  if (markCurrent.value) markDrafts[markCurrent.value.id] = full
}

function enterWorkspace(examId, focusId) {
  markKey.value = ''
  Object.keys(markDrafts).forEach((k) => delete markDrafts[k])
  markExamId.value = examId
  const list = store.examRecords.filter(
    (r) => r.examId === examId && (r.status === '待阅卷' || r.subjectiveQ)
  )
  const focus = focusId && list.find((r) => r.id === focusId)
  const firstPending = list.find((r) => r.status === '待阅卷')
  markCurId.value = focus ? focus.id : firstPending ? firstPending.id : list[0]?.id || ''
}
function leaveWorkspace() {
  markExamId.value = ''
  markCurId.value = ''
  markKey.value = ''
  Object.keys(markDrafts).forEach((k) => delete markDrafts[k])
}
function goMarkFor(r) {
  tab.value = 'mark'
  enterWorkspace(r.examId, r.id)
}
function saveMarkScore() {
  const rec = markCurrent.value
  if (!rec) return
  const raw = subScoreOf(rec)
  const max = markSubFull()
  if (raw === '' || raw === null || raw === undefined) return toastErr(`请填写主观题得分（0-${max} 分）`)
  const val = Number(raw)
  if (Number.isNaN(val) || val < 0 || val > max) return toastErr(`请输入 0-${max} 的分数`)
  const res = store.gradeRecord(rec.id, val)
  if (!res) return toastErr('未找到该考生答卷')
  delete markDrafts[rec.id]
  const { rec: graded, exam } = res
  toastOk(`已保存 ${graded.employee} 的成绩：${graded.score} 分${exam && graded.score >= exam.passScore ? '，判定合格' : '，未达到及格线'}`)
}
function publishMark() {
  const exam = markExam.value
  if (!exam) return
  const ungraded = markCandidates.value.filter((r) => r.status !== '已评')
  if (ungraded.length) return toastWarn(`还有 ${ungraded.length} 位考生未完成阅卷，请先保存全部成绩`)
  publishedExams[exam.id] = true
  toastOk('本场成绩已发布，考生可查看成绩')
}

// 考试数据
const dataPage = ref(1)
const dataRows = computed(() =>
  store.exams
    .filter((e) => e.status === '已发布' || e.status === '进行中')
    .map((e) => {
      const records = store.examRecords.filter((r) => r.examId === e.id)
      const scored = records.filter((r) => r.status === '已评')
      const target = Math.max(20, records.length + 8)
      const avg = scored.length ? (scored.reduce((s, r) => s + r.score, 0) / scored.length).toFixed(1) : '—'
      const passRate = scored.length ? Math.round((scored.filter((r) => r.score >= e.passScore).length / scored.length) * 100) : 0
      const pendingMark = records.filter((r) => r.status === '待阅卷').length
      return { exam: e, records, attended: records.length, target, avg, passRate, pendingMark }
    })
)
const dataRowsView = computed(() => dataRows.value.slice((dataPage.value - 1) * size.value, dataPage.value * size.value))

const dataView = ref('list')
const dataExamId = ref('')
const dataKw = ref('')
const dataSheetId = ref('')
const dataExam = computed(() => store.exams.find((e) => e.id === dataExamId.value) || null)
const dataRecord = computed(() => store.examRecords.find((r) => r.id === dataSheetId.value) || null)
const dataExamRecords = computed(() =>
  dataExam.value
    ? store.examRecords.filter((r) => r.examId === dataExam.value.id)
    : []
)
const dataExamStats = computed(() => {
  const exam = dataExam.value
  const records = dataExamRecords.value
  if (!exam) return { attended: 0, target: 0, passRate: 0, avg: '—', pendingMark: 0 }
  const scored = records.filter((r) => r.status === '已评')
  const target = Math.max(20, records.length + 8)
  const avg = scored.length ? (scored.reduce((s, r) => s + r.score, 0) / scored.length).toFixed(1) : '—'
  const passRate = scored.length
    ? Math.round((scored.filter((r) => r.score >= exam.passScore).length / scored.length) * 100)
    : 0
  return {
    attended: records.length,
    target,
    passRate,
    avg,
    pendingMark: records.filter((r) => r.status === '待阅卷').length
  }
})
const dataPaperRows = computed(() => {
  const k = dataKw.value.trim()
  if (!k) return dataExamRecords.value
  return dataExamRecords.value.filter((r) => r.employee.includes(k))
})
function openPapers(row) {
  dataExamId.value = row.exam.id
  dataKw.value = ''
  dataSheetId.value = ''
  dataView.value = 'papers'
}
function backToDataList() {
  dataView.value = 'list'
  dataExamId.value = ''
  dataKw.value = ''
  dataSheetId.value = ''
}
function backToPapers() {
  dataSheetId.value = ''
  dataView.value = 'papers'
}
function openSheet(r) {
  dataSheetId.value = r.id
  dataView.value = 'sheet'
}

// 考试编辑
const Q_TYPES = [
  { t: '单选题', obj: true },
  { t: '多选题', obj: true },
  { t: '判断题', obj: true },
  { t: '填空题', obj: true },
  { t: '简答题', obj: false },
  { t: '论述题', obj: false }
]

const examVisible = ref(false)
const editingExam = ref(null)
const examForm = reactive({ name: '', courseId: '', start: '', end: '', minutes: 60, passScore: 60 })
const certEnabled = ref(false)
const certThreshold = ref(80)
const certTemplate = ref('')
const examPerson = ref('')
const editQs = ref([])

const certTemplates = computed(() => store.certTemplates.filter((t) => t.enabled))
const courseOptions = computed(() => store.courses.filter((c) => c.status === '已发布' || c.id === examForm.courseId))
const totalQScore = computed(() => editQs.value.reduce((s, q) => s + (Number(q.score) || 0), 0))

function toLocal(v) {
  return (v || '').replace(' ', 'T').slice(0, 16)
}
function fromLocal(v) {
  return (v || '').replace('T', ' ')
}

function openExamForm(e) {
  editingExam.value = e || null
  examForm.name = e?.name || ''
  examForm.courseId = e?.courseId || store.courses.find((c) => c.status === '已发布')?.id || store.courses[0]?.id || ''
  examForm.start = toLocal(e?.start) || '2026-09-21T09:00'
  examForm.end = toLocal(e?.end) || '2026-09-25T18:00'
  examForm.minutes = e?.minutes || e?.duration || 60
  examForm.passScore = e?.passScore ?? 60
  certEnabled.value = !!(e && (e.examCert || e.cert))
  certThreshold.value = e?.examCert?.threshold ?? 80
  certTemplate.value =
    e?.examCert?.template ||
    certTemplates.value.find((t) => t.id === 'ct2')?.id ||
    certTemplates.value[0]?.id ||
    ''
  examPerson.value = e?.person || ''
  editQs.value = (e?.questions || []).map((q) => ({
    type: q.type,
    q: q.q,
    score: q.score,
    opts: [...(q.opts || [])],
    answer: q.answer
  }))
  examVisible.value = true
}

function pickPerson(kind) {
  examPerson.value =
    kind === 'all'
      ? `全部员工（${employees.length} 人）`
      : `按部门：人力资源部、销售部等 3 个部门（${deptPeople.length} 人）`
}

function addQuestion(d) {
  const q = { type: d.t, q: `（新${d.t}题目，点击「编辑」设置题干与答案）`, score: 10, opts: [], answer: '' }
  if (d.t === '单选题') {
    q.opts = ['选项 A', '选项 B', '选项 C', '选项 D']
    q.answer = 0
  } else if (d.t === '多选题') {
    q.opts = ['选项 A', '选项 B', '选项 C', '选项 D']
    q.answer = [0, 1]
  } else if (d.t === '判断题') {
    q.opts = ['正确', '错误']
    q.answer = 0
  } else if (d.t === '填空题') {
    q.answer = '示例答案'
  }
  editQs.value.push(q)
  toastOk(`已添加一道「${d.t}」`)
}

function editQuestion(q) {
  toastInfo(
    isObj(q)
      ? '设置题干、选项与标准答案：交卷时系统按答案自动判分'
      : '简答题等主观题仅设置分值，交卷后由阅卷人人工评分'
  )
}

function removeQuestion(i) {
  editQs.value.splice(i, 1)
}

function saveExam(publish) {
  if (!examForm.name.trim()) return toastErr('请填写考试名称')
  if (!examForm.start) return toastErr('请选择考试开始时间')
  if (!examForm.end) return toastErr('请选择考试结束时间')
  if (!examPerson.value) return toastErr('请选择考试人员')

  const subjective = editQs.value.filter((q) => !isObj(q)).length
  const examCert = certEnabled.value ? { threshold: certThreshold.value, template: certTemplate.value } : null
  const payload = {
    name: examForm.name.trim(),
    courseId: examForm.courseId,
    start: fromLocal(examForm.start),
    end: fromLocal(examForm.end),
    minutes: examForm.minutes,
    duration: examForm.minutes,
    passScore: examForm.passScore,
    cert: certEnabled.value,
    examCert,
    person: examPerson.value,
    subjective,
    questions: editQs.value.map((q) => ({ ...q, opts: [...q.opts] })),
    status: publish ? '已发布' : editingExam.value?.status || '待发布'
  }
  store.saveExam(payload, editingExam.value?.id)
  toastOk(publish ? '考试已发布' : '已保存草稿')
  examVisible.value = false
}

function togglePublish(e) {
  const isPub = e.status === '待发布' || e.status === '已停用'
  store.publishExam(e.id, isPub ? '已发布' : '已停用')
  toastOk(isPub ? '考试已发布' : '考试已停用')
}

const confirmVisible = ref(false)
const confirmText = ref('')
let pendingExam = null
function askRemove(e) {
  pendingExam = e
  confirmText.value = `确认删除考试「${e.name}」及其数据？不可恢复。`
  confirmVisible.value = true
}
function doRemove() {
  store.removeExam(pendingExam.id)
  toastOk('考试已删除')
  confirmVisible.value = false
}

watch([filtered, dataRows, size], () => {
  const p1 = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p1) page.value = p1
  const p3 = Math.max(1, Math.ceil(dataRows.value.length / size.value))
  if (dataPage.value > p3) dataPage.value = p3
})

watch(tab, (t) => {
  if (t !== 'mark') leaveWorkspace()
  if (t !== 'data') {
    dataView.value = 'list'
    dataExamId.value = ''
    dataKw.value = ''
    dataSheetId.value = ''
  }
})
</script>

<style scoped>
.link-danger {
  color: var(--palette-error-6);
}
.sec-title {
  margin: 6px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.answer-box {
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  padding: 12px;
  background: #fafafa;
}
.q-label {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 8px;
}
.q-answer {
  font-size: 13px;
  line-height: 1.8;
  color: rgba(0, 0, 0, 0.68);
}
.stat-inline {
  display: flex;
  gap: 24px;
  padding: 10px 12px;
  background: var(--palette-neutral-2, #fafafa);
  border-radius: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.stat-inline b {
  font-family: var(--font-number);
  color: var(--foreground);
  font-size: 14px;
}
.ex-field {
  margin-top: 14px;
}
.ex-cert-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 13px;
}
.ex-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.ex-num {
  width: 76px;
}
.ex-template .ui-select {
  width: 180px;
}
.ex-person-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ex-person {
  font-size: 12px;
  color: var(--muted-foreground);
}
.ex-person.is-selected {
  color: var(--primary);
}
.ex-note {
  display: flex;
  gap: 8px;
  margin: 14px 0;
  padding: 9px 12px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--palette-primary-7);
  background: var(--palette-primary-1);
  border-radius: 6px;
}
.ex-note__icon {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 1px;
  font-size: 11px;
  font-style: normal;
  text-align: center;
  line-height: 16px;
  color: #fff;
  background: var(--primary);
  border-radius: 50%;
}
.ex-editor {
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr);
  gap: 12px;
  margin-top: 14px;
}
.ex-types {
  padding: 8px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
}
.ex-types__title {
  margin-bottom: 6px;
  padding: 2px 6px;
  font-size: 12px;
  color: var(--muted-foreground);
}
.ex-type-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 6px;
  font-size: 13px;
  color: var(--foreground);
  background: none;
  border: 0;
  border-radius: 5px;
  cursor: pointer;
}
.ex-type-btn:hover {
  background: var(--palette-primary-1);
}
.ex-qs {
  min-width: 0;
}
.ex-qhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.ex-qsum {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.ex-qsum b {
  font-family: var(--font-number);
  color: var(--foreground);
}
.ex-qtext {
  font-size: 12px;
  line-height: 1.6;
  color: rgba(0, 0, 0, 0.68);
}
.ex-ans-sub {
  margin-top: 2px;
  font-size: 11px;
}
.ex-ans-sub.is-ok {
  color: var(--palette-success-6);
}
.ex-ans-sub.is-warn {
  color: var(--palette-warning-6);
}
/* 阅卷场次列表 */
.mk-intro {
  padding-bottom: 4px;
}
.mk-intro__title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}
.mk-intro__desc {
  font-size: 12px;
  color: var(--muted-foreground);
  line-height: 1.7;
}
.mk-sessions {
  padding: 12px 16px 16px;
}
.mk-sessions__head {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 12px;
}
.mk-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 14px;
}
.mk-card {
  padding: 14px;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  background: #fff;
}
.mk-card__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--foreground);
}
.mk-card__sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted-foreground);
  line-height: 1.6;
}
.mk-card__meta {
  display: flex;
  gap: 14px;
  margin: 10px 0;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.mk-card__meta b {
  font-family: var(--font-number);
  color: var(--foreground);
}
.mk-card__prog-top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.mk-card__prog-top b {
  font-family: var(--font-number);
  color: var(--foreground);
}
.mk-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}
.mk-empty {
  padding: 18px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--muted-foreground);
}
.mk-muted {
  color: var(--muted-foreground);
  font-size: 12px;
}

/* 三栏阅卷工作台 */
.mk-ws {
  padding: 14px 16px 16px;
}
.mk-ws__top {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.mk-ws__title {
  font-size: 14px;
  font-weight: 600;
  margin-right: 4px;
}
.mk-ws__actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}
.mk-ws__grid {
  display: grid;
  grid-template-columns: 220px 250px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.mk-col {
  padding: 12px 14px;
  min-width: 0;
}
.mk-col__head {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
}
.mk-col__head--between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mk-mt {
  margin-top: 14px;
}
.mk-search {
  width: 100%;
  margin-bottom: 8px;
}
.mk-cand-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 460px;
  overflow: auto;
}
.mk-cand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  text-align: left;
  cursor: pointer;
}
.mk-cand:hover {
  background: var(--palette-neutral-2, #fafafa);
}
.mk-cand.is-cur {
  background: var(--palette-primary-1);
  border-color: var(--palette-primary-3);
}
.mk-cand__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.mk-cand__name {
  font-size: 13px;
  font-weight: 500;
  color: var(--foreground);
}
.mk-cand__dept {
  font-size: 11px;
  color: var(--muted-foreground);
  margin-top: 2px;
}
.mk-kv {
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  overflow: hidden;
}
.mk-kv__row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.mk-kv__row + .mk-kv__row {
  border-top: 1px solid var(--divider-color);
}
.mk-kv__row b {
  color: var(--foreground);
  font-weight: 500;
}
.mk-sub-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.mk-sub-row b {
  color: var(--foreground);
  font-family: var(--font-number);
}
.mk-total {
  margin-top: 10px;
  padding: 10px;
  border-radius: 6px;
  background: var(--palette-neutral-2, #fafafa);
}
.mk-total__row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.mk-total__row b {
  font-family: var(--font-number);
  color: var(--foreground);
}
.mk-total__sum {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--divider-color);
  flex-wrap: wrap;
}
.mk-total__score {
  font-family: var(--font-number);
  font-size: 22px;
  line-height: 1;
  color: var(--foreground);
}
.mk-total__score span {
  font-size: 12px;
  font-weight: 400;
  color: var(--muted-foreground);
}
.mk-total__bar {
  margin-top: 8px;
  height: 6px;
}
.mk-note {
  margin-bottom: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--palette-warning-1, #fffaeb);
  color: var(--palette-warning-7, #a15c07);
  font-size: 12px;
  line-height: 1.6;
}
.mk-obj-q {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border-bottom: 1px solid var(--divider-color);
  font-size: 12px;
}
.mk-obj-q__text {
  flex: 1;
  min-width: 0;
  color: rgba(0, 0, 0, 0.68);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mk-obj-q__score {
  flex: none;
  color: var(--muted-foreground);
  font-size: 11px;
}
.mk-mk-q {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
}
.mk-mk-q__head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.6;
  margin-bottom: 8px;
}
.mk-mk-q__ref {
  padding: 8px 10px;
  margin-bottom: 8px;
  border-radius: 6px;
  background: var(--palette-neutral-2, #fafafa);
  font-size: 12px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.58);
}
.mk-mk-q__ans {
  padding: 8px 10px;
  margin-bottom: 10px;
  border-radius: 6px;
  border: 1px solid var(--divider-color);
  font-size: 12px;
  line-height: 1.8;
  color: rgba(0, 0, 0, 0.75);
  white-space: pre-wrap;
}
.mk-mk-q__score {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.mk-score-input {
  width: 100px;
}

/* 考试数据子视图 */
.ed-sub {
  padding: 14px 16px 16px;
}
.ed-sub__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.ed-sub__title {
  font-size: 14px;
  font-weight: 600;
}
.ed-sub__sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted-foreground);
}
.ed-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
  padding: 12px 14px;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  background: var(--palette-neutral-1, #fafafa);
}
.ed-unit {
  margin-left: 3px;
  font-size: 12px;
  font-weight: 400;
  color: var(--muted-foreground);
}
.ed-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.ed-toolbar__label {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.58);
}
.ed-toolbar__input {
  width: 200px;
}

@media (max-width: 1000px) {
  .mk-ws__grid {
    grid-template-columns: 1fr;
  }
  .ed-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 900px) {
  .ex-editor {
    grid-template-columns: 1fr;
  }
}
</style>
