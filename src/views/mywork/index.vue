<template>
  <div>
    <PageHead title="工作台">
      <button type="button" class="ui-btn ui-btn--default" @click="manageOpen = true">管理分组</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openAdd">＋ 添加工作</button>
    </PageHead>

    <div class="wb-stats">
      <div class="ui-card wb-stat">
        <span class="wb-stat__icon wb-stat__icon--info">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/></svg>
        </span>
        <div>
          <div class="wb-stat__label">总工作项</div>
          <div class="wb-stat__value">{{ stats.total }}</div>
        </div>
      </div>
      <div class="ui-card wb-stat">
        <span class="wb-stat__icon wb-stat__icon--error">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>
        </span>
        <div>
          <div class="wb-stat__label">已延期</div>
          <div class="wb-stat__value">{{ stats.overdue }}</div>
        </div>
      </div>
      <div class="ui-card wb-stat">
        <span class="wb-stat__icon wb-stat__icon--warning">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4.5 13h6L11 22l8.5-11h-6L13 2Z"/></svg>
        </span>
        <div>
          <div class="wb-stat__label">重要紧急</div>
          <div class="wb-stat__value">{{ stats.urgent }}</div>
        </div>
      </div>
    </div>

    <div class="ui-card wb-filter">
      <div class="wb-filter__item">
        <span class="wb-filter__label">开始日期</span>
        <input v-model="filters.from" type="date" class="ui-input" />
      </div>
      <div class="wb-filter__item">
        <span class="wb-filter__label">结束日期</span>
        <input v-model="filters.to" type="date" class="ui-input" />
      </div>
      <div class="wb-filter__item">
        <span class="wb-filter__label">类型</span>
        <select v-model="filters.type" class="ui-select">
          <option value="">全部</option>
          <option value="todo">待办</option>
          <option value="plan">计划</option>
          <option value="project">项目</option>
        </select>
      </div>
      <div class="wb-filter__item">
        <span class="wb-filter__label">是否重要</span>
        <select v-model="filters.important" class="ui-select">
          <option value="">全部</option>
          <option value="true">是</option>
          <option value="false">否</option>
        </select>
      </div>
      <div class="wb-filter__item">
        <span class="wb-filter__label">是否紧急</span>
        <select v-model="filters.urgent" class="ui-select">
          <option value="">全部</option>
          <option value="true">是</option>
          <option value="false">否</option>
        </select>
      </div>
      <button type="button" class="ui-btn ui-btn--default wb-filter__btn" @click="applyFilters">筛选</button>
    </div>

    <div class="wb-tabsbar">
      <div class="ui-tabs wb-tabs">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          class="ui-tabs__tab"
          :aria-selected="tab === t.key"
          @click="tab = t.key"
        >{{ t.label }}</button>
      </div>
      <div class="ui-segmented">
        <button type="button" :aria-selected="view === 'list'" @click="view = 'list'">列表</button>
        <button type="button" :aria-selected="view === 'calendar'" @click="view = 'calendar'">日历</button>
      </div>
    </div>

    <template v-if="view === 'list'">
      <section v-for="b in buckets" :key="b.group.id" class="ui-card wb-group">
        <div class="wb-group__head">
          <span class="wb-group__name">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/></svg>
            {{ b.group.name }}
          </span>
          <span class="wb-group__count">{{ b.items.length }}</span>
        </div>
        <div v-for="item in b.items" :key="item.id" class="wb-row" :class="{ 'wb-row--done': item.completed }">
          <label class="wb-check" title="标记完成">
            <input type="checkbox" :checked="item.completed" @change="toggle(item)" />
          </label>
          <div class="wb-row__main">
            <div class="wb-row__title">{{ item.content }}</div>
            <div class="wb-row__meta">
              <span class="ui-tag" :class="typeTag(item.type)">{{ typeLabel(item.type) }}</span>
              <span class="wb-prio" :class="`wb-prio--${priorityOf(item)}`"><i></i>{{ priorityLabel(item) }}</span>
              <span class="wb-row__date">{{ dateText(item) }}</span>
            </div>
          </div>
          <div class="wb-row__ops">
            <button v-if="item.completed" type="button" class="ui-btn ui-btn--link" @click="openView(item)">查看</button>
            <button v-else type="button" class="ui-btn ui-btn--link" @click="openEdit(item)">编辑</button>
            <button type="button" class="ui-btn ui-btn--link wb-danger" @click="removeItem(item)">删除</button>
          </div>
        </div>
      </section>
      <div v-if="!buckets.length" class="ui-card"><div class="pv-empty-cell">暂无工作项</div></div>
    </template>

    <div v-else class="ui-card wb-cal">
      <div class="wb-cal__head">
        <button type="button" class="wb-cal__nav" @click="shiftMonth(-1)">‹</button>
        <span class="wb-cal__title">{{ cal.year }}年 {{ monthName(cal.month) }}</span>
        <button type="button" class="wb-cal__nav" @click="shiftMonth(1)">›</button>
      </div>
      <div class="wb-cal__grid">
        <div v-for="d in weekNames" :key="d" class="wb-cal__dow">{{ d }}</div>
        <div v-for="(cell, idx) in calCells" :key="idx" class="wb-cal__day" :class="{ 'wb-cal__day--other': cell.other, 'wb-cal__day--today': cell.today }">
          <div class="wb-cal__num">{{ cell.day }}</div>
          <button
            v-for="item in cell.items || []"
            :key="item.id"
            type="button"
            class="wb-cal__item"
            :class="[`wb-cal__item--${item.type}`, { 'wb-cal__item--done': item.completed }]"
            :title="item.content"
            @click="item.completed ? openView(item) : openEdit(item)"
          >{{ item.content }}</button>
        </div>
      </div>
    </div>

    <UiModal v-model="workOpen" :title="form.id ? '编辑工作' : '添加工作'" size="lg">
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">工作内容</label>
        <textarea v-model="form.content" class="ui-textarea" rows="3" placeholder="请输入工作内容"></textarea>
      </div>
      <div class="ui-field wb-mt">
        <label class="ui-field__label ui-field__label--required">类型</label>
        <select v-model="form.type" class="ui-select">
          <option value="todo">待办</option>
          <option value="plan">计划</option>
          <option value="project">项目</option>
        </select>
      </div>
      <div class="wb-pri-row">
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">是否重要</span>
          <div class="ui-segmented">
            <button type="button" :aria-selected="form.important === true" @click="form.important = true">是</button>
            <button type="button" :aria-selected="form.important === false" @click="form.important = false">否</button>
          </div>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">是否紧急</span>
          <div class="ui-segmented">
            <button type="button" :aria-selected="form.urgent === true" @click="form.urgent = true">是</button>
            <button type="button" :aria-selected="form.urgent === false" @click="form.urgent = false">否</button>
          </div>
        </div>
      </div>
      <div class="wb-form-grid wb-mt">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">开始时间</label>
          <input v-model="form.startDate" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">结束时间</label>
          <input v-model="form.endDate" type="date" class="ui-input" />
        </div>
      </div>
      <div class="ui-field wb-mt">
        <label class="ui-field__label ui-field__label--required">分组</label>
        <select v-model="form.groupId" class="ui-select">
          <option v-for="g in store.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
        <button type="button" class="ui-btn ui-btn--link wb-link" @click="openGroupCreate">＋ 创建分组</button>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="workOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveWork">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="viewOpen" title="工作详情">
      <div class="ui-desc pv-kv--2">
        <div class="ui-desc__item wb-span-2">
          <div class="ui-desc__label">工作内容</div>
          <div class="ui-desc__value">{{ current.content }}</div>
        </div>
        <div class="ui-desc__item">
          <div class="ui-desc__label">类型</div>
          <div class="ui-desc__value">{{ typeLabel(current.type) }}</div>
        </div>
        <div class="ui-desc__item">
          <div class="ui-desc__label">优先级</div>
          <div class="ui-desc__value">{{ priorityLabel(current) }}</div>
        </div>
        <div class="ui-desc__item">
          <div class="ui-desc__label">开始时间</div>
          <div class="ui-desc__value">{{ current.startDate }}</div>
        </div>
        <div class="ui-desc__item">
          <div class="ui-desc__label">结束时间</div>
          <div class="ui-desc__value">{{ current.endDate }}</div>
        </div>
        <div class="ui-desc__item wb-span-2">
          <div class="ui-desc__label">分组</div>
          <div class="ui-desc__value">{{ store.groupName(current.groupId) }}</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="manageOpen" title="管理分组">
      <div class="wb-gmgmt">
        <div v-for="g in store.groups" :key="g.id" class="wb-gmgmt__row">
          <span class="wb-gmgmt__name">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/></svg>
            {{ g.name }}
            <span class="wb-gmgmt__count">{{ store.groupCount(g.id) }} 项工作</span>
          </span>
          <span class="wb-gmgmt__ops">
            <button type="button" class="ui-btn ui-btn--link" @click="openGroupEdit(g)">编辑</button>
            <button type="button" class="ui-btn ui-btn--link wb-danger" @click="removeGroup(g)">删除</button>
          </span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="manageOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="groupOpen" :title="groupEditId ? '编辑分组' : '创建分组'">
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">组名称</label>
        <input v-model="groupName" class="ui-input" maxlength="20" placeholder="请输入分组名称" />
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="groupOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveGroup">保存</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useWorkbenchStore } from '@/stores/workbench'
import { toastOk, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const store = useWorkbenchStore()

const tabs = [
  { key: 'my-work', label: '全部' },
  { key: 'todo', label: '待办' },
  { key: 'plan', label: '计划' },
  { key: 'project', label: '项目' },
  { key: 'completed', label: '已完成' }
]
const tab = ref('my-work')
const view = ref('list')

const filters = reactive({ from: '', to: '', type: '', important: '', urgent: '' })
const applied = reactive({ from: '', to: '', type: '', important: '', urgent: '' })

function applyFilters() {
  Object.assign(applied, filters)
  toastOk('筛选已应用')
}

function pad(n) {
  return String(n).padStart(2, '0')
}
function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const scoped = computed(() => {
  let list = store.items.slice()
  if (tab.value === 'my-work') list = list.filter((i) => !i.completed)
  else if (tab.value === 'completed') list = list.filter((i) => i.completed)
  else list = list.filter((i) => i.type === tab.value && !i.completed)

  if (applied.from) list = list.filter((i) => i.endDate >= applied.from)
  if (applied.to) list = list.filter((i) => i.startDate <= applied.to)
  if (applied.type) list = list.filter((i) => i.type === applied.type)
  if (applied.important !== '') list = list.filter((i) => String(i.important) === applied.important)
  if (applied.urgent !== '') list = list.filter((i) => String(i.urgent) === applied.urgent)
  return list
})

const buckets = computed(() =>
  store.groups
    .map((group) => ({ group, items: scoped.value.filter((i) => i.groupId === group.id) }))
    .filter((b) => b.items.length)
)

const stats = computed(() => {
  const today = todayStr()
  const unfinished = store.items.filter((i) => !i.completed)
  return {
    total: unfinished.length,
    overdue: unfinished.filter((i) => i.endDate < today).length,
    urgent: unfinished.filter((i) => i.important && i.urgent).length
  }
})

const typeLabels = { todo: '待办', plan: '计划', project: '项目' }
function typeLabel(t) {
  return typeLabels[t] || t
}
function typeTag(t) {
  return { todo: 'ui-tag--warning', plan: 'ui-tag--primary', project: 'ui-tag--success' }[t] || ''
}
function priorityOf(item) {
  if (item.important && item.urgent) return 'q1'
  if (item.important && !item.urgent) return 'q2'
  if (!item.important && item.urgent) return 'q3'
  return 'q4'
}
const priorityLabels = { q1: '重要紧急', q2: '重要不紧急', q3: '紧急不重要', q4: '不重要不紧急' }
function priorityLabel(item) {
  return priorityLabels[priorityOf(item)]
}
function dateText(item) {
  return item.startDate === item.endDate ? item.startDate : `${item.startDate} ~ ${item.endDate}`
}

function toggle(item) {
  const done = store.toggleItem(item.id)
  toastOk(done ? '已标记完成' : '已恢复为未完成')
}

async function removeItem(item) {
  const brief = item.content.length > 20 ? `${item.content.slice(0, 20)}…` : item.content
  try {
    await ElMessageBox.confirm(`确认删除工作项「${brief}」？删除后不可恢复。`, '确认操作', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning'
    })
    store.removeItem(item.id)
    toastOk('工作项已删除')
  } catch {}
}

