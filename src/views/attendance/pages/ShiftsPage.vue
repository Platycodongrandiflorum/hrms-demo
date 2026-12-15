<template>
  <div>
    <PageHead title="班次管理">
      <button type="button" class="ui-btn ui-btn--default" @click="exportShifts">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>
        导出班次
      </button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openForm()">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        新建班次
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">班次名称 / 编码</span>
              <input v-model="draft.name" class="ui-input pv-filter__ctrl" placeholder="如 标准班 或 S01" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">班次类型</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.type" class="ui-select" @change="apply">
                  <option value="">全部类型</option>
                  <option v-for="t in SHIFT_TYPES" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option>
                  <option value="启用">启用</option>
                  <option value="停用">停用</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>班次名称</th>
              <th>班次时间</th>
              <th>班次类型</th>
              <th>工作时长</th>
              <th>弹性 / 跨天</th>
              <th>关联考勤组</th>
              <th>本期排班</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in pageRows" :key="s.code">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ s.name }} <span class="ui-tag ui-tag--outline pv-num">{{ s.code }}</span></div>
                  <div class="pv-cell__sub">{{ s.desc }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ s.start }} — {{ s.end }}</div>
                  <div class="pv-cell__sub">{{ s.segs > 1 ? `${s.segs} 段 · ${s.segTimes.map((x) => x.join('-')).join(' / ')}` : `休息 ${s.rest} 分钟` }}</div>
                </div>
              </td>
              <td><span class="ui-tag ui-tag--outline">{{ s.type }}</span></td>
              <td class="pv-num">
                {{ s.segs ? `${shiftHours(s)} 小时` : '—' }}
                <div v-if="s.segs > 1" class="pv-cell__sub">{{ s.segs }} 段</div>
              </td>
              <td>{{ s.flex ? `弹性 ${s.flex} 分钟` : s.cross ? '跨天班' : '—' }}</td>
              <td>{{ groupNames(s) || '未绑定' }}</td>
              <td class="pv-num">{{ refCount(s.code) }} 人次</td>
              <td><UiTag :text="s.status" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openForm(s)">编辑</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openUsage(s)">查看排班</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="toggle(s)">{{ s.status === '启用' ? '停用' : '启用' }}</button>
                  <button
                    type="button"
                    class="ui-btn ui-btn--link ui-btn--danger"
                    :title="refCount(s.code) ? '该班次已被排班引用，不能删除，可停用' : ''"
                    @click="askDelete(s)"
                  >删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="9"><div class="pv-empty-cell">没有符合条件的班次</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formOpen" :title="editing ? `编辑班次 · ${form.name}` : '新建班次'" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">班次名称</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="如 标准班" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">班次编码</label>
          <input v-model="form.code" class="ui-input" :disabled="editing && refCount(editing.code) > 0" />
          <div v-if="editing && refCount(editing.code) > 0" class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">该班次已被排班引用 {{ refCount(editing.code) }} 人次，编码不可修改</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">班次类型</label>
          <select v-model="form.type" class="ui-select">
            <option v-for="t in SHIFT_TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">工作时长（小时）</label>
          <input class="ui-input" :value="shiftHours(form)" disabled />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">上班时间</label>
          <input v-model="form.start" type="time" class="ui-input" :disabled="form.type === '自由班'" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">下班时间</label>
          <input v-model="form.end" type="time" class="ui-input" :disabled="form.type === '自由班'" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">休息时长（分钟）</label>
          <input v-model.number="form.rest" type="number" min="0" class="ui-input" :disabled="form.type === '自由班'" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">弹性时长（分钟）</label>
          <input v-model.number="form.flex" type="number" min="0" max="240" class="ui-input" :disabled="form.type === '自由班'" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">一天多段打卡</label>
          <select v-model.number="form.segs" class="ui-select" :disabled="form.type === '自由班'">
            <option :value="1">单段（一对上下班卡）</option>
            <option :value="2">两段（上午 + 下午各一对）</option>
            <option :value="3">三段（最多支持三段）</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">跨天归属</label>
          <select v-model="form.cross" class="ui-select" :disabled="form.type === '自由班' || form.segs > 1">
            <option :value="false">不跨天</option>
            <option :value="true">跨天，归属打卡开始日</option>
          </select>
        </div>
        <div v-if="form.type !== '自由班' && form.segs > 1" class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label">分段作息时间</label>
          <div style="display: flex; flex-direction: column; gap: 8px">
            <div v-for="i in form.segs" :key="i" style="display: flex; align-items: center; gap: 8px">
              <span style="width: 56px; font-size: 12px; color: var(--muted-foreground)">第 {{ i }} 段</span>
              <input v-model="form.segInputs[i - 1][0]" type="time" class="ui-input" style="width: 140px" />
              <span>—</span>
              <input v-model="form.segInputs[i - 1][1]" type="time" class="ui-input" style="width: 140px" />
            </div>
          </div>
        </div>
        <div v-if="editing && refCount(editing.code) > 0" class="ui-field" style="grid-column: span 2">
          <div class="ui-alert ui-alert--info">
            <span class="ui-alert__icon">i</span>
            <span>该班次已被本期排班引用 {{ refCount(editing.code) }} 人次，修改作息时间会同时影响已有排班的应出勤与迟到判定；保存后将按新作息重算。</span>
          </div>
        </div>
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label">班次说明</label>
          <input v-model="form.desc" class="ui-input" placeholder="选填，将展示在班次列表" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit">{{ editing ? '保存班次' : '创建班次' }}</button>
      </template>
    </UiModal>

    <UiModal v-model="usageOpen" :title="`班次排班引用 · ${usageShift && usageShift.name}`" size="lg">
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>姓名</th><th>部门</th><th>职位</th><th>考勤组</th><th>本期排班天数</th><th>首次排班日期</th></tr></thead>
          <tbody>
            <tr v-for="u in usageRows" :key="u.name">
              <td>{{ u.name }}</td><td>{{ u.dept }}</td><td>{{ u.position }}</td><td>{{ u.group }}</td>
              <td class="pv-num">{{ u.days }} 天</td><td class="pv-num">{{ u.first }}</td>
            </tr>
            <tr v-if="!usageRows.length"><td colspan="6"><div class="pv-empty-cell">本期没有员工被排到该班次</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="usageOpen = false">关闭</button></template>
    </UiModal>

    <UiConfirm v-model="deleteOpen" title="删除班次" danger ok-text="确认删除" :text="`确定删除班次「${deleting && deleting.name}」吗？删除后不可恢复。`" @confirm="doDelete" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { SHIFT_TYPES, shiftHours, periodDates, csvDownload, groupIdOf } from '../data'

