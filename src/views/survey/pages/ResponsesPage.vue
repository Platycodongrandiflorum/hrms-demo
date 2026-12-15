<template>
  <div>
    <div class="ui-card" style="margin-bottom: 14px">
      <div class="pv-toolbar" style="padding-bottom: 4px">
        <div class="sv-select-row">
          <span class="sv-muted">选择问卷</span>
          <select v-model="selectedId" class="ui-select" style="width: 300px">
            <option v-for="s in st.surveys" :key="s.id" :value="s.id">{{ s.title }}</option>
          </select>
          <UiTag
            v-if="survey"
            :text="SURVEY_STATUS[survey.status]"
            :type="survey.status === 'active' ? 'primary' : 'default'"
            :class="{ 'sv-tag--closed': survey.status === 'closed' }"
          />
        </div>
      </div>
      <div class="sv-sub-line">{{ subline }}</div>
      <div class="sv-stat-grid sv-stat-grid--inner">
        <div class="sv-stat">
          <div class="sv-stat__title">总答卷</div>
          <div class="sv-stat__value">{{ allRows.length }}</div>
          <div class="sv-stat__sub">当前问卷全部提交</div>
        </div>
        <div class="sv-stat">
          <div class="sv-stat__title">完整答卷</div>
          <div class="sv-stat__value">{{ fullCount }}</div>
          <div class="sv-stat__sub">必答题项全部作答</div>
        </div>
        <div class="sv-stat">
          <div class="sv-stat__title">部分答卷</div>
          <div class="sv-stat__value">{{ allRows.length - fullCount }}</div>
          <div class="sv-stat__sub">存在未答题目</div>
        </div>
        <div class="sv-stat">
          <div class="sv-stat__title">平均用时</div>
          <div class="sv-stat__value">{{ avgDuration }}</div>
          <div class="sv-stat__sub">按答卷耗时均值</div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-toolbar">
        <div class="pv-filters">
          <input v-model="kw" class="ui-input" style="width: 200px" placeholder="搜索姓名 / 工号" />
          <select v-model="status" class="ui-select" style="width: 130px">
            <option value="">全部状态</option>
            <option>完整</option>
            <option>部分</option>
          </select>
          <input v-model="date" type="date" class="ui-input" style="width: 150px" />
          <button type="button" class="ui-btn ui-btn--text" @click="resetFilter">重置</button>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--primary" @click="exportModal = true">
            <SurveyIcon name="download" :size="14" />导出数据
          </button>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 150px">答卷 ID</th>
              <th style="width: 150px">员工</th>
              <th style="width: 110px">部门</th>
              <th style="width: 160px">提交时间</th>
              <th style="width: 100px">用时</th>
              <th style="width: 90px">状态</th>
              <th style="width: 120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.id">
              <td class="sv-num">{{ r.id }}</td>
              <td>
                <div class="pv-cell__main">{{ r.user }}</div>
                <div class="pv-cell__sub sv-num">{{ r.empNo }}</div>
              </td>
              <td>{{ r.dept }}</td>
              <td class="sv-num">{{ r.time }}</td>
              <td class="sv-num">{{ r.duration }}</td>
              <td>
                <UiTag :text="r.status" :type="r.status === '完整' ? 'success' : 'default'" />
              </td>
              <td>
                <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="detail(r)">查看详情</button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!filtered.length" class="pv-empty-cell">暂无匹配的答卷，试试调整筛选条件</div>
      </div>

      <UiPager :total="filtered.length" :page="page" :size="size" @update:page="page = $event" @update:size="onSize" />
    </div>

    <!-- 答卷详情抽屉 -->
    <el-drawer v-model="detailVisible" title="答卷详情" size="460px" append-to-body class="sv-detail-drawer">
      <template v-if="current">
        <div class="sv-drawer-label">答卷信息</div>
        <div class="sv-meta-card">
          <div class="sv-meta-item">
            <span>答卷 ID</span>
            <b class="sv-num">{{ current.id }}</b>
          </div>
          <div class="sv-meta-item">
            <span>员工</span>
            <b>{{ current.user }} <em v-if="current.empNo && current.empNo !== '—'" class="sv-muted sv-num">{{ current.empNo }}</em></b>
          </div>
          <div class="sv-meta-item">
            <span>部门</span>
            <b>{{ current.dept }}</b>
          </div>
          <div class="sv-meta-item">
            <span>提交时间</span>
            <b class="sv-num">{{ current.time }}</b>
          </div>
          <div class="sv-meta-item">
            <span>用时</span>
            <b class="sv-num">{{ current.duration }}</b>
          </div>
          <div class="sv-meta-item">
            <span>IP</span>
            <b class="sv-num">{{ current.ip }}</b>
          </div>
          <div class="sv-meta-item">
            <span>状态</span>
            <b><UiTag :text="current.status" :type="current.status === '完整' ? 'success' : 'default'" /></b>
          </div>
        </div>

        <div class="sv-drawer-label">
          <span>逐题作答</span>
          <span class="sv-muted">共 {{ current.answers.length }} 题</span>
        </div>
        <div v-if="current.answers.length" class="sv-qa-list sv-drawer-qa">
          <div v-for="(qa, i) in current.answers" :key="i" class="sv-qa-item sv-drawer-qa__item">
            <div class="sv-drawer-qa__q">
              <span v-if="splitQNo(qa.q).no" class="sv-qno">Q{{ splitQNo(qa.q).no }}</span>
              <span>{{ splitQNo(qa.q).text || qa.q }}</span>
            </div>
            <div class="sv-drawer-qa__a" :class="{ 'is-empty': isUnanswered(qa.a) }">
              {{ isUnanswered(qa.a) ? '未作答' : qa.a }}
            </div>
          </div>
        </div>
        <div v-else class="sv-note">该答卷暂无作答记录。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="detailVisible = false">关闭</button>
      </template>
    </el-drawer>

    <!-- 导出弹窗 -->
    <UiModal v-model="exportModal" title="导出数据">
      <div class="sv-export">
        <div class="sv-field">
          <label>导出格式</label>
          <div class="sv-export-opts">
            <label class="ui-check sv-export-opt" :class="{ 'is-on': exportForm.format === 'xlsx' }">
              <input v-model="exportForm.format" type="radio" value="xlsx" />
              <span class="ui-check__box ui-check__box--radio"></span>
              <span class="sv-export-opt__text">
                <b>Excel 明细</b>
                <small>逐条答卷与逐题作答明细</small>
              </span>
            </label>
            <label class="ui-check sv-export-opt" :class="{ 'is-on': exportForm.format === 'pdf' }">
              <input v-model="exportForm.format" type="radio" value="pdf" />
              <span class="ui-check__box ui-check__box--radio"></span>
              <span class="sv-export-opt__text">
                <b>PDF 报告</b>
                <small>汇总统计与图表分析报告</small>
              </span>
            </label>
          </div>
        </div>
        <div class="sv-field">
          <label>文件名</label>
          <input :value="exportName" class="ui-input" readonly />
          <span class="sv-hint">导出任务异步执行，完成后可在下载中心获取（保留 7 天）</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="exportModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doExport">
          <SurveyIcon name="download" :size="14" />开始导出
        </button>
      </template>
    </UiModal>

    <ExportProgress
      v-model="progressOpen"
      title="正在导出"
      sub="答卷导出任务异步执行中"
      help="数据量大时耗时较长，完成后可在下载中心获取（保留 7 天）"
      @done="onExportDone"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import SurveyIcon from './SurveyIcon.vue'
