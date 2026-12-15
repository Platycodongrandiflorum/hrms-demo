<template>
  <div>
    <PageHead title="我的汇报">
      <button type="button" class="ui-btn ui-btn--primary" @click="openWrite">＋ 写汇报</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.type" class="ui-select">
                  <option value="">全部</option>
                  <option v-for="t in types" :key="t.key" :value="t.key">{{ t.label }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <div class="pv-filter__ctrl">
                <input v-model="filters.kw" class="ui-input" placeholder="搜索标题" @keyup.enter="query" />
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="query">搜索</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>类型</th>
              <th>标题</th>
              <th>汇报对象</th>
              <th>状态</th>
              <th>提交时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.id">
              <td><UiTag :text="typeLabel(r.type)" :type="typeTag(r.type)" /></td>
              <td>
                <button type="button" class="rp-title-link" @click="view(r)">{{ r.title }}</button>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main rp-nowrap">{{ r.receiver || '—' }}</div>
                  <div class="pv-cell__sub rp-nowrap">{{ r.cc && r.cc.length ? `抄送 ${r.cc.join('、')}` : '无抄送' }}</div>
                </div>
              </td>
              <td><UiTag :text="r.status" :type="r.status === '已提交' ? 'success' : 'default'" /></td>
              <td class="pv-num rp-nowrap">{{ r.submitAt || '—' }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="view(r)">查看</button>
                  <template v-if="r.status === '草稿'">
                    <button type="button" class="ui-btn ui-btn--link" @click="edit(r)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link rp-danger" @click="remove(r)">删除</button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="6"><div class="pv-empty-cell">暂无汇报记录</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="writeOpen" :title="writeStep === 'pick' ? '写汇报' : writeForm.title || '写汇报'" size="lg">
      <template v-if="writeStep === 'pick'">
        <div class="rp-type-grid">
          <button v-for="t in typeCards" :key="t.key" type="button" class="rp-type-card" @click="pickType(t.key)">
            <span class="rp-type-card__icon">{{ t.icon }}</span>
            <span class="rp-type-card__name">{{ t.label }}</span>
            <span class="rp-type-card__desc">{{ t.desc }}</span>
            <span class="rp-type-card__badge">{{ t.badge }}</span>
          </button>
        </div>
      </template>
      <template v-else>
        <button type="button" class="ui-btn ui-btn--text rp-back" @click="writeStep = 'pick'">‹ 返回选择汇报类型</button>
        <div class="rp-date-nav">
          <button type="button" class="rp-date-nav__btn" :disabled="!canPrev" title="前一天" @click="shiftDate(-1)">‹</button>
          <span class="rp-date-nav__text">{{ dateText }}</span>
          <button type="button" class="rp-date-nav__btn" :disabled="!canNext" title="后一天" @click="shiftDate(1)">›</button>
        </div>
        <div class="pv-form-grid">
          <div class="ui-field rp-span-2">
            <label class="ui-field__label">汇报给</label>
            <div class="rp-to">
              <div class="rp-to__chips">
                <span v-for="(name, i) in selectedRecipients" :key="name" class="rp-to__chip" :title="personTitle(name)">
                  <span class="rp-to__avatar">{{ name.charAt(0) }}</span>
                  <span>{{ name }}</span>
                  <span v-if="i === 0" class="rp-to__role">主送</span>
                  <span v-else class="rp-to__role rp-to__role--cc">抄送</span>
                  <button type="button" class="rp-to__del" :aria-label="`移除 ${name}`" @click="removeRecipient(name)">×</button>
                </span>
                <div class="rp-to__wrap">
                  <button type="button" class="rp-to__add" aria-label="添加汇报对象" @click.stop="toggleRecipientMenu">＋</button>
                  <div v-if="recipientMenuOpen" class="rp-to__menu" @click.stop>
                    <button v-for="p in availablePeople" :key="p.id" type="button" class="rp-to__opt" @click="addRecipient(p.name)">
                      <span class="rp-to__avatar">{{ p.name.charAt(0) }}</span>
                      <span>{{ p.name }}</span>
                      <span class="rp-to__opt-title">{{ p.title }}</span>
                    </button>
                    <div v-if="!availablePeople.length" class="rp-to__opt rp-to__opt--empty">已无其他可选人员</div>
                  </div>
                </div>
              </div>
              <div class="rp-to__hint">第一位为主送对象，其余为抄送；移除主送时由首位抄送自动接替。</div>
            </div>
          </div>
          <div class="ui-field rp-span-2">
            <label class="ui-field__label ui-field__label--required">标题</label>
            <input v-model="writeForm.title" class="ui-input" placeholder="自动生成标题" @input="titleAuto = false" />
            <div class="rp-field-hint">标题格式：{{ titleRule }}</div>
          </div>
          <div class="ui-field rp-span-2">
            <label class="ui-field__label ui-field__label--required">{{ mainLabel }}</label>
            <textarea v-model="writeForm.main" class="ui-textarea" rows="5" :placeholder="`请填写${mainLabel}`"></textarea>
          </div>
          <div class="ui-field rp-span-2">
            <label class="ui-field__label">{{ nextLabel }}</label>
            <textarea v-model="writeForm.next" class="ui-textarea" rows="3" :placeholder="`请填写${nextLabel}`"></textarea>
          </div>
          <div class="ui-field rp-span-2">
            <label class="ui-field__label">问题与协调</label>
            <textarea v-model="writeForm.problem" class="ui-textarea" rows="2" placeholder="请填写需要协调的问题"></textarea>
          </div>
          <div class="ui-field rp-span-2">
            <label class="ui-field__label">附件</label>
            <div class="rp-upload" @click="pickFile">
              <span class="rp-upload__icon">📎</span>
              <span class="rp-upload__text">点击上传附件</span>
              <span class="rp-upload__hint">支持 PDF、Word、Excel、图片等格式，单个文件不超过 20MB</span>
              <input ref="fileInput" type="file" multiple hidden @change="onFile" />
            </div>
            <div v-if="writeForm.attachments.length" class="rp-file-list">
              <div v-for="(f, i) in writeForm.attachments" :key="f.name + i" class="rp-file">
                <span class="rp-file__icon">{{ fileIcon(f.name) }}</span>
                <span class="rp-file__name">{{ f.name }}</span>
                <span class="rp-file__size">{{ f.size }}</span>
                <button type="button" class="rp-file__del" :aria-label="`移除 ${f.name}`" @click="removeAttachment(i)">×</button>
              </div>
            </div>
          </div>
        </div>
        <div class="rp-autosave" :class="{ 'is-saving': saveHint === '正在保存…' }">
          <span class="rp-autosave__dot"></span>
          <span>{{ saveHint }}</span>
          <span class="rp-autosave__sub">{{ editId ? '编辑已有草稿，保存后不推送' : '草稿实时保存到本地，不推送给领导' }}</span>
        </div>
        <div class="rp-rules">
          <h4>关键规则提示</h4>
          <ul>
            <li><strong>标题格式：</strong>日报 = YYYY-MM-DD-日报，周报 = YYYY年第N周-周报，月报 = YYYY年M月-月报</li>
            <li><strong>草稿机制：</strong>实时自动保存到本地，草稿不推送给领导</li>
            <li><strong>补交规则：</strong>允许补交最近 3 天的汇报</li>
            <li><strong>编辑权限：</strong>当日 24:00 前可编辑，超过截止时间后不可修改</li>
            <li><strong>AI 生成：</strong>日报从系统操作记录提取，周报汇总本周日报，月报汇总本月周报</li>
          </ul>
        </div>
      </template>

      <template #footer>
        <template v-if="writeStep === 'pick'">
          <button type="button" class="ui-btn ui-btn--default" @click="writeOpen = false">取消</button>
        </template>
        <template v-else>
          <button type="button" class="ui-btn ui-btn--default" @click="writeOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--default" :disabled="aiLoading" @click="aiGenerate">{{ aiLoading ? 'AI 生成中...' : 'AI 自动生成' }}</button>
          <button type="button" class="ui-btn ui-btn--default" @click="saveDraft">保存草稿</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="submit">提交</button>
        </template>
      </template>
    </UiModal>

    <ReportDetail v-model="detailOpen" :report="current" @download="downloadAttach" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ReportDetail from '../components/ReportDetail.vue'
import { REPORT_PEOPLE, REPORT_TYPES, useReportStore } from '@/stores/reports'
import { toastOk, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const store = useReportStore()
const types = REPORT_TYPES
const receiverOptions = REPORT_PEOPLE
const typeCards = [
  { key: 'daily', label: '日报', icon: '📅', badge: '今日工作', desc: '记录每日工作内容、进展和计划' },
  { key: 'weekly', label: '周报', icon: '📊', badge: '本周汇总', desc: '汇总本周工作成果和下周计划' },
  { key: 'monthly', label: '月报', icon: '📈', badge: '本月总结', desc: '总结本月工作业绩和下月规划' }
]

const filters = reactive({ type: '', kw: '' })
const applied = reactive({ type: '', kw: '' })
const page = ref(1)
const size = ref(10)

const sorted = computed(() => store.reports.slice().sort((a, b) => (b.submitAt || '').localeCompare(a.submitAt || '')))
const filtered = computed(() =>
  sorted.value.filter((r) => {
    if (applied.type && r.type !== applied.type) return false
    if (applied.kw && !r.title.toLowerCase().includes(applied.kw.toLowerCase())) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})

function query() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  filters.type = ''
  filters.kw = ''
  query()
}

function typeLabel(t) {
  return { daily: '日报', weekly: '周报', monthly: '月报' }[t] || t
}
function typeTag(t) {
  return { daily: 'primary', weekly: 'success', monthly: 'warning' }[t] || ''
}
function personTitle(name) {
  return receiverOptions.find((p) => p.name === name)?.title || ''
}

const detailOpen = ref(false)
const current = ref({})
function view(r) {
  current.value = r
  detailOpen.value = true
}
function downloadAttach(name) {
  toastOk(name ? `附件「${name}」已开始下载` : '附件已开始下载')
}

async function remove(r) {
  try {
    await ElMessageBox.confirm(`确认删除汇报「${r.title}」吗？`, '删除确认', {
      confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
    })
    store.removeReport(r.id)
    toastOk('汇报已删除')
  } catch {}
}

// 写汇报
const writeOpen = ref(false)
const writeStep = ref('pick')
const writeType = ref('daily')
const editId = ref(null)
const currentDate = ref(startOfDay(new Date()))
const fileInput = ref(null)
const titleAuto = ref(true)
const saveHint = ref('草稿已自动保存')
const aiLoading = ref(false)
const recipientMenuOpen = ref(false)
const writeForm = reactive({ receiver: '陈静', cc: [], title: '', main: '', next: '', problem: '', attachments: [] })

const mainLabel = computed(() => ({ daily: '今日工作', weekly: '本周工作', monthly: '本月工作' })[writeType.value])
const nextLabel = computed(() => ({ daily: '明日计划', weekly: '下周计划', monthly: '下月计划' })[writeType.value])
const titleRule = computed(() => ({ daily: 'YYYY-MM-DD-日报', weekly: 'YYYY年第N周-周报', monthly: 'YYYY年M月-月报' })[writeType.value])
const selectedRecipients = computed(() => [writeForm.receiver, ...writeForm.cc].filter(Boolean))
const availablePeople = computed(() => receiverOptions.filter((p) => !selectedRecipients.value.includes(p.name)))

function pad(n) {
  return String(n).padStart(2, '0')
}
function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}
function fmtDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7)
}
function defaultTitle(type, d) {
  if (type === 'daily') return `${fmtDate(d)}-日报`
  if (type === 'weekly') return `${d.getFullYear()}年第${isoWeek(d)}周-周报`
  return `${d.getFullYear()}年${d.getMonth() + 1}月-月报`
}
const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const TODAY = startOfDay(new Date())
const diffDays = computed(() => Math.floor((startOfDay(TODAY) - startOfDay(currentDate.value)) / 86400000))
const canPrev = computed(() => diffDays.value < 3)
const canNext = computed(() => diffDays.value > 0)
const dateText = computed(() => {
  const d = currentDate.value
  if (writeType.value === 'daily') return `${fmtDate(d)} ${weekNames[d.getDay()]}`
  if (writeType.value === 'weekly') return `${d.getFullYear()}-W${pad(isoWeek(d))}`
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
})

