<template>
  <div>
    <PageHead title="学员库">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建学员</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">人员来源</span>
              <select v-model="filters.origin" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="o in ORIGINS" :key="o" :value="o">{{ o }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">持证情况</span>
              <select v-model="filters.cert" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option value="有效">有效</option>
                <option value="临期">临期</option>
                <option value="过期">过期</option>
                <option value="无证">无证</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option value="正常">正常</option>
                <option value="冻结">冻结</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键字</span>
              <input v-model="filters.kw" class="ui-input pv-filter__ctrl" placeholder="姓名 / 身份证 / 手机" @keyup.enter="apply" />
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
              <th>学员 / 身份证</th>
              <th>来源</th>
              <th>城市</th>
              <th class="pv-num">班期数</th>
              <th class="pv-num">结业</th>
              <th>持证</th>
              <th>最近班期</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ p.name }} <span style="font-weight: 400; color: #8c8c8c">{{ p.gender }}</span></div>
                  <div class="pv-cell__sub pv-num">{{ p.idNo }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ p.origin }}</div>
                  <div class="pv-cell__sub pv-num">{{ p.phone }}</div>
                </div>
              </td>
              <td>{{ p.city }}</td>
              <td class="pv-num">{{ info(p).classCount }}</td>
              <td class="pv-num">{{ info(p).finished }}</td>
              <td>
                <UiTag v-for="c in info(p).certTags" :key="c.text" :text="c.text" :type="c.type" style="margin-right: 4px" />
                <span v-if="!info(p).certTags.length" style="color: #8c8c8c">无证</span>
              </td>
              <td class="pv-num">{{ info(p).latest || '—' }}</td>
              <td><UiTag :text="p.status" :type="p.status === '正常' ? 'success' : 'error'" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openArchive(p)">档案</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openEdit(p)">编辑</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">没有符合条件的学员</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formOpen" :title="editing ? '编辑学员' : '新建学员'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">姓名</span>
          <input v-model="form.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">性别</span>
          <select v-model="form.gender" class="ui-select">
            <option>男</option><option>女</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">身份证号</span>
          <input v-model="form.idNo" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">手机号</span>
          <input v-model="form.phone" class="ui-input" placeholder="138****0000" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">人员来源</span>
          <select v-model="form.origin" class="ui-select">
            <option v-for="o in ORIGINS" :key="o" :value="o">{{ o }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">城市</span>
          <input v-model="form.city" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">状态</span>
          <select v-model="form.status" class="ui-select">
            <option value="正常">正常</option>
            <option value="冻结">冻结</option>
          </select>
        </label>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitForm">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="archiveOpen" :title="current ? `学员档案 · ${current.name}` : '学员档案'" size="xl">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">身份证号</div><div class="ui-desc__value pv-num">{{ current.idNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value pv-num">{{ current.phone }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源 / 城市</div><div class="ui-desc__value">{{ current.origin }} · {{ current.city }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ current.status }}</div></div>
        </div>
        <p class="pv-section__title">培训记录</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 16px">
          <table class="ui-table">
            <thead><tr><th>班期</th><th>课程</th><th>日期</th><th>结论</th><th>证书</th></tr></thead>
            <tbody>
              <tr v-for="(h, i) in current.history" :key="i">
                <td>{{ h.classId || '—' }}</td>
                <td>{{ h.course }}</td>
                <td>{{ h.date }}</td>
                <td>{{ h.conclusion }}</td>
                <td>{{ h.certNo || '—' }}</td>
              </tr>
              <tr v-if="!current.history.length"><td colspan="5" class="pv-empty-cell">暂无培训记录</td></tr>
            </tbody>
          </table>
        </div>
        <p class="pv-section__title">持有证书</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>证书编号</th><th>证书类型</th><th>发证机构</th><th>发证 / 到期</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="c in certsOf(current)" :key="c.id">
                <td>{{ c.certNo || '待生成' }}</td>
                <td>{{ c.certName }}</td>
                <td>{{ c.issuer }}</td>
                <td>{{ c.issue || '—' }} / {{ c.expire || '长期' }}</td>
                <td><UiTag :text="c.status" :type="tagType(c.status)" /></td>
              </tr>
              <tr v-if="!certsOf(current).length"><td colspan="5" class="pv-empty-cell">暂无证书</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="archiveOpen = false">关闭</button></template>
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
import { tagType } from '../status'
import { toastOk } from '@/utils/toast'

const store = useTrainingStore()
const ORIGINS = ['客户学员', '招聘候选人', '待上岗人员', '内部员工']

const filters = reactive({ origin: '', cert: '', status: '', kw: '' })
const applied = reactive({ origin: '', cert: '', status: '', kw: '' })
const page = ref(1)
const size = ref(10)

function info(p) {
  const enrolls = store.enrolls.filter((e) => e.name === p.name)
  const classIds = [...new Set(enrolls.map((e) => e.classId))]
  const finished = enrolls.filter((e) => e.conclusion === '通过' || e.status === '已结业').length
  const certs = store.certs.filter((c) => c.name === p.name && !['已作废', '待发证'].includes(c.status))
  const valid = certs.filter((c) => c.status === '有效').length
  const soon = certs.filter((c) => c.status === '临期').length
  const expired = certs.filter((c) => c.status === '已过期').length
  const certTags = []
  if (valid) certTags.push({ text: `有效 ${valid}`, type: 'success' })
  if (soon) certTags.push({ text: `临期 ${soon}`, type: 'warning' })
  if (expired) certTags.push({ text: `过期 ${expired}`, type: 'error' })
  const last = enrolls
    .map((e) => store.classById(e.classId))
    .filter(Boolean)
    .sort((a, b) => (b.start || '').localeCompare(a.start || ''))[0]
  return {
    classCount: classIds.length,
    finished,
    certTags,
    certState: valid ? '有效' : soon ? '临期' : expired ? '过期' : '无证',
    latest: last ? `${last.id} · ${last.start}` : ''
  }
}

const filtered = computed(() => {
  let list = store.persons.slice()
  if (applied.origin) list = list.filter((p) => p.origin === applied.origin)
  if (applied.status) list = list.filter((p) => p.status === applied.status)
  if (applied.cert) list = list.filter((p) => info(p).certState === applied.cert)
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((p) => `${p.name} ${p.idNo} ${p.phone}`.toLowerCase().includes(k))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { origin: '', cert: '', status: '', kw: '' })
  apply()
}

const statItems = computed(() => {
  const total = store.persons.length
  const training = store.persons.filter((p) => info(p).classCount > 0).length
  const valid = store.persons.filter((p) => info(p).certTags.some((t) => t.text.startsWith('有效'))).length
  const warn = store.persons.filter((p) => info(p).certTags.some((t) => t.text.startsWith('临期') || t.text.startsWith('过期'))).length
  return [
    { label: '学员总数', value: `${total}<span style="font-size:12px;font-weight:400"> 人</span>` },
    { label: '在培', value: `${training}<span style="font-size:12px;font-weight:400"> 人</span>`, tone: 'primary' },
    { label: '持有效证', value: `${valid}<span style="font-size:12px;font-weight:400"> 人</span>`, tone: 'success' },
    { label: '证照预警', value: `${warn}<span style="font-size:12px;font-weight:400"> 人</span>`, tone: 'danger' }
  ]
})

const formOpen = ref(false)
const editing = ref(null)
const err = ref('')
const form = reactive({ name: '', gender: '男', idNo: '', phone: '', origin: '客户学员', city: '北京', status: '正常' })
function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', gender: '男', idNo: '', phone: '', origin: '客户学员', city: '北京', status: '正常' })
  err.value = ''
  formOpen.value = true
}
function openEdit(p) {
  editing.value = p
  Object.assign(form, { name: p.name, gender: p.gender, idNo: p.idNo, phone: p.phone, origin: p.origin, city: p.city, status: p.status })
  err.value = ''
  formOpen.value = true
}
function submitForm() {
  if (!form.name.trim() || !form.idNo.trim()) {
    err.value = '请填写姓名与身份证号'
    return
  }
  if (editing.value) store.updatePerson(editing.value.id, { ...form })
  else store.addPerson({ ...form })
  formOpen.value = false
  toastOk(editing.value ? '学员信息已更新' : '学员已创建')
}

const archiveOpen = ref(false)
const current = ref(null)
function openArchive(p) {
  current.value = p
  archiveOpen.value = true
}
function certsOf(p) {
  return store.certs.filter((c) => c.name === p.name)
}
</script>
