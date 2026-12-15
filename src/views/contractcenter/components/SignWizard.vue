<template>
  <UiModal :model-value="modelValue" :title="current.stage === '待发起' ? '发起签署' : '重新发起签署'" size="lg" @update:model-value="emit('update:modelValue', $event)">
    <div class="sw-steps">
      <template v-for="(label, i) in stepLabels" :key="label">
        <div v-if="i" class="sw-steps__line" :class="{ 'is-done': step > i }"></div>
        <div class="sw-step" :class="{ 'is-on': step === i + 1, 'is-done': step > i + 1 }">
          <span class="sw-step__idx">{{ step > i + 1 ? '✓' : i + 1 }}</span>
          <span>{{ label }}</span>
        </div>
      </template>
    </div>

    <!-- 1. 选择合同 -->
    <template v-if="step === 1">
      <div class="sw-tip">仅「待发起」的合同可发起签署；发起前请确认合同基础信息与签署方式。</div>
      <div class="sw-picklist">
        <label v-for="c in candidates" :key="c.id" class="sw-pick" :class="{ 'is-on': selectedId === c.id }">
          <input v-model="selectedId" type="radio" :value="c.id" />
          <div class="sw-pick__main">
            <div class="sw-pick__title">{{ c.name }}</div>
            <div class="sw-pick__meta">
              <span>{{ c.code }}</span>
              <span>{{ c.bizType === 'biz' ? c.customer : `${c.empName} · ${c.dept}` }}</span>
              <span>{{ c.start }} ~ {{ c.end }}</span>
            </div>
          </div>
          <UiTag :text="c.bizType === 'biz' ? '商务合同' : '劳动合同'" type="outline" />
        </label>
        <div v-if="!candidates.length" class="pv-empty-cell">暂无可发起的合同</div>
      </div>
    </template>

    <!-- 2. 基本信息 -->
    <template v-else-if="step === 2">
      <div class="sw-section-title">{{ current.bizType === 'biz' ? '客户与合同基本信息' : '员工与合同基本信息' }}</div>
      <div class="sw-form">
        <template v-if="current.bizType === 'biz'">
          <div class="ui-field">
            <label class="ui-field__label">客户名称</label>
            <input class="ui-input" :value="current.customer" disabled />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">合同编号</label>
            <input class="ui-input pv-num" :value="current.code" disabled />
          </div>
          <div class="ui-field sw-span-2">
            <label class="ui-field__label">合同名称</label>
            <input class="ui-input" :value="current.name" disabled />
          </div>
        </template>
        <template v-else>
          <div class="ui-field">
            <label class="ui-field__label">员工姓名</label>
            <input class="ui-input" :value="current.empName" disabled />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">工号 / 身份证号</label>
            <input class="ui-input pv-num" :value="`${current.empNo || ''} · ${maskId(current.idCard)}`" disabled />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">部门 / 职务</label>
            <input class="ui-input" :value="`${current.dept || ''} · ${current.position || ''}`" disabled />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">合同编号</label>
            <input class="ui-input pv-num" :value="current.code" disabled />
            <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">系统自动生成</div>
          </div>
        </template>

        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">合同类型</label>
          <select v-model="form.type" class="ui-select">
            <option v-for="t in typeOptions" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">签约主体</label>
          <select v-model="form.entity" class="ui-select">
            <option v-for="e in CONTRACT_ENTITIES" :key="e" :value="e">{{ e }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">签署方式</label>
          <select v-model="form.way" class="ui-select">
            <option value="">请选择签署方式</option>
            <option v-for="w in SIGN_WAYS" :key="w" :value="w">{{ w }}</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">电子签走线上签署；纸质签打印后线下签署并回收</div>
        </div>
        <div v-if="form.way === '电子签'" class="ui-field">
          <label class="ui-field__label ui-field__label--required">电子签平台</label>
          <select v-model="form.signPlatform" class="ui-select">
            <option v-for="p in SIGN_PLATFORMS" :key="p" :value="p">{{ p }}</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">只列已对接授权的平台，发起时调用其开放接口</div>
        </div>
        <div v-if="form.way === '电子签'" class="ui-field">
          <label class="ui-field__label ui-field__label--required">签署有效期</label>
          <select v-model="form.signExpire" class="ui-select">
            <option v-for="e in SIGN_EXPIRES" :key="e" :value="e">{{ e }}</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">超期未签自动失效，可重新发起</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">是否使用合同模板</label>
          <select v-model="form.useTpl" class="ui-select">
            <option value="是">是</option>
            <option value="否">否</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">选择「否」需上传线下合同，且必须经法务审核</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">合同开始日期</label>
          <input v-model="form.start" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">合同结束日期</label>
          <input v-model="form.end" type="date" class="ui-input" />
        </div>
        <template v-if="current.bizType !== 'biz'">
          <div class="ui-field">
            <label class="ui-field__label">试用期开始</label>
            <input v-model="form.trialStart" type="date" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">试用期结束</label>
            <input v-model="form.trialEnd" type="date" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">基本薪资（元 / 月）</label>
            <input v-model="form.salary" type="number" min="0" class="ui-input" placeholder="用于合同薪资条款" />
          </div>
        </template>
        <template v-else>
          <div class="ui-field">
            <label class="ui-field__label">合同金额（元）</label>
            <input v-model="form.amount" type="number" min="0" class="ui-input" placeholder="合同含税总额" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">结算方式</label>
            <select v-model="form.settle" class="ui-select">
              <option>按月结算</option>
              <option>按项目节点结算</option>
              <option>按季度结算</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">业务负责人</label>
            <input v-model="form.owner" class="ui-input" placeholder="我方对接人" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">客户联系人</label>
            <input v-model="form.customerSigner" class="ui-input" placeholder="客户方签署人 / 联系人" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">联系电话</label>
            <input v-model="form.customerPhone" class="ui-input" placeholder="客户联系人电话" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">联系邮箱</label>
            <input v-model="form.customerEmail" class="ui-input" placeholder="用于发送合同与结算单" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">用印与签署顺序</label>
            <select v-model="form.sealOrder" class="ui-select">
              <option v-for="o in SEAL_ORDERS" :key="o" :value="o">{{ o }}</option>
            </select>
          </div>
        </template>
        <div class="ui-field sw-span-2">
          <label class="ui-field__label">备注</label>
          <input v-model="form.remark" class="ui-input" placeholder="选填" />
        </div>
      </div>
    </template>

    <!-- 3. 模板与合同 -->
    <template v-else-if="step === 3">
      <template v-if="form.useTpl === '是'">
        <div class="sw-section-title">选择合同模板</div>
        <div class="sw-tip">仅「审核通过且启用」的模板可被选用，其余模板在列表中置灰并标注原因。</div>
        <div class="sw-field sw-field--block">
          <span class="sw-label">合同模板</span>
          <select v-model="form.tplId" class="ui-select sw-full">
            <option value="">请选择已启用的模板…</option>
            <option v-for="x in tplList" :key="x.t.id" :value="String(x.t.id)" :disabled="!x.ok">
              {{ x.t.name }}（{{ x.t.type }} · {{ x.t.version }}）{{ x.ok ? '' : ` —— 不可用：${x.why}` }}
            </option>
          </select>
        </div>
        <div v-if="selectedTpl" class="sw-tpl-info">
          <button type="button" class="ui-btn ui-btn--default" @click="tplPreviewOpen = true">预览（按该员工数据填充）</button>
          <span class="ui-text--tertiary" style="font-size: 12px">
            {{ selectedTpl.name }} · {{ selectedTpl.version }} · 含变量 {{ bodyVars(selectedTpl.body).length }} 个{{ selectedTpl.needSeal ? ' · 需盖章' : ' · 无需盖章' }}
          </span>
        </div>
        <div v-else class="sw-tip">请先选择一个可用模板。</div>
        <div v-if="form.way === '电子签'" class="ui-alert ui-alert--info" style="margin-top: 12px">
          <span>电子签由第三方平台完成：发起时调用 {{ form.signPlatform || 'e签宝' }} 创建签署任务，{{ current.bizType === 'biz' ? '客户' : '员工' }}收短信后在线签署，签署结果由平台回调我方。</span>
        </div>
        <div v-else class="ui-alert ui-alert--warning" style="margin-top: 12px">
          <span>纸质签且使用模板：无需法务审核，发起后由人事打印纸质件、发放给{{ current.bizType === 'biz' ? '客户' : '员工' }}签署并回收。</span>
        </div>
      </template>

      <template v-else>
        <div class="sw-section-title">上传线下合同</div>
        <div class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
          <span>未使用模板时由人事上传已拟好的合同，必须先经法务审核才能进入签署环节；上传的合同无法自动做变量替换与条款校验，法务审核不通过时需重新上传。</span>
        </div>
        <div v-if="form.fileName" class="sw-file-card">
          <div>
            <UiTag text="已选择" type="success" />
            <span class="sw-file-name">{{ form.fileName }} · {{ form.fileSize || '1.2 MB' }} · {{ fileExt }}</span>
          </div>
          <button type="button" class="ui-btn ui-btn--link" @click="pickFile">重新选择</button>
        </div>
        <template v-else>
          <button type="button" class="ui-btn ui-btn--default" @click="pickFile">选择合同文件</button>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 6px">支持 .pdf / .doc / .docx，单个不超过 20 MB</div>
        </template>
        <input ref="fileRef" type="file" accept=".pdf,.doc,.docx" style="display: none" @change="onFilePicked" />
        <div v-if="form.way === '电子签'" class="sw-tip sw-tip--error" style="margin-top: 12px">
          电子签必须使用合同模板，不能仅上传线下合同。请返回上一步改用模板，或将签署方式改为纸质签。
        </div>
      </template>
    </template>

    <!-- 4. 确认并发起 -->
    <template v-else>
      <div class="sw-section-title">确认签署信息</div>
      <div class="sw-tip">确认无误后发起签署，发起后合同进入流转，可在签署列表与台账中查看。</div>
      <div class="sw-summary">
        <div class="sw-summary__row">
          <span>对手方</span>
          <b>{{ current.bizType === 'biz' ? current.customer : `${current.empName}（${current.empNo}）` }}</b>
        </div>
        <div class="sw-summary__row"><span>合同编号</span><b class="pv-num">{{ current.code }}</b></div>
        <div class="sw-summary__row"><span>合同类型</span><b>{{ form.type }}</b></div>
        <div class="sw-summary__row"><span>签约主体</span><b>{{ form.entity }}</b></div>
        <div class="sw-summary__row">
          <span>签署方式</span>
          <b>
            {{ form.way }}
            <template v-if="form.way === '电子签'">（{{ form.signPlatform }} · 有效期 {{ form.signExpire }}）</template>
            <template v-else-if="form.sealOrder">（{{ form.sealOrder }}）</template>
          </b>
        </div>
        <div class="sw-summary__row">
          <span>模板来源</span>
          <b>{{ form.useTpl === '是' ? (selectedTpl ? `${selectedTpl.name} · ${selectedTpl.version}` : '未选择模板') : `上传线下合同（${form.fileName || '—'}）` }}</b>
        </div>
        <div class="sw-summary__row"><span>合同期限</span><b class="pv-num">{{ form.start }} ~ {{ form.end }}</b></div>
        <template v-if="current.bizType !== 'biz'">
          <div class="sw-summary__row"><span>试用期</span><b class="pv-num">{{ form.trialStart || '—' }} ~ {{ form.trialEnd || '—' }}</b></div>
          <div class="sw-summary__row"><span>基本薪资</span><b>{{ form.salary ? `${Number(form.salary).toLocaleString('zh-CN')} 元 / 月` : '—' }}</b></div>
        </template>
        <template v-else>
          <div class="sw-summary__row"><span>合同金额</span><b>{{ form.amount !== '' ? `¥${Number(form.amount).toLocaleString('zh-CN')}` : '—' }}</b></div>
          <div class="sw-summary__row"><span>结算方式</span><b>{{ form.settle || '—' }}</b></div>
        </template>
        <div class="sw-summary__row"><span>后续节点</span><b>{{ nextStageText }}</b></div>
        <div v-if="form.remark" class="sw-summary__row"><span>备注</span><b>{{ form.remark }}</b></div>
      </div>
      <div v-if="form.useTpl === '否'" class="ui-alert ui-alert--warning" style="margin-top: 12px">
        <span>发起后合同进入「待法务审核」，法务审核通过才会流转到{{ current.bizType === 'biz' ? '客户' : '员工' }}签署；被驳回需重新上传合同。</span>
      </div>
      <div v-else-if="form.way === '电子签'" class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span>发起后调用 {{ form.signPlatform || 'e签宝' }} 创建签署任务并向{{ current.bizType === 'biz' ? '客户' : '员工' }}发送签署链接；签署完成后由平台回调、我方验签，再进入{{ current.bizType === 'biz' ? '我方盖章' : '企业盖章' }}。</span>
      </div>
      <div v-else class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span>发起后由人事打印纸质件、登记发放回收日期，回收盖章后上传扫描件归档。</span>
      </div>
    </template>

    <div class="sw-foot-note">
      第 {{ step }} / 4 步
      <template v-if="step >= 2">　签署方式：{{ form.way || '未选择' }}　{{ form.useTpl === '是' ? '使用模板' : '上传合同（需法务审核）' }}</template>
    </div>

    <template #footer>
      <div class="sw-foot">
        <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">取消</button>
        <div class="sw-foot__right">
          <button v-if="step > 1" type="button" class="ui-btn ui-btn--default" @click="step--">上一步</button>
          <button v-if="step < 4" type="button" class="ui-btn ui-btn--primary" @click="next">下一步</button>
          <button v-else type="button" class="ui-btn ui-btn--primary" @click="submit">确认发起</button>
        </div>
      </div>
    </template>

    <UiModal v-model="tplPreviewOpen" :title="`模板预览 · ${selectedTpl?.name || ''}`" size="lg">
      <div class="sw-tpl-preview-tags">
        <UiTag :text="selectedTpl?.type || ''" type="outline" />
        <UiTag :text="selectedTpl?.version || ''" type="outline" />
        <span class="ui-text--tertiary" style="font-size: 12px; margin-left: auto">变量已按本合同与员工数据填充，仅用于预览</span>
      </div>
      <div class="sw-tpl-preview" v-html="tplPreviewHtml"></div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="tplPreviewOpen = false">关闭</button>
      </template>
    </UiModal>
  </UiModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import {
  CONTRACT_ENTITIES, SEAL_ORDERS, SIGN_EXPIRES, SIGN_PLATFORMS, SIGN_WAYS,
  bodyVars, contractVarCtx, renderTemplateHtml, useContractStore
} from '@/stores/contracts'
import { toastErr, toastWarn } from '@/utils/toast'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  preselectId: { type: [Number, String], default: '' }
})
const emit = defineEmits(['update:modelValue', 'submit'])

