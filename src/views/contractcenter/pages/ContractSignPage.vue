<template>
  <div>
    <PageHead title="合同签署">
      <button type="button" class="ui-btn ui-btn--default" :disabled="!selected.length" @click="openBatch">
        批量发起{{ selected.length ? `（${selected.length}）` : '' }}
      </button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openWizard()">＋ 发起签署</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-tabs cs-tabs">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          class="ui-tabs__tab"
          :aria-selected="tab === t.key"
          @click="switchTab(t.key)"
        >{{ t.label }}（{{ countOf(t) }}）</button>
      </div>
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">合同类型</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.bizType" class="ui-select">
                  <option value="">全部类型</option>
                  <option value="labor">劳动合同</option>
                  <option value="biz">商务合同</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">合同编号</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.code" class="ui-input" placeholder="如 HT-2026-0012" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">对手方</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.party" class="ui-input" placeholder="姓名 / 工号 / 客户名称" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.stage" class="ui-select">
                  <option value="">全部状态</option>
                  <option v-for="s in STAGE_OPTIONS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">签署方式</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.way" class="ui-select">
                  <option value="">全部方式</option>
                  <option v-for="w in SIGN_WAYS" :key="w" :value="w">{{ w }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="query">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 40px">
                <input type="checkbox" class="cs-check" :checked="allPicked" :disabled="!pickableRows.length" @change="toggleAll" />
              </th>
              <th style="width: 96px">合同编号</th>
              <th style="width: 132px">合同名称</th>
              <th style="width: 80px">合同类型</th>
              <th style="width: 136px">对手方</th>
              <th style="width: 150px">签约主体</th>
              <th style="width: 164px">合同期限</th>
              <th style="width: 112px">签署状态</th>
              <th style="width: 70px">签署方式</th>
              <th style="width: 152px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td>
                <input
                  v-if="c.stage === '待发起' && c.bizType === 'labor'"
                  v-model="selected"
                  type="checkbox"
                  class="cs-check"
                  :value="c.id"
                  title="勾选后可批量发起"
                />
                <input v-else type="checkbox" class="cs-check" disabled title="仅劳动合同的「待发起」可批量发起" />
              </td>
              <td class="pv-num cs-strong cs-nowrap">{{ c.code }}</td>
              <td class="cs-name" :title="c.name">{{ c.name }}</td>
              <td><UiTag :text="c.bizType === 'biz' ? '商务合同' : '劳动合同'" type="outline" /></td>
              <td class="cs-ellipsis" :title="partyName(c)">{{ partyName(c) }}</td>
              <td class="cs-nowrap cs-ellipsis" :title="c.entity">{{ c.entity }}</td>
              <td class="pv-num cs-nowrap">{{ c.start }} ~ {{ c.end }}</td>
              <td><UiTag :text="stageText(c)" :type="stageTone(c.stage)" /></td>
              <td>
                <UiTag v-if="c.way" :text="c.way" type="outline" />
                <span v-else class="cs-muted">—</span>
              </td>
              <td>
                <div class="pv-ops cs-ops">
                  <button v-if="c.stage === '待发起'" type="button" class="ui-btn ui-btn--link" @click="openWizard(c)">去签署</button>
                  <button v-else-if="c.stage === '待法务审核'" type="button" class="ui-btn ui-btn--link" @click="openAudit(c)">法务审核</button>
                  <button v-else-if="c.stage === '审核驳回'" type="button" class="ui-btn ui-btn--link" @click="resubmit(c)">重新上传合同</button>
                  <button v-else-if="c.stage === '待员工签署'" type="button" class="ui-btn ui-btn--link" @click="partyAction(c)">
                    {{ c.way === '电子签' ? (c.signTaskId ? '刷新签署状态' : '发起电子签署') : '登记纸质签署' }}
                  </button>
                  <button v-else-if="c.stage === '待企业盖章'" type="button" class="ui-btn ui-btn--link" @click="sealAction(c)">
                    {{ c.bizType === 'biz' ? '我方盖章' : '企业盖章' }}
                  </button>
                  <button v-else-if="c.stage === '待上传签署文件'" type="button" class="ui-btn ui-btn--link" @click="uploadAction(c)">上传签署件并归档</button>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="openDetail(c)">查看归档</button>
                  <button v-if="c.stage !== '已归档'" type="button" class="ui-btn ui-btn--link" @click="openDetail(c)">详情</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="10"><div class="pv-empty-cell">暂无签署任务</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <SignWizard v-model="wizardOpen" :preselect-id="wizardPreselect" @submit="submitWizard" />
    <ContractDetail v-model="detailOpen" :contract="current" />

    <UiModal v-model="auditOpen" title="法务审核">
      <div class="cs-audit-info">
        <b>{{ auditTarget.name }}</b>
        <span>{{ auditTarget.code }} · {{ auditTarget.bizType === 'biz' ? auditTarget.customer : auditTarget.empName }}</span>
        <div v-if="auditTarget.useTpl === false" class="cs-muted">未使用模板，上传文件：{{ auditTarget.file || '—' }}</div>
      </div>
      <div class="cs-audit-field">
        <span class="cs-label">审核结果</span>
        <div class="ui-segmented">
          <button type="button" :aria-selected="auditPass" @click="auditPass = true">审核通过</button>
          <button type="button" :aria-selected="!auditPass" @click="auditPass = false">审核驳回</button>
        </div>
      </div>
      <div v-if="!auditPass" class="ui-field">
        <label class="ui-field__label ui-field__label--required">驳回原因</label>
        <textarea v-model="auditReason" class="ui-textarea" rows="3" placeholder="请填写驳回原因"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="auditOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAudit">提交审核</button>
      </template>
    </UiModal>

    <UiModal v-model="batchOpen" title="批量发起签署" size="lg">
      <div class="cs-batch-tip">已选择 {{ selected.length }} 份劳动合同，将按统一参数发起签署。</div>
      <div class="cs-audit-field">
        <span class="cs-label">签署方式</span>
        <div class="ui-segmented">
          <button v-for="w in SIGN_WAYS" :key="w" type="button" :aria-selected="batchWay === w" @click="batchWay = w">{{ w }}</button>
        </div>
      </div>
      <div class="cs-audit-field">
        <span class="cs-label">合同模板</span>
        <select v-model="batchTplId" class="ui-select cs-batch-select">
          <option value="">请选择审核通过且启用的模板</option>
          <option v-for="t in laborTplOptions" :key="t.id" :value="t.id">{{ t.name }} · {{ t.version }}</option>
        </select>
      </div>
      <div v-if="!laborTplOptions.length" class="cs-muted">暂无可用模板，请先到「合同模板」完成审核并启用。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitBatch">确认发起</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import SignWizard from '../components/SignWizard.vue'
import ContractDetail from '../components/ContractDetail.vue'
import { SIGN_WAYS, STAGE_OPTIONS, useContractStore } from '@/stores/contracts'
import { stageText, stageTone } from '@/stores/contracts'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const store = useContractStore()

const tabs = [
  { key: 'all', label: '全部', match: () => true },
  { key: 'pending', label: '待发起', match: (c) => c.stage === '待发起' },
  { key: 'audit', label: '待法务审核', match: (c) => c.stage === '待法务审核' || c.stage === '审核驳回' },
  { key: 'signing', label: '签署中', match: (c) => ['待员工签署', '待企业盖章', '待上传签署文件'].includes(c.stage) },
  { key: 'archived', label: '已归档', match: (c) => c.stage === '已归档' }
]
const tab = ref('all')
const filters = reactive({ bizType: '', code: '', party: '', stage: '', way: '' })
const applied = reactive({ bizType: '', code: '', party: '', stage: '', way: '' })
const page = ref(1)
const size = ref(10)

const activeTab = computed(() => tabs.find((t) => t.key === tab.value) || tabs[0])
const filtered = computed(() => {
  let list = store.allContracts.filter(activeTab.value.match)
  const f = applied
  if (f.bizType) list = list.filter((c) => c.bizType === f.bizType)
  if (f.code) list = list.filter((c) => c.code.includes(f.code))
  if (f.party) {
    list = list.filter((c) =>
      String(c.bizType === 'biz' ? c.customer : `${c.empName}${c.empNo}`).includes(f.party)
    )
  }
  if (f.stage) list = list.filter((c) => c.stage === f.stage)
  if (f.way) list = list.filter((c) => c.way === f.way)
  return list.slice().sort((a, b) => (a.createTime < b.createTime ? 1 : a.createTime > b.createTime ? -1 : 0))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function countOf(t) {
  return store.allContracts.filter(t.match).length
}
function switchTab(key) {
  tab.value = key
  page.value = 1
  selected.value = []
}
function query() {
  Object.assign(applied, filters)
  page.value = 1
  selected.value = []
}
function reset() {
  Object.assign(filters, { bizType: '', code: '', party: '', stage: '', way: '' })
  query()
}
watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})

// 批量选择
const selected = ref([])
const pickableRows = computed(() => pageRows.value.filter((c) => c.stage === '待发起' && c.bizType === 'labor'))
const allPicked = computed(() => pickableRows.value.length > 0 && pickableRows.value.every((c) => selected.value.includes(c.id)))
function toggleAll(e) {
  if (e.target.checked) {
    selected.value = [...new Set([...selected.value, ...pickableRows.value.map((c) => c.id)])]
  } else {
    const ids = pickableRows.value.map((c) => c.id)
    selected.value = selected.value.filter((id) => !ids.includes(id))
  }
}

// 发起向导
const wizardOpen = ref(false)
const wizardPreselect = ref('')
function openWizard(c) {
  wizardPreselect.value = c ? c.id : ''
  wizardOpen.value = true
}
function submitWizard(payload) {
  const c = store.startSign(payload.id, payload)
  wizardOpen.value = false
  selected.value = []
  if (!c) return
  toastOk(
    c.stage === '待法务审核'
      ? `已提交签署并发起法务审核：${c.bizType === 'biz' ? c.customer : c.empName}`
      : `已发起签署：${c.bizType === 'biz' ? c.customer : c.empName}，进入「${stageText(c)}」`
  )
}

// 法务审核
const auditOpen = ref(false)
const auditTarget = ref({})
const auditPass = ref(true)
const auditReason = ref('')
function openAudit(c) {
  auditTarget.value = c
  auditPass.value = true
  auditReason.value = ''
  auditOpen.value = true
}
function submitAudit() {
  if (!auditPass.value && !auditReason.value.trim()) return toastWarn('请填写驳回原因')
  store.auditContract(auditTarget.value.id, auditPass.value, auditReason.value.trim())
  auditOpen.value = false
  toastOk(auditPass.value ? '审核通过，等待对手方签署' : '已驳回')
}

function partyName(c) {
  return c.bizType === 'biz' ? c.customer : `${c.empName}（${c.empNo}）`
}

function resubmit(c) {
  store.updateContract(c.id, { stage: '待发起', way: '', rejectReason: '' })
  openWizard(c)
}

async function partyAction(c) {
  if (c.way === '电子签' && !c.signTaskId) {
    store.createSignTask(c.id)
    toastOk(c.bizType === 'biz' ? '已发起电子签署，等待客户签署' : '已发起电子签署，等待员工签署')
    return
  }
  if (c.way === '电子签') {
    try {
      await ElMessageBox.confirm('确认已获取平台签署回调，对手方已完成签署？', '刷新签署状态', {
        confirmButtonText: '确认', cancelButtonText: '取消'
      })
      store.partySigned(c.id)
      toastOk('签署状态已更新')
    } catch {}
    return
  }
  try {
    await ElMessageBox.confirm(`确认已回收${c.bizType === 'biz' ? '客户' : '员工'}签署的纸质合同？`, '登记纸质签署', {
      confirmButtonText: '确认', cancelButtonText: '取消'
    })
    store.partySigned(c.id)
    toastOk('纸质签署已登记')
  } catch {}
}

async function sealAction(c) {
  if (c.way !== '纸质签' && c.signState !== '已回调') {
    toastErr('电子签尚未收到第三方回调（或验签未通过），不能盖章归档；请先在签署列表点「刷新签署状态」')
    return
  }
  try {
    await ElMessageBox.confirm(`确认完成${c.bizType === 'biz' ? '我方' : '企业'}盖章？`, '用印确认', {
      confirmButtonText: '确认盖章', cancelButtonText: '取消'
    })
    store.seal(c.id)
    toastOk('盖章完成，请上传签署件')
  } catch {}
}

async function uploadAction(c) {
  try {
    const { value } = await ElMessageBox.prompt('请输入签署件文件名', '上传签署件并归档', {
      confirmButtonText: '归档', cancelButtonText: '取消',
      inputValue: `${c.name}_签署件.pdf`,
      inputValidator: (v) => (v && v.trim() ? true : '请输入文件名')
    })
    store.archive(c.id, value.trim())
    toastOk('合同已归档')
  } catch {}
}

// 详情
const detailOpen = ref(false)
const current = ref({})
function openDetail(c) {
  current.value = c
  detailOpen.value = true
}

// 批量发起
const batchOpen = ref(false)
const batchWay = ref('电子签')
const batchTplId = ref('')
const laborTplOptions = computed(() =>
  store.templates.filter((t) => t.auditStatus === '审核通过' && t.enableStatus === '启用' && (t.scope === 'labor' || t.scope === 'common'))
)
function openBatch() {
  if (!selected.value.length) return toastWarn('请先勾选待发起的劳动合同')
  batchWay.value = '电子签'
  batchTplId.value = laborTplOptions.value[0]?.id || ''
  batchOpen.value = true
}
function submitBatch() {
  if (!batchTplId.value) return toastWarn('请选择合同模板')
  if (batchWay.value === '电子签' && !batchTplId.value) return toastWarn('电子签必须使用合同模板')
  const tpl = store.templates.find((t) => t.id === Number(batchTplId.value))
  const ids = [...selected.value]
  ids.forEach((id) => store.startSign(id, { way: batchWay.value, useTpl: true, tplName: tpl.name }))
  batchOpen.value = false
  selected.value = []
  toastOk(`已发起 ${ids.length} 份合同的签署`)
}
</script>

<style scoped>
.cs-tabs { padding: 0 16px; }
.ui-table { table-layout: fixed; }
.cs-check { width: 15px; height: 15px; accent-color: var(--primary); }
.cs-strong { font-weight: 600; }
.cs-name { line-height: 1.55; }
.cs-nowrap { white-space: nowrap; }
.cs-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-ops .ui-btn--link { padding: 0; }
.cs-ops { gap: 6px; flex-wrap: nowrap; }
.cs-muted { font-size: 12px; color: var(--muted-foreground); }
.cs-audit-info { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; font-size: 13px; }
.cs-audit-info span { font-size: 12px; color: var(--muted-foreground); }
.cs-audit-field { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.cs-label { width: 84px; flex: none; font-size: 12px; color: var(--muted-foreground); }
.cs-batch-tip { padding: 8px 10px; margin-bottom: 14px; font-size: 12px; color: var(--muted-foreground); background: var(--palette-neutral-1); border-radius: 6px; }
.cs-batch-select { flex: 1; }
</style>
