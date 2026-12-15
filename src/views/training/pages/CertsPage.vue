<template>
  <div>
    <PageHead title="证书与资质">
      <button v-if="tab === 'list'" type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 外部录入证书</button>
      <button v-else type="button" class="ui-btn ui-btn--primary" @click="openTypeCreate">＋ 新建证书类型</button>
    </PageHead>

    <div class="page-tabs">
      <span class="page-tab" :class="{ 'is-on': tab === 'list' }" @click="tab = 'list'">证书台账（按人）</span>
      <span class="page-tab" :class="{ 'is-on': tab === 'dict' }" @click="tab = 'dict'">证书类型字典</span>
    </div>

    <template v-if="tab === 'list'">
      <StatStrip :items="statItems" />

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body" style="padding-bottom: 12px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">证书类型</span>
                <select v-model="filters.certCode" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                  <option value="">全部</option>
                  <option v-for="t in store.certTypes" :key="t.code" :value="t.code">{{ t.name }}</option>
                </select>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                  <option value="">全部</option>
                  <option v-for="s in STATUS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
              <label class="ui-check" style="padding-bottom: 7px">
                <input v-model="filters.soon" type="checkbox" @change="apply" />
                <span class="ui-check__box"></span>
                <span>仅看 60 天内到期</span>
              </label>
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
                <th>证书编号</th>
                <th>持有人</th>
                <th>证书类型</th>
                <th>发证机构</th>
                <th>发证 / 到期</th>
                <th class="pv-num">剩余</th>
                <th>来源 / 办理</th>
                <th>核验</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in pageRows" :key="c.id">
                <td class="pv-strong">{{ c.certNo || '待生成' }}</td>
                <td>{{ c.name }}</td>
                <td>{{ c.certName }}</td>
                <td>{{ c.issuer }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ c.issue || '—' }}</div>
                    <div class="pv-cell__sub">{{ c.expire || '长期' }}</div>
                  </div>
                </td>
                <td class="pv-num" :style="remain(c) < 0 ? 'color:#cf1322' : remain(c) <= 60 ? 'color:#d46b08' : ''">
                  {{ remainText(c) }}
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ c.source }}</div>
                    <div class="pv-cell__sub">{{ c.obtainMode }} · {{ c.feeBearer }}承担</div>
                  </div>
                </td>
                <td><UiTag :text="c.verify" :type="c.verify === '已核验' ? 'success' : 'default'" /></td>
                <td><UiTag :text="state(c)" :type="tagType(state(c))" /></td>
                <td>
                  <div class="pv-ops">
                    <button v-if="c.status === '待发证'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="issue(c)">发证</button>
                    <template v-else-if="!['已作废', '已过期'].includes(state(c))">
                      <button v-if="c.verify !== '已核验'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="verify(c)">核验</button>
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="voidCert(c)">作废</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="10" class="pv-empty-cell">没有符合条件的证书</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else>
      <StatStrip :items="typeStatItems" />
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        证书类型是主数据：有效期、复审周期、是否必须核验、是否允许外部录入都在这里配置；台账里的到期日由「发证日 + 有效期」自动算出，改类型不回溯已发证书。
      </div>
      <div class="ui-card">
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>编码</th>
                <th>证书名称</th>
                <th>类别</th>
                <th>默认发证机构</th>
                <th class="pv-num">有效期(月)</th>
                <th class="pv-num">复审(月)</th>
                <th>核验要求</th>
                <th>外部录入</th>
                <th class="pv-num">在用证书</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in store.certTypes" :key="t.code">
                <td class="pv-strong">{{ t.code }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ t.name }}</div>
                    <div class="pv-cell__sub">{{ t.note || '—' }}</div>
                  </div>
                </td>
                <td>
                  <UiTag :text="t.category" :type="t.category === '准入类' ? 'danger' : t.category === '内部证' ? 'primary' : 'default'" />
                </td>
                <td>{{ t.issuer || '—' }}</td>
                <td class="pv-num">{{ t.validMonths || '长期' }}</td>
                <td class="pv-num">{{ t.reviewMonths || '—' }}</td>
                <td><UiTag :text="t.needVerify ? '必须核验' : '不需核验'" :type="t.needVerify ? 'warning' : 'default'" /></td>
                <td><UiTag :text="t.allowExternal ? '允许' : '禁止'" :type="t.allowExternal ? 'success' : 'default'" /></td>
                <td class="pv-num">{{ usedCount(t.code) }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openTypeEdit(t)">编辑</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <UiModal v-model="typeOpen" :title="typeEditing ? '编辑证书类型' : '新建证书类型'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">编码</span>
          <input v-model="typeForm.code" class="ui-input" :readonly="typeEditing" placeholder="如 ELEC" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">证书名称</span>
          <input v-model="typeForm.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">类别</span>
          <select v-model="typeForm.category" class="ui-select">
            <option>准入类</option><option>水平评价类</option><option>内部证</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">默认发证机构</span>
          <input v-model="typeForm.issuer" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">有效期（月，0=长期）</span>
          <input v-model.number="typeForm.validMonths" type="number" min="0" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">复审周期（月，0=不复审）</span>
          <input v-model.number="typeForm.reviewMonths" type="number" min="0" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">必须核验编号</span>
          <select v-model="typeForm.needVerify" class="ui-select">
            <option :value="false">否</option>
            <option :value="true">是（准入类建议开启）</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">允许外部录入</span>
          <select v-model="typeForm.allowExternal" class="ui-select">
            <option :value="false">否</option>
            <option :value="true">是（健康证这类个人自办）</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: 1 / -1">
          <span class="ui-field__label">说明</span>
          <input v-model="typeForm.note" class="ui-input" />
        </label>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 12px">
        内部证的证书名称必须含「培训合格」，不得使用「资格证」表述；改有效期不回溯已发证书的到期日。
      </div>
      <p v-if="typeErr" class="ui-field__error" style="margin-top: 8px">{{ typeErr }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="typeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitType">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="createOpen" title="外部录入证书" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">持有人</span>
          <input v-model="form.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">证书类型</span>
          <select v-model="form.certCode" class="ui-select">
            <option v-for="t in store.certTypes" :key="t.code" :value="t.code">{{ t.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">证书编号</span>
          <input v-model="form.certNo" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">发证机构</span>
          <input v-model="form.issuer" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">发证日期</span>
          <input v-model="form.issue" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">到期日期</span>
          <input v-model="form.expire" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">办理方式</span>
          <select v-model="form.obtainMode" class="ui-select">
            <option>个人自办</option><option>企业统办</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">费用承担</span>
          <select v-model="form.feeBearer" class="ui-select">
            <option>个人</option><option>我方</option>
          </select>
        </label>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">录入</button>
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
import { tagType, todayStr } from '../status'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useTrainingStore()
const STATUS = ['有效', '临期', '已过期', '待发证', '已作废']
const tab = ref('list')
const filters = reactive({ certCode: '', status: '', soon: false })
const applied = reactive({ certCode: '', status: '', soon: false })
const page = ref(1)
const size = ref(10)

function remain(c) {
  if (!c.expire) return 9999
  const a = new Date(c.expire)
  const b = new Date(todayStr())
  return Math.round((a - b) / 86400000)
}
function state(c) {
  if (['已作废', '待发证'].includes(c.status)) return c.status
  const d = remain(c)
  if (d < 0) return '已过期'
  if (d <= 60) return '临期'
  return '有效'
}
function remainText(c) {
  if (c.status === '待发证') return '—'
  if (!c.expire) return '长期'
  const d = remain(c)
  return d < 0 ? `已过期 ${Math.abs(d)} 天` : `${d} 天`
}

const filtered = computed(() => {
  let list = store.certs.slice()
  if (applied.certCode) list = list.filter((c) => c.certCode === applied.certCode)
  if (applied.status) list = list.filter((c) => state(c) === applied.status)
  if (applied.soon) list = list.filter((c) => remain(c) >= 0 && remain(c) <= 60)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { certCode: '', status: '', soon: false })
  apply()
}

const statItems = computed(() => {
  const count = (s) => store.certs.filter((c) => state(c) === s).length
  return [
    { label: '有效', value: `${count('有效')}<span style="font-size:12px;font-weight:400"> 张</span>`, tone: 'success' },
    { label: '60 天内到期', value: `${count('临期')}<span style="font-size:12px;font-weight:400"> 张</span>`, tone: 'warn' },
    { label: '已过期', value: `${count('已过期')}<span style="font-size:12px;font-weight:400"> 张</span>`, tone: 'danger' },
    { label: '待发证', value: `${count('待发证')}<span style="font-size:12px;font-weight:400"> 张</span>` }
  ]
})

const usedCount = (code) => store.certs.filter((c) => c.certCode === code && c.status !== '已作废').length
const typeStatItems = computed(() => {
  const t = store.certTypes
  const c = (cat) => t.filter((x) => x.category === cat).length
  return [
    { label: '证书类型', value: `${t.length}<span style="font-size:12px;font-weight:400"> 种</span>`, tone: 'primary' },
    { label: '准入类', value: `${c('准入类')}<span style="font-size:12px;font-weight:400"> 种</span>`, tone: 'warn' },
    { label: '水平评价类', value: `${c('水平评价类')}<span style="font-size:12px;font-weight:400"> 种</span>` },
    { label: '内部证', value: `${c('内部证')}<span style="font-size:12px;font-weight:400"> 种</span>` }
  ]
})

const typeOpen = ref(false)
const typeEditing = ref(false)
const typeErr = ref('')
const typeForm = reactive({
  code: '', name: '', category: '内部证', issuer: '本公司',
  validMonths: 12, reviewMonths: 0, needVerify: false, allowExternal: false, note: ''
})
const typeEditCode = ref('')
function openTypeCreate() {
  Object.assign(typeForm, {
    code: '', name: '新证书类型', category: '内部证', issuer: '本公司',
    validMonths: 12, reviewMonths: 0, needVerify: false, allowExternal: false, note: ''
  })
  typeEditing.value = false
  typeEditCode.value = ''
  typeErr.value = ''
  typeOpen.value = true
}
function openTypeEdit(t) {
  Object.assign(typeForm, {
    code: t.code, name: t.name, category: t.category, issuer: t.issuer,
    validMonths: t.validMonths, reviewMonths: t.reviewMonths,
    needVerify: !!t.needVerify, allowExternal: !!t.allowExternal, note: t.note || ''
  })
  typeEditing.value = true
  typeEditCode.value = t.code
  typeErr.value = ''
  typeOpen.value = true
}
function submitType() {
  const code = String(typeForm.code || '').trim().toUpperCase()
  const name = String(typeForm.name || '').trim()
  typeErr.value = ''
  if (!code) { typeErr.value = '请填写编码'; return }
  if (!name) { typeErr.value = '请填写证书名称'; return }
  if (!typeEditing.value && store.certTypes.some((x) => x.code === code)) {
    typeErr.value = '该编码已存在'
    return
  }
  if (!typeEditing.value && typeForm.category === '内部证' && name.indexOf('合格') < 0) {
    typeErr.value = '内部证名称须含「培训合格」，避免与职业资格证混淆'
    return
  }
  const payload = {
    code, name, category: typeForm.category,
    issuer: typeForm.issuer || '—',
    validMonths: Number(typeForm.validMonths) || 0,
    reviewMonths: Number(typeForm.reviewMonths) || 0,
    needVerify: !!typeForm.needVerify,
    allowExternal: !!typeForm.allowExternal,
    note: typeForm.note || ''
  }
  if (typeEditing.value) {
    store.updateCertType(typeEditCode.value, payload)
    toastOk('证书类型已更新')
  } else {
    if (!store.addCertType(payload)) { typeErr.value = '该编码已存在'; return }
    toastOk('证书类型已创建')
  }
  typeOpen.value = false
}

const createOpen = ref(false)
const err = ref('')
const form = reactive({ name: '', certCode: 'HEALTH', certNo: '', issuer: '', issue: todayStr(), expire: '', obtainMode: '个人自办', feeBearer: '个人' })
function openCreate() {
  Object.assign(form, { name: '', certCode: 'HEALTH', certNo: '', issuer: '', issue: todayStr(), expire: '', obtainMode: '个人自办', feeBearer: '个人' })
  err.value = ''
  createOpen.value = true
}
function submitCreate() {
  if (!form.name.trim()) {
    err.value = '请填写持有人'
    return
  }
  store.addCert({ ...form, status: '有效', verify: '—', source: '外部录入' })
  createOpen.value = false
  toastOk('证书已录入')
}
function verify(c) {
  store.verifyCert(c.id)
  toastOk('证书已核验')
}
function voidCert(c) {
  store.voidCert(c.id)
  toastWarn('证书已作废')
}
function issue(c) {
  store.issueCert(c.id)
  toastOk('证书已发证')
}
</script>
