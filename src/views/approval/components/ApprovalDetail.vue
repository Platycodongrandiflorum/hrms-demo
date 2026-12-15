<template>
  <UiModal
    :model-value="modelValue"
    :title="modalTitle"
    :size="isBatch ? '2xl' : 'lg'"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <!-- 批量单只读详情 -->
    <template v-if="isBatch">
      <div class="ap-block ap-block--first">
        <div class="ap-block__title">审批流程</div>
        <div class="ui-steps ap-steps">
          <template v-for="(n, i) in batchFlow" :key="i">
            <span v-if="i" class="ui-steps__line"></span>
            <div
              class="ui-steps__item"
              :class="n.state === 'done' ? 'ui-steps__item--done' : n.state === 'active' ? 'ui-steps__item--active' : ''"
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
          <div class="ui-desc__item"><div class="ui-desc__label">明细条数</div><div class="ui-desc__value pv-num">{{ app.detailCount || 0 }}</div></div>
        </div>
      </div>

      <div class="ap-batch-sum">
        <div class="ap-batch-sum__item">
          <div class="ap-batch-sum__num">{{ batchStats.total }}</div>
          <div class="ap-batch-sum__label">明细总数</div>
        </div>
        <div class="ap-batch-sum__item ap-batch-sum__item--ok">
          <div class="ap-batch-sum__num">{{ batchStats.passed }}</div>
          <div class="ap-batch-sum__label">通过</div>
        </div>
        <div class="ap-batch-sum__item ap-batch-sum__item--block">
          <div class="ap-batch-sum__num">{{ batchStats.rejected }}</div>
          <div class="ap-batch-sum__label">驳回</div>
        </div>
        <div class="ap-batch-sum__item ap-batch-sum__item--warn">
          <div class="ap-batch-sum__num">{{ batchStats.warn }}</div>
          <div class="ap-batch-sum__label">含警告</div>
        </div>
      </div>

      <template v-if="app.subOrders && app.subOrders.length">
        <div class="ap-block">
          <div class="ap-block__title">
            {{ isPreview ? '拆单预览' : '拆单结果' }} · {{ splitTitle }}
            <template v-if="isPreview">（审批通过后各自成单并独立回写）</template>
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
                  <td class="ap-nowrap ap-num">{{ isPreview ? '—' : s.passed }}</td>
                  <td>
                    <UiTag v-if="isPreview" text="待生成" type="default" />
                    <UiTag v-else :text="subOrderStatus(s, app)" :type="tagType(subOrderStatus(s, app))" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <div class="ap-block">
        <div class="ap-block__title">逐人明细</div>
        <div v-if="!app.items" class="ui-alert ui-alert--info">
          <span class="ui-alert__icon">i</span>
          <span>本单共 <b>{{ app.detailCount || 0 }}</b> 条明细，请导出后查看。</span>
        </div>
        <template v-else>
          <div class="ap-table-scroll">
            <table class="ui-table ap-items-table">
              <thead>
                <tr>
                  <th style="width: 56px">序号</th>
                  <th>工号</th>
                  <th>姓名</th>
                  <th>部门</th>
                  <th>服务方案</th>
                  <th>变更前</th>
                  <th>变更后</th>
                  <th style="width: 240px">结果</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(it, i) in app.items" :key="it.key || i">
                  <td class="ap-nowrap ap-num">{{ i + 1 }}</td>
                  <td class="ap-nowrap ap-num">{{ it.key }}</td>
                  <td class="ap-nowrap">{{ it.name }}</td>
                  <td class="ap-nowrap">{{ it.dept }}</td>
                  <td class="ap-nowrap">{{ it.plan }}</td>
                  <td class="ap-nowrap">{{ it.from }}</td>
                  <td class="ap-nowrap">{{ it.to }}</td>
                  <td>
                    <UiTag :text="itemResultText(it)" :type="itemResultType(it)" />
                    <span v-if="it.msg" class="ap-subline ap-subline--wrap">{{ it.msg }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="ap-detail-foot">
            <span>共 {{ app.items.length }} 条明细</span>
            <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="exportItems">导出明细</button>
          </div>
        </template>
      </div>

      <div class="ap-block">
        <div class="ap-block__title">下游回写</div>
        <div class="ap-table-scroll">
          <table class="ui-table ap-writeback">
            <thead>
              <tr>
                <th style="width: 140px">模块</th>
                <th>回写内容</th>
                <th style="width: 190px">范围</th>
                <th style="width: 120px">状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in writebackRows" :key="r[0]">
                <td class="ap-nowrap">{{ r[0] }}</td>
                <td>{{ r[1] }}</td>
                <td class="ap-nowrap pv-num">{{ r[2] }}</td>
                <td><UiTag :text="r[3]" :type="r[4]" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="app.comment" class="ap-block">
        <div class="ap-block__title">审批意见</div>
        <div class="ap-comment-box">{{ app.comment }}</div>
      </div>
    </template>

    <!-- 单条单 -->
    <template v-else>
      <div class="ap-block ap-block--first">
        <div class="ap-block__title">审批流程</div>
        <div class="ui-steps ap-steps">
          <template v-for="(n, i) in singleFlow" :key="i">
            <span v-if="i" class="ui-steps__line"></span>
            <div
              class="ui-steps__item"
              :class="n.state === 'done' ? 'ui-steps__item--done' : n.state === 'active' ? 'ui-steps__item--active' : ''"
            >
              <span class="ui-steps__idx">{{ n.state === 'done' ? '✓' : i + 1 }}</span>
              <span>{{ n.name }}</span>
            </div>
          </template>
        </div>
      </div>

      <div class="ui-desc pv-kv--2 ap-detail-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">申请编号</div><div class="ui-desc__value pv-num">{{ app.id || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">申请类型</div><div class="ui-desc__value">{{ app.cat }} / {{ app.sub }}</div></div>
        <div class="ui-desc__item ap-span-2"><div class="ui-desc__label">申请标题</div><div class="ui-desc__value">{{ app.title || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">申请人</div><div class="ui-desc__value">{{ app.applicant || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">{{ mode === 'handle' ? '申请日期' : '提交日期' }}</div><div class="ui-desc__value pv-num">{{ displayDate }}</div></div>
        <template v-if="mode !== 'handle'">
          <div class="ui-desc__item"><div class="ui-desc__label">当前状态</div><div class="ui-desc__value"><UiTag :text="app.status || app.result || '审批中'" :type="tagType(app.status || app.result || '审批中')" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">当前节点</div><div class="ui-desc__value">{{ app.node || '—' }}</div></div>
        </template>
      </div>

      <div v-if="mode === 'handle'" class="ap-block">
        <div class="ap-block__title">审批意见</div>
        <textarea v-model="comment" class="ui-textarea" rows="3" placeholder="请输入审批意见"></textarea>
      </div>
    </template>

    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">{{ mode === 'handle' && !isBatch ? '取消' : '关闭' }}</button>
      <template v-if="isBatch">
        <button type="button" class="ui-btn ui-btn--primary" @click="exportItems">导出明细</button>
      </template>
      <template v-else-if="mode === 'handle'">
        <button type="button" class="ui-btn ui-btn--danger" @click="submit(false)">拒绝</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit(true)">通过</button>
      </template>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastInfo, toastWarn } from '@/utils/toast'
import { subOrderStatus } from '../data/approvalMeta'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  app: { type: Object, default: () => ({}) },
  mode: { type: String, default: 'view' }
})
const emit = defineEmits(['update:modelValue', 'submit'])
const comment = ref('')

watch(() => props.modelValue, (v) => {
  if (v) comment.value = ''
})

const isBatch = computed(() =>
  !!(props.app && (props.app.items || props.app.mode === 'batch' || (props.app.detailCount && props.app.detailCount > 1)))
)

const batchCount = computed(() => {
  const a = props.app || {}
  return a.detailCount || (a.items ? a.items.length : 0)
})

const modalTitle = computed(() => {
  const sub = (props.app && props.app.sub) || ''
  if (isBatch.value) return `审批详情 · ${sub || '批量异动'} · ${batchCount.value} 人`
  return props.mode === 'handle' ? `审批处理 · ${sub}` : `审批详情 · ${sub}`
})

const STATUS_MAP = {
  审批中: 'warning', 待处理: 'warning', 部分通过: 'warning',
  已通过: 'success', 已拒绝: 'error', 已驳回: 'error',
  已撤回: 'default', 草稿: 'default', 已抄送: 'default'
}
function tagType(s) {
  return STATUS_MAP[s] || ''
}

const displayDate = computed(() => {
  const a = props.app || {}
  if (a.date) return a.date
  if (a.submitDate) return String(a.submitDate).slice(0, 10)
  return '—'
})

const finalStatus = computed(() => {
  const st = props.app && props.app.status
  return !!st && st !== '审批中' && st !== '待处理' && st !== '已抄送' && st !== '已撤回' && st !== '草稿'
})

const singleFlow = computed(() => {
  const a = props.app || {}
  if (a.nodes && a.nodes.length) {
    return a.nodes.map((n) => ({
      name: n.name,
      state: n.state === 'current' ? 'active' : n.state === 'done' ? 'done' : ''
    }))
  }
  const st = a.status
  const final = ['已通过', '已拒绝', '已撤回', '部分通过', '已驳回'].includes(st)
  if (st === '草稿') {
    return [{ name: '草稿未提交', state: 'active' }, { name: '发起审批', state: '' }, { name: '结束', state: '' }]
  }
  return [
    { name: a.applicant ? `发起人 · ${a.applicant}` : '发起人', state: 'done' },
    { name: final ? '审批完成' : '当前审批', state: final ? 'done' : 'active' },
    { name: '结束', state: final ? 'done' : '' }
  ]
})

const batchFlow = computed(() => {
  const a = props.app || {}
  if (a.nodes && a.nodes.length) {
    return a.nodes.map((n) => ({
      name: n.name,
      state: n.state === 'current' ? 'active' : n.state === 'done' ? 'done' : ''
    }))
  }
  const final = finalStatus.value
  return [
    { name: a.applicant ? `发起人 · ${a.applicant}` : '发起人', state: 'done' },
    { name: final ? '审批完成' : '当前审批', state: final ? 'done' : 'active' },
    { name: '结束', state: final ? 'done' : '' }
  ]
})

const isPreview = computed(() => {
  const st = props.app && props.app.status
  return !st || st === '审批中' || st === '待处理'
})

const splitTitle = computed(() => {
  const subs = (props.app && props.app.subOrders) || []
  if (subs.length > 1) return `按服务方案拆成 ${subs.length} 张子单`
  return '单方案，无需拆分（1 张子单）'
})

const batchStats = computed(() => {
  const a = props.app || {}
  if (!a.items) {
    return {
      total: a.detailCount || 0,
      passed: a.passed || 0,
      rejected: a.rejected || 0,
      warn: '—'
    }
  }
  return {
    total: a.items.length,
    passed: a.items.filter((i) => i.result === 'approved').length,
    rejected: a.items.filter((i) => i.result === 'rejected').length,
    warn: a.items.filter((i) => i.level === 'warn').length
  }
})

function itemResultText(it) {
  if (it.result === 'approved') return '通过'
  if (it.result === 'rejected') return '驳回'
  if (it.level === 'warn') return '警告'
  return '待审'
}
function itemResultType(it) {
  if (it.result === 'approved') return 'success'
  if (it.result === 'rejected') return 'error'
  if (it.level === 'warn') return 'warning'
  return 'default'
}

const writebackRows = computed(() => {
  const a = props.app || {}
  const final = finalStatus.value
  const items = a.items || []
  const passed = items.length ? items.filter((i) => i.result === 'approved').length : (a.passed || 0)
  const rejected = items.length ? items.filter((i) => i.result === 'rejected').length : (a.rejected || 0)
  const warn = items.filter((i) => i.level === 'warn').length
  let contractNo = ''
  ;(a.summary || []).forEach((p) => { if (p[0] === '合同编号') contractNo = p[1] })
  const tag = !final ? ['待审批通过', 'default'] : rejected > 0 ? ['部分回写', 'warning'] : ['已回写', 'success']
  return [
    ['花名册', '用工主体 / 所在项目', `${passed} 人`, tag[0], tag[1]],
    ['异动流水', '生成异动记录', `${passed + rejected} 条`, tag[0], tag[1]],
    ['社保公积金', '参保城市与基数', `${warn} 人需重新申报`, tag[0], tag[1]],
    ['客户记录', '退场 / 进场履历', `${passed} 人`, tag[0], tag[1]],
    ['合同管理', '合同人员数变更', `1 份${contractNo ? `（${contractNo}）` : ''}`, tag[0], tag[1]]
  ]
})

function submit(pass) {
  if (!pass && !comment.value.trim()) {
    toastWarn('拒绝时请填写审批意见')
    return
  }
  emit('submit', { pass, comment: comment.value.trim() })
  comment.value = ''
}

function exportItems() {
  toastInfo('已发起导出，稍后可在下载中心查看')
}
</script>

<style scoped>
.ap-block { margin-top: 16px; }
.ap-block--first { margin-top: 0; }
.ap-block__title { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.ap-detail-desc { margin-top: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--divider-color); }
.ap-steps { padding: 4px 0 2px; flex-wrap: wrap; }
.ap-span-2 { grid-column: span 2; }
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
.ap-writeback { min-width: 620px; }
.ap-nowrap { white-space: nowrap; }
.ap-subline { display: block; font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.ap-subline--wrap { white-space: normal; line-height: 1.5; }
.ap-detail-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 8px;
  font-size: 12px;
  color: var(--muted-foreground);
}
.ap-comment-box {
  padding: 8px 10px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  background: var(--palette-neutral-1, rgba(0, 0, 0, 0.02));
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
}
@media (max-width: 720px) {
  .ap-span-2 { grid-column: span 1; }
  .ap-batch-sum { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
