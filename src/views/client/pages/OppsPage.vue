<template>
  <div>
    <PageHead title="商机资源库">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        录入商机
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入企业名称" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">销售人员</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.owner" class="ui-select" @change="apply">
                  <option value="">全部销售</option>
                  <option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option>
                  <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 条商机</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>企业名称</th>
              <th>行业 / 地区</th>
              <th>规模</th>
              <th>需求关键词</th>
              <th>来源渠道</th>
              <th>联系人 / 方式</th>
              <th>销售人员 / 创建人</th>
              <th>跟进</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="opp in pageRows" :key="opp.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ opp.company }}</div>
                  <div class="pv-cell__sub pv-num">建 {{ opp.created }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div>{{ opp.industry }}</div>
                  <div class="pv-cell__sub">{{ opp.city }}</div>
                </div>
              </td>
              <td class="pv-num">{{ opp.scale }}</td>
              <td>
                <span v-for="k in opp.keywords" :key="k" class="ui-tag ui-tag--outline" style="margin: 0 4px 4px 0">{{ k }}</span>
              </td>
              <td>{{ opp.source }}</td>
              <td>
                <div class="pv-cell">
                  <div>{{ opp.contact || '—' }}</div>
                  <div class="pv-cell__sub pv-num">{{ opp.phone || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div>{{ opp.owner }}</div>
                  <div class="pv-cell__sub">建：{{ opp.creator }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-num">{{ opp.followCount }} 次</div>
                  <div class="pv-cell__sub pv-num">{{ opp.followTime || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <UiTag :text="opp.status" :type="tagOf(opp.status)" />
                  <div v-if="opp.status === '无效' && opp.invalidReason" class="pv-cell__sub">{{ opp.invalidReason }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <template v-if="opp.status !== '已转客户' && opp.status !== '无效'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openFollow(opp)">跟进</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openConvert(opp)">转客户</button>
                  </template>
                  <template v-if="opp.status === '待跟进' || opp.status === '跟进中'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openSink(opp)">沉淀</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="openInvalid(opp)">无效</button>
                  </template>
                  <template v-if="opp.status === '无效'">
                    <button type="button" class="ui-btn ui-btn--link" @click="restore(opp)">恢复</button>
                  </template>
                  <template v-if="opp.status === '已转客户'">
                    <button v-if="customerOf(opp)" type="button" class="ui-btn ui-btn--link" @click="viewCustomer(opp)">查看客户</button>
                  </template>
                  <button v-if="opp.status !== '已转客户'" type="button" class="ui-btn ui-btn--link" @click="openEdit(opp)">编辑</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="10"><div class="pv-empty-cell">没有符合条件的商机</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formOpen" :title="formMode === 'new' ? '录入商机' : '编辑商机'" :sub="formMode === 'edit' ? form.company : '手工录入的商机会直接进入资源库，状态为待跟进'" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">企业名称</label>
          <input v-model="form.company" class="ui-input" :class="{ 'ui-input--error': errors.company }" placeholder="企业全称" />
          <div v-if="errors.company" class="ui-field__error">{{ errors.company }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">行业</label>
          <select v-model="form.industry" class="ui-select">
            <option v-for="i in INDUSTRIES" :key="i" :value="i">{{ i }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">地区</label>
          <select v-model="form.city" class="ui-select">
            <option v-for="c in CITIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">规模</label>
          <select v-model="form.scale" class="ui-select">
            <option v-for="s in SCALES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">来源渠道</label>
          <select v-model="form.source" class="ui-select">
            <option v-for="s in LEAD_SOURCES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">联系人</label>
          <input v-model="form.contact" class="ui-input" :class="{ 'ui-input--error': errors.contact }" placeholder="对接人姓名" />
          <div v-if="errors.contact" class="ui-field__error">{{ errors.contact }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">联系方式</label>
          <input v-model="form.phone" class="ui-input" :class="{ 'ui-input--error': errors.phone }" placeholder="11 位手机号" />
          <div v-if="errors.phone" class="ui-field__error">{{ errors.phone }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">销售人员</label>
          <select v-model="form.owner" class="ui-select">
            <option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">需求关键词</label>
          <input v-model="form.keywords" class="ui-input" placeholder="多个关键词用顿号分隔" />
          <div class="ui-field__help">用于列表筛选与匹配</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="form.remark" class="ui-textarea" rows="3" placeholder="需求背景、预算、决策链等"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveForm">{{ formMode === 'new' ? '录入商机' : '保存修改' }}</button>
      </template>
    </UiModal>

    <UiModal v-model="followOpen" title="跟进商机" :sub="followTarget.company" size="xl">
      <div class="pv-form-grid pv-form-grid--1">
        <div class="ui-desc" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">企业名称</div><div class="ui-desc__value">{{ followTarget.company }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">联系人</div><div class="ui-desc__value">{{ followTarget.contact || '—' }}　{{ followTarget.phone || '' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">当前状态</div><div class="ui-desc__value"><UiTag :text="followTarget.status || ''" :type="tagOf(followTarget.status)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">销售人员</div><div class="ui-desc__value">{{ followTarget.owner }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ followTarget.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">累计跟进</div><div class="ui-desc__value">{{ followTarget.followCount || 0 }} 次</div></div>
        </div>
        <div class="pv-section__title">跟进记录</div>
        <div v-if="followHistory.length" class="follow-list">
          <div v-for="(f, i) in followHistory" :key="i" class="follow-item">
            <div class="follow-item__head">
              <span class="pv-strong">{{ f.way }} · {{ f.result }}</span>
              <span class="pv-cell__sub pv-num">{{ f.time }} · {{ f.by }}</span>
            </div>
            <div class="follow-item__body">{{ f.content }}</div>
            <div v-if="f.next" class="pv-cell__sub">下次跟进：{{ f.next }}</div>
          </div>
        </div>
        <div v-else class="pv-empty-cell">暂无跟进记录</div>

        <div class="pv-section__title" style="margin-top: 12px">新增跟进</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">跟进方式</label>
            <select v-model="follow.way" class="ui-select">
              <option v-for="w in FOLLOW_WAYS" :key="w" :value="w">{{ w }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">跟进状态</label>
            <select v-model="follow.result" class="ui-select">
              <option v-for="r in FOLLOW_RESULTS" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">下次跟进时间</label>
            <input v-model="follow.next" type="datetime-local" class="ui-input" />
          </div>
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">跟进内容</label>
            <textarea v-model="follow.content" class="ui-textarea" :class="{ 'ui-input--error': followError }" rows="4" placeholder="记录客户诉求、下一步动作与承诺事项"></textarea>
            <div v-if="followError" class="ui-field__error">{{ followError }}</div>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="followOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveFollow">保存跟进</button>
      </template>
    </UiModal>

    <UiModal v-model="convertOpen" :title="formMode === 'convert' ? '转为客户' : '编辑客户'" :sub="formMode === 'convert' ? target.company : ''" size="lg">
      <div class="info-banner" style="margin-bottom: 12px">由商机转入，公司信息已带入；请补充统一社会信用代码与联系人信息。</div>
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">公司名称</label>
          <input v-model="custForm.name" class="ui-input" :class="{ 'ui-input--error': custErrors.name }" placeholder="营业执照上的企业全称" />
          <div v-if="custErrors.name" class="ui-field__error">{{ custErrors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">统一社会信用代码</label>
          <input v-model="custForm.code" class="ui-input" :class="{ 'ui-input--error': custErrors.code }" placeholder="18 位字母数字" />
          <div v-if="custErrors.code" class="ui-field__error">{{ custErrors.code }}</div>
          <div v-else class="ui-field__help">唯一，用于查重与开票</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">客户简称</label>
          <input v-model="custForm.shortName" class="ui-input" placeholder="列表与单据中的显示名" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">城市</label>
          <select v-model="custForm.city" class="ui-select"><option v-for="c in CITIES" :key="c" :value="c">{{ c }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">行业</label>
          <select v-model="custForm.industry" class="ui-select"><option v-for="i in INDUSTRIES" :key="i" :value="i">{{ i }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">规模</label>
          <select v-model="custForm.scale" class="ui-select"><option v-for="sc in SCALES" :key="sc" :value="sc">{{ sc }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">联系人</label>
          <input v-model="custForm.contact" class="ui-input" :class="{ 'ui-input--error': custErrors.contact }" placeholder="对接人姓名" />
          <div v-if="custErrors.contact" class="ui-field__error">{{ custErrors.contact }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">联系电话</label>
          <input v-model="custForm.phone" class="ui-input" :class="{ 'ui-input--error': custErrors.phone }" placeholder="11 位手机号" />
          <div v-if="custErrors.phone" class="ui-field__error">{{ custErrors.phone }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">来源</label>
          <select v-model="custForm.source" class="ui-select"><option v-for="src in CUST_SOURCES" :key="src" :value="src">{{ src }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">来源说明</label>
          <input v-model="custForm.sourceNote" class="ui-input" placeholder="如转介绍人、活动名称" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">信用等级</label>
          <select v-model="custForm.credit" class="ui-select"><option>A</option><option>B</option><option>C</option><option>D</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">状态</label>
          <select v-model="custForm.status" class="ui-select"><option>合作中</option><option>暂停合作</option><option>黑名单</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">账期（天）</label>
          <input v-model.number="custForm.creditDays" type="number" class="ui-input" :class="{ 'ui-input--error': custErrors.creditDays }" placeholder="如 30" />
          <div v-if="custErrors.creditDays" class="ui-field__error">{{ custErrors.creditDays }}</div>
          <div v-else class="ui-field__help">用于计算账单到期日与账龄</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">注册地址</label>
          <input v-model="custForm.address" class="ui-input" placeholder="与营业执照一致" />
        </div>
        <div class="ui-field pv-span-2" style="font-weight: 600; margin-top: 4px">开票与结算</div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">发票抬头</label>
          <input v-model="custForm.invoiceTitle" class="ui-input" placeholder="默认同公司名称" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">开户银行</label>
          <input v-model="custForm.invoiceBank" class="ui-input" placeholder="开户行全称" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">银行账号</label>
          <input v-model="custForm.invoiceAcct" class="ui-input" placeholder="对公账户" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="custForm.remark" class="ui-textarea" rows="3" placeholder="服务范围、结算约定等"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="convertOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveConvert">创建客户</button>
      </template>
    </UiModal>

    <UiModal v-model="existOpen" title="该企业已是客户" :sub="target.company" size="sm">
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>客户列表中已有「{{ existingCustomer?.name }}」，不能重复创建。请直接在该客户下维护服务。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="existOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="viewExisting">查看客户</button>
      </template>
    </UiModal>

    <UiModal v-model="sinkOpen" title="沉淀商机" :sub="target.company" size="sm">
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>沉淀后商机不再出现在待跟进列表，后续可继续补充跟进记录。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="sinkOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doSink">确认沉淀</button>
      </template>
    </UiModal>

    <UiModal v-model="invalidOpen" title="标记无效商机" :sub="target.company" size="sm">
      <div class="pv-form-grid pv-form-grid--1">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">无效原因</label>
          <select v-model="invalidReason" class="ui-select">
            <option v-for="r in INVALID_REASONS" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">补充说明</label>
          <textarea v-model="invalidRemark" class="ui-textarea" rows="3" placeholder="说明判定依据，便于后续复盘"></textarea>
        </div>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 16px">
        <span class="ui-alert__icon">!</span>
        <span>标记后商机进入无效状态，可在列表中恢复。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="invalidOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doInvalid">确认无效</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useClientStore } from '@/stores/client'
import {
  CITIES,
  CUST_SOURCES,
  FOLLOW_RESULTS,
  FOLLOW_WAYS,
  INDUSTRIES,
  INVALID_REASONS,
  LEAD_SOURCES,
  OWNERS,
  SCALES
} from '@/data/client'
import { now } from '@/utils/bizFormat'
import { pagePath } from '@/data/menu'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'

const store = useClientStore()
const router = useRouter()

const STATUSES = ['待跟进', '跟进中', '沉淀中', '无效', '已转客户']
const draft = reactive({ kw: '', owner: '', status: '' })
const applied = reactive({ kw: '', owner: '', status: '' })
const page = ref(1)
const size = ref(10)

function tagOf(status) {
  return {
    待跟进: 'warning',
    跟进中: 'primary',
    沉淀中: 'default',
    无效: 'error',
    已转客户: 'success'
  }[status] || 'default'
}

const filtered = computed(() =>
  store.opps.filter((o) => {
    if (applied.kw && !o.company.includes(applied.kw)) return false
    if (applied.owner && o.owner !== applied.owner) return false
    if (applied.status && o.status !== applied.status) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  applied.kw = draft.kw.trim()
  applied.owner = draft.owner
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.owner = ''
  draft.status = ''
  apply()
}

const formOpen = ref(false)
const formMode = ref('new')
const formId = ref('')
const emptyForm = () => ({
  company: '',
  industry: '互联网',
  city: '上海',
  scale: '100-499人',
  keywords: '',
  source: '自主开发',
  contact: '',
  phone: '',
  owner: '李静',
  remark: ''
})
const form = reactive(emptyForm())
const errors = reactive({ company: '', contact: '', phone: '' })

function clearErrors() {
  errors.company = ''
  errors.contact = ''
  errors.phone = ''
}
function openNew() {
  formMode.value = 'new'
  formId.value = ''
  Object.assign(form, emptyForm())
  clearErrors()
  formOpen.value = true
}
function openEdit(opp) {
  formMode.value = 'edit'
  formId.value = opp.id
  Object.assign(form, {
    company: opp.company,
    industry: opp.industry,
    city: opp.city,
    scale: opp.scale,
    keywords: (opp.keywords || []).join('、'),
    source: opp.source,
    contact: opp.contact,
    phone: opp.phone,
    owner: opp.owner,
    remark: opp.remark || ''
  })
  clearErrors()
  formOpen.value = true
}
function saveForm() {
  clearErrors()
  const company = form.company.trim()
  const contact = form.contact.trim()
  const phone = String(form.phone || '').trim()
  if (company.length < 4) errors.company = '请输入完整企业名称'
  if (!contact) errors.contact = '请填写联系人'
  if (!/^1[3-9]\d{9}$/.test(phone)) errors.phone = '请输入 11 位有效手机号'
  if (formMode.value === 'new' && !errors.company) {
    if (
      store.opps.some((o) => o.company === company && o.status !== '无效') ||
      store.customers.some((c) => c.name === company)
    ) {
      errors.company = '该企业已有商机或已是客户，请直接在列表中跟进'
    }
  }
  if (errors.company || errors.contact || errors.phone) {
    toastErr('请检查表单中的必填项')
    return
  }
  const payload = {
    company,
    industry: form.industry,
    city: form.city,
    scale: form.scale,
    keywords: form.keywords.split(/[、,，\s]+/).filter(Boolean),
    source: form.source,
    contact,
    phone,
    owner: form.owner,
    remark: form.remark
  }
  if (formMode.value === 'new') {
    store.addOpp(payload)
    toastOk('商机已录入，状态为待跟进')
  } else {
    store.updateOpp(formId.value, payload)
    toastOk('商机已更新')
  }
  formOpen.value = false
  page.value = 1
}

const followOpen = ref(false)
const followTarget = ref({})
const follow = reactive({ way: '电话', result: '推进中', next: '', content: '' })
const followError = ref('')
const followHistory = computed(() => (followTarget.value.follows || []).slice().sort((a, b) => (a.time < b.time ? 1 : -1)))
function openFollow(opp) {
  followTarget.value = opp
  follow.way = '电话'
  follow.result = '推进中'
  follow.next = ''
  follow.content = ''
  followError.value = ''
  followOpen.value = true
}
function saveFollow() {
  const content = follow.content.trim()
  if (content.length < 5) {
    followError.value = '请填写至少 5 个字的跟进内容'
    toastErr('请填写跟进内容')
    return
  }
  store.addFollow(followTarget.value.id, {
    time: now(),
    way: follow.way,
    result: follow.result,
    next: follow.next ? follow.next.replace('T', ' ') : '',
    content
  })
  toastOk('跟进已保存，商机状态更新为跟进中')
  followOpen.value = false
}

const convertOpen = ref(false)
const existOpen = ref(false)
const target = ref({})
const existingCustomer = ref(null)
const custForm = reactive({})
const custErrors = reactive({ name: '', code: '', contact: '', phone: '', creditDays: '' })
function openConvert(opp) {
  target.value = opp
  const exist = store.customers.find((c) => c.name === opp.company)
  if (exist) {
    existingCustomer.value = exist
    existOpen.value = true
    return
  }
  Object.assign(custForm, {
    name: opp.company,
    shortName: opp.company.replace(/股份有限公司|有限公司|集团/g, '').slice(0, 6),
    code: '',
    city: opp.city || '上海',
    industry: opp.industry || '互联网',
    scale: opp.scale || '100-499人',
    contact: opp.contact || '',
    phone: opp.phone || '',
    source: '商机转化',
    sourceNote: `由商机 ${opp.id} 转化`,
    credit: 'B',
    status: '合作中',
    address: '',
    creditDays: 30,
    invoiceTitle: opp.company,
    invoiceBank: '',
    invoiceAcct: '',
    remark: opp.remark || ''
  })
  Object.assign(custErrors, { name: '', code: '', contact: '', phone: '', creditDays: '' })
  convertOpen.value = true
}
function saveConvert() {
  const name = custForm.name.trim()
  const code = String(custForm.code || '').trim().toUpperCase()
  const contact = custForm.contact.trim()
  const phone = String(custForm.phone || '').trim()
  const days = custForm.creditDays === '' ? 30 : Number(custForm.creditDays)
  custErrors.name = name.length >= 4 ? '' : '请输入完整企业名称（至少 4 个字）'
  custErrors.code = /^[0-9A-HJ-NPQRTUWXY]{18}$/.test(code) ? '' : '统一社会信用代码为 18 位字母或数字'
  custErrors.contact = contact ? '' : '请填写联系人'
  custErrors.phone = /^1[3-9]\d{9}$/.test(phone) ? '' : '请输入 11 位有效手机号'
  custErrors.creditDays = days >= 0 && days <= 180 ? '' : '账期填写 0-180 之间的天数'
  if (Object.values(custErrors).some(Boolean)) {
    toastErr('请检查表单中的必填项')
    return
  }
  if (store.customers.some((c) => c.name === name)) {
    custErrors.name = '该企业已在客户列表中'
    return
  }
  if (store.customers.some((c) => c.code === code)) {
    custErrors.code = '该信用代码已被其他客户使用'
    return
  }
  const payload = {
    ...custForm,
    name,
    code,
    contact,
    phone,
    creditDays: days,
    shortName: custForm.shortName || name.replace(/^(.*?)(有限公司|股份有限公司|有限责任公司)$/, '$1').slice(0, 6),
    invoiceTitle: custForm.invoiceTitle || name
  }
  const cust = store.convertOppWithCustomer(target.value.id, payload)
  convertOpen.value = false
  if (cust && cust.existing) {
    existingCustomer.value = cust.existing
    existOpen.value = true
    return
  }
  toastOk('已转为客户，商机状态更新为已转客户')
  if (cust) router.push({ path: pagePath('client', '我的客户'), query: { id: cust.id } })
}
function viewExisting() {
  existOpen.value = false
  if (existingCustomer.value) router.push({ path: pagePath('client', '我的客户'), query: { id: existingCustomer.value.id } })
}

const sinkOpen = ref(false)
function openSink(opp) {
  target.value = opp
  sinkOpen.value = true
}
function doSink() {
  store.sinkOpp(target.value.id)
  sinkOpen.value = false
  toastOk('已沉淀，商机状态更新为沉淀中')
}

const invalidOpen = ref(false)
const invalidReason = ref('需求不匹配')
const invalidRemark = ref('')
function openInvalid(opp) {
  target.value = opp
  invalidReason.value = '需求不匹配'
  invalidRemark.value = ''
  invalidOpen.value = true
}
function doInvalid() {
  const reason = invalidReason.value + (invalidRemark.value.trim() ? '：' + invalidRemark.value.trim() : '')
  store.invalidOpp(target.value.id, reason)
  invalidOpen.value = false
  toastWarn('已标记无效，可在列表中恢复')
}
function restore(opp) {
  store.restoreOpp(opp.id)
  toastOk('商机已恢复为待跟进')
}
function customerOf(opp) {
  return store.customers.find((c) => c.name === opp.company)
}
function viewCustomer(opp) {
  const cust = customerOf(opp)
  if (cust) router.push({ path: pagePath('client', '我的客户'), query: { id: cust.id } })
  else toastWarn('未找到对应客户档案')
}
</script>

<style scoped>
.follow-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
  max-height: 240px;
  overflow: auto;
}
.follow-item {
  padding: 10px 12px;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  background: var(--palette-neutral-1);
}
.follow-item__head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}
.follow-item__body {
  font-size: var(--font-size-sm);
  color: var(--foreground);
  line-height: 1.6;
}
.info-banner {
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
  font-size: 12px;
  line-height: 1.6;
}
</style>
