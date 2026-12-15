<template>
  <div>
    <div class="pv-page-head">
      <div class="pv-page-head__title">分摊规则</div>
      <div class="pv-page-head__act">
        <button type="button" class="ui-btn ui-btn--default" title="从既有规则复制，避免重复配置" @click="openCopy">复制规则</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openAdd()">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          新增规则
        </button>
      </div>
    </div>

    <div class="statline">
      <div class="statline__item"><span class="statline__k">规则总数</span><span class="statline__v">{{ stats.total }} 条</span></div>
      <div class="statline__item"><span class="statline__k">生效中</span><span class="statline__v statline__v--primary">{{ stats.active }} 条</span></div>
      <div class="statline__item"><span class="statline__k">已停用</span><span class="statline__v">{{ stats.inactive }} 条</span></div>
      <div class="statline__item">
        <span class="statline__k">缺规则的类型</span>
        <span class="statline__v" :class="{ 'statline__v--danger': noRuleCats.length }">{{ noRuleCats.length }} 个</span>
        <span class="statline__foot">{{ noRuleCats.length ? '会阻断分摊执行' : '全部覆盖' }}</span>
      </div>
    </div>

    <div v-if="noRuleCats.length" class="info-banner info-banner--warning">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
      <span>
        以下可分摊费用类型还没有生效规则，执行分摊时会拦截：<b>{{ noRuleCats.map((c) => c.name).join('、') }}</b>
        <button type="button" class="ui-btn ui-btn--link" @click="openAdd()">去新增 ›</button>
      </span>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">规则名称 / 编号</span>
              <div class="pv-filter__ctrl" style="width: 200px">
                <input v-model="draft.kw" class="ui-input" placeholder="输入关键词" @keyup.enter="apply" />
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
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl" style="width: 120px">
                <select v-model="draft.status" class="ui-select">
                  <option value="">全部</option>
                  <option value="生效">生效</option>
                  <option value="停用">停用</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          </div>
        </div>
      </div>

      <div class="table-card" style="margin-top: 0; border: 0; border-radius: 0">
        <div class="table-card__head">
          <div class="table-card__title">分摊规则（{{ filtered.length }}）</div>
          <div class="table-card__extra">场地有专属服务对象时，在规则内按场地指定，而不是拆成两条规则</div>
        </div>
        <div class="table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>规则名称</th>
                <th>费用类型</th>
                <th>分摊依据</th>
                <th>分摊对象</th>
                <th>生效期间</th>
                <th>状态</th>
                <th class="cell-op">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in pageRows" :key="r.id" :class="{ 'row-muted': r.status !== '生效' }">
                <td>
                  <button type="button" class="ui-btn ui-btn--link cell-strong" style="padding: 0; height: auto" @click="openDetail(r.id)">{{ r.name }}</button>
                  <span class="cell-sub">{{ r.id }} · v{{ r.version }}</span>
                </td>
                <td>{{ catName(r.categoryId) }}</td>
                <td>
                  <UiTag :text="r.basis" :type="basisTagType(r.basis)" />
                  <span class="cell-sub">{{ basisOf(r.basis).from || '' }}</span>
                </td>
                <td>
                  {{ r.targetIds && r.targetIds.length ? `${r.targetIds.length} 个对象` : '全部有收入项目' }}
                  <span v-if="(r.siteIds || []).length" class="cell-sub" style="color: var(--palette-warning-7)">
                    {{ r.siteIds.length }} 个场地<template v-if="Object.keys(r.siteTargets || {}).length"> · {{ Object.keys(r.siteTargets || {}).length }} 个专属</template>
                  </span>
                </td>
                <td class="cell-nowrap">
                  {{ r.effectiveFrom }} 起
                  <span class="cell-sub">{{ r.effectiveTo ? `至 ${r.effectiveTo}` : '长期' }}</span>
                </td>
                <td><UiTag :text="r.status" :type="r.status === '生效' ? 'success' : 'outline'" /></td>
                <td class="cell-op">
                  <div class="row-actions">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(r.id)">详情</button>
                    <template v-if="r.status === '生效'">
                      <span class="row-actions__divider"></span>
                      <button type="button" class="ui-btn ui-btn--link" @click="openEdit(r)">修改</button>
                      <span class="row-actions__divider"></span>
                      <button type="button" class="ui-btn ui-btn--link link-danger" @click="askStop(r)">停用</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="7">
                  <div class="empty-block">
                    <div class="empty-block__title">没有符合筛选条件的规则</div>
                    <div class="empty-block__desc">调整关键词、费用类型或状态后重试</div>
                    <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置筛选</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" :total="filtered.length" :size="10" />
      </div>
    </div>

    <!-- 规则详情 -->
    <UiModal v-model="detailOpen" :title="detail ? `规则详情 · ${detail.name}` : '规则详情'" size="lg">
      <template v-if="detail">
        <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">
          {{ detail.id }} · v{{ detail.version }} · {{ detail.status === '生效' ? '生效中' : '已停用' }}
        </div>
        <div class="ui-desc pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">规则编号</div><div class="ui-desc__value">{{ detail.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">费用类型</div><div class="ui-desc__value">{{ catName(detail.categoryId) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="detail.status" :type="detail.status === '生效' ? 'success' : 'outline'" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">分摊依据</div><div class="ui-desc__value"><UiTag :text="detail.basis" :type="basisTagType(detail.basis)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">分母来源</div><div class="ui-desc__value">{{ basisOf(detail.basis).from || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计量单位</div><div class="ui-desc__value">{{ basisOf(detail.basis).unit || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">生效起</div><div class="ui-desc__value">{{ detail.effectiveFrom }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">生效止</div><div class="ui-desc__value">{{ detail.effectiveTo || '长期' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">优先级</div><div class="ui-desc__value">{{ detail.priority }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">最后修改</div><div class="ui-desc__value">{{ detail.updatedBy }} · {{ detail.updatedAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">场地数</div><div class="ui-desc__value">{{ (detail.siteIds || []).length }} 个</div></div>
          <div v-if="detail.basis === '按人均定额'" class="ui-desc__item"><div class="ui-desc__label">人均定额</div><div class="ui-desc__value">{{ money(detail.quota) }} 元/人</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ detail.note || '—' }}</div></div>
        </div>

        <div v-if="detail.basis === '不分摊'" class="info-banner info-banner--warning" style="margin-top: var(--space-md); margin-bottom: 0">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
          <span>本规则为「不分摊」：相关费用只计入期间费用合计，不进任何项目的全成本利润。</span>
        </div>

        <template v-else>
          <div class="table-card" style="margin-top: var(--space-md)">
            <div class="table-card__head">
              <div class="table-card__title">按 {{ DEFAULT_MONTH }} 数据试算（{{ detailResolved.targets.length }} 个对象）</div>
              <div class="table-card__extra">分母合计 {{ money(detailResolved.wTotal) }} {{ basisOf(detail.basis).unit || '' }}</div>
            </div>
            <div class="table-wrap">
              <table class="ui-table ui-table--dense">
                <thead>
                  <tr>
                    <th>分摊对象</th>
                    <th class="cell-num">权重</th>
                    <th class="cell-num">占比</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="t in detailResolved.targets" :key="t.id">
                    <td>{{ t.name }}<span class="cell-sub">{{ t.id }}</span></td>
                    <td class="cell-num">{{ money(t.w) }} {{ basisOf(detail.basis).unit || '' }}</td>
                    <td class="cell-num">{{ pct(detailResolved.wTotal ? t.w / detailResolved.wTotal : 0, 2) }}</td>
                  </tr>
                  <tr v-if="!detailResolved.targets.length">
                    <td colspan="3">
                      <div class="empty-block">
                        <div class="empty-block__title">当期分摊基数为 0</div>
                        <div class="empty-block__desc">检查项目人数或场地面积是否已维护</div>
                        <button type="button" class="ui-btn ui-btn--soft" @click="goSites">去核对场地</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-if="detailSiteRows.length" class="table-card" style="margin-top: var(--space-md)">
            <div class="table-card__head">
              <div class="table-card__title">场地专属服务对象</div>
              <div class="table-card__extra">这些场地不参与通用清单，只摊给它指定的项目</div>
            </div>
            <div class="table-wrap">
              <table class="ui-table ui-table--dense">
                <thead>
                  <tr>
                    <th>场地</th>
                    <th>服务项目</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in detailSiteRows" :key="row.sid">
                    <td>{{ row.name }}<span class="cell-sub">{{ row.sid }} · {{ money(row.area) }} m²</span></td>
                    <td>{{ row.projects }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <button v-if="detail && detail.status === '生效'" type="button" class="ui-btn ui-btn--primary" @click="editFromDetail">修改规则</button>
      </template>
    </UiModal>

    <!-- 新增 / 修改规则 -->
    <UiModal v-model="formOpen" :title="formMode === 'edit' ? '修改分摊规则' : '新增分摊规则'" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">
        {{ formMode === 'edit'
          ? `${editingId} · 保存后版本升至 v${editingVersion + 1}，已生成结果不受影响`
          : '一个费用类型只能有一条生效规则' }}
      </div>
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <span class="ui-field__label ui-field__label--required">规则名称</span>
          <input v-model="form.name" class="ui-input" placeholder="如：房屋租金 · 按面积" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">费用类型</span>
          <select v-model="form.categoryId" class="ui-select">
            <option value="">请选择</option>
            <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">分摊依据</span>
          <select v-model="form.basis" class="ui-select">
            <option v-for="b in ALLOC_BASIS" :key="b.k" :value="b.k">{{ b.k }}（{{ b.unit }}）</option>
          </select>
          <span class="ui-field__help">决定分母从哪来：{{ basisOf(form.basis).desc }}</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">优先级</span>
          <input v-model="form.priority" class="ui-input" type="number" min="1" step="1" placeholder="数字越小越先命中" />
          <span class="ui-field__help">数字越小越先命中</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">生效起始期</span>
          <select v-model="form.effectiveFrom" class="ui-select">
            <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div class="ui-field">
          <span class="ui-field__label">生效截止期</span>
          <select v-model="form.effectiveTo" class="ui-select">
            <option value="">长期有效</option>
            <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
          </select>
          <span class="ui-field__help">留空表示长期有效</span>
        </div>
        <div v-if="form.basis === '按人均定额'" class="ui-field">
          <span class="ui-field__label ui-field__label--required">人均定额 (元/人)</span>
          <input v-model="form.quota" class="ui-input" type="number" min="0" step="1" placeholder="0" />
          <span class="ui-field__help">每个项目按「人数 × 定额」计算权重</span>
        </div>
      </div>

      <div v-if="needSite" class="pick-block">
        <div class="pick-block__head">适用场地</div>
        <div class="pick-list">
          <label v-for="s in sitesForRule" :key="s.id" class="pick-item">
            <input v-model="form.siteIds" type="checkbox" class="fin-checkbox" :value="s.id" />
            <span>{{ s.name }}<span class="pick-item__sub">{{ s.city }} · {{ money(s.area) }} m²</span></span>
          </label>
        </div>
        <div class="pick-block__help">
          {{ form.basis === '按面积'
            ? `面积分母取自这些场地${form.siteIds.length ? '' : '，未选则取全部场地'}`
            : '工位分母取自这些场地，至少选择一个' }}
        </div>
      </div>

      <div class="pick-block">
        <div class="pick-block__head">{{ isRatio ? '分摊对象与比例（合计须 100%）' : '分摊对象（不选 = 全部有自营收入的项目）' }}</div>
        <div v-if="groupQuick.length" style="margin-bottom: var(--space-sm)">
          <div class="cell-sub" style="margin-bottom: 6px">按结算组批量勾选（仅作快捷选择，最终仍落到项目）</div>
          <div class="group-quick">
            <button
              v-for="g in groupQuick"
              :key="g.id"
              type="button"
              class="ui-btn ui-btn--soft ui-btn--sm"
              @click="toggleGroup(g)"
            >
              {{ g.allOn ? '✓ ' : '' }}{{ g.name }}
              <span class="cell-sub" style="display: inline">{{ g.mem.length }} 个项目</span>
            </button>
          </div>
        </div>
        <div class="check-list">
          <div v-for="p in store.projects" :key="p.projectId" class="check-row">
            <input
              :id="`rule-p-${p.projectId}`"
              v-model="form.targetIds"
              type="checkbox"
              class="fin-checkbox"
              :value="p.projectId"
            />
            <div class="check-row__main">
              <label :for="`rule-p-${p.projectId}`" style="cursor: pointer">{{ p.name }}</label>
              <span v-if="isRatio" class="ratio-input">
                比例
                <input v-model.number="form.manualRatio[p.projectId]" class="ui-input" type="number" min="0" max="100" />
                %
              </span>
              <span class="cell-sub">{{ p.projectId }} · {{ p.bizType }}</span>
            </div>
          </div>
        </div>
        <div
          v-if="isRatio"
          class="form-hint"
          :style="ratioOk ? '' : 'color: var(--palette-error-6)'"
        >已选 {{ form.targetIds.length }} 个对象，比例合计 {{ ratioTotal }}%，须等于 100%</div>
        <div v-else class="form-hint">{{ targetHelp }}</div>
      </div>

      <div class="ui-field" style="margin-top: var(--space-md)">
        <span class="ui-field__label">说明</span>
        <textarea v-model="form.note" class="ui-textarea" rows="2" placeholder="规则口径说明，便于以后复核"></textarea>
      </div>

      <div v-if="conflict" class="info-banner info-banner--warning" style="margin-top: var(--space-md); margin-bottom: 0">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
        <span>该费用类型已有生效规则「{{ conflict.name }}」。保存后请停用旧规则，否则新规则永远不会被命中。</span>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>

    <!-- 复制规则 -->
    <UiModal v-model="copyOpen" title="复制规则">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">从现有规则复制配置，修改后保存为新规则</div>
      <div class="ui-field">
        <span class="ui-field__label ui-field__label--required">源规则</span>
        <select v-model="copySrc" class="ui-select">
          <option v-for="r in store.rules" :key="r.id" :value="r.id">{{ r.name }}（{{ r.id }}）</option>
        </select>
      </div>
      <div class="info-banner" style="margin-top: var(--space-md); margin-bottom: 0">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01" stroke-linecap="round"/></svg>
        <span>复制后请修改费用类型与名称，避免与源规则争抢同一批费用。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="copyOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="copyGo">复制并编辑</button>
      </template>
    </UiModal>

    <!-- 停用确认 -->
    <UiModal v-model="stopOpen" title="停用规则" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 10px">{{ stopTarget?.id }} · {{ stopTarget?.name }}</div>
      <div class="ui-text">停用后，<b>{{ catName(stopTarget?.categoryId) }}</b> 的费用将找不到生效规则。</div>
      <div class="impact-box" style="margin-top: 12px">
        <div class="impact-row"><span>受影响费用类型</span><b>{{ catName(stopTarget?.categoryId) }}</b></div>
        <div class="impact-row"><span>已引用该规则的分配结果</span><b>{{ stopUsed }} 条（保留不变）</b></div>
      </div>
      <div class="form-hint">已生成的分摊结果保留（规则版本已快照）。停用后需新增或启用另一条规则，否则分摊会被拦截。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="stopOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doStop">停用规则</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useBusinessStore } from '@/stores/business'
import {
  ALLOC_BASIS, MONTHS, DEFAULT_MONTH, PROJECT_GROUPS, catName, catOf, basisOf,
  projName, siteOf, membersOf, resolveRule
} from '@/data/business'
import { money, pct } from '../format.js'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'

const route = useRoute()
const router = useRouter()
const store = useBusinessStore()

const draft = reactive({ kw: '', categoryId: '', status: '' })
const applied = reactive({ ...draft })
const page = ref(1)

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', categoryId: '', status: '' })
  apply()
}

function basisTagType(k) {
  if (k === '按面积' || k === '按人头') return 'primary'
  if (k === '按收入') return 'success'
  if (k === '按工位数' || k === '按人均定额') return 'warning'
  if (k === '手工比例') return 'outline'
  return ''
}

const filtered = computed(() => {
  store.revision
  const kw = applied.kw.trim()
  return store.rules.filter((r) => {
    if (applied.categoryId && r.categoryId !== applied.categoryId) return false
    if (applied.status && r.status !== applied.status) return false
    if (kw && !`${r.id}${r.name}${catName(r.categoryId)}`.includes(kw)) return false
    return true
  }).sort((a, b) => {
    if (a.status !== b.status) return a.status === '生效' ? -1 : 1
    const ca = catOf(a.categoryId)
    const cb = catOf(b.categoryId)
    if (ca && cb && ca.sort !== cb.sort) return ca.sort - cb.sort
    return a.priority - b.priority
  })
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))

const stats = computed(() => {
  store.revision
  const total = store.rules.length
  const active = store.rules.filter((r) => r.status === '生效').length
  return { total, active, inactive: total - active }
})

const noRuleCats = computed(() => {
  store.revision
  return store.categories.filter((c) =>
    c.isAlloc && !store.rules.some((r) => r.categoryId === c.id && r.status === '生效')
  )
})

/* ------------------------------ 详情 ------------------------------ */
const detailOpen = ref(false)
const detailId = ref('')
const detail = computed(() => {
  store.revision
  return store.rules.find((r) => r.id === detailId.value) || null
})
const detailResolved = computed(() => {
  store.revision
  const r = detail.value
  if (!r) return { targets: [], wTotal: 0 }
  return r.basis === '不分摊' ? { targets: [], wTotal: 0 } : resolveRule(r, DEFAULT_MONTH)
})
const detailSiteRows = computed(() => {
  store.revision
  const r = detail.value
  if (!r) return []
  return Object.keys(r.siteTargets || {}).map((sid) => {
    const st = siteOf(sid)
    return {
      sid,
      name: st ? st.name : sid,
      area: st ? st.area : 0,
      projects: (r.siteTargets[sid] || []).map((pid) => projName(pid)).join('、')
    }
  })
})

function openDetail(id) {
  const r = store.rules.find((x) => x.id === id)
  if (!r) { toastErr('规则不存在'); return }
  detailId.value = id
  detailOpen.value = true
}
function editFromDetail() {
  const r = detail.value
  detailOpen.value = false
  if (r) openEdit(r)
}
function goSites() {
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'business_analysis', page: '成本分摊~场地档案' } })
}

/* ------------------------------ 新增 / 修改 ------------------------------ */
const formOpen = ref(false)
const formMode = ref('add')
const editingId = ref('')
const editingVersion = ref(1)
const form = reactive({
  name: '', categoryId: 'EC01', basis: '按面积', priority: 100,
  effectiveFrom: DEFAULT_MONTH, effectiveTo: '', status: '生效', note: '',
  targetIds: [], siteIds: [], manualRatio: {}, quota: 50, siteTargets: {}
})

const needSite = computed(() => ['按面积', '按工位数'].includes(form.basis))
const isRatio = computed(() => form.basis === '手工比例')
const ratioTotal = computed(() => form.targetIds.reduce((s, id) => s + (Number(form.manualRatio[id]) || 0), 0))
const ratioOk = computed(() => Math.abs(ratioTotal.value - 100) < 0.001)

const targetHelp = computed(() => {
  if (form.basis === '按面积') return '分摊对象是项目。按面积时只对所选场地服务到的项目生效；场地专属对象在保存后于详情页配置'
  if (form.basis === '按人均定额') return '权重 = 项目人数 × 人均定额，请勾选参与分摊的项目'
  if (form.basis === '按工位数') return '工位权重按所选场地关联项目组自动带出，项目勾选作为兜底'
  if (form.basis === '不分摊') return '不分摊规则不进入项目成本，分摊对象无需配置'
  return '分摊对象是项目；不选表示全部有自营收入的项目'
})

const sitesForRule = computed(() => {
  store.revision
  return store.sites.filter((s) => s.status !== '停用')
})

const groupQuick = computed(() => {
  store.revision
  return PROJECT_GROUPS.map((g) => {
    const mem = membersOf(g.id, DEFAULT_MONTH)
    const ids = mem.map((m) => m.projectId)
    return {
      id: g.id, name: g.name, mem, ids,
      allOn: ids.length > 0 && ids.every((id) => form.targetIds.includes(id))
    }
  }).filter((g) => g.mem.length > 0)
})

const conflict = computed(() => {
  store.revision
  return store.rules.find((r) =>
    r.categoryId === form.categoryId && r.status === '生效' && r.id !== editingId.value
  ) || null
})

function toggleGroup(g) {
  if (!g.ids.length) return
  if (g.allOn) {
    form.targetIds = form.targetIds.filter((id) => !g.ids.includes(id))
    toastOk(`已取消 ${g.name} 的 ${g.ids.length} 个项目`)
  } else {
    const set = new Set(form.targetIds)
    g.ids.forEach((id) => set.add(id))
    form.targetIds = [...set]
    toastOk(`已勾选 ${g.name} 的 ${g.ids.length} 个项目（它们仍作为独立项目参与分摊）`)
  }
}

function openAdd(init = null) {
  formMode.value = 'add'
  editingId.value = ''
  editingVersion.value = 1
  const base = {
    name: '', categoryId: 'EC01', basis: '按面积', priority: 100,
    effectiveFrom: DEFAULT_MONTH, effectiveTo: '', status: '生效', note: '',
    targetIds: [], siteIds: [], manualRatio: {}, quota: 50, siteTargets: {}
  }
  if (init && typeof init === 'object') {
    Object.assign(base, {
      name: init.name || '', categoryId: init.categoryId || base.categoryId,
      basis: init.basis || base.basis, priority: init.priority || base.priority,
      effectiveFrom: init.effectiveFrom || base.effectiveFrom, effectiveTo: init.effectiveTo || '',
      status: init.status || '生效', note: init.note || '',
      targetIds: [...(init.targetIds || [])], siteIds: [...(init.siteIds || [])],
      manualRatio: { ...(init.manualRatio || {}) }, quota: init.quota || 50,
      siteTargets: JSON.parse(JSON.stringify(init.siteTargets || {}))
    })
  }
  Object.assign(form, base)
  formOpen.value = true
}

function openEdit(r) {
  formMode.value = 'edit'
  editingId.value = r.id
  editingVersion.value = r.version || 1
  Object.assign(form, {
    name: r.name, categoryId: r.categoryId, basis: r.basis, priority: r.priority,
    effectiveFrom: r.effectiveFrom, effectiveTo: r.effectiveTo || '', status: r.status || '生效',
    note: r.note || '', targetIds: [...(r.targetIds || [])], siteIds: [...(r.siteIds || [])],
    manualRatio: { ...(r.manualRatio || {}) }, quota: r.quota || 0,
    siteTargets: JSON.parse(JSON.stringify(r.siteTargets || {}))
  })
  formOpen.value = true
}

function save() {
  const name = form.name.trim()
  if (!name) { toastWarn('请填写规则名称'); return }
  if (!form.categoryId || !catOf(form.categoryId)) { toastWarn('请选择费用类型'); return }
  if (!form.effectiveFrom) { toastWarn('请选择生效起始期'); return }
  if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
    toastWarn('截止期不能早于起始期')
    return
  }
  const targets = [...form.targetIds]
  const sites = needSite.value ? [...form.siteIds] : []
  let ratios = {}
  if (isRatio.value) {
    if (!targets.length) { toastWarn('按手工比例分摊至少选一个对象'); return }
    let sum = 0
    targets.forEach((id) => {
      const v = Number(form.manualRatio[id]) || 0
      ratios[id] = v
      sum += v
    })
    if (Math.abs(sum - 100) > 0.001) {
      toastWarn(`手工比例合计须等于 100%，当前 ${sum}%`)
      return
    }
  }
  if (form.basis === '按人头' && !targets.length) { toastWarn('按人头分摊需要选择分摊对象'); return }
  const quota = form.basis === '按人均定额' ? Number(form.quota) || 0 : 0
  if (form.basis === '按人均定额') {
    if (!targets.length) { toastWarn('按人均定额分摊需要选择分摊对象'); return }
    if (!(quota > 0)) { toastWarn('人均定额必须大于 0'); return }
  }
  if (form.basis === '按工位数' && !sites.length) { toastWarn('按工位数分摊至少选择一个适用场地'); return }

  const payload = {
    name, categoryId: form.categoryId, basis: form.basis, priority: Number(form.priority) || 100,
    effectiveFrom: form.effectiveFrom, effectiveTo: form.effectiveTo || '',
    status: formMode.value === 'edit' ? (form.status || '生效') : '生效',
    note: form.note || '', targetIds: targets, siteIds: sites,
    manualRatio: ratios, quota: form.basis === '按人均定额' ? quota : 0,
    siteTargets: formMode.value === 'edit' ? JSON.parse(JSON.stringify(form.siteTargets || {})) : {}
  }

  if (formMode.value === 'add') {
    const id = store.addRule(payload)
    toastOk(`已新增规则 ${payload.name}（${id}）`)
  } else {
    store.updateRule(editingId.value, payload)
    toastOk(`已保存，版本升至 v${editingVersion.value + 1}；已生成的 ${DEFAULT_MONTH} 结果不受影响`)
  }
  formOpen.value = false
}

/* ------------------------------ 复制 ------------------------------ */
const copyOpen = ref(false)
const copySrc = ref('')

function openCopy() {
  if (!store.rules.length) { toastWarn('暂无可复制的规则'); return }
  copySrc.value = store.rules[0].id
  copyOpen.value = true
}
function copyGo() {
  const src = store.rules.find((r) => r.id === copySrc.value)
  if (!src) { toastErr('请选择源规则'); return }
  const draftRule = JSON.parse(JSON.stringify(src))
  draftRule.name = `${src.name}（副本）`
  copyOpen.value = false
  openAdd(draftRule)
}

/* ------------------------------ 停用 ------------------------------ */
const stopOpen = ref(false)
const stopTarget = ref(null)
const stopUsed = computed(() => {
  store.revision
  const r = stopTarget.value
  if (!r) return 0
  return (store.allocResults || []).filter((a) => a.ruleId === r.id).length
})

function askStop(r) {
  stopTarget.value = r
  stopOpen.value = true
}
function doStop() {
  const r = stopTarget.value
  if (!r) return
  store.stopRule(r.id, store.currentUser)
  stopOpen.value = false
  toastWarn(`已停用规则 ${r.name}`)
}

/* 从费用明细「去配置规则」进入：自动打开新增弹窗并带上费用类型 */
if (route.query.create === '1') {
  openAdd(route.query.categoryId ? { categoryId: String(route.query.categoryId) } : null)
}
</script>
