<template>
  <UiModal
    :model-value="modelValue"
    :title="`审批处理 · ${app.sub || '批量异动'}（${stats.total} 人）`"
    size="2xl"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="ap-block ap-block--first">
      <div class="ap-block__title">审批流程</div>
      <div class="ui-steps ap-steps">
        <template v-for="(n, i) in flowNodes" :key="i">
          <span v-if="i" class="ui-steps__line"></span>
          <div
            class="ui-steps__item"
            :class="n.state === 'done' ? 'ui-steps__item--done' : n.state === 'active' ? 'ui-steps__item--active' : ''"
            :title="n.time || ''"
          >
            <span class="ui-steps__idx">{{ n.state === 'done' ? '✓' : i + 1 }}</span>
            <span>{{ n.name }}</span>
          </div>
        </template>
      </div>
    </div>

    <div class="ap-block">
      <div class="ap-block__title">单据摘要</div>
      <div v-if="app.summary && app.summary.length" class="ui-desc pv-kv--4 ap-summary">
        <div v-for="(p, i) in app.summary" :key="i" class="ui-desc__item">
          <div class="ui-desc__label">{{ p[0] }}</div>
          <div class="ui-desc__value">{{ p[1] }}</div>
        </div>
      </div>
      <div v-else class="ui-desc pv-kv--4 ap-summary">
        <div class="ui-desc__item"><div class="ui-desc__label">审批编号</div><div class="ui-desc__value pv-num">{{ app.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">申请标题</div><div class="ui-desc__value">{{ app.title || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">申请人</div><div class="ui-desc__value">{{ app.applicant || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">涉及人数</div><div class="ui-desc__value pv-num">{{ stats.total }} 人</div></div>
      </div>
    </div>

    <div class="ap-batch-sum">
      <div class="ap-batch-sum__item">
        <div class="ap-batch-sum__num">{{ stats.total }}</div>
        <div class="ap-batch-sum__label">应处理人数</div>
      </div>
      <div class="ap-batch-sum__item ap-batch-sum__item--block">
        <div class="ap-batch-sum__num">{{ stats.block }}</div>
        <div class="ap-batch-sum__label">阻断</div>
      </div>
      <div class="ap-batch-sum__item ap-batch-sum__item--warn">
        <div class="ap-batch-sum__num">{{ stats.warn }}</div>
        <div class="ap-batch-sum__label">警告</div>
      </div>
      <div class="ap-batch-sum__item ap-batch-sum__item--ok">
        <div class="ap-batch-sum__num">{{ stats.ok }}</div>
        <div class="ap-batch-sum__label">正常</div>
      </div>
    </div>

    <div v-if="app.subOrders && app.subOrders.length" class="ap-block">
      <div class="ap-block__title">
        拆单预览 · {{ splitTitle }}（审批通过后各自成单并独立回写）
      </div>
      <div class="ap-table-scroll">
        <table class="ui-table ap-sub-table">
          <thead>
            <tr>
              <th>子单号</th>
              <th>服务方案</th>
              <th style="width: 90px">人数</th>
              <th style="width: 90px">通过</th>
              <th style="width: 110px">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in app.subOrders" :key="s.code">
              <td class="ap-nowrap ap-num">{{ s.code }}</td>
              <td class="ap-nowrap">{{ s.plan }}</td>
              <td class="ap-nowrap ap-num">{{ s.count }}</td>
              <td class="ap-nowrap ap-num">—</td>
              <td><UiTag text="待生成" type="default" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="pv-toolbar ap-batch-toolbar">
      <div class="ui-space ap-wrap">
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="selectAll">全选</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="invert">反选</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="selectLevel('warn')">只选警告 {{ stats.warn }}</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="selectLevel('ok')">只选正常 {{ stats.ok }}</button>
      </div>
      <div class="ap-sel-count">已选 <b>{{ selectedCount }}</b> / {{ stats.total }} 人</div>
    </div>

    <div class="ap-table-scroll">
      <table class="ui-table ap-items-table">
        <thead>
          <tr>
            <th style="width: 44px"></th>
            <th style="width: 56px">序号</th>
            <th>工号</th>
            <th>姓名</th>
            <th>部门</th>
            <th>服务方案</th>
            <th>变更前</th>
            <th>变更后</th>
            <th>校验结果</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(it, i) in app.items || []" :key="it.key">
            <td>
              <label class="ui-check ap-row-check">
                <input
                  type="checkbox"
                  :checked="!!selected[it.key]"
                  :disabled="it.level === 'block'"
                  @change="toggle(it, $event.target.checked)"
                />
                <span class="ui-check__box">✓</span>
              </label>
            </td>
            <td class="ap-nowrap ap-num">{{ i + 1 }}</td>
            <td class="ap-nowrap ap-num">{{ it.key }}</td>
            <td class="ap-nowrap">{{ it.name }}</td>
            <td class="ap-nowrap">{{ it.dept }}</td>
            <td class="ap-nowrap">{{ it.plan }}</td>
            <td class="ap-nowrap">{{ it.from }}</td>
            <td class="ap-nowrap">{{ it.to }}</td>
            <td>
              <UiTag :text="levelText(it)" :type="levelType(it)" />
              <span v-if="it.msg" class="ap-subline ap-subline--wrap">{{ it.msg }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="ap-block__title ap-mt-md">审批结果</div>
    <div class="ap-radio-row">
      <label class="ap-result-radio">
        <input v-model="mode" type="radio" name="apMode" value="all" />
        <span>全部通过 <b>{{ stats.total }}</b> 人</span>
      </label>
      <label class="ap-result-radio">
        <input v-model="mode" type="radio" name="apMode" value="selected" />
        <span>按勾选通过 <b>{{ selectedCount }}</b> 人，其余明细驳回</span>
      </label>
      <label class="ap-result-radio">
        <input v-model="mode" type="radio" name="apMode" value="clean" />
        <span>仅通过无警告的 <b>{{ stats.ok }}</b> 人，其余明细驳回</span>
      </label>
    </div>

    <div class="ui-field ap-mt-md">
      <label class="ui-field__label">审批意见</label>
      <textarea v-model="comment" class="ui-textarea" rows="3" placeholder="请输入审批意见，会随每条明细一起留痕"></textarea>
    </div>

    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">取消</button>
      <button type="button" class="ui-btn ui-btn--danger" @click="finish(true)">驳回全部</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="finish(false)">{{ passLabel }}</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { clone } from '../data/approvalMeta'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  app: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:modelValue', 'submit'])

const selected = ref({})
const mode = ref('all')
const comment = ref('')

const items = computed(() => props.app.items || [])

const stats = computed(() => {
  const list = items.value
  return {
    total: list.length,
    block: list.filter((i) => i.level === 'block').length,
    warn: list.filter((i) => i.level === 'warn').length,
    ok: list.filter((i) => i.level === 'ok').length
  }
})

const selectedCount = computed(() => items.value.filter((it) => selected.value[it.key]).length)

const flowNodes = computed(() => {
  const a = props.app || {}
  if (a.nodes && a.nodes.length) {
    return a.nodes.map((n) => ({
      name: n.name,
      time: n.time,
      state: n.state === 'current' ? 'active' : n.state === 'done' ? 'done' : ''
    }))
  }
  return [
    { name: a.applicant ? `发起人 · ${a.applicant}` : '发起人', state: 'done' },
    { name: '当前审批', state: 'active' },
    { name: '结束', state: '' }
  ]
})

const splitTitle = computed(() => {
  const subs = (props.app && props.app.subOrders) || []
  if (subs.length > 1) return `按服务方案拆成 ${subs.length} 张子单`
  return '单方案，无需拆分（1 张子单）'
})

const passLabel = computed(() => {
  if (mode.value === 'all') return `通过全部 ${stats.value.total} 人`
  if (mode.value === 'clean') return `通过无警告的 ${stats.value.ok} 人`
  return `通过勾选的 ${selectedCount.value} 人`
})

function init() {
  mode.value = 'all'
  comment.value = ''
  const sel = {}
  items.value.forEach((it) => {
    if (it.level !== 'block') sel[it.key] = true
  })
  selected.value = sel
}

watch(() => props.modelValue, (v) => {
  if (v) init()
}, { immediate: true })

watch(() => props.app && props.app.id, () => {
  if (props.modelValue) init()
})

function levelText(it) {
  if (it.level === 'block') return '阻断'
  if (it.level === 'warn') return '警告'
  return '正常'
}
function levelType(it) {
  if (it.level === 'block') return 'error'
  if (it.level === 'warn') return 'warning'
  return 'success'
}

function toggle(it, checked) {
  if (it.level === 'block') return
  selected.value = { ...selected.value, [it.key]: checked }
}

function selectAll() {
  const sel = {}
  items.value.forEach((it) => { if (it.level !== 'block') sel[it.key] = true })
  selected.value = sel
}

function invert() {
  const sel = {}
  items.value.forEach((it) => {
    if (it.level === 'block') return
    if (!selected.value[it.key]) sel[it.key] = true
  })
  selected.value = sel
}

function selectLevel(level) {
  const sel = {}
  items.value.forEach((it) => { if (it.level === level) sel[it.key] = true })
  selected.value = sel
}

function finish(rejectAll) {
  const list = clone(items.value)
  list.forEach((it) => {
    if (rejectAll) {
      it.result = 'rejected'
    } else if (mode.value === 'all') {
      it.result = 'approved'
    } else if (mode.value === 'clean') {
      it.result = it.level === 'ok' ? 'approved' : 'rejected'
    } else {
      it.result = selected.value[it.key] ? 'approved' : 'rejected'
    }
  })
  const passed = list.filter((it) => it.result === 'approved').length
  const rejected = list.length - passed
  const status = rejected === 0 ? '已通过' : passed === 0 ? '已驳回' : '部分通过'
  const node = rejected === 0 ? '已完成' : '已完成（部分明细驳回）'
  emit('submit', {
    items: list,
    passed,
    rejected,
    status,
    node,
    comment: comment.value.trim()
  })
}
</script>

<style scoped>
.ap-block { margin-top: 16px; }
.ap-block--first { margin-top: 0; }
.ap-block__title { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.ap-steps { padding: 4px 0 2px; flex-wrap: wrap; }
.ap-summary { row-gap: 12px; }
.ap-batch-sum {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 16px;
}
.ap-batch-sum__item {
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--background);
}
.ap-batch-sum__num { font-size: 20px; font-weight: 600; line-height: 1.3; font-variant-numeric: tabular-nums; }
.ap-batch-sum__label { font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.ap-batch-sum__item--ok .ap-batch-sum__num { color: var(--palette-success-6); }
.ap-batch-sum__item--block .ap-batch-sum__num { color: var(--palette-error-6); }
.ap-batch-sum__item--warn .ap-batch-sum__num { color: var(--palette-warning-6); }
.ap-table-scroll { width: 100%; overflow-x: auto; }
.ap-sub-table { min-width: 520px; }
.ap-items-table { min-width: 1080px; }
.ap-nowrap { white-space: nowrap; }
.ap-subline { display: block; font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.ap-subline--wrap { white-space: normal; line-height: 1.5; }
.ap-batch-toolbar { margin-top: var(--space-md); margin-bottom: var(--space-xs); align-items: center; }
.ap-wrap { flex-wrap: wrap; }
.ap-sel-count { font-size: 12px; color: var(--muted-foreground); }
.ap-row-check { display: inline-flex; vertical-align: middle; }
.ap-mt-md { margin-top: var(--space-md); }
.ap-radio-row { display: flex; flex-wrap: wrap; gap: 10px 22px; }
.ap-result-radio { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
.ap-result-radio b { font-weight: 600; }
@media (max-width: 720px) {
  .ap-batch-sum { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
