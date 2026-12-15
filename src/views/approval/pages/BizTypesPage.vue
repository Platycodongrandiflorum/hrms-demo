<template>
  <div>
    <div class="pv-page-head">
      <div>
        <h1 class="pv-page-head__title">业务类型注册</h1>
        <div class="pv-page-head__desc">
          每个业务模块接入审批时在这里注册一次：绑定默认模板、明细来源、审批页显示列与回写映射。属于实施配置，HR 在「审批模板设置」里看不到本页。
        </div>
      </div>
      <div class="pv-page-head__act">
        <button type="button" class="ui-btn ui-btn--default" @click="exportReg">导出注册表</button>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr>
                <th>bizType</th>
                <th>业务名称</th>
                <th>默认模板</th>
                <th style="width: 90px">明细列</th>
                <th style="width: 100px">状态</th>
                <th style="width: 120px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!store.bizTypes.length">
                <td colspan="6" class="pv-empty-cell">暂无注册记录</td>
              </tr>
              <template v-else>
                <tr v-for="r in store.bizTypes" :key="r.id">
                  <td class="ap-num ap-nowrap">{{ r.biz }}</td>
                  <td class="ap-nowrap">{{ r.name }}</td>
                  <td>{{ tplLabel(r.tplId) }}</td>
                  <td class="ap-num">{{ (r.cols || []).length ? `${r.cols.length} 列` : '—' }}</td>
                  <td><UiTag :text="r.on ? '启用' : '停用'" :type="r.on ? 'success' : 'default'" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="editBizReg(r)">编辑</button>
                      <button
                        type="button"
                        class="ui-btn ui-btn--text ui-btn--sm"
                        :class="{ 'ap-danger': r.on }"
                        @click="toggleOn(r)"
                      >{{ r.on ? '停用' : '启用' }}</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="editing" ref="editCardEl" class="ui-card ap-reg-edit">
      <div class="ui-card__body">
        <div class="ui-flex-between ap-reg-edit__head">
          <div>
            <div class="ap-reg-edit__title">编辑注册：{{ editDraft.biz }}</div>
            <div class="ap-desc">{{ editDraft.name }} · 由实施维护，HR 不可见</div>
          </div>
          <div class="ui-space">
            <button type="button" class="ui-btn ui-btn--default" @click="cancelEdit">取消</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="saveEdit">保存注册信息</button>
          </div>
        </div>

        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label">业务对象</label>
            <input v-model="editDraft.obj" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">明细唯一键</label>
            <input v-model="editDraft.key" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">明细行数上限</label>
            <input v-model.number="editDraft.max" class="ui-input" type="number" min="0" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">默认模板</label>
            <select v-model="editDraft.tplId" class="ui-select">
              <option value="">未绑定</option>
              <option v-for="t in tplOptions" :key="t.id" :value="t.id">{{ t.id }} {{ t.name }}</option>
            </select>
          </div>
        </div>

        <div class="ap-form-section__title ap-mt-lg">审批页显示的明细列</div>
        <div v-if="colPool.length" class="ap-check-row">
          <label v-for="f in colPool" :key="f.id" class="ui-check">
            <input
              type="checkbox"
              :value="f.id"
              :checked="(editDraft.cols || []).includes(f.id)"
              @change="toggleEditCol(f.id, $event.target.checked)"
            />
            <span class="ui-check__box">✓</span>{{ f.label }}
          </label>
        </div>
        <div v-else class="ap-sep-inline">该业务对象没有明细，无需配置列</div>

        <div class="ap-form-section__title ap-mt-lg">匹配规则（优先级高者胜）</div>
        <div class="ap-rules">
          <div v-for="(ru, ri) in editDraft.rules || []" :key="ri" class="ap-cond">
            <span class="ap-cond__lead">优先级</span>
            <input
              class="ui-input ap-prio"
              type="number"
              :value="ru.prio"
              @change="ru.prio = parseInt($event.target.value, 10) || 0"
            />
            <input
              class="ui-input ap-grow"
              :value="ru.cond"
              placeholder="条件，如 明细数 ≥ 50"
              @change="ru.cond = $event.target.value"
            />
            <select class="ui-select ap-tpl-sel" :value="ru.tplId" @change="ru.tplId = $event.target.value">
              <option value="">未绑定</option>
              <option v-for="t in tplOptions" :key="t.id" :value="t.id">{{ t.id }} {{ t.name }}</option>
            </select>
            <button type="button" class="fa-btn fa-btn--danger" title="删除规则" @click="editDraft.rules.splice(ri, 1)">×</button>
          </div>
          <div v-if="!(editDraft.rules || []).length" class="ap-sep-inline">暂无匹配规则，单据将使用默认模板</div>
        </div>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm ap-mt-xs" @click="addRule">＋ 添加规则</button>

        <div class="ap-form-section__title ap-mt-lg">回写映射</div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table ap-writeback-table">
            <thead>
              <tr>
                <th style="width: 160px">下游模块</th>
                <th>回写字段</th>
                <th style="width: 150px">触发时机</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(w, i) in REG_WRITEBACK" :key="i">
                <td class="ap-nowrap">{{ w[0] }}</td>
                <td>{{ w[1] }}</td>
                <td class="ap-nowrap">{{ w[2] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import { useApprovalStore } from '@/stores/approval'
import { toastOk } from '@/utils/toast'
import { BIZ_OBJECTS, REG_WRITEBACK, clone } from '../data/approvalMeta'

const store = useApprovalStore()
const PREF_TPLS = ['TPL-001', 'TPL-005', 'TPL-006', 'TPL-007', 'TPL-009', 'TPL-010']

const editing = ref('')
const editCardEl = ref(null)
const editDraft = reactive({ biz: '', name: '', obj: '', key: '', max: 0, tplId: '', cols: [], rules: [] })

const tplOptions = computed(() => {
  const ids = [...PREF_TPLS]
  const add = (id) => {
    if (id && !ids.includes(id) && store.templates.some((t) => t.id === id)) ids.push(id)
  }
  add(editDraft.tplId)
  ;(editDraft.rules || []).forEach((ru) => add(ru.tplId))
  return ids.map((id) => store.templates.find((t) => t.id === id)).filter(Boolean)
})

const colPool = computed(() => {
  const b = BIZ_OBJECTS[editDraft.obj]
  return b ? b.fields : []
})

function tplLabel(id) {
  if (!id) return '—'
  const t = store.templates.find((x) => x.id === id)
  return t ? `${t.id} ${t.name}` : id
}

function editBizReg(r) {
  editing.value = r.id
  Object.assign(editDraft, clone(r))
  if (!Array.isArray(editDraft.cols)) editDraft.cols = []
  if (!Array.isArray(editDraft.rules)) editDraft.rules = []
  nextTick(() => {
    if (editCardEl.value && editCardEl.value.scrollIntoView) {
      editCardEl.value.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })
}

function cancelEdit() {
  editing.value = ''
}

function toggleEditCol(id, checked) {
  if (checked) {
    if (!editDraft.cols.includes(id)) editDraft.cols.push(id)
  } else {
    editDraft.cols = editDraft.cols.filter((x) => x !== id)
  }
}

function addRule() {
  if (!Array.isArray(editDraft.rules)) editDraft.rules = []
  editDraft.rules.push({ prio: 5, cond: '', tplId: editDraft.tplId })
}

function saveEdit() {
  const reg = store.bizTypes.find((b) => b.id === editing.value)
  if (!reg) return
  store.updateBizType(reg.id, {
    obj: editDraft.obj,
    key: editDraft.key,
    max: Number(editDraft.max) || 0,
    tplId: editDraft.tplId,
    cols: [...editDraft.cols],
    rules: clone(editDraft.rules || [])
  })
  toastOk(`已保存 ${reg.biz} 的注册信息`)
  editing.value = ''
}

function toggleOn(r) {
  store.toggleBizType(r.id)
  toastOk(`${r.name}：${r.on ? '已启用审批' : '已停用审批'}`)
}

function exportReg() {
  const head = ['bizType', '业务名称', '业务对象', '默认模板', '明细列', '状态', '匹配规则']
  const lines = store.bizTypes.map((r) => [
    r.biz,
    r.name,
    r.obj,
    tplLabel(r.tplId),
    (r.cols || []).length ? `${r.cols.length} 列` : '—',
    r.on ? '启用' : '停用',
    (r.rules || []).map((ru) => `[P${ru.prio}] ${ru.cond} → ${tplLabel(ru.tplId)}`).join('；')
  ])
  const csv = [head, ...lines]
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n')
  try {
    const blob = new Blob([String.fromCharCode(0xFEFF) + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '业务类型注册表.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {}
  toastOk('已导出注册表')
}
</script>

<style scoped>
.ap-danger { color: var(--palette-error-6); }
.ap-num { font-variant-numeric: tabular-nums; }
.ap-nowrap { white-space: nowrap; }
.ap-reg-edit { margin-top: var(--space-md); }
.ap-reg-edit__head { margin-bottom: var(--space-md); align-items: flex-start; gap: var(--space-md); }
.ap-reg-edit__title { font-size: 14px; font-weight: 600; }
.ap-desc { font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.ap-form-section__title { font-size: 13px; font-weight: 600; margin-bottom: 8px; }
.ap-mt-lg { margin-top: var(--space-lg); }
.ap-mt-xs { margin-top: var(--space-xs); }
.ap-check-row { display: flex; flex-wrap: wrap; gap: 8px 18px; }
.ap-sep-inline { font-size: 12px; color: var(--muted-foreground); }
.ap-rules { display: grid; gap: 6px; }
.ap-cond { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.ap-cond__lead { font-size: 12px; color: var(--muted-foreground); }
.ap-prio { width: 72px; }
.ap-grow { flex: 1; min-width: 160px; }
.ap-tpl-sel { min-width: 180px; max-width: 260px; }
.fa-btn {
  width: 22px;
  height: 22px;
  border: 1px solid var(--divider-color);
  border-radius: 5px;
  background: var(--background);
  font-size: 12px;
  line-height: 1;
  color: var(--muted-foreground);
  cursor: pointer;
}
.fa-btn:hover { border-color: var(--palette-error-6); color: var(--palette-error-6); }
.ap-writeback-table { margin-top: 2px; }
@media (max-width: 720px) {
  .ap-reg-edit__head { flex-direction: column; }
}
</style>
