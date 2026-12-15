<template>
  <div>
    <PageHead title="考勤报表">
      <button type="button" class="ui-btn ui-btn--default" @click="columnOpen = true">自定义列</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="exportReport">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>
        导出报表
      </button>
    </PageHead>

    <div class="ui-card report-stats">
      <div class="report-stat">
        <div class="report-stat__title"><i class="is-error"></i>未吸收流水</div>
        <div class="report-stat__value">2 条</div>
        <div class="report-stat__foot">人员未映射 / 未被采信 <button type="button" class="ui-btn ui-btn--link" @click="toastInfo('已定位到 2 条未吸收流水')">处理</button></div>
      </div>
      <div class="report-stat">
        <div class="report-stat__title"><i class="is-warning"></i>未排班天数</div>
        <div class="report-stat__value">{{ stats.unplanned }} 天</div>
        <div class="report-stat__foot">未排班日的出勤不可信 <button type="button" class="ui-btn ui-btn--link" @click="toastInfo('请到「排班管理」补充排班')">处理</button></div>
      </div>
      <div class="report-stat">
        <div class="report-stat__title"><i class="is-error"></i>设备离线</div>
        <div class="report-stat__value">1 台</div>
        <div class="report-stat__foot">待补传 126 条 <button type="button" class="ui-btn ui-btn--link" @click="toastInfo('已触发考勤机补传')">处理</button></div>
      </div>
      <div class="report-stat">
        <div class="report-stat__title"><i class="is-ok"></i>无来源覆盖</div>
        <div class="report-stat__value">0 人</div>
        <div class="report-stat__foot">考勤组未选任何来源 <button type="button" class="ui-btn ui-btn--link" @click="toastInfo('所有考勤组均已配置数据来源')">处理</button></div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="page-tabs">
          <button v-for="t in tabs" :key="t.key" type="button" class="page-tab" :class="{ 'is-on': tab === t.key }" @click="switchTab(t.key)">{{ t.label }}</button>
        </div>
      </div>
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">{{ tab === 'month' ? '报表月份' : '报表日期' }}</span>
              <input v-model="draft.date" :type="tab === 'month' ? 'month' : 'date'" class="ui-input pv-filter__ctrl" style="width: 150px" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">部门</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.dept" class="ui-select">
                  <option value="">全部部门</option>
                  <option v-for="d in departments" :key="d" :value="d">{{ d }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">汇总维度</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.dimension" class="ui-select">
                  <option value="person">按人员</option><option value="dept">按部门</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="generate">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
              生成报表
            </button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table v-if="tab === 'day'" class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>{{ columns.name }}</th><th v-if="show('no')">工号</th><th v-if="show('dept')">部门</th><th v-if="show('group')">考勤组</th>
              <th v-if="show('shift')">班次</th><th v-if="show('in')">上班打卡</th><th v-if="show('out')">下班打卡</th>
              <th v-if="show('hours')">工作时长</th><th v-if="show('ot')">加班</th><th v-if="show('result')">考勤结果</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in dayRows" :key="r.key">
              <td class="pv-strong">{{ r.name }}</td>
              <td v-if="show('no')" class="pv-num">{{ r.no }}</td>
              <td v-if="show('dept')">{{ r.dept }}</td>
              <td v-if="show('group')">{{ r.group }}</td>
              <td v-if="show('shift')">{{ r.shift }}</td>
              <td v-if="show('in')" class="pv-num">{{ r.inTime }}</td>
              <td v-if="show('out')" class="pv-num">{{ r.outTime }}</td>
              <td v-if="show('hours')" class="pv-num">{{ r.hours }}</td>
              <td v-if="show('ot')" class="pv-num">{{ r.overtime }}</td>
              <td v-if="show('result')"><UiTag :text="r.result" :type="r.result === '正常' ? 'success' : ['迟到', '早退', '缺卡', '未排班'].includes(r.result) ? 'warning' : 'default'" /></td>
            </tr>
            <tr v-if="!dayRows.length"><td :colspan="visibleCount"><div class="pv-empty-cell">没有符合条件的报表数据</div></td></tr>
          </tbody>
        </table>

        <table v-else-if="tab === 'month'" class="ui-table ui-table--wide">
          <thead>
            <tr><th>{{ columns.name }}</th><th>应出勤</th><th>实出勤</th><th>迟到</th><th>早退</th><th>缺卡</th><th>请假</th><th>加班时长</th><th>出勤率</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in monthRows" :key="r.key">
              <td class="pv-strong">{{ r.name }}<div v-if="r.dept !== '—'" class="pv-cell__sub">{{ r.dept }}</div></td>
              <td class="pv-num">{{ r.should }} 天</td><td class="pv-num">{{ r.actual }} 天</td>
              <td class="pv-num">{{ r.late }}</td><td class="pv-num">{{ r.early }}</td><td class="pv-num">{{ r.missing }}</td>
              <td class="pv-num">{{ r.leave }}</td><td class="pv-num">{{ r.ot }} h</td>
              <td class="pv-num">{{ r.rate }}%</td>
            </tr>
            <tr v-if="!monthRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的报表数据</div></td></tr>
          </tbody>
        </table>

        <table v-else-if="tab === 'ot'" class="ui-table ui-table--wide">
          <thead><tr><th>姓名</th><th>部门</th><th>工作日加班</th><th>休息日加班</th><th>节假日加班</th><th>合计</th><th>折合调休</th></tr></thead>
          <tbody>
            <tr v-for="r in otRows" :key="r.key">
              <td class="pv-strong">{{ r.name }}</td><td>{{ r.dept }}</td>
              <td class="pv-num">{{ r.workday }} h</td><td class="pv-num">{{ r.weekend }} h</td><td class="pv-num">{{ r.holiday }} h</td>
              <td class="pv-num pv-strong">{{ r.total }} h</td><td class="pv-num">{{ r.total }} h</td>
            </tr>
            <tr v-if="!otRows.length"><td colspan="7"><div class="pv-empty-cell">本期没有加班记录</div></td></tr>
          </tbody>
        </table>

        <table v-else class="ui-table ui-table--wide">
          <thead><tr><th>姓名</th><th>部门</th><th>年假额度</th><th>年假已用</th><th>年假剩余</th><th>调休已用</th><th>病假已用</th><th>事假已用</th></tr></thead>
          <tbody>
            <tr v-for="r in leaveRows" :key="r.key">
              <td class="pv-strong">{{ r.name }}</td><td>{{ r.dept }}</td>
              <td class="pv-num">{{ r.annualTotal }} 天</td><td class="pv-num">{{ r.annualUsed }} 天</td>
              <td class="pv-num pv-strong">{{ r.annualTotal - r.annualUsed }} 天</td>
              <td class="pv-num">{{ r.compUsed }} h</td><td class="pv-num">{{ r.sickUsed }} 天</td><td class="pv-num">{{ r.personalUsed }} 天</td>
            </tr>
            <tr v-if="!leaveRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的假期数据</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="pv-pager"><span class="pv-pager__total">共 {{ rowCount }} 条</span><div class="pv-pager__right"><span class="ui-text--tertiary" style="font-size: 12px">数据口径：2026 年 12 月 · 已吸收流水</span></div></div>
    </div>

    <UiModal v-model="columnOpen" title="自定义列">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
        <label v-for="c in columnOptions" :key="c.key" style="display: flex; gap: 6px; align-items: center">
          <input v-model="columnForm" type="checkbox" :value="c.key" />
          {{ c.label }}
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="columnOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveColumns">应用</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastInfo } from '@/utils/toast'
import { recordFor, addDays, periodDates, hash, groupIdOf, csvDownload } from '../data'