function demoContent(type) {
  return {
    daily: {
      main: '1. 处理审批模块相关任务\n2. 完成待办列表中 3 个任务\n3. 参与项目评审会议\n4. 修复 2 个系统问题',
      next: '1. 继续处理剩余任务\n2. 准备技术方案评审材料\n3. 跟进联调进度',
      problem: '无'
    },
    weekly: {
      main: '1. 审批管理模块开发：完成功能开发和联调\n2. 问题修复：修复 5 个测试反馈问题\n3. 文档输出：更新接口文档\n4. 团队协作：参加 2 次技术评审',
      next: '1. 启动下一阶段开发\n2. 准备周报评审',
      problem: '部分接口联调因环境问题延迟'
    },
    monthly: {
      main: '1. 审批管理模块：完成全部开发任务\n2. 文档输出：完成 PRD 文档和技术文档\n3. 质量保障：修复 10+ 个问题\n4. 团队协作：参与多次评审和交流',
      next: '1. 启动下月迭代\n2. 持续优化系统性能',
      problem: '整体进度可控，部分细节待产品确认'
    }
  }[type] || { main: '', next: '', problem: '' }
}

// 本地草稿
let saveTimer = null
let closingSaved = false
function draftKey(type, date) {
  return `hrms_wr_draft_${type}_${fmtDate(date)}`
}
function saveLocalDraft(showHint = true) {
  if (!writeOpen.value || writeStep.value !== 'form' || editId.value) return
  if (showHint) saveHint.value = '草稿已自动保存'
  try {
    localStorage.setItem(draftKey(writeType.value, currentDate.value), JSON.stringify({
      title: writeForm.title,
      auto: titleAuto.value ? 'yes' : 'no',
      contentMain: writeForm.main,
      contentNext: writeForm.next,
      contentProblem: writeForm.problem,
      receiver: writeForm.receiver,
      cc: [...writeForm.cc],
      attachments: writeForm.attachments.map((f) => ({ ...f }))
    }))
  } catch {}
}
function scheduleAutoSave() {
  if (!writeOpen.value || writeStep.value !== 'form' || editId.value) return
  saveHint.value = '正在保存…'
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => saveLocalDraft(), 500)
}
function clearLocalDraft() {
  if (editId.value) return
  try { localStorage.removeItem(draftKey(writeType.value, currentDate.value)) } catch {}
}
function loadDraftForDate() {
  recipientMenuOpen.value = false
  let restored = false
  try {
    const raw = localStorage.getItem(draftKey(writeType.value, currentDate.value))
    if (raw) {
      const d = JSON.parse(raw)
      writeForm.title = d.title || defaultTitle(writeType.value, currentDate.value)
      titleAuto.value = d.auto !== 'no'
      writeForm.main = d.contentMain || ''
      writeForm.next = d.contentNext || ''
      writeForm.problem = d.contentProblem || ''
      writeForm.receiver = d.receiver || '陈静'
      writeForm.cc = Array.isArray(d.cc) ? d.cc.filter((x) => x !== writeForm.receiver) : []
      writeForm.attachments = Array.isArray(d.attachments) ? d.attachments.map((f) => ({ ...f })) : []
      restored = true
    }
  } catch {}
  if (!restored) {
    const demo = demoContent(writeType.value)
    Object.assign(writeForm, {
      receiver: '陈静', cc: [], title: defaultTitle(writeType.value, currentDate.value),
      main: demo.main, next: demo.next, problem: demo.problem, attachments: []
    })
    titleAuto.value = true
    saveHint.value = '草稿已自动保存'
    saveLocalDraft()
    toastOk('已载入常用内容')
  } else {
    saveHint.value = '草稿已恢复'
    toastOk('已恢复草稿')
  }
}

