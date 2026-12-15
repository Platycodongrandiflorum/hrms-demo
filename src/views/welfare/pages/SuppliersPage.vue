<template>
  <div>
    <PageHead title="供应商与佣金">
      <button type="button" class="ui-btn ui-btn--primary" @click="openPick">选择供应商</button>
    </PageHead>

    <div class="ui-card" style="margin-bottom: 14px">
      <p class="pv-section__title" style="margin-top: 0">合作供应商</p>
      <p class="pv-section__hint">供应商主数据来自商务合同；本页只维护福利专属规则与佣金，三条业务线分开计佣。</p>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>供应商</th>
              <th>业务线</th>
              <th>合同</th>
              <th>覆盖</th>
              <th>账期</th>
              <th>结算方式</th>
              <th>佣金规则</th>
              <th>开票方式</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in supplierPageRows" :key="s.name + '|' + s.line">
              <td class="pv-strong">{{ s.name }}</td>
              <td><UiTag :text="s.line" type="primary" /></td>
              <td>{{ s.contract }}</td>
              <td>{{ s.cover }}</td>
              <td>{{ s.term }}</td>
              <td>{{ s.settle }}</td>
              <td>{{ s.comm }}</td>
              <td>{{ s.invoice }}</td>
              <td><UiTag :text="s.state" :type="s.state === '合作中' ? 'success' : 'default'" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(s)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRule(s)">改规则</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openToggle(s)">{{ s.state === '合作中' ? '停用' : '启用' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!supplierPageRows.length"><td colspan="10" class="pv-empty-cell">暂无合作供应商</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="supPage" v-model:size="supSize" :total="store.suppliers.length" />
    </div>

    <div class="ui-card">
      <p class="pv-section__title" style="margin-top: 0">本期佣金（2026-10）</p>
      <p class="pv-section__hint">佣金是自营收入的一部分，与代收代付分开入账；佣金率由商务合同约定，不随方案变化。</p>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>供应商</th>
              <th>业务线</th>
              <th class="pv-num">计佣基数</th>
              <th>佣金率</th>
              <th class="pv-num">佣金</th>
              <th>确认条件</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(c, idx) in commPageRows" :key="idx">
              <td class="pv-strong">{{ c.vendor }}</td>
              <td>{{ c.line }}</td>
              <td class="pv-num">{{ money0(c.base) }}</td>
              <td>{{ c.rate }}</td>
              <td class="pv-num">{{ money0(c.amt) }}</td>
              <td>{{ c.cond }}</td>
              <td><UiTag :text="c.state" :type="tagType(c.state)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openComm(c)">明细</button>
                  <button v-if="c.state === '待确认'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openConfirm(c)">确认</button>
                  <button v-else-if="c.state === '已确认'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPay(c)">标记已付</button>
                  <span v-else class="pv-muted">已入账</span>
                </div>
              </td>
            </tr>
            <tr v-if="!commPageRows.length"><td colspan="8" class="pv-empty-cell">本期暂无佣金</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="commPage" v-model:size="commSize" :total="store.commissions.length" />
    </div>

    <!-- 供应商详情 -->
    <UiModal v-model="detailOpen" :title="detailTarget ? `供应商 · ${detailTarget.name}（${detailTarget.line}）` : '供应商详情'" size="xl">
      <template v-if="detailTarget">
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ detailTarget.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">承接业务线</div><div class="ui-desc__value">{{ detailTarget.line }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同</div><div class="ui-desc__value">{{ detailTarget.contract }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">覆盖范围</div><div class="ui-desc__value">{{ detailTarget.cover }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value">{{ detailTarget.term }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结算方式</div><div class="ui-desc__value">{{ detailTarget.settle }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">佣金规则</div><div class="ui-desc__value">{{ detailTarget.comm }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票方式</div><div class="ui-desc__value">{{ detailTarget.invoice }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="detailTarget.state" :type="detailTarget.state === '合作中' ? 'success' : 'default'" /></div></div>
        </div>

        <p class="pv-section__title" style="margin-top: 14px">本期佣金（2026-10）</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th class="pv-num">计佣基数</th><th>佣金率</th><th class="pv-num">佣金</th><th>确认条件</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in detailComms" :key="i">
                <td class="pv-num">{{ money0(c.base) }}</td>
                <td>{{ c.rate }}</td>
                <td class="pv-num">{{ money0(c.amt) }}</td>
                <td>{{ c.cond }}</td>
                <td><UiTag :text="c.state" :type="tagType(c.state)" /></td>
              </tr>
              <tr v-if="!detailComms.length"><td colspan="5" class="pv-empty-cell">本期无佣金</td></tr>
            </tbody>
          </table>
        </div>

        <p class="pv-section__title" style="margin-top: 14px">承接中的福利项目</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>项目号</th><th>客户</th><th>项目名称</th><th class="pv-num">覆盖</th></tr></thead>
            <tbody>
              <tr v-for="p in detailProjects" :key="p.id">
                <td class="pv-strong">{{ p.id }}</td>
                <td>{{ store.clientById(p.customerId)?.short || '—' }}</td>
                <td>{{ p.name }}</td>
                <td class="pv-num">{{ p.headcount }} 人</td>
              </tr>
              <tr v-if="!detailProjects.length"><td colspan="4" class="pv-empty-cell">暂无承接中的项目</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button></template>
    </UiModal>

    <!-- 改规则 -->
    <UiModal v-model="ruleOpen" :title="ruleTarget ? `修改福利专属规则 · ${ruleTarget.name}` : '修改福利专属规则'" size="lg">
      <template v-if="ruleTarget">
        <div class="pv-form-grid">
          <label class="ui-field" style="grid-column: span 2">
            <span class="ui-field__label ui-field__label--required">佣金规则</span>
            <input v-model="ruleForm.comm" class="ui-input" placeholder="如：保费 4%（经纪手续费）" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">账期</span>
            <select v-model="ruleForm.term" class="ui-select">
              <option v-for="t in TERMS" :key="t" :value="t">{{ t }}</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label">开票方式</span>
            <select v-model="ruleForm.invoice" class="ui-select">
              <option>保费代收转付 + 服务费 6%</option>
              <option>商品发票 + 服务费 6%</option>
              <option>服务费发票 6%</option>
            </select>
          </label>
          <label class="ui-field" style="grid-column: span 2">
            <span class="ui-field__label">结算方式</span>
            <input v-model="ruleForm.settle" class="ui-input" placeholder="如：按在保人数 × 人均保费" />
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">名称、证照、银行账户属供应商主数据，在「供应商管理」修改；本页只改福利侧的计佣与结算规则。佣金率变更<b>不回溯已确认佣金</b>。</div>
      </template>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="ruleOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRule">保存</button>
      </template>
    </UiModal>

    <!-- 启停用 -->
    <UiModal v-model="toggleOpen" :title="toggleTarget ? `${toggleTarget.off ? '停用' : '启用'}供应商 · ${toggleTarget.name}` : '启停用供应商'" size="lg">
      <template v-if="toggleTarget">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">承接业务线</div><div class="ui-desc__value">{{ toggleTarget.line }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">未结佣金</div><div class="ui-desc__value">{{ toggleTarget.openText }}</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">
          <template v-if="toggleTarget.off">停用后：<b>不可再新建保单 / 采购批次 / 体检名额</b>，已有交付对象照常履约与对账；未结佣金仍须结清。</template>
          <template v-else>启用后恢复可下单与计佣。</template>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="toggleOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitToggle">{{ toggleTarget?.off ? '确认停用' : '确认启用' }}</button>
      </template>
    </UiModal>

    <!-- 佣金明细 -->
    <UiModal v-model="commOpen" :title="commTarget ? `佣金明细 · ${commTarget.vendor}` : '佣金明细'" size="xl">
      <template v-if="commTarget">
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">计佣基数</div><div class="ui-desc__value">{{ money0(commTarget.base) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">佣金率</div><div class="ui-desc__value">{{ commTarget.rate }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">佣金金额</div><div class="ui-desc__value pv-strong">{{ money0(commTarget.amt) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">确认条件</div><div class="ui-desc__value">{{ commTarget.cond }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="commTarget.state" :type="tagType(commTarget.state)" /></div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px"><b>计算过程：</b>{{ money0(commTarget.base) }} × {{ commTarget.rate }} = {{ money0(commTarget.amt) }}；佣金是自营收入的一部分，与代收代付分开入账，按 6% 价税分离。</div>
        <p class="pv-section__title" style="margin-top: 14px">关联交付凭证（佣金确认依据）</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>凭证单</th><th>子类型</th><th>数量</th><th class="pv-num">金额</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="f in commFulfill" :key="f.id">
                <td class="pv-strong">{{ f.id }}</td>
                <td>{{ f.sub }}</td>
                <td>{{ f.qty }}</td>
                <td class="pv-num">{{ money0(f.amount) }}</td>
                <td><UiTag :text="f.state" :type="tagType(f.state)" /></td>
              </tr>
              <tr v-if="!commFulfill.length"><td colspan="5" class="pv-empty-cell">暂无关联凭证</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="commOpen = false">关闭</button></template>
    </UiModal>

    <!-- 确认佣金 -->
    <UiModal v-model="confirmOpen" :title="confirmTarget ? `确认佣金 · ${confirmTarget.vendor}` : '确认佣金'" size="lg">
      <template v-if="confirmTarget">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">计佣基数</div><div class="ui-desc__value">{{ money0(confirmTarget.base) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">佣金率 / 金额</div><div class="ui-desc__value">{{ confirmTarget.rate }} / <b>{{ money0(confirmTarget.amt) }}</b></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">确认条件</div><div class="ui-desc__value">{{ confirmTarget.cond }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ confirmTarget.state }}</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">确认条件满足后佣金计入自营收入；确认后不可回退，后续在「标记已付」中登记支付状态。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitConfirm">确认入账</button>
      </template>
    </UiModal>

    <!-- 标记已付 -->
    <UiModal v-model="payOpen" :title="payTarget ? `标记已付 · ${payTarget.vendor} ${money0(payTarget.amt)}` : '标记已付'" size="lg">
      <template v-if="payTarget">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">佣金</div><div class="ui-desc__value">{{ money0(payTarget.amt) }}（{{ payTarget.rate }} × {{ money0(payTarget.base) }}）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结算方式</div><div class="ui-desc__value">与下期供应商应付一并结算</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">标记已付只改状态并留痕，<b>不生成付款单</b>；实际付款在「资金台账 → 供应商应付」发起。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="payOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPay">确认已付</button>
      </template>
    </UiModal>

    <!-- 选择供应商 -->
    <UiModal v-model="pickOpen" title="选择供应商" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">供应商主数据</span>
          <select v-model="pickForm.name" class="ui-select">
            <option v-for="n in masterNames" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">承接业务线</span>
          <select v-model="pickForm.line" class="ui-select">
            <option v-for="l in LINES" :key="l" :value="l">{{ l }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">合同编号</span>
          <input v-model="pickForm.contract" class="ui-input" placeholder="如：SC-2026-041" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">账期</span>
          <select v-model="pickForm.term" class="ui-select">
            <option v-for="t in TERMS" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
      </div>
      <div class="pv-note" style="margin-top: 10px">名称、证照、银行账户属主数据，在供应商管理中修改；本页只维护福利专属规则与佣金。同一供应商可承接多条业务线，但同一业务线不可重复启用。</div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pickOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPick">启用</button>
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
import { useWelfareStore } from '@/stores/welfare'
import { LINES, tagType, money0 } from '../status'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const TERMS = ['月结', 'T+15', 'T+30', 'T+45']
const err = ref('')

/* ---------- 列表分页 ---------- */
const supPage = ref(1)
const supSize = ref(10)
const supplierPageRows = computed(() => store.suppliers.slice((supPage.value - 1) * supSize.value, supPage.value * supSize.value))
const commPage = ref(1)
const commSize = ref(10)
const commPageRows = computed(() => store.commissions.slice((commPage.value - 1) * commSize.value, commPage.value * commSize.value))
const commIndexOf = (c) => store.commissions.indexOf(c)

/* ---------- 详情 ---------- */
const detailOpen = ref(false)
const detailTarget = ref(null)
const detailComms = computed(() => (detailTarget.value ? store.commissions.filter((c) => c.vendor === detailTarget.value.name) : []))
const detailProjects = computed(() => {
  const s = detailTarget.value
  if (!s) return []
  return store.projects.filter((p) => (p.lines || []).includes(s.line))
})
function openDetail(s) {
  detailTarget.value = s
  detailOpen.value = true
}

/* ---------- 改规则 ---------- */
const ruleOpen = ref(false)
const ruleTarget = ref(null)
const ruleForm = reactive({ comm: '', term: '月结', settle: '', invoice: '' })
function openRule(s) {
  ruleTarget.value = s
  Object.assign(ruleForm, { comm: s.comm, term: s.term, settle: s.settle, invoice: s.invoice })
  err.value = ''
  ruleOpen.value = true
}
function submitRule() {
  if (!ruleTarget.value) return
  if (!ruleForm.comm.trim()) { err.value = '请填写佣金规则'; return }
  if (!ruleForm.settle.trim()) { err.value = '请填写结算方式'; return }
  Object.assign(ruleTarget.value, {
    comm: ruleForm.comm.trim(),
    term: ruleForm.term,
    settle: ruleForm.settle.trim(),
    invoice: ruleForm.invoice
  })
  ruleOpen.value = false
  toastOk(`「${ruleTarget.value.name}」规则已更新：${ruleTarget.value.comm} / ${ruleTarget.value.term}`)
}

/* ---------- 启停用 ---------- */
const toggleOpen = ref(false)
const toggleTarget = ref(null)
function openToggle(s) {
  const off = s.state === '合作中'
  const open = store.commissions.filter((c) => c.vendor === s.name && c.state !== '已支付')
  toggleTarget.value = {
    supplier: s,
    name: s.name,
    line: s.line,
    off,
    openText: open.length ? `${open.length} 笔 · ${money0(open.reduce((a, c) => a + c.amt, 0))}` : '无'
  }
  toggleOpen.value = true
}
function submitToggle() {
  const t = toggleTarget.value
  if (!t) return
  t.supplier.state = t.off ? '已停用' : '合作中'
  toggleOpen.value = false
  toastOk(`${t.name} 已${t.off ? '停用' : '启用'}`)
}

/* ---------- 佣金明细 / 确认 / 已付 ---------- */
const commOpen = ref(false)
const commTarget = ref(null)
const commFulfill = computed(() => (commTarget.value ? store.fulfill.filter((f) => f.supplier === commTarget.value.vendor) : []))
function openComm(c) {
  commTarget.value = c
  commOpen.value = true
}

const confirmOpen = ref(false)
const confirmTarget = ref(null)
function openConfirm(c) {
  confirmTarget.value = c
  confirmOpen.value = true
}
function submitConfirm() {
  if (!confirmTarget.value) return
  store.confirmCommission(commIndexOf(confirmTarget.value))
  confirmOpen.value = false
  toastOk(`佣金 ${money0(confirmTarget.value.amt)} 已确认，计入自营收入`)
}

const payOpen = ref(false)
const payTarget = ref(null)
function openPay(c) {
  payTarget.value = c
  payOpen.value = true
}
function submitPay() {
  if (!payTarget.value) return
  store.payCommission(commIndexOf(payTarget.value))
  payOpen.value = false
  toastOk(`佣金 ${money0(payTarget.value.amt)} 已标记已付`)
}

/* ---------- 选择供应商 ---------- */
const pickOpen = ref(false)
const pickForm = reactive({ name: '', line: '商业险', contract: '', term: '月结' })
const masterNames = computed(() => {
  const names = [...new Set(store.suppliers.map((s) => s.name))]
  return names.length ? names : ['平安团险', '京东企业购', '本地商户', '美年大健康', '爱康国宾']
})
function openPick() {
  Object.assign(pickForm, { name: masterNames.value[0], line: '商业险', contract: '', term: '月结' })
  err.value = ''
  pickOpen.value = true
}
function submitPick() {
  if (!pickForm.name) { err.value = '请选择供应商'; return }
  if (store.suppliers.some((s) => s.name === pickForm.name && s.line === pickForm.line)) {
    err.value = '该供应商已承接此业务线'
    return
  }
  store.suppliers.push({
    name: pickForm.name,
    line: pickForm.line,
    contract: pickForm.contract.trim() || '—',
    cover: '—',
    term: pickForm.term,
    settle: '待约定',
    comm: '待约定',
    invoice: '服务费发票 6%',
    state: '合作中'
  })
  pickOpen.value = false
  toastOk(`供应商「${pickForm.name}」已启用（${pickForm.line}）`)
}
</script>

<style scoped>
.pv-muted {
  color: #8c8c8c;
  font-size: 12px;
}

.pv-note {
  display: block;
  padding: 9px 12px;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  color: #595959;
  font-size: 12px;
  line-height: 1.75;
}
.pv-note b {
  color: #262626;
}
</style>
