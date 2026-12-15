<template>
  <div class="ap-fb">
    <div class="ap-fb__aside ap-fb__aside--left">
      <div class="ap-fb__title">控件库</div>
      <button
        v-for="c in CTRL_TYPES"
        :key="c"
        type="button"
        class="ap-ctrl"
        @click="addCtrl(c)"
      >
        <span class="ap-ctrl__ico">{{ CTRL_ICONS[c] }}</span>{{ c }}
      </button>
    </div>

    <div class="ap-fb__canvas">
      <div v-if="!controls.length" class="ap-fb__empty">
        点击左侧控件添加到画布<br />支持上下移动排序，点击控件编辑属性
      </div>
      <div
        v-for="(n, i) in controls"
        :key="n.id"
        class="fb-field"
        :class="{ selected: n.id === selectedId }"
        @click="selectedId = n.id"
      >
        <div class="ff-actions">
          <button type="button" class="fa-btn" title="上移" :disabled="i === 0" @click.stop="moveCtrl(i, -1)">↑</button>
          <button type="button" class="fa-btn" title="下移" :disabled="i === controls.length - 1" @click.stop="moveCtrl(i, 1)">↓</button>
          <button type="button" class="fa-btn fa-btn--danger" title="删除" @click.stop="delCtrl(n)">×</button>
        </div>
        <div class="ff-label">
          <span class="ff-label__txt">{{ n.label || '未命名字段' }}</span>
          <span v-if="n.required" class="ap-danger">*</span>
          <span class="ap-hint ff-type">[{{ n.ctrl }}]</span>
          <span v-if="SENS_TAG[n.sensitivity]" class="ff-sens" :class="`ff-sens--${n.sensitivity}`">{{ SENS_TAG[n.sensitivity] }}</span>
        </div>
        <div v-if="n.ctrl === '明细表'" class="ff-detail">
          <div class="ff-detail__bar">
            <span class="ff-detail__src">{{ n.source === 'biz' ? `业务带出 · ${bizOf(n).name}` : '申请人填写' }}</span>
            <span>{{ detailColsOfControl(n).length }} 列 · 唯一键 {{ keyLabelOf(n) }} · 上限 {{ n.bizMax || 0 }} 行</span>
          </div>
          <div class="ff-detail__scroll">
            <table class="ff-detail__tbl">
              <thead>
                <tr>
                  <th v-for="c in detailColsOfControl(n)" :key="c.id">{{ c.label }}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td v-for="c in detailColsOfControl(n)" :key="c.id">
                    <span v-if="c.id === 'check'" class="ff-ok">正常</span>
                    <template v-else>—</template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div v-else class="ff-input">{{ n.placeholder || `[ ${n.label || '字段'} ]` }}</div>
      </div>
    </div>

    <div class="ap-fb__aside ap-fb__aside--right">
      <div class="ap-fb__title">属性配置</div>
      <div v-if="!selected" class="ap-fb__empty ap-fb__empty--sm">未选中控件</div>
      <template v-else>
        <div class="ui-field">
          <label class="ui-field__label">字段名称</label>
          <input class="ui-input" :value="selected.label" @input="patchSelected({ label: $event.target.value })" />
        </div>
        <div class="ui-field ap-mt-sm">
          <label class="ui-field__label">控件类型</label>
          <input class="ui-input" :value="selected.ctrl" disabled />
        </div>

        <template v-if="selected.ctrl === '明细表'">
          <div class="ui-field ap-mt-sm">
            <label class="ui-field__label">数据来源</label>
            <div class="ap-radio-col">
              <label class="ui-check">
                <input type="radio" :name="`src${selected.id}`" value="form" :checked="selected.source === 'form'" @change="setSource('form')" />
                <span class="ui-check__box ui-check__box--radio"></span>申请人填写
              </label>
              <label class="ui-check">
                <input type="radio" :name="`src${selected.id}`" value="biz" :checked="selected.source === 'biz'" @change="setSource('biz')" />
                <span class="ui-check__box ui-check__box--radio"></span>业务模块带出
              </label>
            </div>
            <div class="fb-hint">
              {{ selected.source === 'biz'
                ? '批量异动这类单据，明细由业务模块圈人后带出，审批页只读'
                : '报销、采购这类单据，明细由申请人逐行填写' }}
            </div>
          </div>

          <template v-if="selected.source === 'biz'">
            <div class="ui-field ap-mt-sm">
              <label class="ui-field__label">业务对象</label>
              <select class="ui-select" :value="selected.bizObject" @change="setBizObject($event.target.value)">
                <option v-for="(b, k) in BIZ_OBJECTS" :key="k" :value="k">{{ b.name }}</option>
              </select>
            </div>
            <div class="ui-field ap-mt-sm">
              <label class="ui-field__label">唯一键</label>
              <select class="ui-select" :value="selected.bizKey" @change="patchSelected({ bizKey: $event.target.value })">
                <option v-for="f in bizOf(selected).fields" :key="f.id" :value="f.id">{{ f.label }}</option>
              </select>
            </div>
            <div class="ui-field ap-mt-sm">
              <label class="ui-field__label">行数上限</label>
              <input class="ui-input" type="number" :value="selected.bizMax" @change="patchSelected({ bizMax: parseInt($event.target.value, 10) || 500 })" />
            </div>
            <div class="ui-field ap-mt-sm">
              <label class="ui-field__label">子列（{{ (selected.columns || []).length }}/{{ bizOf(selected).fields.length }}）</label>
              <div class="ap-check-grid">
                <label v-for="f in bizOf(selected).fields" :key="f.id" class="ui-check">
                  <input type="checkbox" :value="f.id" :checked="(selected.columns || []).includes(f.id)" @change="toggleCol(f.id, $event.target.checked)" />
                  <span class="ui-check__box">✓</span>{{ f.label }}
                </label>
              </div>
            </div>
          </template>
          <template v-else>
            <div class="ui-field ap-mt-sm">
              <label class="ui-field__label">子列（{{ (selected.formCols || []).length }}）</label>
              <div v-for="(c, ci) in selected.formCols || []" :key="ci" class="ff-col">
                <input class="ui-input" :value="c.label" @input="setFormCol(ci, $event.target.value)" />
                <button type="button" class="fa-btn fa-btn--danger" title="删除" @click="delFormCol(ci)">×</button>
              </div>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm ap-mt-xs" @click="addFormCol">＋ 添加子列</button>
            </div>
          </template>
          <div class="fb-hint ap-mt-sm">子列只决定审批页显示哪些列；业务带出时值来自提交时的明细快照，审批人不可改</div>
        </template>

        <template v-else>
          <div class="ui-field ap-mt-sm">
            <label class="ui-field__label">占位提示</label>
            <input class="ui-input" :value="selected.placeholder" placeholder="输入提示语" @input="patchSelected({ placeholder: $event.target.value })" />
          </div>
          <div class="ui-field ap-mt-sm">
            <label class="ui-field__label">敏感等级</label>
            <select class="ui-select" :value="selected.sensitivity" @change="patchSelected({ sensitivity: $event.target.value })">
              <option v-for="o in SENS_OPTIONS" :key="o[0]" :value="o[0]">{{ o[1] }}</option>
            </select>
            <div class="fb-hint">节点按等级决定能否看到，不必逐字段配权限</div>
          </div>
        </template>

        <div class="ap-mt-sm">
          <label class="ui-check">
            <input
              type="checkbox"
              :checked="selected.required"
              :disabled="selected.ctrl === '明细表'"
              @change="patchSelected({ required: $event.target.checked })"
            />
            <span class="ui-check__box">✓</span>必填
          </label>
        </div>
      </template>
    </div>
  </div>

  <div class="ap-fb__foot">
    <div class="ap-fb__count">已添加 <b>{{ controls.length }}</b> 个控件</div>
    <div class="ui-space">
      <button type="button" class="ui-btn ui-btn--default" @click="clearCanvas">清空画布</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openPreview">预览表单与 schema</button>
    </div>
  </div>

  <UiModal v-model="previewOpen" title="模板预览 · 表单与 schema" size="xl">
    <div class="pm-grid">
      <div>
        <div class="ap-form-section__title ap-mt-none">审批人看到的样子</div>
        <label class="ui-check pm-mask">
          <input v-model="maskHigh" type="checkbox" />
          <span class="ui-check__box">✓</span>以审批人视角预览（高敏感字段隐藏）
        </label>
        <div class="pm-form">
          <div v-if="!controls.length" class="fb-hint">画布为空</div>
          <div v-for="n in controls" :key="n.id" class="pm-row">
            <div class="pm-row__label">
              {{ n.label || '未命名字段' }}<span v-if="n.required" class="ap-danger"> *</span>
            </div>
            <template v-if="n.ctrl === '明细表'">
              <div class="pm-detail">
                <div class="pm-detail__bar">
                  {{ n.source === 'biz' ? `业务带出 · ${bizOf(n).name}` : '申请人填写' }} · {{ detailColsOfControl(n).length }} 列
                </div>
                <div class="pm-detail__scroll">
                  <table class="pm-detail__tbl">
                    <thead>
                      <tr>
                        <th v-for="c in detailColsOfControl(n)" :key="c.id">{{ c.label }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="ri in (n.source === 'biz' ? 3 : 1)" :key="ri">
                        <td v-for="c in detailColsOfControl(n)" :key="c.id">
                          <span v-if="c.id === 'check'" class="pm-ok">{{ ri === 1 ? '警告' : '正常' }}</span>
                          <template v-else>{{ sampleCell(c, ri - 1) }}</template>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </template>
            <div v-else-if="maskHigh && n.sensitivity === 'high'" class="pm-input pm-input--mask">*** 无查看权限 ***</div>
            <div v-else class="pm-input">{{ CTRL_SAMPLE[n.ctrl] || '示例文本' }}</div>
          </div>
        </div>
      </div>
      <div class="pm-json-wrap">
        <div class="ap-form-section__title ap-mt-none">模板 schema</div>
        <pre class="pm-json">{{ schemaJson }}</pre>
      </div>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="copySchema">复制 schema</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="previewOpen = false">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import {
  BIZ_OBJECTS, CTRL_TYPES, CTRL_ICONS, CTRL_SAMPLE, SENS_OPTIONS, SENS_TAG,
  makeControl, detailColsOfControl, clone
} from '../data/approvalMeta'

const props = defineProps({
  controls: { type: Array, default: () => [] },
  detail: { type: Boolean, default: false },
  tplId: { type: String, default: '' },
  tplName: { type: String, default: '' },
  tplGroup: { type: String, default: '' }
})
const emit = defineEmits(['update:controls', 'update:detail'])

const selectedId = ref(null)
const previewOpen = ref(false)
const maskHigh = ref(false)

const selected = computed(() => props.controls.find((c) => c.id === selectedId.value) || null)

watch(() => props.controls.map((c) => c.id).join(','), () => {
  if (selectedId.value && !selected.value) selectedId.value = null
})

function bizOf(n) {
  return BIZ_OBJECTS[n.bizObject] || BIZ_OBJECTS.emp_change_batch
}

function keyLabelOf(n) {
  if (n.source !== 'biz') return '行号'
  const hit = bizOf(n).fields.find((f) => f.id === n.bizKey)
  return hit ? hit.label : (n.bizKey || '—')
}

function nextCtrlId() {
  const max = props.controls.reduce((m, c) => Math.max(m, Number(c.id) || 0), 0)
  return max + 1
}

function commit(next) {
  emit('update:controls', next)
}

function addCtrl(name) {
  if (name === '明细表') {
    const exists = props.controls.find((c) => c.ctrl === '明细表')
    if (exists) {
      selectedId.value = exists.id
      toastWarn('一张表单只能添加一个明细表')
      return
    }
    const node = makeControl('明细表', '明细表', nextCtrlId())
    commit([...props.controls, node])
    emit('update:detail', true)
    selectedId.value = node.id
    return
  }
  const node = makeControl(name, name, nextCtrlId())
  commit([...props.controls, node])
  selectedId.value = node.id
}

function patchSelected(patch) {
  if (!selected.value) return
  commit(props.controls.map((c) => (c.id === selected.value.id ? { ...c, ...patch } : c)))
}

function moveCtrl(i, dir) {
  const j = i + dir
  if (j < 0 || j >= props.controls.length) return
  const next = [...props.controls]
  const tmp = next[i]
  next[i] = next[j]
  next[j] = tmp
  commit(next)
}

function delCtrl(n) {
  commit(props.controls.filter((c) => c.id !== n.id))
  if (selectedId.value === n.id) selectedId.value = null
  if (n.ctrl === '明细表') emit('update:detail', false)
}

function clearCanvas() {
  commit([])
  emit('update:detail', false)
  selectedId.value = null
}

function setSource(v) {
  if (!selected.value) return
  const n = selected.value
  const patch = { source: v }
  if (v === 'biz' && !(n.columns || []).length) {
    patch.columns = bizOf(n).fields.slice(0, 7).map((f) => f.id)
  }
  patchSelected(patch)
}

function setBizObject(k) {
  const b = BIZ_OBJECTS[k]
  if (!b) return
  patchSelected({
    bizObject: k,
    bizKey: b.key,
    bizMax: b.max,
    columns: b.fields.slice(0, 7).map((f) => f.id)
  })
}

function toggleCol(fieldId, checked) {
  if (!selected.value) return
  const cur = selected.value.columns || []
  let columns
  if (checked) columns = cur.includes(fieldId) ? cur : [...cur, fieldId]
  else columns = cur.filter((x) => x !== fieldId)
  patchSelected({ columns })
}

function setFormCol(idx, label) {
  if (!selected.value) return
  const formCols = clone(selected.value.formCols || [])
  if (formCols[idx]) formCols[idx].label = label
  patchSelected({ formCols })
}

function addFormCol() {
  if (!selected.value) return
  const formCols = clone(selected.value.formCols || [])
  formCols.push({ label: '新列' })
  patchSelected({ formCols })
}

function delFormCol(idx) {
  if (!selected.value) return
  const formCols = clone(selected.value.formCols || [])
  formCols.splice(idx, 1)
  patchSelected({ formCols })
}

function sampleCell(c, i) {
  if (c.id === 'empNo') return `EMP${1024 + i}`
  if (c.id === 'name') return ['杨帆', '高鹏', '韩雪'][i] || '—'
  if (c.id === 'dept') return ['内容审核部', '内容审核部', '标注部'][i] || '—'
  if (c.id === 'planName') return ['P002 内容审核外包', 'P002 内容审核外包', 'P005 客服外包'][i] || '—'
  if (c.id === 'before' || c.id === 'salaryBefore') return c.id === 'before' ? '客户用工' : '¥ 8,500.00'
  if (c.id === 'after' || c.id === 'salaryAfter') return c.id === 'after' ? '本公司用工' : '¥ 9,200.00'
  if (c.id === 'effectDate' || c.id === 'happenDate') return '2026-11-15'
  if (c.id === 'amount') return '¥ 320.00'
  if (c.id === 'itemName') return ['差旅交通', '住宿费', '餐饮'][i] || '—'
  if (c.id === 'ratio') return '8%'
  if (c.id === 'remark') return '—'
  if (c.id === 'costCenter') return ['CC-01', 'CC-01', 'CC-02'][i] || '—'
  return '—'
}

const schemaObj = computed(() => ({
  id: props.tplId || 'TPL-NEW',
  name: props.tplName || '',
  group: props.tplGroup || '',
  fields: props.controls.map((n) => {
    const o = { id: `f${n.id}`, label: n.label, ctrl: n.ctrl, required: !!n.required }
    if (n.ctrl === '明细表') {
      o.source = n.source
      if (n.source === 'biz') { o.bizObject = n.bizObject; o.key = n.bizKey; o.max = n.bizMax }
      o.columns = detailColsOfControl(n).map((c) => ({ id: c.id, label: c.label, ctrl: c.ctrl }))
    } else {
      o.sensitivity = n.sensitivity
      if (n.placeholder) o.placeholder = n.placeholder
    }
    return o
  })
}))
const schemaJson = computed(() => JSON.stringify(schemaObj.value, null, 2))

function openPreview() {
  if (!props.controls.length) {
    toastWarn('画布还是空的，先添加几个控件')
    return
  }
  previewOpen.value = true
}

function copySchema() {
  const txt = schemaJson.value
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(
      () => toastOk('schema 已复制'),
      () => toastWarn('复制失败，可手动选中')
    )
  } else {
    toastWarn('复制失败，可手动选中')
  }
}
</script>