function openWrite() {
  editId.value = null
  closingSaved = false
  writeStep.value = 'pick'
  recipientMenuOpen.value = false
  writeOpen.value = true
}
function pickType(type) {
  writeType.value = type
  editId.value = null
  currentDate.value = startOfDay(new Date())
  closingSaved = false
  Object.assign(writeForm, { receiver: '陈静', cc: [], title: '', main: '', next: '', problem: '', attachments: [] })
  titleAuto.value = true
  writeStep.value = 'form'
  loadDraftForDate()
}
function shiftDate(delta) {
  if (delta < 0 && !canPrev.value) { toastWarn('仅允许补交最近 3 天'); return }
  if (delta > 0 && !canNext.value) { toastWarn('不能选择未来日期'); return }
  if (!editId.value) saveLocalDraft()
  const d = new Date(currentDate.value)
  d.setDate(d.getDate() + delta)
  currentDate.value = d
  if (titleAuto.value) writeForm.title = defaultTitle(writeType.value, d)
  if (!editId.value) loadDraftForDate()
  recipientMenuOpen.value = false
}

// 汇报对象
function toggleRecipientMenu() {
  recipientMenuOpen.value = !recipientMenuOpen.value
}
function addRecipient(name) {
  if (!writeForm.receiver) {
    writeForm.receiver = name
  } else if (writeForm.cc.includes(name) || writeForm.receiver === name) {
    // already selected
  } else {
    writeForm.cc = [...writeForm.cc, name]
  }
  recipientMenuOpen.value = false
}
function removeRecipient(name) {
  if (name === writeForm.receiver) {
    if (!writeForm.cc.length) { toastWarn('至少保留一位汇报对象'); return }
    const [nextMain, ...rest] = writeForm.cc
    writeForm.receiver = nextMain
    writeForm.cc = rest
  } else {
    writeForm.cc = writeForm.cc.filter((x) => x !== name)
  }
}
function closeRecipientMenu() {
  recipientMenuOpen.value = false
}

