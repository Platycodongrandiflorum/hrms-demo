<template>
  <div>
    <PageHead title="量表与工具库">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('量表清单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">新增量表</button>
    </PageHead>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <input v-model="filters.kw" class="ui-input pv-filter__ctrl" style="width: 220px" placeholder="搜索编码 / 量表名" @keyup.enter="apply" />
            <div class="pv-filter">
              <span class="pv-filter__label">供应商</span>
              <select v-model="filters.vendor" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="v in vendors" :key="v" :value="v">{{ v }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <select v-model="filters.type" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>在用</option><option>临期</option><option>停用</option>
              </select>
            </div>
          </div>
          <span class="pv-count">共 {{ filtered.length }} 条</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>编码</th>
              <th>量表</th>
              <th>供应商</th>
              <th>类型</th>
              <th>报告级别</th>
              <th class="pv-num">采购价</th>
              <th>授权有效期</th>
              <th>合规</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in pageRows" :key="s.code">
              <td class="pv-strong">{{ s.code }}</td>
              <td>{{ s.name }}</td>
              <td>{{ s.vendor }}</td>
              <td>{{ s.type }}</td>
              <td>{{ s.level }}</td>
              <td class="pv-num">{{ money0(s.vendPrice) }}</td>
              <td>{{ s.term }}</td>
              <td><UiTag text="需单独同意" type="warning" /></td>
              <td><UiTag :text="s.status" :type="tagType(s.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(s)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="toggle(s)">{{ s.enabled ? '停用' : '启用' }}</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openEdit(s)">编辑</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="10" class="pv-empty-cell">没有符合条件的量表</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formOpen" :title="editing ? `编辑量表 · ${form.code}` : '新增量表'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">量表编码</span>
          <input v-model="form.code" class="ui-input" :disabled="editing" placeholder="如：OPQ32r" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">量表名称</span>
          <input v-model="form.name" class="ui-input" placeholder="如：职业性格问卷 OPQ32r" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">供应商</span>
          <select v-model="form.vendor" class="ui-select">
            <option v-for="v in VENDORS" :key="v" :value="v">{{ v }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">类型</span>
          <select v-model="form.type" class="ui-select">
            <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">报告级别</span>
          <select v-model="form.level" class="ui-select">
            <option>Standard</option><option>Manager Report</option><option>Leadership Report</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">采购价（元/人次）</span>
          <input v-model="form.vendPrice" type="number" class="ui-input" :disabled="editing" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">授权开始</span>
          <input v-model="form.termStart" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">授权结束</span>
          <input v-model="form.termEnd" type="date" class="ui-input" />
        </label>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitForm">{{ editing ? '保存' : '新增' }}</button>
      </template>
    </UiModal>

    <UiModal v-model="detailOpen" :title="current ? `量表 ${current.code}` : '量表详情'" size="lg">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">量表名称</div><div class="ui-desc__value">{{ current.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商 / 类型</div><div class="ui-desc__value">{{ current.vendor }} · {{ current.type }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">报告级别</div><div class="ui-desc__value">{{ current.level }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">采购价 / 状态</div><div class="ui-desc__value">{{ money0(current.vendPrice) }} · {{ current.status }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">授权有效期</div><div class="ui-desc__value">{{ current.term }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合规</div><div class="ui-desc__value">需单独同意</div></div>
        </div>
        <p class="sub-title">授权批次</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 16px">
          <table class="ui-table">
            <thead><tr><th>批次</th><th class="pv-num">购入</th><th class="pv-num">剩余</th><th>到期日</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="b in scaleBatches" :key="b.id">
                <td>{{ b.id }}</td><td class="pv-num">{{ b.total }}</td><td class="pv-num">{{ b.left }}</td>
                <td>{{ b.due }}</td><td><UiTag :text="b.status" :type="tagType(b.status)" /></td>
              </tr>
              <tr v-if="!scaleBatches.length"><td colspan="5" class="pv-empty-cell">暂无授权批次</td></tr>
            </tbody>
          </table>
        </div>
        <p class="sub-title">在用项目</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>项目号</th><th>项目</th><th>客户</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="p in scaleProjects" :key="p.id">
                <td>{{ p.id }}</td><td>{{ p.name }}</td>
                <td>{{ customerName(p.customerId) }}</td>
                <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
              </tr>
              <tr v-if="!scaleProjects.length"><td colspan="4" class="pv-empty-cell">暂无在用项目</td></tr>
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
import { tagType, money0 } from '../status'
import { toastOk } from '@/utils/toast'

const store = useAssessmentStore()
const TYPES = ['性格', '能力', '360', '技能', '岗位']
const VENDORS = ['SHL', '倍智', '北森']

const filters = reactive({ kw: '', vendor: '', type: '', status: '' })
const applied = reactive({ kw: '', vendor: '', type: '', status: '' })
const page = ref(1)
const size = ref(10)
const vendors = computed(() => [...new Set(store.scales.map((s) => s.vendor))])
const filtered = computed(() => {
  let list = store.scales.slice()
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((s) => `${s.code} ${s.name}`.toLowerCase().includes(k))
  }
  if (applied.vendor) list = list.filter((s) => s.vendor === applied.vendor)
  if (applied.type) list = list.filter((s) => s.type === applied.type)
  if (applied.status) list = list.filter((s) => s.status === applied.status)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() {
  Object.assign(applied, filters)
  page.value = 1
}

const formOpen = ref(false)
const editing = ref(false)
const err = ref('')
const form = reactive({ code: '', name: '', vendor: 'SHL', type: '能力', level: 'Standard', vendPrice: 100, termStart: '', termEnd: '' })
function openCreate() {
  editing.value = false
  Object.assign(form, { code: '', name: '', vendor: 'SHL', type: '能力', level: 'Standard', vendPrice: 100, termStart: '', termEnd: '' })
  err.value = ''
  formOpen.value = true
}
function openEdit(s) {
  editing.value = true
  const [start, end] = String(s.term || '').split('~').map((x) => x.trim())
  Object.assign(form, { code: s.code, name: s.name, vendor: s.vendor, type: s.type, level: s.level, vendPrice: s.vendPrice, termStart: start || '', termEnd: end || '' })
  err.value = ''
  formOpen.value = true
}
function submitForm() {
  if (!form.code.trim() || !form.name.trim()) {
    err.value = '请填写量表编码与名称'
    return
  }
  if (!form.termStart || !form.termEnd) {
    err.value = '请选择授权有效期'
    return
  }
  if (editing.value) {
    store.updateScale(form.code, {
      name: form.name.trim(),
      vendor: form.vendor,
      type: form.type,
      level: form.level,
      term: `${form.termStart} ~ ${form.termEnd}`
    })
    toastOk('量表已更新')
  } else {
    if (store.scaleByCode(form.code.trim())) {
      err.value = '量表编码已存在'
      return
    }
    store.addScale({
      code: form.code.trim(),
      name: form.name.trim(),
      vendor: form.vendor,
      type: form.type,
      level: form.level,
      vendPrice: form.vendPrice,
      term: `${form.termStart} ~ ${form.termEnd}`
    })
    toastOk('量表已新增')
  }
  formOpen.value = false
}

function toggle(s) {
  store.toggleScale(s.code)
  toastOk(s.enabled ? '量表已启用' : '量表已停用')
}

const detailOpen = ref(false)
const current = ref(null)
const scaleBatches = computed(() => (current.value ? store.batchesOfScale(current.value.code) : []))
const scaleProjects = computed(() =>
  current.value ? store.projects.filter((p) => (p.scales || []).includes(current.value.code)) : []
)
const customerName = (id) => store.customerById(id)?.short || '—'
function openDetail(s) {
  current.value = s
  detailOpen.value = true
}
</script>

<style scoped>
.pv-count {
  margin-left: auto;
  font-size: 13px;
  color: #8c8c8c;
}
.sub-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #262626;
}
</style>