<style scoped>
.ap-fb {
  display: grid;
  grid-template-columns: 116px minmax(0, 1fr) 248px;
  gap: var(--space-md);
  align-items: start;
}
.ap-fb__aside {
  border: 1px solid var(--divider-color);
  border-radius: var(--radius-md, 8px);
  padding: var(--space-sm);
  background: var(--background);
}
.ap-fb__title { font-size: 13px; font-weight: 600; margin-bottom: var(--space-sm); }
.ap-fb__canvas {
  min-height: 340px;
  border: 1px dashed var(--divider-color);
  border-radius: var(--radius-md, 8px);
  padding: var(--space-sm);
  background: rgba(0, 0, 0, 0.015);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
.ap-fb__empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: var(--muted-foreground);
  font-size: 12px;
  line-height: 1.8;
  padding: 24px 12px;
}
.ap-fb__empty--sm { padding: var(--space-md) var(--space-xs); }
.ap-ctrl {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 6px 8px;
  margin-bottom: 4px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  background: var(--background);
  font-size: 12px;
  color: var(--foreground);
  cursor: pointer;
  text-align: left;
}
.ap-ctrl:hover { border-color: var(--primary); color: var(--primary); }
.ap-ctrl__ico { width: 14px; text-align: center; opacity: 0.75; }
.fb-field {
  position: relative;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--background);
  cursor: pointer;
}
.fb-field:hover { border-color: var(--primary); }
.fb-field.selected { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
.ff-actions {
  position: absolute;
  top: 6px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.15s;
}
.fb-field:hover .ff-actions, .fb-field.selected .ff-actions { opacity: 1; }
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
.fa-btn:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.fa-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.fa-btn--danger:hover:not(:disabled) { border-color: var(--palette-error-6); color: var(--palette-error-6); }
.ff-label { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 13px; padding-right: 78px; }
.ff-label__txt { font-weight: 500; }
.ap-danger { color: var(--palette-error-6); }
.ap-hint { font-size: 12px; color: var(--muted-foreground); }
.ff-type { margin-left: 2px; }
.ff-sens { font-size: 11px; padding: 0 5px; border-radius: 4px; line-height: 18px; }
.ff-sens--mid { background: var(--palette-warning-1); color: var(--palette-warning-6); }
.ff-sens--high { background: var(--palette-error-1); color: var(--palette-error-6); }
.ff-input {
  margin-top: 6px;
  padding: 6px 8px;
  border: 1px dashed var(--divider-color);
  border-radius: 5px;
  font-size: 12px;
  color: var(--muted-foreground);
  background: rgba(0, 0, 0, 0.02);
}
.ff-detail { margin-top: 6px; border: 1px solid var(--divider-color); border-radius: 6px; overflow: hidden; }
.ff-detail__bar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 5px 8px;
  font-size: 11px;
  color: var(--muted-foreground);
  background: rgba(0, 0, 0, 0.025);
  border-bottom: 1px solid var(--divider-color);
}
.ff-detail__src { color: var(--primary); font-weight: 500; }
.ff-detail__scroll { overflow-x: auto; }
.ff-detail__tbl { width: 100%; border-collapse: collapse; font-size: 11px; }
.ff-detail__tbl th, .ff-detail__tbl td { padding: 4px 8px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--divider-color); }
.ff-detail__tbl th { color: var(--muted-foreground); font-weight: 500; background: rgba(0, 0, 0, 0.015); }
.ff-detail__tbl tr:last-child td { border-bottom: none; }
.ff-ok { color: var(--palette-success-6); }
.ap-mt-sm { margin-top: var(--space-sm); }
.ap-mt-xs { margin-top: var(--space-xs); }
.ap-mt-none { margin-top: 0 !important; }
.ap-radio-col { display: grid; gap: 4px; }
.ap-check-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 6px; }
.ff-col { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
.fb-hint { margin-top: 4px; font-size: 11px; line-height: 1.6; color: var(--muted-foreground); }
.ap-fb__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: var(--space-sm);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--divider-color);
}
.ap-fb__count { font-size: 12px; color: var(--muted-foreground); }
.pm-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--space-lg); }
.pm-mask { margin-bottom: var(--space-xs); }
.pm-form { display: grid; gap: 8px; }
.pm-row { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 10px; align-items: start; font-size: 12px; }
.pm-row__label { padding-top: 7px; color: var(--muted-foreground); word-break: break-all; }
.pm-input { padding: 7px 9px; border: 1px solid var(--divider-color); border-radius: 5px; background: var(--background); color: var(--foreground); min-height: 32px; }
.pm-input--mask { color: var(--muted-foreground); background: rgba(0, 0, 0, 0.03); }
.pm-detail { border: 1px solid var(--divider-color); border-radius: 6px; overflow: hidden; }
.pm-detail__bar { padding: 5px 8px; font-size: 11px; color: var(--muted-foreground); background: rgba(0, 0, 0, 0.025); border-bottom: 1px solid var(--divider-color); }
.pm-detail__scroll { overflow-x: auto; }
.pm-detail__tbl { width: 100%; border-collapse: collapse; font-size: 11px; }
.pm-detail__tbl th, .pm-detail__tbl td { padding: 5px 8px; border-bottom: 1px solid var(--divider-color); text-align: left; white-space: nowrap; }
.pm-detail__tbl th { color: var(--muted-foreground); font-weight: 500; background: rgba(0, 0, 0, 0.015); }
.pm-detail__tbl tr:last-child td { border-bottom: none; }
.pm-ok { color: var(--palette-warning-6); }
.pm-json-wrap { min-width: 0; }
.pm-json {
  margin: 0;
  padding: 10px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.03);
  font-size: 11px;
  line-height: 1.6;
  max-height: 55vh;
  overflow: auto;
  white-space: pre;
}
@media (max-width: 900px) {
  .ap-fb { grid-template-columns: 1fr; }
  .pm-grid { grid-template-columns: 1fr; }
}
</style>