const store = useContractStore()
const stepLabels = ['选择合同', '基本信息', '模板与合同', '确认并发起']
const LABOR_TYPES = ['固定期限劳动合同', '无固定期限劳动合同', '实习协议', '劳务协议', '保密协议', '竞业限制协议', '变更协议']
const BIZ_CONTRACT_TYPES = ['商务合同', '服务合同', '框架协议', '补充协议']

const step = ref(1)
const selectedId = ref('')
const tplPreviewOpen = ref(false)
const fileRef = ref(null)

const form = reactive({
  type: '', entity: '', way: '', signPlatform: 'e签宝', signExpire: '7 天',
  useTpl: '是', tplId: '', start: '', end: '', trialStart: '', trialEnd: '',
  salary: '', remark: '', business: '', amount: '', settle: '按月结算', owner: '',
  customerSigner: '', customerPhone: '', customerEmail: '', sealOrder: SEAL_ORDERS[0],
  file: '', fileName: '', fileSize: ''
})

function addMonths(dateStr, months) {
  const d = new Date(`${dateStr}T00:00:00`)
  const day = d.getDate()
  d.setMonth(d.getMonth() + months)
  if (d.getDate() < day) d.setDate(0)
  const p = (n) => (n < 10 ? '0' : '') + n
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function maskId(v) {
  const s = String(v || '')
  if (s.length < 10) return s || '—'
  return `${s.slice(0, 6)}********${s.slice(-4)}`
}

const candidates = computed(() => store.allContracts.filter((c) => c.stage === '待发起'))
const current = computed(() => store.find(selectedId.value) || {})
const typeOptions = computed(() => (current.value.bizType === 'biz' ? BIZ_CONTRACT_TYPES : LABOR_TYPES))
const selectedTpl = computed(() => store.templates.find((t) => t.id === Number(form.tplId)))
const fileExt = computed(() => {
  const ext = String(form.fileName || '').split('.').pop()
  return ext && ext !== form.fileName ? ext.toUpperCase() : '—'
})
const tplPreviewHtml = computed(() => renderTemplateHtml(selectedTpl.value?.body || '', contractVarCtx(current.value)))

const tplList = computed(() => {
  const prefer = current.value.bizType === 'biz' ? ['biz', 'common'] : ['labor', 'common']
  return store.templates
    .slice()
    .sort((a, b) => {
      const sa = (prefer.includes(a.scope) ? 0 : 2) + (a.auditStatus === '审核通过' && a.enableStatus === '启用' ? 0 : 1)
      const sb = (prefer.includes(b.scope) ? 0 : 2) + (b.auditStatus === '审核通过' && b.enableStatus === '启用' ? 0 : 1)
      return sa - sb || a.id - b.id
    })
    .map((t) => {
      const ok = t.auditStatus === '审核通过' && t.enableStatus === '启用'
      const why = t.auditStatus !== '审核通过' ? t.auditStatus : '已停用'
      return { t, ok, why }
    })
})

function pickDefaultTpl() {
  const prefer = current.value.bizType === 'biz' ? ['biz', 'common'] : ['labor', 'common']
  const okList = store.templates.filter((t) => t.auditStatus === '审核通过' && t.enableStatus === '启用')
  const pick = okList.find((t) => prefer.includes(t.scope)) || okList[0]
  form.tplId = pick ? String(pick.id) : ''
}

function loadCurrent() {
  const c = current.value
  if (!c.id) return
  form.type = c.type || (c.bizType === 'biz' ? '商务合同' : '固定期限劳动合同')
  form.entity = c.entity || CONTRACT_ENTITIES[0]
  form.way = c.way || ''
  form.signPlatform = c.signPlatform || 'e签宝'
  form.signExpire = c.signExpire ? `${c.signExpire} 天` : '7 天'
  form.useTpl = c.useTpl === false ? '否' : '是'
  form.tplId = c.tplId ? String(c.tplId) : ''
  form.start = c.start || ''
  form.end = c.end || ''
  form.trialStart = c.trialStart || c.start || ''
  form.trialEnd = c.trialEnd || (c.start ? addMonths(c.start, 3) : '')
  form.salary = c.salary !== undefined && c.salary !== '' ? c.salary : ''
  form.remark = c.remark || ''
  form.business = c.business || c.type || ''
  form.amount = c.amount !== undefined && c.amount !== null ? c.amount : ''
  form.settle = c.settle || '按月结算'
  form.owner = c.owner || '王芳'
  form.customerSigner = c.customerSigner || ''
  form.customerPhone = c.customerPhone || ''
  form.customerEmail = c.customerEmail || ''
  form.sealOrder = c.sealOrder || SEAL_ORDERS[0]
  form.fileName = c.fileName || c.file || ''
  form.fileSize = ''
  form.file = form.fileName
  if (form.useTpl === '是' && !form.tplId) pickDefaultTpl()
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    selectedId.value = props.preselectId || candidates.value[0]?.id || ''
    step.value = props.preselectId ? 2 : 1
    loadCurrent()
  }
)
watch(selectedId, (v) => {
  if (v) loadCurrent()
})

