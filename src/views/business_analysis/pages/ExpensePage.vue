<template>
  <div>
    <div class="pv-page-head">
      <div class="pv-page-head__title">费用录入</div>
      <div class="pv-page-head__act">
        <button type="button" class="ui-btn ui-btn--default" @click="downloadTpl">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/></svg>
          下载模板
        </button>
        <button type="button" class="ui-btn ui-btn--default" :disabled="locked" :title="locked ? '该期间已结账' : ''" @click="openImport">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19h14"/></svg>
          Excel 导入
        </button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="locked" :title="locked ? '该期间已结账' : ''" @click="openAdd()">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          新增费用
        </button>
      </div>
    </div>

    <div class="statline">
      <div class="statline__item">
        <span class="statline__k">{{ applied.month || '全部期间' }} 费用笔数</span>
        <span class="statline__v">{{ all.length }} 笔</span>
      </div>
      <div class="statline__item">
        <span class="statline__k">期间费用（进分摊池）</span>
        <span class="statline__v statline__v--primary">{{ moneyC(allocSum) }}</span>
      </div>
      <div class="statline__item">
        <span class="statline__k">直接成本（挂项目）</span>
        <span class="statline__v statline__v--warn">{{ moneyC(directSum) }}</span>
      </div>
      <div class="statline__item">
        <span class="statline__k">合计</span>
        <span class="statline__v">{{ moneyC(totalSum) }}</span>
      </div>
    </div>

    <div v-if="staleN" class="info-banner info-banner--warning">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
      <span>
        本期有 <b>{{ staleN }}</b> 笔费用在生成分摊结果后被修改，对应结果已失效。
        <button type="button" class="ui-btn ui-btn--link" @click="goPage('成本分摊')">去重新分摊 ›</button>
      </span>
    </div>
    <div v-if="locked" class="info-banner">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01" stroke-linecap="round"/></svg>
      <span>本期分摊已结账（{{ lockedAt }}），费用锁定不可修改。如需调整，先到「成本分摊」作废本期结果。</span>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">费用单号 / 供应商 / 发票号</span>
              <div class="pv-filter__ctrl" style="width: 200px">
                <input v-model="draft.kw" class="ui-input" placeholder="输入关键词" @keyup.enter="apply" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">费用所属期</span>
              <div class="pv-filter__ctrl" style="width: 140px">
                <select v-model="draft.month" class="ui-select">
                  <option value="">全部</option>
                  <option v-for="m in MONTHS.slice().reverse()" :key="m" :value="m">{{ m }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">费用类型</span>
              <div class="pv-filter__ctrl" style="width: 150px">
                <select v-model="draft.categoryId" class="ui-select">
                  <option value="">全部</option>
                  <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">场地</span>
              <div class="pv-filter__ctrl" style="width: 160px">
                <select v-model="draft.siteId" class="ui-select">
                  <option value="">全部</option>
                  <option v-for="s in store.sites" :key="s.id" :value="s.id">{{ s.name }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">成本属性</span>
              <div class="pv-filter__ctrl" style="width: 130px">
                <select v-model="draft.costKind" class="ui-select">
                  <option value="">全部</option>
                  <option value="期间费用">期间费用</option>
                  <option value="直接成本">直接成本</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilter">重置</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          </div>
        </div>
      </div>

      <div class="table-card" style="margin-top: 0; border: 0; border-radius: 0">
        <div class="table-card__head">
          <div class="table-card__title">费用清单（{{ filtered.length }}）</div>
          <div class="table-card__extra">采购付款自动生成的费用行不可改金额，须在供应商侧修改</div>
        </div>
        <div class="table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>费用单号</th>
                <th>费用类型</th>
                <th>场地</th>
                <th>成本属性</th>
                <th class="cell-num">不含税</th>
                <th class="cell-num">含税合计</th>
                <th>供应商</th>
                <th class="cell-op">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in pageRows" :key="e.id" :class="{ 'row-stale': e.invalid, 'is-locked': isLockedMonth(e.month) }">
                <td>
                  <span class="cell-strong">{{ e.id }}</span>
                  <span class="cell-sub">
                    {{ e.month }} · {{ e.source }}<template v-if="e.invalid"> · <span style="color: var(--palette-warning-7)">已修改待重算</span></template>
                  </span>
                </td>
                <td>{{ catName(e.categoryId) }}</td>
                <td>
                  <template v-if="e.siteId">{{ siteOf(e.siteId)?.name || e.siteId }}</template>
                  <span v-else class="cell-empty">—</span>
                </td>
                <td>
                  <UiTag :text="e.costKind" :type="e.costKind === '直接成本' ? 'warning' : 'primary'" />
                  <span class="cell-sub">{{ e.projectId ? projName(e.projectId) : '参与分摊' }}</span>
                </td>
                <td class="cell-num">
                  {{ moneySC(e.amount) }}
                  <span class="cell-sub">税 {{ money(e.taxAmount) }}</span>
                </td>
                <td class="cell-num"><span class="cell-strong">{{ moneySC(expTotal(e)) }}</span></td>
                <td>
                  {{ e.supplier || '—' }}
                  <span v-if="e.payableId" class="cell-sub">{{ e.payableId }}</span>
                </td>
                <td class="cell-op">
                  <div class="row-actions">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(e)">明细</button>
                    <span class="row-actions__divider"></span>
                    <button
                      v-if="e.source === '采购付款'"
                      type="button"
                      class="ui-btn ui-btn--link"
                      disabled
                      title="由采购付款自动生成，金额须在供应商侧修改"
                    >编辑</button>
                    <button
                      v-else-if="isLockedMonth(e.month)"
                      type="button"
                      class="ui-btn ui-btn--link"
                      disabled
                      title="该期间已结账，需先作废分摊结果才能修改费用"
                    >编辑</button>
                    <button v-else type="button" class="ui-btn ui-btn--link" @click="openEdit(e)">编辑</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="8">
                  <div class="empty-block">
                    <div class="empty-block__title">该期间没有符合筛选条件的费用</div>
                    <div class="empty-block__desc">调整筛选条件，或重置后查看全部费用</div>
                    <button type="button" class="ui-btn ui-btn--soft" @click="resetFilter">重置筛选</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" :total="filtered.length" :size="10" />
      </div>
    </div>

    <!-- 费用明细 -->
    <UiModal v-model="detailOpen" :title="`费用明细 · ${detail?.id || ''}`" size="lg">
      <template v-if="detail">
        <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">{{ catName(detail.categoryId) }} · {{ detail.month }}</div>
        <div class="ui-desc pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">费用类型</div><div class="ui-desc__value">{{ catName(detail.categoryId) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">所属期</div><div class="ui-desc__value">{{ detail.month }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">场地</div><div class="ui-desc__value">{{ detail.siteId ? (siteOf(detail.siteId)?.name || detail.siteId) : '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">成本属性</div><div class="ui-desc__value"><UiTag :text="detail.costKind" :type="detail.costKind === '直接成本' ? 'warning' : 'primary'" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">归属项目</div><div class="ui-desc__value">{{ detail.projectId ? projName(detail.projectId) : '不指定（参与分摊）' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ detail.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">不含税金额</div><div class="ui-desc__value cell-strong">{{ moneySC(detail.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税额</div><div class="ui-desc__value">{{ money(detail.taxAmount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">含税合计</div><div class="ui-desc__value cell-strong">{{ moneySC(expTotal(detail)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ detail.supplier || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">发票号</div><div class="ui-desc__value">{{ detail.invoiceNo || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">录入人</div><div class="ui-desc__value">{{ detail.createdBy }} · {{ detail.createdAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联应付单</div><div class="ui-desc__value">{{ detail.payableId || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ detail.remark || '—' }}</div></div>
          <div class="ui-desc__item">
            <div class="ui-desc__label">版本</div>
            <div class="ui-desc__value">v{{ detail.version || 1 }}<template v-if="detail.invalid">（已修改，结果待重算）</template></div>
          </div>
        </div>

        <div v-if="detailRule" class="preview-box" style="margin-top: var(--space-md)">
          <div class="preview-box__head">
            命中分摊规则
            <span>{{ detailRule.id }} · v{{ detailRule.version }}</span>
          </div>
          <div class="detail-body-pad">
            <div class="ui-desc pv-kv--3" style="margin-top: 0">
              <div class="ui-desc__item"><div class="ui-desc__label">规则名称</div><div class="ui-desc__value">{{ detailRule.name }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">分摊依据</div><div class="ui-desc__value"><UiTag :text="detailRule.basis" /></div></div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">分摊终点</div>
                <div class="ui-desc__value">{{ detailRule.targetLevel || '项目' }} · {{ detailRule.targetIds && detailRule.targetIds.length ? `${detailRule.targetIds.length} 个对象` : '全部对象' }}</div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="info-banner info-banner--warning" style="margin-top: var(--space-md); margin-bottom: 0">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
          <span>该费用类型当前没有生效的分摊规则，分摊执行时会被拦截。</span>
          <button type="button" class="ui-btn ui-btn--link" @click="goRulesNew">去配置规则 ›</button>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <button
          v-if="detail && detail.source !== '采购付款' && !isLockedMonth(detail.month)"
          type="button"
          class="ui-btn ui-btn--primary"
          @click="editFromDetail"
        >编辑</button>
      </template>
    </UiModal>

    <!-- 新增 / 编辑费用 -->
    <UiModal v-model="formOpen" :title="formMode === 'edit' ? '编辑费用' : '新增费用'" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">
        {{ formMode === 'edit' ? `${editingId} · 修改后已生成的分摊结果会失效` : '同期间同类型同场地只能录一笔' }}
      </div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">费用所属期</span>
          <select v-model="form.month" class="ui-select">
            <option v-for="m in MONTHS.slice().reverse()" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">费用类型</span>
          <select v-model="form.categoryId" class="ui-select">
            <option value="">请选择</option>
            <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}{{ c.isAlloc ? '' : '（不分摊）' }}</option>
          </select>
          <span class="ui-field__help">决定命中哪条分摊规则</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">成本属性</span>
          <select v-model="form.costKind" class="ui-select">
            <option value="期间费用">期间费用</option>
            <option value="直接成本">直接成本</option>
          </select>
          <span class="ui-field__help">直接成本不进分摊池，须指定项目</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label" :class="{ 'ui-field__label--required': needSite }">场地</span>
          <select v-model="form.siteId" class="ui-select">
            <option value="">不指定</option>
            <option v-for="s in store.sites" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
          <span class="ui-field__help">租金 / 水电 / 物业必填</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">不含税金额 (元)</span>
          <input v-model="form.amount" class="ui-input" type="number" min="0" step="0.01" placeholder="0.00" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label">税额 (元)</span>
          <input v-model="form.taxAmount" class="ui-input" type="number" min="0" step="0.01" placeholder="0.00" />
          <span class="ui-field__help">无票或免税填 0</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label" :class="{ 'ui-field__label--required': form.costKind === '直接成本' }">归属项目</span>
          <select v-model="form.projectId" class="ui-select">
            <option value="">不指定（参与分摊）</option>
            <option v-for="p in store.projects" :key="p.projectId" :value="p.projectId">{{ p.name }}</option>
          </select>
          <span class="ui-field__help">成本属性为「直接成本」时必填</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label">发票号</span>
          <input v-model="form.invoiceNo" class="ui-input" placeholder="增值税发票号码" />
        </div>
        <div class="ui-field pv-span-2">
          <span class="ui-field__label">备注</span>
          <textarea v-model="form.remark" class="ui-textarea" rows="2" placeholder="费用说明，便于以后对账"></textarea>
        </div>
      </div>
      <div v-if="formMode === 'edit'" class="info-banner info-banner--warning" style="margin-top: var(--space-md); margin-bottom: 0">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
        <span>修改金额或场地会让已生成的分摊结果失效，提交后需要重新执行分摊。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>

    <!-- Excel 导入 -->
    <UiModal v-model="importOpen" title="Excel 导入费用" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">模板固定 6 列：费用所属期 | 费用类型 | 不含税金额 | 税额 | 场地编号 | 备注</div>
      <div class="ui-field">
        <label class="ui-field__label" for="imp-text">粘贴表格内容（逗号分隔，或从 Excel 复制）</label>
        <textarea id="imp-text" v-model="importText" class="ui-textarea" rows="7"></textarea>
        <div class="ui-field__help">已预填 3 行示例：前两行可导入，第三行为场地编号不存在时的校验处理</div>
      </div>
      <div v-if="importParsed" class="preview-box" style="margin-top: var(--space-md)">
        <div class="preview-box__head">
          校验结果
          <span>可导入 {{ importOkCount }} 行 / 失败 {{ importBadCount }} 行</span>
        </div>
        <div class="preview-grid preview-grid--3">
          <div><span>可导入行数</span><b>{{ importOkCount }}</b></div>
          <div><span>失败行数</span><b :style="importBadCount ? 'color: var(--palette-error-6)' : ''">{{ importBadCount }}</b></div>
          <div class="preview-grid__total"><span>可导入金额（含税）</span><b>{{ moneySC(importOkAmount) }}</b></div>
        </div>
        <div class="table-wrap" style="max-height: 260px; overflow: auto">
          <table class="ui-table ui-table--dense">
            <thead>
              <tr>
                <th style="width: 56px">行号</th>
                <th>期间</th>
                <th>费用类型</th>
                <th class="cell-num">不含税</th>
                <th>场地</th>
                <th>校验结果</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in importRows" :key="r.line">
                <td>{{ r.line }}</td>
                <td>{{ r.month }}</td>
                <td>{{ r.catName }}</td>
                <td class="cell-num">{{ moneySC(r.amount) }}</td>
                <td>{{ r.siteId || '—' }}</td>
                <td>
                  <span v-if="r.err" class="cell-bad">{{ r.err }}</span>
                  <span v-else class="cell-ok">可导入</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--default" @click="parseImport">校验并预览</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!importOkCount" @click="commitImport">确认导入</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useBusinessStore } from '@/stores/business'
import {
  MONTHS, DEFAULT_MONTH, expTotal, catName, catOf, siteOf, projName,
  rulesOfCat, round2, sumBy
} from '@/data/business'
import { money, moneyC, moneySC } from '../format.js'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'

const route = useRoute()
const router = useRouter()
const store = useBusinessStore()

const draft = reactive({ kw: '', month: DEFAULT_MONTH, categoryId: '', siteId: '', costKind: '' })
const applied = reactive({ ...draft })
const page = ref(1)

/* 从场地档案跳转过来时带 siteId，进入即按该场地筛选 */
if (route.query.siteId) {
  draft.siteId = String(route.query.siteId)
  applied.siteId = String(route.query.siteId)
}

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}

function resetFilter() {
  Object.assign(draft, { kw: '', month: DEFAULT_MONTH, categoryId: '', siteId: '', costKind: '' })
  apply()
}

function goPage(pageName) {
  router.push({ name: 'module-page', params: { module: 'business_analysis', page: pageName } })
}

function isLockedMonth(month) {
  store.revision
  const st = store.allocRuns[month]
  return !!(st && st.status === '已结账')
}

const locked = computed(() => !!applied.month && isLockedMonth(applied.month))
const lockedAt = computed(() => {
  store.revision
  const st = store.allocRuns[applied.month]
  return (st && (st.closedAt || st.at)) || ''
})

const all = computed(() => {
  store.revision
  return store.expenses.filter((e) => !applied.month || e.month === applied.month)
})

const allocSum = computed(() => round2(sumBy(all.value.filter((e) => e.isAllocable), expTotal)))
const directSum = computed(() => round2(sumBy(all.value.filter((e) => !e.isAllocable), expTotal)))
const totalSum = computed(() => round2(allocSum.value + directSum.value))
const staleN = computed(() => all.value.filter((e) => e.invalid).length)

const filtered = computed(() => {
  store.revision
  const kw = applied.kw.trim()
  return store.expenses.filter((e) => {
    if (applied.month && e.month !== applied.month) return false
    if (applied.categoryId && e.categoryId !== applied.categoryId) return false
    if (applied.siteId && e.siteId !== applied.siteId) return false
    if (applied.costKind && e.costKind !== applied.costKind) return false
    if (kw && !(`${e.id}${e.supplier || ''}${e.invoiceNo || ''}${catName(e.categoryId)}${e.remark || ''}`).includes(kw)) return false
    return true
  }).sort((a, b) => expTotal(b) - expTotal(a))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))

/* ------------------------------ 费用明细 ------------------------------ */
const detailOpen = ref(false)
const detailId = ref('')
const detail = computed(() => {
  store.revision
  return store.expenses.find((e) => e.id === detailId.value) || null
})
const detailRule = computed(() => {
  store.revision
  const e = detail.value
  if (!e) return null
  return rulesOfCat(e.categoryId, e.month)[0] || null
})

function openDetail(e) {
  detailId.value = e.id
  detailOpen.value = true
}

function editFromDetail() {
  const e = detail.value
  detailOpen.value = false
  if (e) openEdit(e)
}

function goRulesNew() {
  const catId = detail.value ? detail.value.categoryId : ''
  detailOpen.value = false
  router.push({
    name: 'module-page',
    params: { module: 'business_analysis', page: '成本分摊~分摊规则' },
    query: { create: '1', categoryId: catId }
  })
}

/* ------------------------------ 新增 / 编辑 ------------------------------ */
const formOpen = ref(false)
const formMode = ref('add')
const editingId = ref('')
const form = reactive({
  month: DEFAULT_MONTH, categoryId: '', amount: '', taxAmount: '', siteId: '',
  costKind: '期间费用', projectId: '', invoiceNo: '', remark: ''
})
const needSite = computed(() => !!(catOf(form.categoryId) || {}).isSite)

function openAdd(siteId = '') {
  if (locked.value) { toastWarn('该期间已结账，需先作废分摊结果才能新增费用'); return }
  formMode.value = 'add'
  editingId.value = ''
  Object.assign(form, {
    month: applied.month || DEFAULT_MONTH, categoryId: '', amount: '', taxAmount: '', siteId: siteId || applied.siteId || '',
    costKind: '期间费用', projectId: '', invoiceNo: '', remark: ''
  })
  formOpen.value = true
}

function openEdit(e) {
  if (e.source === '采购付款') { toastWarn('由采购付款自动生成，金额须在供应商侧修改'); return }
  if (isLockedMonth(e.month)) { toastWarn('该期间已结账，需先作废分摊结果才能修改费用'); return }
  formMode.value = 'edit'
  editingId.value = e.id
  Object.assign(form, {
    month: e.month, categoryId: e.categoryId, amount: e.amount, taxAmount: e.taxAmount,
    siteId: e.siteId || '', costKind: e.costKind, projectId: e.projectId || '',
    invoiceNo: e.invoiceNo === '—' ? '' : (e.invoiceNo || ''), remark: e.remark || ''
  })
  formOpen.value = true
}

function save() {
  const month = form.month
  const catId = form.categoryId
  const kind = form.costKind
  const cat = catOf(catId)
  const amt = Number(String(form.amount).replace(/,/g, ''))
  const tax = Number(String(form.taxAmount === '' ? 0 : form.taxAmount).replace(/,/g, ''))
  const siteId = form.siteId || ''
  const proj = form.projectId || ''

  if (!catId || !cat) { toastWarn('请选择费用类型'); return }
  if (!(amt > 0)) { toastWarn('不含税金额必须大于 0'); return }
  if (!(tax >= 0) || isNaN(tax)) { toastWarn('税额不能小于 0'); return }
  if (cat.isSite && !siteId) { toastWarn('租金 / 水电 / 物业类费用必须选择场地'); return }
  if (kind === '直接成本' && !proj) { toastWarn('直接成本必须指定归属项目'); return }

  const dup = store.expenses.find((e) =>
    e.month === month && e.categoryId === catId && (e.siteId || '') === siteId && e.id !== editingId.value
  )
  if (dup) { toastWarn(`该期间该类型该场地已有费用 ${dup.id}，请核对是否重复`); return }

  if (formMode.value === 'add') {
    const id = store.addExpense({
      month, categoryId: catId, amount: amt, taxAmount: tax, siteId,
      costKind: kind, projectId: kind === '直接成本' ? proj : '',
      supplier: '', invoiceNo: form.invoiceNo.trim() || '—', remark: form.remark || '',
      source: '手工录入'
    })
    const created = store.expenses.find((e) => e.id === id)
    toastOk(`已新增费用 ${id}，含税 ${moneyC(created ? expTotal(created) : amt + tax)}`)
  } else {
    const changed = store.updateExpense(editingId.value, {
      month, categoryId: catId, amount: amt, taxAmount: tax, siteId,
      costKind: kind, projectId: kind === '直接成本' ? proj : '',
      invoiceNo: form.invoiceNo.trim() || '—', remark: form.remark || ''
    })
    toastWarnOrOk(`已保存费用 ${editingId.value}${changed ? '，分摊结果需重算' : ''}`, changed)
  }
  formOpen.value = false
  draft.month = month
  applied.month = month
  page.value = 1
}

function toastWarnOrOk(msg, warn) {
  if (warn) toastWarn(msg)
  else toastOk(msg)
}

/* ------------------------------ 模板与导入 ------------------------------ */
const TPL_HEADER = '费用所属期,费用类型,不含税金额,税额,场地编号,备注'
const IMPORT_SAMPLE = [
  '2026-11,房屋租金,38415.00,2304.90,ST-0003,11 月租金',
  '2026-11,水电费,12600.00,756.00,ST-0004,11 月电费按表抄见',
  '2026-11,房屋租金,96000.00,8640.00,ST-0099,场地编号不存在校验'
].join('\n')

function downloadTpl() {
  const content = '﻿' + [TPL_HEADER, ...IMPORT_SAMPLE.split('\n')].join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '费用导入模板.csv'
  a.click()
  URL.revokeObjectURL(url)
  toastOk('已下载模板：费用导入模板.csv')
}

const importOpen = ref(false)
const importText = ref(IMPORT_SAMPLE)
const importRows = ref([])
const importParsed = ref(false)

const importOkCount = computed(() => importRows.value.filter((r) => !r.err).length)
const importBadCount = computed(() => importRows.value.filter((r) => r.err).length)
const importOkAmount = computed(() => round2(sumBy(
  importRows.value.filter((r) => !r.err),
  (r) => (Number(r.amount) || 0) + (Number(r.tax) || 0)
)))

function openImport() {
  if (locked.value) { toastWarn('该期间已结账，需先作废分摊结果才能导入费用'); return }
  importText.value = IMPORT_SAMPLE
  importRows.value = []
  importParsed.value = false
  importOpen.value = true
}

function parseImport() {
  const lines = importText.value.split(/\n/).map((l) => l.trim()).filter(Boolean)
  importRows.value = []
  importParsed.value = true
  if (!lines.length) {
    toastErr('没有可导入的数据')
    return
  }
  const seen = {}
  const rows = []
  lines.forEach((line, i) => {
    const c = line.split(/[,\t]/).map((x) => x.trim())
    let err = ''
    if (c.length < 5) err = '列数不足 5 列'
    const month = c[0] || ''
    const catRaw = c[1] || ''
    const amt = Number((c[2] || '').replace(/,/g, ''))
    const tax = Number((c[3] || '0').replace(/,/g, ''))
    const siteId = c[4] || ''
    const note = c[5] || ''
    const cat = store.categories.find((x) => x.name === catRaw)
    if (!err && !/^\d{4}-\d{2}$/.test(month)) err = '期间格式错误，应为 2026-10'
    if (!err && !cat) err = `费用类型「${catRaw}」不存在`
    if (!err && !(amt > 0)) err = '不含税金额必须大于 0'
    if (!err && !(tax >= 0)) err = '税额不能小于 0'
    if (!err && cat && cat.isSite && !siteId) err = '租金/水电/物业必须填场地编号'
    if (!err && cat && cat.isSite && !siteOf(siteId)) err = `场地编号 ${siteId} 不存在`
    const key = `${month}|${cat ? cat.id : catRaw}|${siteId}`
    if (!err) {
      if (seen[key]) err = `与本批次第 ${seen[key]} 行重复`
      const exist = store.expenses.find((e) =>
        e.month === month && e.categoryId === cat.id && (e.siteId || '') === siteId
      )
      if (!err && exist) err = `${month} ${catRaw} 已录过（${exist.id}）`
    }
    if (!err) seen[key] = i + 1
    rows.push({
      line: i + 1, month, catName: catRaw, catId: cat ? cat.id : '',
      amount: amt, tax, siteId, note, err
    })
  })
  importRows.value = rows
  const ok = rows.filter((r) => !r.err).length
  const bad = rows.length - ok
  if (bad) toastWarn(`有 ${bad} 行校验失败，可导入行仍可提交`)
  else if (ok) toastOk(`校验通过，共 ${ok} 行可导入`)
  else toastErr('没有可导入的数据')
}

function commitImport() {
  const okRows = importRows.value.filter((r) => !r.err)
  if (!okRows.length) { toastErr('没有可导入的数据'); return }
  const firstMonth = okRows[0].month
  let lastId = ''
  okRows.forEach((r) => {
    const cat = catOf(r.catId)
    lastId = store.addExpense({
      month: r.month, categoryId: r.catId, amount: r.amount, taxAmount: r.tax,
      siteId: r.siteId, supplier: '', costKind: '期间费用', projectId: '',
      isAllocable: cat ? cat.isAlloc : true,
      payableId: '', invoiceNo: '—', source: 'Excel 导入',
      createdBy: store.currentUser, remark: r.note
    })
  })
  const bad = importRows.value.filter((r) => r.err).length
  toastOk(`已导入 ${okRows.length} 行费用${bad ? `，${bad} 行失败已跳过` : ''}`)
  importOpen.value = false
  draft.month = firstMonth
  applied.month = firstMonth
  page.value = 1
  importRows.value = []
  importParsed.value = false
}

/* 从场地详情「录费用」进入：自动打开新增弹窗并带上场地 */
if (route.query.create === '1') {
  openAdd(String(route.query.siteId || ''))
}
</script>
