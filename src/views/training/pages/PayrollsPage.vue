<template>
  <div>
    <PageHead title="讲师与课酬">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('课酬表导出任务已生成')">导出课酬表</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">主体类型</span>
              <select v-model="filters.subject" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="s in SUBJECTS" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="s in STATUS" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">项目</span>
              <select v-model="filters.projectId" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键字</span>
              <input v-model="filters.kw" class="ui-input pv-filter__ctrl" placeholder="人员 / 课程" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>人员</th>
              <th>主体</th>
              <th>项目 / 课程</th>
              <th class="pv-num">课时 × 费率</th>
              <th class="pv-num">税前</th>
              <th class="pv-num">代扣个税</th>
              <th class="pv-num">实付</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ p.personName }}</div>
                  <div class="pv-cell__sub">{{ p.id }} · {{ p.role }}</div>
                </div>
              </td>
              <td><UiTag :text="p.subject" :type="p.subject === '外部个人' ? 'primary' : p.subject === '培训机构' ? 'warning' : 'default'" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ p.projectId }}</div>
                  <div class="pv-cell__sub">{{ p.courseName }} · {{ p.classId }}</div>
                </div>
              </td>
              <td class="pv-num">
                {{ p.hours ? `${p.hours} × ${money0(p.rate)}` : '总额包干' }}
              </td>
              <td class="pv-num">{{ money(p.gross) }}</td>
              <td class="pv-num">
                <span v-if="p.tax" style="color: #cf1322">-{{ money(p.tax) }}</span>
                <span v-else>—</span>
                <div class="pv-cell__sub">{{ p.taxType }}</div>
              </td>
              <td class="pv-num pv-strong">{{ money(p.net) }}</td>
              <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button v-if="p.status === '待结算'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="pay(p)">确认</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(p)">{{ p.status === '已支付' ? '凭证' : p.status === '待班期结课' ? '查看' : '明细' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">没有符合条件的课酬记录</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailOpen" :title="current ? `课酬 ${current.id}` : '课酬明细'" size="lg">
      <div v-if="current" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">人员 / 主体</div><div class="ui-desc__value">{{ current.personName }} · {{ current.subject }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目 / 班期</div><div class="ui-desc__value">{{ current.projectId }} · {{ current.classId }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">课程</div><div class="ui-desc__value">{{ current.courseName }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">课时 × 费率</div><div class="ui-desc__value">{{ current.hours }} 课时 × {{ money0(current.rate) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">税前课酬</div><div class="ui-desc__value">{{ money(current.gross) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ current.tax ? money(current.tax) : '—' }} · {{ current.taxType }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">实付金额</div><div class="ui-desc__value">{{ money(current.net) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">支付信息</div><div class="ui-desc__value">{{ current.status }} · {{ current.paidAt || '未支付' }} · {{ current.payChannel }}</div></div>
      </div>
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
import StatStrip from '../components/StatStrip.vue'
import { useTrainingStore } from '@/stores/training'
import { tagType, money } from '../status'
import { toastOk } from '@/utils/toast'

const store = useTrainingStore()
const SUBJECTS = ['外部个人', '培训机构', '内部员工', '个体户']
const STATUS = ['已支付', '待结算', '待班期结课']

const filters = reactive({ subject: '', status: '', projectId: '', kw: '' })
const applied = reactive({ subject: '', status: '', projectId: '', kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  let list = store.payrolls.slice()
  if (applied.subject) list = list.filter((p) => p.subject === applied.subject)
  if (applied.status) list = list.filter((p) => p.status === applied.status)
  if (applied.projectId) list = list.filter((p) => p.projectId === applied.projectId)
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((p) => `${p.personName} ${p.courseName}`.toLowerCase().includes(k))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { subject: '', status: '', projectId: '', kw: '' })
  apply()
}
function money0(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN')}`
}

const statItems = computed(() => {
  const gross = store.payrolls.reduce((s, p) => s + p.gross, 0)
  const tax = store.payrolls.reduce((s, p) => s + p.tax, 0)
  const paid = store.payrolls.filter((p) => p.status === '已支付').reduce((s, p) => s + p.net, 0)
  const pending = store.payrolls.filter((p) => p.status !== '已支付').reduce((s, p) => s + p.net, 0)
  return [
    { label: '税前课酬合计', value: money(gross) },
    { label: '代扣个税', value: money(tax) },
    { label: '实付合计', value: money(paid) },
    { label: '待付金额', value: money(pending), tone: pending ? 'warn' : '' }
  ]
})

function pay(p) {
  store.payPayroll(p.id)
  toastOk('课酬已确认支付')
}
const detailOpen = ref(false)
const current = ref(null)
function openDetail(p) {
  current.value = p
  detailOpen.value = true
}
</script>