function pickFile() {
  fileRef.value?.click()
}
function onFilePicked(e) {
  const f = e.target.files?.[0]
  if (!f) return
  if (!/\.(pdf|doc|docx)$/i.test(f.name)) {
    toastErr('仅支持 .pdf / .doc / .docx 格式')
    e.target.value = ''
    return
  }
  if (f.size > 20 * 1024 * 1024) {
    toastErr('单个文件不能超过 20 MB')
    e.target.value = ''
    return
  }
  form.fileName = f.name
  form.file = f.name
  form.fileSize = `${Math.max(1, Math.round(f.size / 1024))} KB`
  e.target.value = ''
}

function validateBasic() {
  if (!form.way) return toastErr('请选择签署方式后再发起')
  if (form.way === '电子签') {
    if (!form.signPlatform) return toastErr('电子签必须先选择第三方签署平台')
    if (!form.signExpire) return toastErr('请选择签署有效期')
  }
  if (!form.start || !form.end) return toastErr('请填写合同开始与结束日期')
  if (form.start >= form.end) return toastErr('合同结束日期必须晚于开始日期')
  if (current.value.bizType !== 'biz' && form.trialStart && form.trialEnd && form.trialStart > form.trialEnd) {
    return toastErr('试用期结束日期不能早于开始日期')
  }
  if (current.value.bizType === 'biz' && form.amount !== '' && Number(form.amount) < 0) {
    return toastErr('合同金额不能为负数')
  }
  return true
}
function validateTpl() {
  if (form.useTpl === '是') {
    const t = selectedTpl.value
    if (!t) return toastErr('请选择一个「审核通过且启用」的合同模板')
    if (t.auditStatus !== '审核通过' || t.enableStatus !== '启用') {
      return toastErr('该模板当前不可用，请选择已审核通过并启用的模板')
    }
    return true
  }
  if (form.way === '电子签') {
    return toastErr('电子签必须使用合同模板；如走线下签署请把签署方式改为纸质签')
  }
  if (!form.fileName) return toastErr('请先上传线下合同文件')
  return true
}

