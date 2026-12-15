<template>
  <div>
    <PageHead :title="mode === 'created' ? '我创建的' : '我执行的'">
      <button v-if="mode === 'created'" type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 创建任务</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body td-panel">
        <div class="ui-tabs td-tabs" role="tablist">
          <button
            v-for="t in tabs"
            :key="t.key"
            type="button"
            class="ui-tabs__tab"
            role="tab"
            :aria-selected="tab === t.key"
            @click="switchTab(t.key)"
          >{{ t.label }}<span v-if="tabCount(t.key)" class="td-tab-count">{{ tabCount(t.key) }}</span></button>
        </div>

        <div class="pv-toolbar td-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">是否重要</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filterImp" class="ui-select">
                  <option value="">全部</option>
                  <option value="1">重要</option>
                  <option value="0">不重要</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">是否紧急</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filterUrg" class="ui-select">
                  <option value="">全部</option>
                  <option value="1">紧急</option>
                  <option value="0">不紧急</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <div class="pv-filter__ctrl">
                <input
                  v-model="kw"
                  class="ui-input"
                  :placeholder="mode === 'created' ? '搜索编号 / 标题 / 执行人' : '搜索编号 / 标题 / 创建人'"
                />
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="page = 1">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>任务编号</th>
                <th>任务标题</th>
                <th>{{ mode === 'created' ? '执行人' : '创建人' }}</th>
                <th>是否重要</th>
                <th>是否紧急</th>
                <th>截止时间</th>
                <th>当前状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in pageRows" :key="t.id">
                <td class="pv-num td-nowrap">{{ t.id }}</td>
                <td>
                  <button type="button" class="td-title-link" @click="openDetail(t)">{{ t.title }}</button>
                  <div class="pv-cell__sub">{{ mode === 'created' ? '创建于' : '派发于' }} {{ t.created }}</div>
                </td>
                <td class="td-nowrap">{{ mode === 'created' ? t.assignee : t.creator }}</td>
                <td><span class="td-dim" :class="t.imp ? 'td-dim--imp' : 'td-dim--off'">{{ t.imp ? '重要' : '不重要' }}</span></td>
                <td><span class="td-dim" :class="t.urg ? 'td-dim--urg' : 'td-dim--off'">{{ t.urg ? '紧急' : '不紧急' }}</span></td>
                <td>
                  <div class="td-nowrap" :class="{ 'td-overdue': isOverdue(t) }">{{ fmtDeadline(t.deadline) }}</div>
                  <div v-if="isOverdue(t)" class="td-sub-danger">已逾期</div>
                </td>
                <td><UiTag :text="statusLabel(t.status)" :type="statusType(t.status)" /></td>
                <td>
                  <div class="pv-ops td-ops">
                    <template v-if="mode === 'created'">
                      <template v-if="t.status === 'patched'">
                        <button type="button" class="ui-btn ui-btn--link td-muted" @click="urge(t)">催办</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="openEdit(t)">改期/补描述</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="openReassign(t)">改派</button>
                        <button type="button" class="ui-btn ui-btn--link td-muted" @click="cancelTask(t)">撤销</button>
                      </template>
                      <template v-else-if="t.status === 'doing'">
                        <button type="button" class="ui-btn ui-btn--link" @click="openEdit(t)">改期/补描述</button>
                        <button type="button" class="ui-btn ui-btn--link td-muted" @click="urge(t)">催办</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="openReassign(t)">改派</button>
                      </template>
                      <template v-else-if="t.status === 'returned'">
                        <button type="button" class="ui-btn ui-btn--link" @click="openReassign(t)">改派</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="openEdit(t, true)">编辑后重新派发</button>
                        <button type="button" class="ui-btn ui-btn--link td-muted" @click="cancelTask(t)">撤销</button>
                      </template>
                      <template v-else-if="t.status === 'done'">
                        <button type="button" class="ui-btn ui-btn--link td-muted" @click="openDetail(t)">查看说明</button>
                      </template>
                      <span v-else class="td-cell-muted">—</span>
                    </template>
                    <template v-else>
                      <template v-if="t.status === 'patched'">
                        <button type="button" class="ui-btn ui-btn--link" @click="startTask(t)">执行</button>
                        <button type="button" class="ui-btn ui-btn--link td-danger" @click="openReturn(t)">退回</button>
                      </template>
                      <template v-else-if="t.status === 'doing'">
                        <button type="button" class="ui-btn ui-btn--link" @click="openComplete(t)">已完成</button>
                        <button type="button" class="ui-btn ui-btn--link td-danger" @click="openReturn(t)">退回</button>
                      </template>
                      <template v-else-if="t.status === 'returned'">
                        <span class="td-cell-muted">已退回创建人处理</span>
                      </template>
                      <template v-else>
                        <span class="td-cell-muted">已归档</span>
                      </template>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="8"><div class="pv-empty-cell">{{ emptyTip }}</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </div>

    <!-- 创建任务 -->
    <UiModal v-model="createOpen" title="创建任务">
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">任务标题</label>
        <input v-model="createForm.title" class="ui-input" placeholder="请输入任务标题" />
      </div>
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">任务描述</label>
        <textarea v-model="createForm.desc" class="ui-textarea" rows="3" placeholder="描述任务内容、要求、交付标准等"></textarea>
      </div>
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">执行人</label>
        <select v-model="createForm.assignee" class="ui-select">
          <option value="">请选择执行人</option>
          <option v-for="u in people" :key="u" :value="u">{{ u }}</option>
        </select>
      </div>
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">截止时间</label>
        <input v-model="createForm.deadline" type="datetime-local" class="ui-input" />
      </div>
      <div class="td-dim-grid">
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">是否重要</span>
          <div class="ui-segmented">
            <button type="button" :aria-selected="createForm.imp === true" @click="createForm.imp = true">重要</button>
            <button type="button" :aria-selected="createForm.imp === false" @click="createForm.imp = false">不重要</button>
          </div>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">是否紧急</span>
          <div class="ui-segmented">
            <button type="button" :aria-selected="createForm.urg === true" @click="createForm.urg = true">紧急</button>
            <button type="button" :aria-selected="createForm.urg === false" @click="createForm.urg = false">不紧急</button>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveCreate">确定创建</button>
      </template>
    </UiModal>

    <!-- 编辑任务 -->
    <UiModal v-model="editOpen" :title="editReissue ? '编辑后重新派发' : '编辑任务'">
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">调整截止时间</label>
        <input v-model="editForm.deadline" type="datetime-local" class="ui-input" />
      </div>
      <div class="ui-field td-field">
        <label class="ui-field__label">追加备注</label>
        <textarea v-model="editForm.note" class="ui-textarea" rows="3" placeholder="补充说明、变更原因等（以备注形式追加，不覆盖原描述）"></textarea>
        <div class="ui-field__help" :class="{ 'td-hint--danger': editReissue && isOverdue(activeTask) }">{{ editHint }}</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="editOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveEdit">{{ editReissue ? '确认并重新派发' : '保存修改' }}</button>
      </template>
    </UiModal>

    <!-- 改派 -->
    <UiModal v-model="reassignOpen" title="改派任务">
      <div class="td-info-box">{{ activeTask.id }} · {{ activeTask.title }}（原执行人：{{ activeTask.assignee }}）</div>
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">选择新的执行人</label>
        <select v-model="reassignTo" class="ui-select">
          <option value="">请选择新的执行人</option>
          <option v-for="u in people" :key="u" :value="u">{{ u }}</option>
        </select>
      </div>
      <div class="ui-field td-field">
        <label class="ui-field__label" :class="{ 'ui-field__label--required': isOverdue(activeTask) }">调整截止时间</label>
        <input v-model="reassignDeadline" type="datetime-local" class="ui-input" />
        <div class="ui-field__help" :class="{ 'td-hint--danger': isOverdue(activeTask) }">{{ reassignHint }}</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="reassignOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveReassign">确定改派</button>
      </template>
    </UiModal>

    <!-- 退回 -->
    <UiModal v-model="returnOpen" title="退回任务">
      <div class="td-info-box">{{ activeTask.title }}</div>
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">退回理由</label>
        <textarea v-model="returnReason" class="ui-textarea" rows="3" placeholder="请输入退回理由（必填，不少于 5 个字）"></textarea>
        <div class="ui-field__help">退回后任务将进入创建人的「已退回的」列表，创建人可改派或重新派发。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="returnOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="saveReturn">确认退回</button>
      </template>
    </UiModal>

    <!-- 反馈完成 -->
    <UiModal v-model="completeOpen" title="反馈完成">
      <div class="td-info-box">{{ activeTask.title }}</div>
      <div class="ui-field td-field">
        <label class="ui-field__label ui-field__label--required">完成说明</label>
        <textarea v-model="completeNote" class="ui-textarea" rows="3" placeholder="请描述完成情况、产出物、数据等"></textarea>
        <div class="ui-field__help">完成说明或附件<strong>必填其一</strong>，便于创建人追溯。</div>
      </div>
      <div class="ui-field td-field">
        <span class="ui-field__label">上传附件（可选）</span>
        <div class="td-upload" style="cursor: pointer" @click="$refs.completeFile && $refs.completeFile.click()">
          <span>{{ completeFile ? completeFile : '点击上传附件或拖拽文件到此处' }}</span>
          <span class="td-upload__hint">支持 图片 / 文档 / 表格，单文件 ≤ 20MB</span>
        </div>
        <input ref="completeFile" type="file" style="display: none" @change="onCompleteFile" />
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="completeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveComplete">确认完成</button>
      </template>
    </UiModal>

    <!-- 任务详情 -->
    <UiModal v-model="detailOpen" title="任务详情" size="lg">
      <div class="td-detail-head">
        <span class="td-detail-id pv-num">{{ activeTask.id }}</span>
        <UiTag :text="statusLabel(activeTask.status)" :type="statusType(activeTask.status)" />
        <UiTag v-if="isOverdue(activeTask)" text="已逾期" type="error" />
        <span class="td-detail-dim">是否重要 <b :class="activeTask.imp ? 'td-imp' : ''">{{ activeTask.imp ? '重要' : '不重要' }}</b></span>
        <span class="td-detail-dim">是否紧急 <b :class="activeTask.urg ? 'td-urg' : ''">{{ activeTask.urg ? '紧急' : '不紧急' }}</b></span>
      </div>
      <div class="td-detail-title">{{ activeTask.title }}</div>
      <div class="td-detail-desc-text">{{ activeTask.desc || '（无任务描述）' }}</div>
      <div class="ui-desc pv-kv--2 td-detail-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">执行人</div><div class="ui-desc__value">{{ activeTask.assignee }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">创建人</div><div class="ui-desc__value">{{ activeTask.creator }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">创建时间</div><div class="ui-desc__value pv-num">{{ activeTask.created }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">截止时间</div><div class="ui-desc__value pv-num" :class="{ 'td-overdue': isOverdue(activeTask) }">{{ fmtDeadline(activeTask.deadline) }}<span v-if="isOverdue(activeTask)">（已逾期）</span></div></div>
      </div>
      <div v-if="activeTask.note" class="td-detail-block">
        <div class="td-detail-label">{{ activeTask.status === 'done' ? '完成说明' : activeTask.status === 'returned' ? '退回理由' : '最近备注' }}</div>
        <div class="td-note-box" :class="{ 'td-note-box--danger': activeTask.status === 'returned' }">{{ activeTask.note }}</div>
      </div>
      <div class="td-detail-block">
        <div class="td-detail-label">流转历史</div>
        <div class="ui-timeline td-timeline">
          <div v-for="(h, i) in detailHistory" :key="i" class="ui-timeline__item">{{ h }}</div>
        </div>
      </div>
      <template #footer>
        <div class="td-detail-foot">
          <span class="td-detail-view">{{ mode === 'created' ? `当前视角：创建人（${activeTask.creator}）` : `当前视角：执行人（${activeTask.assignee}）` }}</span>
          <div class="pv-ops td-detail-ops">
            <template v-if="mode === 'created'">
              <span v-if="activeTask.status === 'done' || activeTask.status === 'cancelled'" class="td-cell-muted">任务已归档，无可用操作</span>
              <template v-else-if="activeTask.status === 'patched'">
                <button type="button" class="ui-btn ui-btn--link td-muted" @click="urge(activeTask)">催办</button>
                <button type="button" class="ui-btn ui-btn--link" @click="detailThen(openEdit, activeTask)">改期/补描述</button>
                <button type="button" class="ui-btn ui-btn--link" @click="detailThen(openReassign, activeTask)">改派</button>
                <button type="button" class="ui-btn ui-btn--link td-muted" @click="detailThen(cancelTask, activeTask)">撤销</button>
              </template>
              <template v-else-if="activeTask.status === 'doing'">
                <button type="button" class="ui-btn ui-btn--link" @click="detailThen(openEdit, activeTask)">改期/补描述</button>
                <button type="button" class="ui-btn ui-btn--link td-muted" @click="urge(activeTask)">催办</button>
                <button type="button" class="ui-btn ui-btn--link" @click="detailThen(openReassign, activeTask)">改派</button>
              </template>
              <template v-else-if="activeTask.status === 'returned'">
                <button type="button" class="ui-btn ui-btn--link" @click="detailThen(openReassign, activeTask)">改派</button>
                <button type="button" class="ui-btn ui-btn--link" @click="detailThen((t) => openEdit(t, true), activeTask)">编辑后重新派发</button>
                <button type="button" class="ui-btn ui-btn--link td-muted" @click="detailThen(cancelTask, activeTask)">撤销</button>
              </template>
            </template>
            <template v-else>
              <template v-if="activeTask.status === 'patched'">
                <button type="button" class="ui-btn ui-btn--primary" @click="startTask(activeTask)">执行</button>
                <button type="button" class="ui-btn ui-btn--link td-danger" @click="detailThen(openReturn, activeTask)">退回</button>
              </template>
              <template v-else-if="activeTask.status === 'doing'">
                <button type="button" class="ui-btn ui-btn--primary" @click="detailThen(openComplete, activeTask)">已完成</button>
                <button type="button" class="ui-btn ui-btn--link td-danger" @click="detailThen(openReturn, activeTask)">退回</button>
              </template>
              <span v-else-if="activeTask.status === 'returned'" class="td-cell-muted">已退回创建人处理</span>
              <span v-else class="td-cell-muted">已归档</span>
            </template>
            <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
          </div>
        </div>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { useTaskStore } from '@/stores/tasks'
import { USERS } from '@/data/seed'
import { toastOk, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const route = useRoute()
const mode = computed(() => (String(route.params.page || '') === '我执行的' ? 'exec' : 'created'))

const store = useTaskStore()
const people = USERS

const CREATED_TABS = [
  { key: 'patched', label: '我派出的' },
  { key: 'pending', label: '待确认的' },
  { key: 'doing', label: '进行中的' },
  { key: 'returned', label: '已退回的' },
  { key: 'done', label: '已完成的' },
  { key: 'overdue', label: '逾期未处理' }
]
const EXEC_TABS = [
  { key: 'todo', label: '待执行' },
  { key: 'tocomplete', label: '待完成' },
  { key: 'history', label: '历史' }
]

const tabs = computed(() => (mode.value === 'created' ? CREATED_TABS : EXEC_TABS))
const tab = ref('patched')
const filterImp = ref('')
const filterUrg = ref('')
const kw = ref('')
const page = ref(1)
const size = ref(10)
const now = ref(Date.now())

watch(
  mode,
  (m) => {
    tab.value = m === 'created' ? 'patched' : 'todo'
    filterImp.value = ''
    filterUrg.value = ''
    kw.value = ''
    page.value = 1
  },
  { immediate: true }
)

function isOverdue(t) {
  return t.status === 'patched' && new Date(t.deadline).getTime() < now.value
}

function scopeRows(key) {
  if (mode.value === 'created') {
    if (key === 'patched') {
      const order = { patched: 0, doing: 1, returned: 2, done: 3, cancelled: 4 }
      return [...store.tasks].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9))
    }
    if (key === 'pending') return store.tasks.filter((t) => t.status === 'patched')
    if (key === 'doing') return store.tasks.filter((t) => t.status === 'doing')
    if (key === 'returned') return store.tasks.filter((t) => t.status === 'returned')
    if (key === 'done') return store.tasks.filter((t) => t.status === 'done')
    if (key === 'overdue') return store.tasks.filter(isOverdue)
    return []
  }
  if (key === 'todo') return store.tasks.filter((t) => t.status === 'patched')
  if (key === 'tocomplete') return store.tasks.filter((t) => t.status === 'doing')
  return store.tasks.filter((t) => ['done', 'cancelled', 'returned'].includes(t.status))
}

function tabCount(key) {
  return scopeRows(key).length
}

const filtered = computed(() => {
  let list = scopeRows(tab.value)
  if (filterImp.value !== '') list = list.filter((t) => String(t.imp ? 1 : 0) === filterImp.value)
  if (filterUrg.value !== '') list = list.filter((t) => String(t.urg ? 1 : 0) === filterUrg.value)
  if (kw.value) {
    const k = kw.value.toLowerCase()
    list = list.filter(
      (t) =>
        t.id.toLowerCase().includes(k) ||
        t.title.toLowerCase().includes(k) ||
        t.assignee.includes(kw.value) ||
        t.creator.includes(kw.value)
    )
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const emptyTip = computed(() => {
  if (mode.value === 'created') {
    return {
      patched: '你还没有发布过任务',
      pending: '暂无等待执行人响应的任务',
      doing: '暂无进行中的任务',
      returned: '暂无被退回的任务',
      done: '暂无已完成的任务',
      overdue: '没有逾期未处理的派单'
    }[tab.value]
  }
  return { todo: '暂无待执行的任务', tocomplete: '暂无待完成的任务', history: '暂无历史任务' }[tab.value]
})

watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})
watch(tab, () => { page.value = 1 })

function switchTab(key) {
  tab.value = key
}
function reset() {
  filterImp.value = ''
  filterUrg.value = ''
  kw.value = ''
  page.value = 1
}

const LABELS = { patched: '待执行', doing: '进行中', returned: '已退回', done: '已完成', cancelled: '已撤销' }
function statusLabel(s) {
  return LABELS[s] || s
}
const TYPE_MAP = { patched: 'primary', doing: 'primary', returned: 'error', done: 'success', cancelled: 'default' }
function statusType(s) {
  return TYPE_MAP[s] || ''
}
function fmtDeadline(dt) {
  return String(dt || '').replace('T', ' ')
}

// 创建
const createOpen = ref(false)
const createForm = reactive({ title: '', desc: '', assignee: '', deadline: '', imp: true, urg: true })
function openCreate() {
  Object.assign(createForm, { title: '', desc: '', assignee: '', deadline: '', imp: true, urg: true })
  createOpen.value = true
}
function saveCreate() {
  if (!createForm.title.trim() || !createForm.desc.trim() || !createForm.assignee || !createForm.deadline) {
    toastWarn('请完整填写任务标题、描述、执行人与截止时间')
    return
  }
  store.createTask({ ...createForm })
  createOpen.value = false
  tab.value = mode.value === 'created' ? 'patched' : 'todo'
  page.value = 1
  toastOk('任务已创建并派发')
}

// 编辑
const editOpen = ref(false)
const editForm = reactive({ deadline: '', note: '' })
const editReissue = ref(false)
const editHint = ref('')
function openEdit(t, reissue = false) {
  activeTask.value = t
  editReissue.value = reissue
  editHint.value = reissue
    ? `修改后将重新派发给原执行人「${t.assignee}」，任务回到待执行状态。${isOverdue(t) ? '（该任务已逾期，必须设置晚于当前时间的新截止时间）' : ''}`
    : '追加的备注会记录到任务变更历史，供执行人查看；截止时间须晚于当前时间。'
  Object.assign(editForm, { deadline: String(t.deadline || '').replace(' ', 'T').slice(0, 16), note: '' })
  editOpen.value = true
}
function saveEdit() {
  if (!editForm.deadline) {
    toastWarn('请选择截止时间')
    return
  }
  if (new Date(editForm.deadline).getTime() <= Date.now()) {
    toastWarn('截止时间必须晚于当前时间')
    return
  }
  const old = activeTask.value
  const note = editForm.note.trim()
  store.updateTask(old.id, { deadline: editForm.deadline, ...(note ? { note } : {}) })
  if (note) store.addHistory(old.id, `创建人追加备注：${note}`)
  if (editReissue.value) {
    store.reissue(old.id)
    toastOk(`任务已重新派发给「${old.assignee}」，回到待执行状态`)
  } else {
    toastOk('任务已更新，执行人已收到变更通知')
  }
  editOpen.value = false
}

// 改派
const reassignOpen = ref(false)
const reassignTo = ref('')
const reassignDeadline = ref('')
const reassignHint = ref('')
function openReassign(t) {
  activeTask.value = t
  reassignTo.value = ''
  reassignDeadline.value = ''
  reassignHint.value = isOverdue(t)
    ? '该任务已逾期，改派时必须设置新的截止时间（须晚于当前时间）。'
    : '可选；填写后将同步更新截止时间。'
  reassignOpen.value = true
}
function saveReassign() {
  if (!reassignTo.value) {
    toastWarn('请选择执行人')
    return
  }
  const old = activeTask.value
  const overdue = isOverdue(old)
  if (overdue && !reassignDeadline.value) {
    toastWarn('该任务已逾期，改派时必须设置新的截止时间')
    return
  }
  if (reassignDeadline.value && new Date(reassignDeadline.value).getTime() <= Date.now()) {
    toastWarn('新截止时间必须晚于当前时间')
    return
  }
  const oldAssignee = old.assignee
  const patch = { assignee: reassignTo.value, status: 'patched', note: '' }
  if (reassignDeadline.value) patch.deadline = reassignDeadline.value
  store.updateTask(old.id, patch)
  store.addHistory(old.id, `创建人改派：${oldAssignee} → ${reassignTo.value}`)
  reassignOpen.value = false
  toastOk(`任务已改派给「${reassignTo.value}」，回到待执行状态`)
}

// 退回
const returnOpen = ref(false)
const returnReason = ref('')
function openReturn(t) {
  activeTask.value = t
  returnReason.value = ''
  returnOpen.value = true
}
function saveReturn() {
  if (returnReason.value.trim().length < 5) {
    toastWarn('请填写不少于 5 个字的退回理由')
    return
  }
  store.returnTask(activeTask.value.id, returnReason.value.trim())
  returnOpen.value = false
  toastOk('任务已退回创建人')
}

// 完成
const completeOpen = ref(false)
const completeNote = ref('')
const completeFile = ref('')
function onCompleteFile(e) {
  completeFile.value = e.target.files?.[0]?.name || ''
}
function openComplete(t) {
  activeTask.value = t
  completeNote.value = ''
  completeFile.value = ''
  completeOpen.value = true
}
function saveComplete() {
  if (!completeNote.value.trim() && !completeFile.value) {
    toastWarn('请填写完成说明或上传附件')
    return
  }
  const note = completeNote.value.trim() || `已上传附件：${completeFile.value}`
  store.complete(activeTask.value.id, note)
  completeOpen.value = false
  toastOk('任务已完成')
}

// 执行 / 催办 / 撤销
function startTask(t) {
  store.start(t.id)
  toastOk('任务已开始执行')
}
function urge(t) {
  toastOk(`已向 ${t.assignee} 发送催办提醒`)
}
async function cancelTask(t) {
  const msg =
    t.status === 'returned'
      ? '该任务已被执行人退回，不在执行人待办中。撤销后将直接归档，不可恢复。'
      : '撤销后任务将从执行人的待办中移除，不可恢复。'
  try {
    await ElMessageBox.confirm(msg, '确认撤销该任务？', {
      confirmButtonText: '确认撤销', cancelButtonText: '取消', type: 'warning'
    })
    store.cancel(t.id)
    toastOk(`任务「${t.title}」已撤销`)
  } catch {}
}

// 详情
const detailOpen = ref(false)
const activeTask = ref({})
const detailHistory = computed(() => {
  const t = activeTask.value || {}
  if (!t.id) return []
  return [`创建人「${t.creator}」创建任务并派发给「${t.assignee}」`, ...(Array.isArray(t.history) ? t.history : [])]
})
function openDetail(t) {
  activeTask.value = t
  detailOpen.value = true
}
function detailThen(fn, t) {
  detailOpen.value = false
  fn(t)
}
</script>

<style scoped>
.td-panel { padding-bottom: 0; }
.td-tabs { margin-bottom: 12px; }
.td-tab-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 16px; height: 16px; margin-left: 5px; padding: 0 4px;
  font-size: 11px; color: #fff; background: var(--palette-neutral-5); border-radius: 8px;
}
.ui-tabs__tab[aria-selected="true"] .td-tab-count { background: var(--primary); }
.td-toolbar { margin-bottom: 12px; }
.td-nowrap { white-space: nowrap; }
.td-title-link {
  padding: 0; border: 0; background: none; cursor: pointer; text-align: left;
  font-size: 13px; color: var(--foreground); font-weight: 500;
}
.td-title-link:hover { color: var(--primary); }
.td-dim { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; white-space: nowrap; }
.td-dim::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--palette-neutral-4); }
.td-dim--imp { color: var(--palette-error-6); }
.td-dim--imp::before { background: var(--palette-error-6); }
.td-dim--urg { color: var(--palette-warning-7); }
.td-dim--urg::before { background: var(--palette-warning-6); }
.td-dim--off { color: var(--muted-foreground); }
.td-overdue { color: var(--palette-error-6); }
.td-sub-danger { margin-top: 2px; font-size: 11px; color: var(--palette-error-6); }
.td-ops { flex-wrap: nowrap; }
.td-muted { color: var(--muted-foreground); }
.td-danger { color: var(--palette-error-6); }
.td-cell-muted { color: var(--muted-foreground); font-size: 12px; }
.td-field { margin-bottom: 12px; }
.td-field:last-child { margin-bottom: 0; }
.td-dim-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 4px; }
.td-info-box {
  padding: 8px 10px; margin-bottom: 12px; font-size: 13px;
  background: var(--palette-neutral-2); border-radius: 6px;
}
.td-detail-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; margin-bottom: 14px; }
.td-detail-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.td-detail-id { font-size: 12px; color: var(--muted-foreground); }
.td-detail-dim { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--muted-foreground); }
.td-detail-dim b { font-weight: 500; color: inherit; }
.td-detail-dim .td-imp { color: var(--palette-error-6); }
.td-detail-dim .td-urg { color: var(--palette-warning-7); }
.td-detail-title { font-size: 16px; margin-bottom: 6px; }
.td-detail-desc-text { font-size: 13px; line-height: 1.7; color: rgba(0, 0, 0, 0.72); margin-bottom: 12px; }
.td-note-box {
  padding: 9px 11px; border-radius: 6px; background: var(--palette-neutral-1, #fafafa);
  font-size: 13px; line-height: 1.7; color: rgba(0, 0, 0, 0.75);
}
.td-note-box--danger { background: var(--palette-error-1, #fef0f0); color: var(--palette-error-7, #b42318); }
.td-timeline { margin-top: 6px; }
.td-detail-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; flex-wrap: wrap; }
.td-detail-view { font-size: 12px; color: var(--muted-foreground); }
.td-detail-ops { gap: 10px; flex-wrap: wrap; }
.td-hint--danger { color: var(--palette-error-6); }
.td-detail-desc { padding-bottom: 12px; border-bottom: 1px solid var(--divider-color); }
.td-detail-block { margin-top: 12px; font-size: 13px; line-height: 1.7; }
.td-detail-label { font-size: 12px; color: var(--muted-foreground); margin-bottom: 4px; }
@media (max-width: 720px) { .td-dim-grid { grid-template-columns: 1fr; } }
</style>