// 添加 / 编辑工作
const workOpen = ref(false)
const form = reactive({ id: '', content: '', type: 'todo', important: null, urgent: null, startDate: '', endDate: '', groupId: 'g1' })

function openAdd() {
  Object.assign(form, {
    id: '',
    content: '',
    type: 'todo',
    important: null,
    urgent: null,
    startDate: todayStr(),
    endDate: todayStr(),
    groupId: store.groups[0]?.id || ''
  })
  workOpen.value = true
}
function openEdit(item) {
  Object.assign(form, {
    id: item.id,
    content: item.content,
    type: item.type,
    important: item.important,
    urgent: item.urgent,
    startDate: item.startDate,
    endDate: item.endDate,
    groupId: item.groupId
  })
  workOpen.value = true
}
function saveWork() {
  if (!form.content.trim()) return toastWarn('请填写工作内容')
  if (form.important === null) return toastWarn('请选择是否重要')
  if (form.urgent === null) return toastWarn('请选择是否紧急')
  if (!form.startDate || !form.endDate) return toastWarn('请选择开始时间和结束时间')
  if (form.endDate < form.startDate) return toastWarn('结束时间不能早于开始时间')
  const payload = {
    content: form.content.trim(),
    type: form.type,
    important: form.important,
    urgent: form.urgent,
    startDate: form.startDate,
    endDate: form.endDate,
    groupId: form.groupId
  }
  if (form.id) {
    store.updateItem(form.id, payload)
    toastOk('工作已更新')
  } else {
    store.addItem(payload)
    toastOk('工作已添加')
  }
  workOpen.value = false
}