function next() {
  if (step.value === 1) {
    if (!selectedId.value) return toastWarn('请选择要发起签署的合同')
    step.value = 2
    return
  }
  if (step.value === 2) {
    if (validateBasic() !== true) return
    step.value = 3
    return
  }
  if (step.value === 3) {
    if (validateTpl() !== true) return
    step.value = 4
  }
}

const nextStageText = computed(() => {
  if (form.useTpl === '否') {
    return current.value.bizType === 'biz'
      ? '待法务审核 → 待客户签署 → 待我方盖章 → 归档'
      : '待法务审核 → 待员工签署 → 待企业盖章 → 归档'
  }
  if (form.way === '电子签') {
    return current.value.bizType === 'biz' ? '待客户签署 → 待我方盖章 → 已归档' : '待员工签署 → 待企业盖章 → 已归档'
  }
  return current.value.bizType === 'biz'
    ? '待客户签署（打印发放并回收）→ 待我方盖章 → 待上传签署件 → 已归档'
    : '待员工签署（打印发放并回收）→ 待企业盖章 → 待上传签署文件 → 已归档'
})

function submit() {
  if (validateBasic() !== true) return
  if (validateTpl() !== true) return
  emit('submit', {
    id: selectedId.value,
    way: form.way,
    useTpl: form.useTpl === '是',
    tplName: form.useTpl === '是' ? selectedTpl.value?.name || '' : '',
    tplId: form.useTpl === '是' && selectedTpl.value ? selectedTpl.value.id : '',
    type: form.type,
    entity: form.entity,
    start: form.start,
    end: form.end,
    trialStart: form.trialStart,
    trialEnd: form.trialEnd,
    salary: form.salary,
    business: form.business,
    amount: form.amount,
    settle: form.settle,
    owner: form.owner,
    customerSigner: form.customerSigner,
    customerPhone: form.customerPhone,
    customerEmail: form.customerEmail,
    remark: form.remark,
    signPlatform: form.way === '电子签' ? form.signPlatform : '',
    signExpire: form.way === '电子签' ? form.signExpire : '',
    sealOrder: form.sealOrder,
    file: form.useTpl === '是' ? '' : form.fileName,
    fileName: form.useTpl === '是' ? '' : form.fileName
  })
}
</script>

