<template>
  <div>
    <PageHead title="参评人台账">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('参评人台账导出任务已生成')">导出</button>
    </PageHead>

    <div class="ui-card pt-stats">
      <div class="pt-stat">参评人<b>{{ groups.length }}</b> 人</div>
      <div class="pt-stat">记录数<b>{{ store.parts.length }}</b> 条<span>人 × 量表</span></div>
      <div class="pt-stat">已完成<b>{{ doneCount }}</b> 条</div>
      <div class="pt-stat">报告已归档<b>{{ reportCount }}</b> 份</div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <p class="sec-title">参评人清单</p>
        <div class="pv-toolbar" style="margin-bottom: 12px">
          <div class="pv-filters">
            <input v-model="filters.kw" class="ui-input pv-filter__ctrl" style="width: 200px" placeholder="姓名 / 手机号" @keyup.enter="apply" />
            <input v-model="filters.project" class="ui-input pv-filter__ctrl" style="width: 180px" placeholder="项目号" @keyup.enter="apply" />
          </div>
          <span class="pv-count">共 {{ filtered.length }} 条</span>
        </div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>参评人</th>
              <th>手机号（身份键）</th>
              <th>参与项目</th>
              <th class="pv-num">项目数</th>
              <th class="pv-num">量表数</th>
              <th class="pv-num">完成 / 记录</th>
              <th>最近回传</th>
              <th class="pv-num">报告</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in pageRows" :key="g.phone + g.name">
              <td class="pv-strong">{{ g.name }}</td>
              <td>{{ g.phone }}</td>
              <td>{{ g.projects.join(' / ') }}</td>
              <td class="pv-num">{{ g.projectCount }}</td>
              <td class="pv-num">{{ g.scaleCount }}</td>
              <td class="pv-num">{{ g.done }} / {{ g.total }}</td>
              <td>{{ g.last }}</td>
              <td class="pv-num">{{ g.reports }} 份</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(g)">查看</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">没有符合条件的参评人</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailOpen" :title="current ? `${current.name} · 参评记录` : '参评记录'" size="xl">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value">{{ current.phone }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">参与项目</div><div class="ui-desc__value">{{ current.projectCount }} 个</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">量表</div><div class="ui-desc__value">{{ current.scaleCount }} 个</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">完成 / 报告</div><div class="ui-desc__value">{{ current.done }} 条 · {{ current.reports }} 份</div></div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>项目</th><th>量表</th><th>来源</th><th>岗位</th><th>状态</th><th>发放</th><th>开考</th><th>完成</th><th>渠道</th><th class="pv-num">重发</th><th>报告</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in current.records" :key="i">
                <td>{{ r.project }}</td>
                <td>{{ r.scale }}</td>
                <td>{{ r.src }}</td>
                <td>{{ r.job || '—' }}</td>
                <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
                <td>{{ r.sent }}</td>
                <td>{{ r.start }}</td>
                <td>{{ r.done }}</td>
                <td>{{ r.channel }}</td>
                <td class="pv-num">{{ r.resend }}</td>
                <td><UiTag :text="r.report" :type="tagType(r.report)" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType } from '../status'
import { toastOk } from '@/utils/toast'

const store = useAssessmentStore()
const filters = reactive({ kw: '', project: '' })
const applied = reactive({ kw: '', project: '' })
const page = ref(1)
const size = ref(10)

const groups = computed(() => {
  const map = new Map()
  store.parts.forEach((r) => {
    const key = `${r.phone}|${r.name}`
    if (!map.has(key)) {
      map.set(key, { name: r.name, phone: r.phone, records: [], projects: [], scales: new Set() })
    }
    const g = map.get(key)
    g.records.push(r)
    if (!g.projects.includes(r.project)) g.projects.push(r.project)
    g.scales.add(r.scale)
  })
  return [...map.values()].map((g) => ({
    name: g.name,
    phone: g.phone,
    records: g.records,
    projects: g.projects,
    projectCount: g.projects.length,
    scaleCount: g.scales.size,
    done: g.records.filter((r) => r.state === '已完成').length,
    total: g.records.length,
    last: g.records.map((r) => r.time).filter((t) => t !== '—').sort().pop() || '—',
    reports: g.records.filter((r) => r.report === '已归档').length
  }))
})
const doneCount = computed(() => store.parts.filter((r) => r.state === '已完成').length)
const reportCount = computed(() => store.parts.filter((r) => r.report === '已归档').length)

const filtered = computed(() => {
  let list = groups.value.slice()
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((g) => `${g.name} ${g.phone}`.toLowerCase().includes(k))
  }
  if (applied.project) {
    const k = applied.project.toLowerCase()
    list = list.filter((g) => g.projects.some((id) => id.toLowerCase().includes(k)))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() {
  Object.assign(applied, filters)
  page.value = 1
}

const detailOpen = ref(false)
const current = ref(null)
function openDetail(g) {
  current.value = g
  detailOpen.value = true
}
</script>

<style scoped>
.pt-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 12px 18px;
  margin-bottom: 12px;
}
.pt-stat {
  padding: 2px 22px;
  border-right: 1px solid #f0f0f0;
  font-size: 13px;
  color: #595959;
}
.pt-stat:first-child {
  padding-left: 0;
}
.pt-stat:last-child {
  border-right: 0;
}
.pt-stat b {
  margin: 0 5px;
  font-size: 16px;
  color: #262626;
  font-weight: 600;
}
.pt-stat span {
  margin-left: 6px;
  font-size: 12px;
  color: #8c8c8c;
}
.sec-title {
  margin: 2px 0 12px;
  font-size: 15px;
  font-weight: 600;
  color: #262626;
}
.pv-count {
  margin-left: auto;
  font-size: 13px;
  color: #8c8c8c;
}
</style>