// 查看
const viewOpen = ref(false)
const current = ref({})
function openView(item) {
  current.value = item
  viewOpen.value = true
}

// 分组
const manageOpen = ref(false)
const groupOpen = ref(false)
const groupEditId = ref(null)
const groupName = ref('')

function openGroupCreate() {
  groupEditId.value = null
  groupName.value = ''
  groupOpen.value = true
}
function openGroupEdit(g) {
  groupEditId.value = g.id
  groupName.value = g.name
  groupOpen.value = true
}
function saveGroup() {
  const name = groupName.value.trim()
  if (!name) return toastWarn('请输入分组名称')
  if (store.groups.some((g) => g.name === name && g.id !== groupEditId.value)) return toastWarn('分组名称已存在')
  if (groupEditId.value) {
    store.renameGroup(groupEditId.value, name)
    toastOk('分组名称已更新')
  } else {
    const id = store.addGroup(name)
    if (workOpen.value) form.groupId = id
    toastOk(`分组「${name}」已创建`)
  }
  groupOpen.value = false
}
async function removeGroup(g) {
  if (store.groupCount(g.id) > 0) return toastWarn('该分组下有工作项，不可删除')
  try {
    await ElMessageBox.confirm(`确认删除分组「${g.name}」？`, '确认操作', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning'
    })
    store.removeGroup(g.id)
    toastOk(`分组「${g.name}」已删除`)
  } catch {}
}

