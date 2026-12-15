<template>
  <div>
    <PageHead title="出勤记录">
      <button type="button" class="ui-btn ui-btn--default" @click="exportRecords">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>
        导出记录
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">人员</span>
              <input v-model="draft.person" class="ui-input pv-filter__ctrl" placeholder="全部人员" />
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
              <span class="pv-filter__label">考勤组</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.group" class="ui-select">
                  <option value="">全部考勤组</option>
                  <option v-for="g in att.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">日期区间</span>
              <div class="pv-filter__ctrl" style="display: flex; align-items: center; gap: 4px; width: auto">
                <input v-model="draft.from" type="date" class="ui-input" style="width: 128px" />
                <span>至</span>
                <input v-model="draft.to" type="date" class="ui-input" style="width: 128px" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">考勤结果</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.result" class="ui-select">
                  <option value="">全部结果</option>
                  <option v-for="r in resultOptions" :key="r" :value="r">{{ r }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">处理状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select">
                  <option value="">全部状态</option><option>待处理</option><option>已处理</option><option>无需处理</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">来源</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.source" class="ui-select">
                  <option value="">全部来源</option><option>考勤机</option><option>App</option><option>钉钉</option><option>企业微信</option><option>手工补录</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">完整度</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.complete" class="ui-select">
                  <option value="">全部</option><option>完整</option><option>异常</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide" style="min-width: 1080px">
          <thead>
            <tr>
              <th>姓名 / 工号</th><th>日期</th><th>班次</th><th>上班打卡</th><th>下班打卡</th><th>打卡方式</th>
              <th>工作时长</th><th>异常</th><th>加班</th><th>考勤结果 / 处理</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.key">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ r.emp.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ r.emp.no }} · {{ r.emp.dept }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ r.date }}</div>
                  <div class="pv-cell__sub">{{ r.weekday }} · {{ r.result === '休息' ? '休息日' : '工作日' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ r.scheduleCode === 'REST' ? '—' : r.shift ? r.shift.name.replace('班', '') : '—' }}</div>
                  <div v-if="r.shift" class="pv-cell__sub pv-num">{{ r.shift.start }}-{{ r.shift.end }}</div>
                </div>
              </td>
              <td class="pv-num">{{ r.inTime }}</td>
              <td class="pv-num" :class="{ 'pv-danger-text': r.outTime === '缺卡' }">{{ r.outTime === '缺卡' ? '缺卡' : r.outTime }}</td>
              <td>{{ r.channel }}</td>
              <td class="pv-num">{{ r.hours === '—' ? '—' : `${r.hours} h` }}</td>
              <td>{{ r.abnormal || '—' }}</td>
              <td>{{ r.overtime }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="r.result" :type="resultType(r.result)" /></div>
                  <div class="pv-cell__sub">{{ r.status }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="showDetail(r)">打卡明细</button>
                  <button v-if="r.status === '待处理'" type="button" class="ui-btn ui-btn--link" @click="openFix(r)">补卡 / 修正</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="11"><div class="pv-empty-cell">没有符合条件的出勤记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailOpen" title="考勤明细" size="lg">
      <div v-if="current">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 14px">
          <div class="ui-desc__item"><div class="ui-desc__label">员工</div><div class="ui-desc__value">{{ current.emp.name }} · {{ current.emp.no }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">日期</div><div class="ui-desc__value">{{ current.date }} {{ current.weekday }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">考勤组</div><div class="ui-desc__value">{{ current.group.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">考勤结果</div><div class="ui-desc__value">{{ current.result }}</div></div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>类型</th><th>打卡时间</th><th>通道</th><th>是否吸收</th></tr></thead>
            <tbody>
              <tr v-for="(p, i) in current.punches" :key="i"><td>{{ p.type }}卡</td><td class="pv-num">{{ p.time }}</td><td>{{ p.channel }}</td><td>已吸收</td></tr>
              <tr v-if="!current.punches.length"><td colspan="4"><div class="pv-empty-cell">当日无打卡流水</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="goPunch">在打卡记录中查看</button>
      </template>
    </UiModal>

    <UiModal v-model="fixOpen" :title="`补卡 / 修正 · ${fixForm.name}`">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label">考勤日期</label>
          <input class="ui-input" :value="fixForm.date" disabled />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">处理结果</label>
          <select v-model="fixForm.result" class="ui-select">
            <option>正常</option><option>迟到</option><option>早退</option><option>缺卡</option><option>旷工</option><option>休息</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">上班打卡</label>
          <input v-model="fixForm.inTime" class="ui-input pv-num" placeholder="HH:mm" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">下班打卡</label>
          <input v-model="fixForm.outTime" class="ui-input pv-num" placeholder="HH:mm" />
        </div>
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label ui-field__label--required">修正原因</label>
          <select v-model="fixForm.reason" class="ui-select">
            <option>员工忘打卡，已核实</option><option>设备故障，已核实</option><option>外出办公，已审批</option><option>系统判定错误</option>
          </select>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="fixOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitFix">保存修正</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { recordFor, addDays, csvDownload } from '../data'

const route = useRoute()
const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const departments = computed(() => [...new Set(people.employees.map((e) => e.dept))])
const resultOptions = ['正常', '迟到', '早退', '缺卡', '旷工', '休息', '加班', '未排班', '免打卡']

const draft = reactive({ person: '', dept: '', group: '', from: '2026-12-08', to: '2026-12-14', result: '', status: '', source: '', complete: '' })
const filters = reactive({ ...draft })
const page = ref(1)
const size = ref(10)

const allRecords = computed(() => {
  const dates = []
  let d = filters.from
  if (!d) return []
  const end = filters.to || filters.from
  let guard = 0
  while (d <= end && guard < 40) {
    dates.push(d)
    d = addDays(d, 1)
    guard++
  }
  const rows = []
  for (const date of dates) {
    for (const emp of people.employees) rows.push(recordFor(emp, date, att))
  }
  return rows
})

const filtered = computed(() =>
  allRecords.value.filter((r) => {
    if (filters.person && !r.emp.name.includes(filters.person) && !r.emp.no.includes(filters.person)) return false
    if (filters.dept && r.emp.dept !== filters.dept) return false
    if (filters.group && r.group.id !== Number(filters.group)) return false
    if (filters.result && r.result !== filters.result) return false
    if (filters.status && r.status !== filters.status) return false
    if (filters.source && !r.channel.includes(filters.source)) return false
    if (filters.complete === '完整' && r.status === '待处理') return false
    if (filters.complete === '异常' && r.status !== '待处理') return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(filters, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { person: '', dept: '', group: '', from: '2026-12-08', to: '2026-12-14', result: '', status: '', source: '', complete: '' })
  apply()
}
function resultType(r) {
  if (r === '正常') return 'success'
  if (['迟到', '早退', '缺卡', '旷工', '未排班'].includes(r)) return 'warning'
  return 'default'
}

const detailOpen = ref(false)
const current = ref(null)
function showDetail(r) {
  current.value = r
  detailOpen.value = true
}
function goPunch() {
  toastOk(`已按 ${current.value.emp.no} · ${current.value.date} 过滤打卡记录`)
  detailOpen.value = false
}

const fixOpen = ref(false)
const fixTarget = ref(null)
const fixForm = reactive({ name: '', date: '', result: '正常', inTime: '', outTime: '', reason: '员工忘打卡，已核实' })
function openFix(r) {
  fixTarget.value = r
  Object.assign(fixForm, {
    name: `${r.emp.name}（${r.emp.no}）`,
    date: r.date,
    result: r.abnormal === '缺卡' ? '正常' : r.result,
    inTime: r.inTime === '—' ? '09:00' : r.inTime,
    outTime: r.outTime === '—' || r.outTime === '缺卡' ? '18:00' : r.outTime,
    reason: '员工忘打卡，已核实'
  })
  fixOpen.value = true
}
function submitFix() {
  if (!fixForm.inTime || !fixForm.outTime) {
    toastWarn('请填写上下班打卡时间')
    return
  }
  const r = fixTarget.value
  att.saveRecord(r.key, {
    inTime: fixForm.inTime,
    outTime: fixForm.outTime,
    result: fixForm.result,
    abnormal: ['正常', '休息', '加班'].includes(fixForm.result) ? '' : fixForm.result,
    status: '已处理',
    channel: '手工补录',
    hours: r.hours === '—' ? 8 : r.hours,
    reason: fixForm.reason
  })
  toastOk(`已保存 ${r.emp.name} ${r.date} 的考勤修正`)
  fixOpen.value = false
}

function exportRecords() {
  const lines = ['姓名,工号,部门,日期,班次,上班打卡,下班打卡,考勤结果,处理状态']
  filtered.value.forEach((r) => lines.push([r.emp.name, r.emp.no, r.emp.dept, r.date, r.shift ? r.shift.name : '', r.inTime, r.outTime, r.result, r.status].join(',')))
  csvDownload('出勤记录.csv', lines)
  toastOk(`已导出 ${filtered.value.length} 条出勤记录`)
}
</script>

<style scoped>
.pv-danger-text { color: #ff4d4f; }
</style>