const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const tabs = [
  { key: 'day', label: '日报' }, { key: 'month', label: '月报' },
  { key: 'ot', label: '加班报表' }, { key: 'leave', label: '假期报表' }
]
const tab = ref('day')
const draft = reactive({ date: '2026-12-14', dept: '', dimension: 'person' })
const applied = reactive({ date: '2026-12-14', dept: '', dimension: 'person' })
const departments = computed(() => [...new Set(people.employees.map((e) => e.dept))])

function switchTab(k) {
  tab.value = k
  if (k === 'month') draft.date = '2026-12'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) draft.date = '2026-12-14'
  generate()
}
function generate() {
  Object.assign(applied, draft)
  toastOk('报表已生成')
}

const columns = { name: '姓名' }
const columnOptions = [
  { key: 'no', label: '工号' }, { key: 'dept', label: '部门' }, { key: 'group', label: '考勤组' },
  { key: 'shift', label: '班次' }, { key: 'in', label: '上班打卡' }, { key: 'out', label: '下班打卡' },
  { key: 'hours', label: '工作时长' }, { key: 'ot', label: '加班' }, { key: 'result', label: '考勤结果' }
]
const columnForm = ref(columnOptions.map((c) => c.key))
const visible = ref(columnOptions.map((c) => c.key))
const columnOpen = ref(false)
function show(k) {
  return visible.value.includes(k)
}
const visibleCount = computed(() => 1 + visible.value.length + 0)
function saveColumns() {
  visible.value = [...columnForm.value]
  columnOpen.value = false
  toastOk('列设置已应用')
}