// 日历
const cal = reactive({ year: 2026, month: 12 })
const weekNames = ['日', '一', '二', '三', '四', '五', '六']
const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
function monthName(m) {
  return monthNames[m - 1]
}
function shiftMonth(delta) {
  let m = cal.month + delta
  let y = cal.year
  if (m > 12) {
    m = 1
    y += 1
  }
  if (m < 1) {
    m = 12
    y -= 1
  }
  cal.month = m
  cal.year = y
}
const calCells = computed(() => {
  const { year, month } = cal
  const first = new Date(year, month - 1, 1)
  const startWeekday = first.getDay()
  const days = new Date(year, month, 0).getDate()
  const prevDays = new Date(year, month - 1, 0).getDate()
  const today = todayStr()
  const cells = []
  for (let i = startWeekday - 1; i >= 0; i--) cells.push({ day: prevDays - i, other: true })
  for (let d = 1; d <= days; d++) {
    const ds = `${year}-${pad(month)}-${pad(d)}`
    cells.push({
      day: d,
      date: ds,
      today: ds === today,
      items: scoped.value.filter((i) => i.startDate <= ds && i.endDate >= ds)
    })
  }
  const remaining = (7 - (cells.length % 7)) % 7
  for (let i = 1; i <= remaining; i++) cells.push({ day: i, other: true })
  return cells
})
</script>

<style scoped>
.wb-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 12px; }
.wb-stat { display: flex; align-items: center; gap: 14px; padding: 16px 18px; }
.wb-stat__icon { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 10px; flex: none; }
.wb-stat__icon--info { color: var(--palette-primary-6); background: var(--palette-primary-1); }
.wb-stat__icon--error { color: var(--palette-error-6); background: var(--palette-error-1); }
.wb-stat__icon--warning { color: var(--palette-warning-7); background: var(--palette-warning-1); }
.wb-stat__label { font-size: 12px; color: var(--muted-foreground); }
.wb-stat__value { margin-top: 4px; font-size: 24px; font-weight: 600; line-height: 1.1; }

.wb-filter { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 12px; padding: 12px 16px; margin-bottom: 12px; }
.wb-filter__item { display: flex; flex-direction: column; gap: 6px; }
.wb-filter__item .ui-input,
.wb-filter__item .ui-select { width: 148px; height: 32px; }
.wb-filter__label { font-size: 12px; color: var(--muted-foreground); }
.wb-filter__btn { height: 32px; }