const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const draft = reactive({ name: '', type: '', status: '' })
const filters = reactive({ name: '', type: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  att.shifts.filter((s) => {
    if (filters.name && !s.name.includes(filters.name) && !s.code.toLowerCase().includes(filters.name.toLowerCase())) return false
    if (filters.type && s.type !== filters.type) return false
    if (filters.status && s.status !== filters.status) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(filters, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { name: '', type: '', status: '' })
  apply()
}

const monthDates = periodDates('2026-12')

function refCount(code) {
  let n = 0
  for (const d of monthDates) {
    for (const emp of people.employees) {
      if (att.schedules[`${emp.no}|${d}`] === code) n++
    }
  }
  return n
}
function groupNames(s) {
  return att.groups
    .filter((g) => g.shift.includes(s.name) || (g.type === '排班制' && ['S01', 'S02', 'S03', 'S04'].includes(s.code)))
    .map((g) => g.name)
    .join('、')
}

const formOpen = ref(false)
const editing = ref(null)
const errors = reactive({ name: '' })
const form = reactive({ code: '', name: '', type: '固定班', start: '09:00', end: '18:00', rest: 60, flex: 0, cross: false, segs: 1, status: '启用', desc: '', segInputs: [['09:00', '18:00'], ['13:00', '18:00'], ['13:00', '18:00']] })

function openForm(s) {
  editing.value = s || null
  errors.name = ''
  if (s) {
    Object.assign(form, {
      code: s.code, name: s.name, type: s.type, start: s.start, end: s.end, rest: s.rest, flex: s.flex,
      cross: s.cross, segs: s.segs || 1, status: s.status, desc: s.desc,
      segInputs: [0, 1, 2].map((i) => (s.segTimes && s.segTimes[i] ? [...s.segTimes[i]] : ['09:00', '18:00']))
    })
  } else {
    const next = 'S' + String(att.shifts.length + 1).padStart(2, '0')
    Object.assign(form, {
      code: next, name: '', type: '固定班', start: '09:00', end: '18:00', rest: 60, flex: 0, cross: false,
      segs: 1, status: '启用', desc: '', segInputs: [['09:00', '18:00'], ['13:00', '18:00'], ['13:00', '18:00']]
    })
  }
  formOpen.value = true
}

function toMin(t) {
  const [h, m] = String(t || '').split(':').map(Number)
  return h * 60 + m
}
function submit() {
  errors.name = form.name ? '' : '请输入班次名称'
  if (errors.name) return
  if (!form.code) {
    toastWarn('请输入班次编码')
    return
  }
  if (!editing.value && att.shifts.length >= 50) {
    toastErr('班次数量已达上限 50 个，请先删除不用的班次')
    return
  }
  if (att.shifts.some((s) => s.code === form.code && (!editing.value || editing.value.code !== s.code))) {
    toastErr(`班次编码 ${form.code} 已存在`)
    return
  }
  const isFree = form.type === '自由班'
  let segTimes = []
  let start = '—'
  let end = '—'
  let segs = 0
  let rest = Number(form.rest || 0)
  let flex = Number(form.flex || 0)
  let cross = false
  if (!isFree) {
    if (!form.start || !form.end) {
      toastWarn('请填写上班时间和下班时间')
      return
    }
    segs = Number(form.segs) || 1
    segTimes = segs > 1 ? form.segInputs.slice(0, segs).map((x) => [...x]) : [[form.start, form.end]]
    if (segTimes.some((x) => !x[0] || !x[1])) {
      toastWarn('请填写每一段的上下班时间')
      return
    }
    start = segTimes[0][0]
    end = segTimes[segTimes.length - 1][1]
    cross = !!form.cross && segs <= 1
    for (let i = 0; i < segTimes.length; i++) {
      const a = toMin(segTimes[i][0])
      const b = toMin(segTimes[i][1])
      if (a === b) {
        toastWarn(`第 ${i + 1} 段上班与下班时间不能相同`)
        return
      }
      if (!cross && b <= a) {
        toastWarn(`第 ${i + 1} 段下班时间需晚于上班时间；跨天班请选择「跨天归属」`)
        return
      }
      if (i > 0) {
        const prevEnd = toMin(segTimes[i - 1][1])
        if (a < prevEnd) {
          toastWarn(`第 ${i + 1} 段上班时间不能早于上一段下班时间`)
          return
        }
      }
    }
    if (rest < 0 || rest >= 1440) {
      toastWarn('休息时长需在 0–1439 分钟之间')
      return
    }
    let total = 0
    segTimes.forEach(([a, b]) => {
      let v = toMin(b) - toMin(a)
      if (v < 0) v += 1440
      total += v
    })
    if (total - rest <= 0) {
      toastWarn('休息时长不能大于或等于班次总时长')
      return
    }
    if (flex < 0 || flex > 240) {
      toastWarn('弹性时长需在 0–240 分钟之间')
      return
    }
    if (form.type === '弹性班' && flex <= 0) {
      toastWarn('弹性班需填写大于 0 的弹性时长')
      return
    }
    if (form.type === '跨天班' && !cross) {
      toastWarn('跨天班请选择跨天归属')
      return
    }
  } else {
    rest = 0
    flex = 0
  }
  const payload = {
    code: form.code, name: form.name, type: form.type, start, end, rest,
    flex, cross, segs, segTimes,
    status: editing.value ? editing.value.status : '启用', desc: form.desc,
    short: form.name.replace('班', '')
  }
  if (editing.value) {
    const refs = refCount(editing.value.code)
    att.updateShift(editing.value.code, payload)
    toastOk(`已保存班次「${form.name}」${refs ? `，并按新作息重算了本期 ${refs} 条排班` : ''}`)
  } else {
    att.addShift(payload)
    toastOk(`已创建班次：${form.name}`)
  }
  formOpen.value = false
}

function toggle(s) {
  const r = att.toggleShift(s.code)
  toastOk(`班次「${r.name}」已${r.status}`)
}

const deleteOpen = ref(false)
const deleting = ref(null)
function askDelete(s) {
  if (refCount(s.code) > 0) {
    toastErr(`该班次已被排班引用 ${refCount(s.code)} 人次，不能删除，可改为停用`)
    return
  }
  deleting.value = s
  deleteOpen.value = true
}
function doDelete() {
  if (!deleting.value) return
  att.removeShift(deleting.value.code)
  toastOk(`已删除班次：${deleting.value.name}`)
}

const usageOpen = ref(false)
const usageShift = ref(null)
const usageRows = computed(() => {
  if (!usageShift.value) return []
  return people.employees
    .map((emp) => {
      const days = monthDates.filter((d) => att.schedules[`${emp.no}|${d}`] === usageShift.value.code)
      if (!days.length) return null
      const group = att.groups.find((g) => g.id === groupIdOf(emp))
      return { name: emp.name, dept: emp.dept, position: emp.position, group: group ? group.name : '—', days: days.length, first: days[0] }
    })
    .filter(Boolean)
})
function openUsage(s) {
  usageShift.value = s
  usageOpen.value = true
}

function exportShifts() {
  const lines = ['班次编码,班次名称,上班,下班,分段,休息(分钟),类型,弹性(分钟),跨天,状态,说明']
  att.shifts.forEach((s) => {
    const seg = s.segTimes && s.segTimes.length > 1 ? s.segTimes.map((x) => x.join('-')).join(' / ') : ''
    lines.push([s.code, s.name, s.start, s.end, seg, s.rest, s.type, s.flex, s.cross ? '是' : '否', s.status, s.desc].join(','))
  })
  csvDownload('班次列表.csv', lines)
  toastOk('班次列表已导出')
}
</script>

<style scoped>
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
</style>