const baseEmployees = computed(() =>
  people.employees.filter((e) => !applied.dept || e.dept === applied.dept)
)

const dayRowsRaw = computed(() => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(applied.date) ? applied.date : '2026-12-14'
  return baseEmployees.value.map((emp) => {
    const r = recordFor(emp, date, att)
    return {
      key: emp.no, name: emp.name, no: emp.no, dept: emp.dept,
      group: r.group.name, shift: r.shift ? r.shift.name.replace('班', '') : r.scheduleCode === 'REST' ? '休息' : '—',
      inTime: r.inTime, outTime: r.outTime, hours: r.hours === '—' ? '—' : `${r.hours}`, overtime: r.overtime,
      result: r.result
    }
  })
})
const dayRows = computed(() => {
  if (applied.dimension === 'person') return dayRowsRaw.value
  return groupByDept(dayRowsRaw.value)
})

function groupByDept(rows) {
  const map = new Map()
  for (const r of rows) {
    if (!map.has(r.dept)) {
      map.set(r.dept, { key: r.dept, name: r.dept, no: '—', dept: '—', group: '—', shift: '—', inTime: '—', outTime: '—', hours: '—', overtime: '—', result: `${r.result}` })
    }
  }
  return [...map.values()]
}

const stats = computed(() => {
  const dates = periodDates('2026-12')
  let unplanned = 0
  for (const d of dates) {
    for (const e of people.employees) {
      if (groupIdOf(e) !== 3 && !att.schedules[`${e.no}|${d}`]) unplanned++
    }
  }
  return { unplanned }
})

const monthlyRaw = computed(() => {
  const period = /^\d{4}-\d{2}$/.test(applied.date) ? applied.date : '2026-12'
  const dates = periodDates(period).length ? periodDates(period) : periodDates('2026-12')
  const rows = []
  for (const emp of baseEmployees.value) {
    let should = 0, actual = 0, late = 0, early = 0, missing = 0, leave = 0, ot = 0
    for (const d of dates) {
      const r = recordFor(emp, d, att)
      if (!['休息', '免打卡', '未排班'].includes(r.result)) should++
      if (r.result === '正常' || r.result === '迟到' || r.result === '早退' || r.result === '加班') actual++
      if (r.result === '迟到') late++
      if (r.result === '早退') early++
      if (r.result === '缺卡') missing++
      if (r.result === '请假') leave++
      if (r.overtime && r.overtime !== '—') ot += parseInt(r.overtime, 10) || 0
    }
    const leaveUsed = (hash(emp.name) % 3)
    leave += leaveUsed
    rows.push({
      key: emp.no, name: emp.name, dept: emp.dept, should, actual, late, early, missing, leave, ot,
      rate: should ? Math.round((actual / should) * 1000) / 10 : 100
    })
  }
  return rows
})
const monthRows = computed(() => monthlyRaw.value)

