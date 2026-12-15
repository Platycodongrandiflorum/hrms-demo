<template>
  <div>
    <PageHead title="培训需求">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建需求</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">来源层级</span>
              <select v-model="filters.source1" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option value="客户来源">客户来源</option>
                <option value="内部来源">内部来源</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">来源细分</span>
              <select v-model="filters.source2" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="s in SOURCES" :key="s" :value="s">{{ s }}</option>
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
              <span class="pv-filter__label">关键字</span>
              <input v-model="filters.kw" class="ui-input pv-filter__ctrl" placeholder="需求号 / 项目 / 内容" @keyup.enter="apply" />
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
              <th>需求号 / 依据</th>
              <th>所属项目</th>
              <th>来源</th>
              <th>客户 / 点位</th>
              <th>培训内容</th>
              <th class="pv-num">人数 / 已取证</th>
              <th>要求完成</th>
              <th>计费方向</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in pageRows" :key="n.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ n.id }}</div>
                  <div class="pv-cell__sub">{{ n.docNo || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ n.projectId || '未挂项目' }}</div>
                  <div class="pv-cell__sub">{{ n.projectId ? projectName(n.projectId) : '' }}</div>
                </div>
              </td>
              <td><UiTag :text="n.source1 === '客户来源' ? '客户' : '内部'" type="default" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ n.client || '本公司' }}</div>
                  <div class="pv-cell__sub">{{ n.site }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ n.content }}</div>
                  <div class="pv-cell__sub">{{ certName(n.certCode) }}</div>
                </div>
              </td>
              <td class="pv-num">
                {{ n.headcount }}
                <div class="pv-cell__sub">已取 {{ n.filled }} · {{ certPct(n) }}</div>
              </td>
              <td>{{ n.due }}</td>
              <td><UiTag :text="n.dir === '客户付费' ? `客户 ¥${n.price}/人` : n.dir" :type="n.dir === '客户付费' ? 'primary' : 'default'" /></td>
              <td><UiTag :text="n.status" :type="tagType(n.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button v-if="n.status === '待排班'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openSchedule(n)">排班</button>
                  <button v-if="n.status === '已排班'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(n)">查看班期</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(n)">详情</button>
                  <button v-if="!['已完成', '已取消'].includes(n.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openClose(n)">关闭</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="10" class="pv-empty-cell">没有符合条件的培训需求</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建培训需求" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">所属项目</span>
          <select v-model="form.projectId" class="ui-select" @change="syncProject">
            <option value="">请选择培训项目</option>
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">来源</span>
          <select v-model="form.source1" class="ui-select">
            <option value="客户来源">客户来源</option>
            <option value="内部来源">内部来源</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">培训内容</span>
          <input v-model="form.content" class="ui-input" placeholder="如：客服岗前培训（二期）" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">课程</span>
          <select v-model="form.courseId" class="ui-select">
            <option v-for="c in store.courses" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">人数</span>
          <input v-model="form.headcount" type="number" min="1" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">要求完成</span>
          <input v-model="form.due" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计费方向</span>
          <select v-model="form.dir" class="ui-select" @change="syncPrice">
            <option value="客户付费">客户付费</option>
            <option value="含在服务费">含在服务费</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">客户单价</span>
          <input v-model="form.price" type="number" class="ui-input" :disabled="form.dir !== '客户付费'" />
        </label>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">创建需求</button>
      </template>
    </UiModal>

    <UiModal v-model="scheduleOpen" :title="scheduleNeed ? `排班 · ${scheduleNeed.id}` : '排班'" size="lg">
      <div v-if="scheduleNeed" class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">课程</span>
          <select v-model="sc.courseId" class="ui-select">
            <option v-for="c in store.courses" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">讲师</span>
          <select v-model="sc.instructorId" class="ui-select">
            <option v-for="i in store.instructors" :key="i.id" :value="i.id">{{ i.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">开始日期</span>
          <input v-model="sc.start" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结束日期</span>
          <input v-model="sc.end" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计划人数</span>
          <input v-model="sc.planned" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">培训地点</span>
          <input v-model="sc.site" class="ui-input" />
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="scheduleOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitSchedule">创建班期</button>
      </template>
    </UiModal>

    <UiModal v-model="detailOpen" :title="detail ? `需求 ${detail.id}` : '需求详情'" size="lg">
      <div v-if="detail" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ detail.source1 }} / {{ detail.source2 }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value">{{ detail.projectId || '未挂项目' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户 / 点位</div><div class="ui-desc__value">{{ detail.client || '本公司' }} · {{ detail.site }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">培训内容</div><div class="ui-desc__value">{{ detail.content }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人数 / 已取证</div><div class="ui-desc__value">{{ detail.headcount }} 人 / {{ detail.filled }} 人</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">要求完成</div><div class="ui-desc__value">{{ detail.due }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ detail.dir }}{{ detail.price ? ` · 客户 ${money(detail.price)}/人` : '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="detail.status" :type="tagType(detail.status)" /></div></div>
      </div>
      <div v-if="detail && detail.classIds.length" class="pv-table-wrap pv-table-wrap--fit" style="margin-top: 16px">
        <table class="ui-table">
          <thead><tr><th>班期号</th><th>课程</th><th>起止</th><th class="pv-num">报名 / 计划</th><th>状态</th></tr></thead>
          <tbody>
            <tr v-for="cid in detail.classIds" :key="cid">
              <td>{{ cid }}</td>
              <td>{{ courseName(store.classById(cid)?.courseId) }}</td>
              <td>{{ store.classById(cid)?.start }} ~ {{ store.classById(cid)?.end }}</td>
              <td class="pv-num">{{ store.classById(cid)?.enrolled }} / {{ store.classById(cid)?.planned }}</td>
              <td><UiTag :text="store.classById(cid)?.status" :type="tagType(store.classById(cid)?.status)" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button v-if="detail && detail.status === '待排班'" type="button" class="ui-btn ui-btn--primary" @click="detailOpen = false; openSchedule(detail)">去排班</button>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="closeOpen" title="关闭培训需求" size="sm">
      <p style="margin: 0">关闭后该需求不再参与排班，确认关闭 {{ closeTarget?.id }}？</p>
      <label class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label">关闭原因</span>
        <input v-model="closeReason" class="ui-input" />
      </label>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="closeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="submitClose">确认关闭</button>
      </template>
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
import { tagType, money, todayStr } from '../status'
import { toastOk } from '@/utils/toast'

const store = useTrainingStore()
const STATUS = ['待排班', '已排班', '已完成', '已取消']
const SOURCES = ['培训方案服务项', '派遣方案服务项', '外包方案服务项', '年度计划', '客户增补（变更单）']

const filters = reactive({ source1: '', source2: '', status: '', kw: '' })
const applied = reactive({ source1: '', source2: '', status: '', kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  let list = store.needs.slice()
  if (applied.source1) list = list.filter((n) => n.source1 === applied.source1)
  if (applied.source2) list = list.filter((n) => n.source2 === applied.source2)
  if (applied.status) list = list.filter((n) => n.status === applied.status)
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((n) => `${n.id} ${n.projectId} ${n.content}`.toLowerCase().includes(k))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { source1: '', source2: '', status: '', kw: '' })
  apply()
}
function projectName(id) {
  return store.projectById(id)?.name || ''
}
function certName(code) {
  return store.certifyType(code)?.name || '—'
}
function certPct(n) {
  return n.headcount ? `${((n.filled / n.headcount) * 100).toFixed(1)}%` : '0%'
}

const statItems = computed(() => {
  const pending = store.needs.filter((n) => n.status === '待排班').length
  const scheduled = store.needs.filter((n) => n.status === '已排班').length
  const total = store.needs.reduce((s, n) => s + n.headcount, 0)
  const filled = store.needs.reduce((s, n) => s + n.filled, 0)
  return [
    { label: '待排班', value: `${pending}<span style="font-size:12px;font-weight:400"> 条</span>`, tone: pending ? 'warn' : '' },
    { label: '已排班', value: `${scheduled}<span style="font-size:12px;font-weight:400"> 条</span>` },
    { label: '需求人数', value: `${total}<span style="font-size:12px;font-weight:400"> 人</span>` },
    { label: '已完成取证', value: `${filled}<span style="font-size:12px;font-weight:400"> 人</span>` }
  ]
})

const createOpen = ref(false)
const err = ref('')
const form = reactive({ projectId: '', source1: '客户来源', source2: '培训方案服务项', content: '', courseId: 'C01', headcount: 30, due: todayStr(), dir: '客户付费', price: 380 })

function openCreate() {
  Object.assign(form, { projectId: '', source1: '客户来源', source2: '培训方案服务项', content: '', courseId: 'C01', headcount: 30, due: todayStr(), dir: '客户付费', price: 380 })
  err.value = ''
  createOpen.value = true
}
function syncProject() {
  const p = store.projectById(form.projectId)
  if (!p) return
  form.source1 = p.bizType === '内部培训' ? '内部来源' : '客户来源'
  form.source2 = p.bizType === '内部培训' ? '年度计划' : `${p.bizType === '劳务派遣' ? '派遣' : p.bizType === '外包服务' ? '外包' : '培训'}方案服务项`
  form.dir = p.bizType === '内部培训' ? '含在服务费' : form.dir
  syncPrice()
}
function syncPrice() {
  const course = store.courseById(form.courseId)
  if (form.dir === '含在服务费') form.price = 0
  else if (!form.price) form.price = course?.price || 380
}
function submitCreate() {
  if (!form.projectId) {
    err.value = '需求必须挂在一个培训项目下'
    return
  }
  if (!form.content.trim()) {
    err.value = '请填写培训内容'
    return
  }
  store.addNeed({
    ...form,
    client: store.projectById(form.projectId)?.customer || '',
    site: store.projectById(form.projectId)?.site || '',
    planId: store.projectById(form.projectId)?.planId || '',
    docNo: store.projectById(form.projectId)?.planItemId || '',
    priceSnapshot: `${form.price} 元/人`
  })
  createOpen.value = false
  toastOk('培训需求已创建')
  page.value = 1
}

const scheduleOpen = ref(false)
const scheduleNeed = ref(null)
const sc = reactive({ courseId: 'C01', instructorId: 'I01', start: todayStr(), end: todayStr(), planned: 30, site: '' })
function openSchedule(n) {
  scheduleNeed.value = n
  Object.assign(sc, {
    courseId: n.courseId || 'C01',
    instructorId: 'I01',
    start: todayStr(),
    end: todayStr(),
    planned: n.headcount,
    site: n.site
  })
  scheduleOpen.value = true
}
function submitSchedule() {
  const n = scheduleNeed.value
  const project = store.projectById(n.projectId)
  store.addClass({
    projectId: n.projectId,
    planItemId: n.planItemId,
    courseId: sc.courseId,
    needId: n.id,
    client: n.client,
    site: sc.site,
    start: sc.start,
    end: sc.end,
    instructorId: sc.instructorId,
    planned: sc.planned,
    dir: n.dir,
    price: n.price,
    status: '报名中'
  })
  scheduleOpen.value = false
  toastOk(`已为 ${n.id} 创建班期`)
  if (project) page.value = 1
}

const detailOpen = ref(false)
const detail = ref(null)
function openDetail(n) {
  detail.value = n
  detailOpen.value = true
}
function courseName(id) {
  return store.courseById(id)?.name || '—'
}

const closeOpen = ref(false)
const closeTarget = ref(null)
const closeReason = ref('客户取消')
function openClose(n) {
  closeTarget.value = n
  closeReason.value = '客户取消'
  closeOpen.value = true
}
function submitClose() {
  store.closeNeed(closeTarget.value.id, closeReason.value || '客户取消')
  closeOpen.value = false
  toastOk('培训需求已关闭')
}
</script>
