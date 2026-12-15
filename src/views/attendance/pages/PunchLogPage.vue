<template>
  <div>
    <PageHead title="打卡记录">
      <button type="button" class="ui-btn ui-btn--default" @click="exportLog">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>
        导出流水
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">日期</span>
              <div class="pv-filter__ctrl" style="display: flex; align-items: center; gap: 4px; width: auto">
                <input v-model="draft.from" type="date" class="ui-input" style="width: 128px" />
                <span>至</span>
                <input v-model="draft.to" type="date" class="ui-input" style="width: 128px" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">人员</span>
              <input v-model="draft.person" class="ui-input pv-filter__ctrl" placeholder="全部人员" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">通道</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.channel" class="ui-select">
                  <option value="">全部通道</option>
                  <option>考勤机</option><option>App</option><option>钉钉</option><option>企业微信</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">校验</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.verify" class="ui-select">
                  <option value="">全部校验</option><option>人脸</option><option>定位</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">吸收状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select">
                  <option value="">全部状态</option><option>已吸收</option><option>未吸收</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="姓名 / 工号 / 外部 ID" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr><th>打卡时间</th><th>工号 / 姓名</th><th>考勤组</th><th>通道 · 校验</th><th>设备 / 地点</th><th>外部 ID</th><th>吸收状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in pageRows" :key="row.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ row.time }}</div>
                  <div class="pv-cell__sub">{{ row.type }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ row.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ row.empNo }} · {{ row.dept }}</div>
                </div>
              </td>
              <td>{{ row.group }}</td>
              <td>{{ row.channel }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ row.device.split(' · ')[0] }}</div>
                  <div class="pv-cell__sub">{{ row.device.split(' · ')[1] || '' }}</div>
                </div>
              </td>
              <td class="pv-num">{{ row.externalId }}</td>
              <td><span class="ui-tag" :class="row.absorbed === '已吸收' ? 'ui-tag--success' : 'ui-tag--warning'">{{ row.absorbed }}</span></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="expand(row)">展开</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="locate(row)">定位出勤</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的打卡流水</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailOpen" title="打卡流水详情" size="lg">
      <div v-if="current" class="ui-desc pv-kv pv-kv--4">
        <div class="ui-desc__item"><div class="ui-desc__label">打卡时间</div><div class="ui-desc__value pv-num">{{ current.time }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">姓名 / 工号</div><div class="ui-desc__value">{{ current.name }} · {{ current.empNo }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">打卡类型</div><div class="ui-desc__value">{{ current.type }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">考勤组</div><div class="ui-desc__value">{{ current.group }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">通道</div><div class="ui-desc__value">{{ current.channel }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">校验方式</div><div class="ui-desc__value">{{ current.verify }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">设备 / 地点</div><div class="ui-desc__value">{{ current.device }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">外部 ID</div><div class="ui-desc__value pv-num">{{ current.externalId }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">吸收状态</div><div class="ui-desc__value">{{ current.absorbed }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">原始流水号</div><div class="ui-desc__value pv-num">{{ current.id }}</div></div>
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk } from '@/utils/toast'
import { buildPunchLog, csvDownload } from '../data'

const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const allRows = computed(() => buildPunchLog(people.employees, att, 3))

const draft = reactive({ from: '2026-12-14', to: '2026-12-14', person: '', channel: '', verify: '', status: '', keyword: '' })
const filters = reactive({ ...draft })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  allRows.value.filter((r) => {
    const date = r.time.slice(0, 10)
    if (filters.from && date < filters.from) return false
    if (filters.to && date > filters.to) return false
    if (filters.person && !r.name.includes(filters.person) && !r.empNo.includes(filters.person)) return false
    if (filters.channel && !r.channel.includes(filters.channel)) return false
    if (filters.verify && r.verify !== filters.verify) return false
    if (filters.status && r.absorbed !== filters.status) return false
    if (filters.keyword && !r.name.includes(filters.keyword) && !r.empNo.includes(filters.keyword) && !r.externalId.includes(filters.keyword)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(filters, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { from: '2026-12-14', to: '2026-12-14', person: '', channel: '', verify: '', status: '', keyword: '' })
  apply()
}

function exportLog() {
  const lines = ['打卡时间,工号,姓名,部门,考勤组,通道,校验,设备/地点,外部ID,吸收状态']
  filtered.value.forEach((r) => lines.push([r.time, r.empNo, r.name, r.dept, r.group, r.channel, r.verify, r.device, r.externalId, r.absorbed].join(',')))
  csvDownload('打卡流水.csv', lines)
  toastOk(`已导出 ${filtered.value.length} 条流水`)
}

const detailOpen = ref(false)
const current = ref(null)
function expand(row) {
  current.value = row
  detailOpen.value = true
}
function locate(row) {
  toastOk(`已定位 ${row.name} ${row.time} 的打卡位置：${row.device}`)
}
</script>