const otRows = computed(() =>
  monthlyRaw.value.map((r) => {
    const seed = hash(r.name)
    const weekend = Math.round(r.ot * 0.4)
    const holiday = seed % 7 === 0 ? 4 : 0
    return { key: r.key, name: r.name, dept: r.dept, workday: r.ot - weekend - holiday, weekend, holiday, total: r.ot }
  })
)

const leaveRows = computed(() =>
  att.balances(people.employees)
    .filter((b) => !applied.dept || b.dept === applied.dept)
    .map((b) => ({
      key: b.empNo, name: b.name, dept: b.dept, annualTotal: b.annualTotal, annualUsed: b.annualUsed,
      compUsed: b.compUsed, sickUsed: b.sickUsed, personalUsed: hash(b.name) % 2
    }))
)

const rowCount = computed(() => {
  if (tab.value === 'day') return dayRows.value.length
  if (tab.value === 'month') return monthRows.value.length
  if (tab.value === 'ot') return otRows.value.length
  return leaveRows.value.length
})

function exportReport() {
  const name = { day: '考勤日报', month: '考勤月报', ot: '加班报表', leave: '假期报表' }[tab.value]
  if (tab.value === 'day') {
    const lines = ['姓名,工号,部门,考勤组,班次,上班打卡,下班打卡,工作时长,加班,考勤结果']
    dayRowsRaw.value.forEach((r) => lines.push([r.name, r.no, r.dept, r.group, r.shift, r.inTime, r.outTime, r.hours, r.overtime, r.result].join(',')))
    csvDownload(`${name}.csv`, lines)
  } else if (tab.value === 'month') {
    const lines = ['姓名,部门,应出勤,实出勤,迟到,早退,缺卡,请假,加班时长,出勤率']
    monthRows.value.forEach((r) => lines.push([r.name, r.dept, r.should, r.actual, r.late, r.early, r.missing, r.leave, r.ot, r.rate].join(',')))
    csvDownload(`${name}.csv`, lines)
  } else if (tab.value === 'ot') {
    const lines = ['姓名,部门,工作日加班,休息日加班,节假日加班,合计']
    otRows.value.forEach((r) => lines.push([r.name, r.dept, r.workday, r.weekend, r.holiday, r.total].join(',')))
    csvDownload(`${name}.csv`, lines)
  } else {
    const lines = ['姓名,部门,年假额度,年假已用,调休已用,病假已用,事假已用']
    leaveRows.value.forEach((r) => lines.push([r.name, r.dept, r.annualTotal, r.annualUsed, r.compUsed, r.sickUsed, r.personalUsed].join(',')))
    csvDownload(`${name}.csv`, lines)
  }
  toastOk('报表已导出')
}
</script>

<style scoped>
.report-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; padding: 16px 20px; margin-bottom: 12px; }
.report-stat { padding: 0 20px; border-right: 1px solid #f0f0f0; }
.report-stat:first-child { padding-left: 0; }
.report-stat:last-child { border-right: 0; }
.report-stat__title { font-size: 12px; color: #595959; display: flex; align-items: center; gap: 6px; }
.report-stat__title i { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
.report-stat__title i.is-error { background: #ff4d4f; }
.report-stat__title i.is-warning { background: #faad14; }
.report-stat__title i.is-ok { background: #52c41a; }
.report-stat__value { font-size: 22px; font-weight: 600; color: #1f1f1f; margin: 4px 0 2px; }
.report-stat__foot { font-size: 12px; color: #8c8c8c; }
</style>