.wb-tabsbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.wb-tabs { flex: 1; min-width: 0; }
.wb-tabs .ui-tabs__tab { white-space: nowrap; }

.wb-group { margin-bottom: 12px; overflow: hidden; }
.wb-group__head { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--divider-color); }
.wb-group__name { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; }
.wb-group__count { min-width: 18px; height: 18px; padding: 0 5px; display: inline-grid; place-items: center; font-size: 11px; color: var(--muted-foreground); background: var(--palette-neutral-3); border-radius: 9px; }
.wb-row { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--divider-color); }
.wb-row:last-child { border-bottom: 0; }
.wb-row:hover { background: var(--palette-neutral-1); }
.wb-check { padding-top: 1px; flex: none; display: inline-flex; }
.wb-check input { width: 15px; height: 15px; accent-color: var(--primary); cursor: pointer; }
.wb-row__main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.wb-row__title { font-size: 13px; }
.wb-row--done .wb-row__title { color: var(--muted-foreground); text-decoration: line-through; }
.wb-row--done .ui-tag { opacity: .6; }
.wb-row__meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.wb-row__date { font-size: 12px; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
.wb-row__ops { flex: none; display: flex; align-items: center; gap: 6px; }
.wb-danger { color: var(--palette-error-6); }
.wb-prio { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--muted-foreground); }
.wb-prio i { width: 7px; height: 7px; border-radius: 50%; }
.wb-prio--q1 i { background: var(--palette-error-6); }
.wb-prio--q2 i { background: var(--palette-warning-6); }
.wb-prio--q3 i { background: var(--palette-primary-6); }
.wb-prio--q4 i { background: var(--palette-neutral-5); }

.wb-cal { padding: 14px 16px 16px; }
.wb-cal__head { display: flex; align-items: center; justify-content: center; gap: 16px; margin-bottom: 12px; }
.wb-cal__nav { width: 28px; height: 28px; display: grid; place-items: center; border: 1px solid var(--border); border-radius: 6px; background: var(--background); cursor: pointer; }
.wb-cal__nav:hover { color: var(--primary); border-color: var(--primary); }
.wb-cal__title { font-size: 14px; font-weight: 600; }
.wb-cal__grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-top: 1px solid var(--divider-color); border-left: 1px solid var(--divider-color); }
.wb-cal__dow { padding: 8px 0; text-align: center; font-size: 12px; color: var(--muted-foreground); background: var(--palette-neutral-1); border-right: 1px solid var(--divider-color); border-bottom: 1px solid var(--divider-color); }
.wb-cal__day { min-height: 96px; padding: 6px; border-right: 1px solid var(--divider-color); border-bottom: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 3px; overflow: hidden; }
.wb-cal__day--other { background: var(--palette-neutral-1); }
.wb-cal__day--other .wb-cal__num { color: var(--muted-foreground); opacity: .6; }
.wb-cal__day--today .wb-cal__num { width: 20px; height: 20px; display: inline-grid; place-items: center; color: #fff; background: var(--primary); border-radius: 50%; }
.wb-cal__num { font-size: 12px; color: var(--foreground); font-variant-numeric: tabular-nums; }
.wb-cal__item {
  width: 100%; padding: 2px 5px; border: 0; border-radius: 3px; cursor: pointer;
  font-size: 11px; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.wb-cal__item--todo { color: var(--palette-warning-7); background: var(--palette-warning-1); }
.wb-cal__item--plan { color: var(--palette-primary-7); background: var(--palette-primary-1); }
.wb-cal__item--project { color: var(--palette-success-7); background: var(--palette-success-1); }
.wb-cal__item--done { text-decoration: line-through; opacity: .65; }

.wb-mt { margin-top: 14px; }
.wb-pri-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 14px; }
.wb-pri-row .ui-segmented { width: fit-content; }
.wb-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.wb-link { padding: 0; height: auto; margin-top: 6px; }
.wb-gmgmt__row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 2px; border-bottom: 1px solid var(--divider-color); }
.wb-gmgmt__row:last-child { border-bottom: 0; }
.wb-gmgmt__name { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.wb-gmgmt__count { margin-left: 4px; font-size: 12px; color: var(--muted-foreground); }
.wb-gmgmt__ops { display: flex; align-items: center; gap: 8px; }
.wb-span-2 { grid-column: span 2; }
@media (max-width: 960px) {
  .wb-stats { grid-template-columns: 1fr; }
}
</style>