<style scoped>
.sw-steps { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--divider-color); }
.sw-steps__line { flex: 1; min-width: 10px; height: 1px; background: var(--border); }
.sw-steps__line.is-done { background: var(--primary); }
.sw-step { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted-foreground); flex: none; }
.sw-step__idx { width: 20px; height: 20px; display: grid; place-items: center; font-size: 11px; border: 1px solid var(--border); border-radius: 50%; }
.sw-step.is-on { color: var(--primary); font-weight: 600; }
.sw-step.is-on .sw-step__idx { color: #fff; background: var(--primary); border-color: var(--primary); }
.sw-step.is-done { color: var(--primary); }
.sw-step.is-done .sw-step__idx { color: var(--primary); background: var(--palette-primary-1); border-color: var(--primary); }
.sw-tip { padding: 8px 10px; margin-bottom: 10px; font-size: 12px; line-height: 1.6; color: var(--muted-foreground); background: var(--palette-neutral-1); border-radius: 6px; }
.sw-tip--error { color: var(--palette-error-7); background: var(--palette-error-1); }
.sw-section-title { font-size: 13px; font-weight: 600; margin: 0 0 10px; padding-left: 8px; border-left: 3px solid var(--primary); }
.sw-picklist { display: flex; flex-direction: column; gap: 8px; max-height: 360px; overflow-y: auto; }
.sw-pick { display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer; border: 1px solid var(--border); border-radius: 8px; }
.sw-pick:hover { border-color: var(--palette-primary-5); }
.sw-pick.is-on { border-color: var(--primary); background: var(--palette-primary-1); }
.sw-pick input { accent-color: var(--primary); }
.sw-pick__main { flex: 1; min-width: 0; }
.sw-pick__title { font-size: 13px; font-weight: 500; }
.sw-pick__meta { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 3px; font-size: 12px; color: var(--muted-foreground); }
.sw-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 16px; }
.sw-span-2 { grid-column: span 2; }
.sw-field { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.sw-field--block { align-items: flex-start; flex-direction: column; gap: 6px; }
.sw-label { width: 110px; flex: none; font-size: 12px; color: var(--muted-foreground); }
.sw-full { width: 100%; }
.sw-tpl-info { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 4px; }
.sw-file-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border: 1px solid var(--card-border); border-radius: var(--radius); background: var(--card); }
.sw-file-name { margin-left: 8px; font-size: 13px; }
.sw-summary { padding: 4px 0; }
.sw-summary__row { display: flex; align-items: flex-start; gap: 16px; padding: 8px 0; font-size: 13px; border-bottom: 1px solid var(--divider-color); }
.sw-summary__row span { width: 96px; flex: none; color: var(--muted-foreground); }
.sw-summary__row:last-child { border-bottom: 0; }
.sw-foot-note { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--divider-color); font-size: 12px; color: var(--muted-foreground); }
.sw-foot { display: flex; align-items: center; width: 100%; gap: 8px; }
.sw-foot__right { display: flex; gap: 8px; margin-left: auto; }
.sw-tpl-preview-tags { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
.sw-tpl-preview { max-height: 52vh; overflow: auto; padding: 16px 18px; font-size: 13px; line-height: 2; white-space: pre-wrap; border: 1px solid var(--card-border); border-radius: var(--radius); background: #fff; }
.sw-tpl-preview :deep(.ct-var-miss) { color: var(--palette-error-6); background: var(--palette-error-1); padding: 0 3px; border-radius: 3px; }
@media (max-width: 720px) {
  .sw-form { grid-template-columns: 1fr; }
  .sw-span-2 { grid-column: span 1; }
}
</style>