import ExportProgress from './ExportProgress.vue'
import { SURVEY_STATUS, useSurveyStore } from '@/stores/survey'
import { splitQNo } from '../utils'
import { toastOk } from '@/utils/toast'

const props = defineProps({ initialId: { type: Number, default: 1 } })
const st = useSurveyStore()

const selectedId = ref(props.initialId)
watch(() => props.initialId, (v) => {
  selectedId.value = v
  page.value = 1
})

const kw = ref('')
const status = ref('')
const date = ref('')
const page = ref(1)
const size = ref(10)
const detailVisible = ref(false)
const current = ref(null)

watch(selectedId, () => {
  page.value = 1
  kw.value = ''
  status.value = ''
  date.value = ''
})

const survey = computed(() => st.surveyById(selectedId.value))
const allRows = computed(() => st.responsesOf(selectedId.value))
const subline = computed(() => {
  const s = survey.value
  return s ? `问卷：${s.title} · 共 ${allRows.value.length} 条答卷明细` : ''
})
const filtered = computed(() => {
  const k = kw.value.trim()
  return allRows.value.filter((r) => {
    if (k && !r.user.includes(k) && !r.empNo.includes(k)) return false
    if (status.value && r.status !== status.value) return false
    if (date.value && !r.time.startsWith(date.value)) return false
    return true
  })
})
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const fullCount = computed(() => allRows.value.filter((r) => r.status === '完整').length)

function parseDur(str) {
  const m = /(\d+)分(\d+)秒/.exec(str || '')
  if (m) return Number(m[1]) * 60 + Number(m[2])
  const s = /(\d+)秒/.exec(str || '')
  return s ? Number(s[1]) : 0
}
function fmtDuration(sec) {
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return m ? `${m}分${String(s).padStart(2, '0')}秒` : `${s}秒`
}
const avgDuration = computed(() => {
  if (!allRows.value.length) return '—'
  const sum = allRows.value.reduce((acc, r) => acc + parseDur(r.duration), 0)
  return fmtDuration(Math.round(sum / allRows.value.length))
})

function resetFilter() {
  kw.value = ''
  status.value = ''
  date.value = ''
  page.value = 1
}
function onSize(v) {
  size.value = v
  page.value = 1
}
function detail(r) {
  current.value = r
  detailVisible.value = true
}
function isUnanswered(a) {
  return a === undefined || a === null || a === '' || a === '未作答'
}

const exportModal = ref(false)
const exportForm = reactive({ format: 'xlsx' })
const exportName = computed(() => {
  const base = survey.value ? survey.value.title : '问卷数据'
  return `${base}_答卷明细.${exportForm.format === 'pdf' ? 'pdf' : 'xlsx'}`
})

const progressOpen = ref(false)
function doExport() {
  exportModal.value = false
  progressOpen.value = true
}
function onExportDone() {
  toastOk('导出完成，文件已生成，请在下载中心查看（保留 7 天）')
}
</script>