// 附件
function formatSize(n) {
  if (!n) return '0KB'
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)}MB`
  return `${Math.max(1, Math.round(n / 1024))}KB`
}
function fileIcon(name) {
  if (/\.(png|jpe?g|gif|webp|bmp)$/i.test(name)) return '🖼️'
  if (/\.(pdf)$/i.test(name)) return '📕'
  if (/\.(xlsx?|csv)$/i.test(name)) return '📊'
  if (/\.(docx?)$/i.test(name)) return '📝'
  return '📎'
}
function pickFile() {
  fileInput.value?.click()
}
function onFile(e) {
  const files = Array.from(e.target.files || [])
  let added = 0
  files.forEach((f) => {
    if (!writeForm.attachments.some((x) => x.name === f.name)) {
      writeForm.attachments.push({ name: f.name, size: formatSize(f.size) })
      added += 1
    }
  })
  if (added) toastOk(`已添加 ${added} 个附件`)
  if (e.target) e.target.value = ''
}
function removeAttachment(i) {
  writeForm.attachments.splice(i, 1)
}

function aiGenerate() {
  if (aiLoading.value) return
  aiLoading.value = true
  setTimeout(() => {
    const demo = demoContent(writeType.value)
    Object.assign(writeForm, { main: demo.main, next: demo.next, problem: demo.problem })
    aiLoading.value = false
    saveLocalDraft()
    toastOk('AI 生成成功')
  }, 500)
}

function payload(status) {
  const date = fmtDate(currentDate.value)
  const names = writeForm.attachments.map((f) => f.name)
  return {
    type: writeType.value,
    title: (writeForm.title || '').trim() || defaultTitle(writeType.value, currentDate.value),
    date,
    month: date.slice(0, 7),
    receiver: writeForm.receiver,
    cc: [...writeForm.cc],
    status,
    submitAt: status === '已提交' ? nowStamp() : '',
    main: writeForm.main,
    next: writeForm.next,
    problem: writeForm.problem,
    attachment: names.join('、'),
    attachments: writeForm.attachments.map((f) => ({ ...f }))
  }
}
function nowStamp() {
  const d = new Date()
  return `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function saveDraft() {
  clearTimeout(saveTimer)
  if (editId.value) {
    store.updateReport(editId.value, { ...payload('草稿') })
  } else {
    store.addReport(payload('草稿'))
  }
  clearLocalDraft()
  closingSaved = true
  writeOpen.value = false
  page.value = 1
  toastOk('草稿已保存')
}
function submit() {
  if (!writeForm.receiver) { toastWarn('至少保留一位汇报对象'); return }
  if (!(writeForm.title || '').trim()) { toastWarn('请填写标题'); return }
  if (!writeForm.main.trim()) {
    toastWarn(`请填写${mainLabel.value}`)
    return
  }
  clearTimeout(saveTimer)
  if (editId.value) {
    store.updateReport(editId.value, { ...payload('已提交') })
  } else {
    store.addReport(payload('已提交'))
  }
  clearLocalDraft()
  closingSaved = true
  writeOpen.value = false
  page.value = 1
  toastOk('汇报已提交')
}
function attachmentsFromReport(r) {
  if (Array.isArray(r.attachments) && r.attachments.length) return r.attachments.map((f) => ({ ...f }))
  if (!r.attachment) return []
  return String(r.attachment).split(/[、,，]/).filter(Boolean).map((name) => ({ name, size: '—' }))
}
function edit(r) {
  editId.value = r.id
  writeType.value = r.type
  currentDate.value = startOfDay(new Date(`${r.date}T00:00:00`))
  titleAuto.value = false
  writeStep.value = 'form'
  recipientMenuOpen.value = false
  Object.assign(writeForm, {
    receiver: r.receiver || '陈静',
    cc: (r.cc || []).filter((x) => x !== r.receiver),
    title: r.title,
    main: r.main,
    next: r.next,
    problem: r.problem,
    attachments: attachmentsFromReport(r)
  })
  saveHint.value = '编辑已有汇报'
  writeOpen.value = true
}

watch(
  () => [
    writeForm.title, writeForm.main, writeForm.next, writeForm.problem, writeForm.receiver,
    writeForm.cc.join('|'), writeForm.attachments.map((f) => `${f.name}:${f.size}`).join('|'),
    fmtDate(currentDate.value), writeType.value
  ],
  () => scheduleAutoSave()
)

watch(writeOpen, (open) => {
  if (!open) {
    recipientMenuOpen.value = false
    clearTimeout(saveTimer)
    if (writeStep.value === 'form' && !editId.value && !closingSaved) saveLocalDraft()
    closingSaved = false
  }
})

onMounted(() => {
  document.addEventListener('click', closeRecipientMenu)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', closeRecipientMenu)
  clearTimeout(saveTimer)
})
</script>

<style scoped>
.rp-nowrap { white-space: nowrap; }
.rp-title-link { padding: 0; border: 0; background: none; cursor: pointer; font-size: 13px; color: var(--foreground); text-align: left; }
.rp-title-link:hover { color: var(--primary); }
.rp-danger { color: var(--palette-error-6); }
.rp-type-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 4px 0 8px; }
.rp-type-card {
  display: flex; flex-direction: column; align-items: flex-start; gap: 6px;
  padding: 18px; text-align: left; cursor: pointer;
  background: var(--background); border: 1px solid var(--border); border-radius: var(--radius-lg);
  transition: all .15s;
}
.rp-type-card:hover { border-color: var(--primary); box-shadow: 0 2px 10px rgba(0, 62, 179, .08); }
.rp-type-card__icon { font-size: 22px; }
.rp-type-card__name { font-size: 15px; font-weight: 600; }
.rp-type-card__desc { font-size: 12px; color: var(--muted-foreground); line-height: 1.5; }
.rp-type-card__badge { font-size: 11px; padding: 1px 7px; border-radius: 10px; background: #eef4ff; color: #003eb3; }
.rp-back { padding: 0; height: auto; margin-bottom: 12px; color: var(--primary); }
.rp-date-nav { display: flex; align-items: center; justify-content: center; gap: 14px; margin-bottom: 14px; }
.rp-date-nav__btn {
  width: 28px; height: 28px; display: grid; place-items: center;
  border: 1px solid var(--border); border-radius: 6px; background: var(--background); cursor: pointer;
}
.rp-date-nav__btn:hover:not(:disabled) { color: var(--primary); border-color: var(--primary); }
.rp-date-nav__btn:disabled { opacity: .35; cursor: not-allowed; }
.rp-date-nav__text { font-size: 13px; font-weight: 500; min-width: 120px; text-align: center; }
.rp-to { position: relative; }
.rp-to__chips { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-height: 32px; padding: 3px 6px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); }
.rp-to__chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 4px 2px 2px; border-radius: 14px; background: #f0f5ff; font-size: 12px; color: #1f1f1f; }
.rp-to__avatar { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; background: #003eb3; color: #fff; font-size: 11px; flex-shrink: 0; }
.rp-to__role { font-size: 10px; padding: 0 4px; border-radius: 8px; background: #003eb3; color: #fff; line-height: 15px; }
.rp-to__role--cc { background: #d9e6ff; color: #003eb3; }
.rp-to__del { border: 0; background: transparent; cursor: pointer; color: #8c8c8c; font-size: 14px; line-height: 1; padding: 0 2px; }
.rp-to__del:hover { color: #ff4d4f; }
.rp-to__wrap { position: relative; display: inline-flex; }
.rp-to__add { width: 24px; height: 24px; border-radius: 50%; border: 1px dashed var(--border); background: transparent; cursor: pointer; color: #595959; line-height: 1; }
.rp-to__add:hover { border-color: var(--primary); color: var(--primary); }
.rp-to__menu { position: absolute; top: 28px; left: 0; z-index: 20; min-width: 190px; padding: 4px; background: #fff; border: 1px solid var(--border); border-radius: 8px; box-shadow: 0 6px 18px rgba(0, 0, 0, .12); }
.rp-to__opt { display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 8px; border: 0; background: transparent; cursor: pointer; font-size: 12px; text-align: left; border-radius: 5px; }
.rp-to__opt:hover { background: #f5f8ff; }
.rp-to__opt-title { margin-left: auto; color: #8c8c8c; font-size: 11px; }
.rp-to__opt--empty { cursor: default; color: #8c8c8c; }
.rp-to__hint { margin-top: 4px; font-size: 11px; color: #8c8c8c; }
.rp-field-hint { margin-top: 3px; font-size: 11px; color: #8c8c8c; }
.rp-upload {
  display: flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 10px; flex-wrap: wrap;
  font-size: 12px; color: var(--muted-foreground);
  border: 1px dashed var(--border); border-radius: 6px; cursor: pointer;
}
.rp-upload:hover { border-color: var(--primary); color: var(--primary); }
.rp-upload__text { color: inherit; }
.rp-upload__hint { margin-left: auto; font-size: 11px; color: #bfbfbf; }
.rp-file-list { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
.rp-file { display: flex; align-items: center; gap: 6px; padding: 5px 8px; background: var(--palette-neutral-2); border-radius: 5px; font-size: 12px; }
.rp-file__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rp-file__size { color: #8c8c8c; font-size: 11px; }
.rp-file__del { border: 0; background: transparent; cursor: pointer; color: #8c8c8c; font-size: 14px; line-height: 1; }
.rp-file__del:hover { color: #ff4d4f; }
.rp-autosave { display: flex; align-items: center; gap: 6px; margin-top: 10px; font-size: 12px; color: var(--palette-success-6); }
.rp-autosave.is-saving { color: #d46b08; }
.rp-autosave__dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.rp-autosave__sub { color: #8c8c8c; margin-left: 4px; }
.rp-rules { margin-top: 14px; padding: 10px 12px; background: #fafafa; border: 1px solid #f0f0f0; border-radius: 6px; }
.rp-rules h4 { margin: 0 0 6px; font-size: 12px; font-weight: 600; color: #595959; }
.rp-rules ul { margin: 0; padding-left: 16px; font-size: 12px; color: #8c8c8c; line-height: 1.9; }
.rp-rules strong { color: #595959; font-weight: 500; }
.rp-span-2 { grid-column: span 2; }
@media (max-width: 720px) {
  .rp-type-grid { grid-template-columns: 1fr; }
  .rp-span-2 { grid-column: span 1; }
  .rp-upload__hint { width: 100%; margin-left: 0; }
}
</style>
