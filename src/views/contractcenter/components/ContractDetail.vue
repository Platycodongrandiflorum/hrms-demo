<template>
  <UiModal :model-value="modelValue" :title="`合同详情 · ${contract.code || ''}`" size="lg" @update:model-value="emit('update:modelValue', $event)">
    <div class="cd-head">
      <div class="cd-tags">
        <UiTag :text="stageText(contract)" :type="stageTone(contract.stage)" />
        <UiTag :text="effect" :type="effectTone(effect)" />
        <UiTag :text="contract.kind" type="outline" />
        <UiTag v-if="contract.way" :text="contract.way" type="outline" />
        <UiTag :text="contract.useTpl === false ? '上传合同' : '使用模板'" type="outline" />
      </div>
      <span class="cd-time">
        {{ contract.stage === '已归档' ? `归档时间 ${contract.archiveAt || '—'}` : `发起时间 ${contract.createTime || '—'}` }}
      </span>
    </div>

    <div v-if="contract.stage === '审核驳回' && contract.rejectReason" class="cd-alert cd-alert--error">
      <b>法务驳回原因：</b>{{ contract.rejectReason }}　请修改后重新上传合同并再次提交审核。
    </div>
    <div v-if="contract.terminated" class="cd-alert cd-alert--warning">
      <b>合同已终止：</b>{{ contract.terminated.date }}　{{ contract.terminated.type }}　{{ contract.terminated.reason }}
    </div>

    <div class="cd-block">
      <div class="cd-block__title">签署进度</div>
      <div class="cd-steps">
        <template v-for="(s, i) in flow" :key="s">
          <div v-if="i" class="cd-steps__line" :class="{ 'is-done': i <= currentStep }"></div>
          <div class="cd-steps__item" :class="{ 'is-done': i < currentStep, 'is-active': i === currentStep }">
            <span class="cd-steps__idx">{{ i < currentStep ? '✓' : i + 1 }}</span>
            <span>{{ stepLabel(s) }}</span>
          </div>
        </template>
      </div>
    </div>

    <div class="cd-block">
      <div class="cd-block__title">合同信息</div>
      <div class="ui-desc">
        <div v-for="row in infoRows" :key="row[0]" class="ui-desc__item">
          <div class="ui-desc__label">{{ row[0] }}</div>
          <div class="ui-desc__value">{{ row[1] }}</div>
        </div>
      </div>
    </div>

    <div class="cd-block">
      <div class="cd-block__title">用印与签署</div>
      <div class="ui-desc">
        <div v-for="row in signRows" :key="row[0]" class="ui-desc__item">
          <div class="ui-desc__label">{{ row[0] }}</div>
          <div class="ui-desc__value">{{ row[1] }}</div>
        </div>
      </div>
      <div v-if="contract.signRecord" class="ui-desc" style="margin-top: 8px">
        <div class="ui-desc__item"><div class="ui-desc__label">纸质件份数</div><div class="ui-desc__value">{{ contract.signRecord.copies }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">发放日期</div><div class="ui-desc__value pv-num">{{ contract.signRecord.sendDate }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">对手方签署日期</div><div class="ui-desc__value pv-num">{{ contract.signRecord.signDate }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">回收日期</div><div class="ui-desc__value pv-num">{{ contract.signRecord.backDate }}</div></div>
      </div>
    </div>

    <div class="cd-block">
      <div class="cd-block__title">{{ contract.bizType === 'biz' ? '客户与联系人' : '员工与签署信息' }}</div>
      <div class="ui-desc">
        <div v-for="row in partyRows" :key="row[0]" class="ui-desc__item">
          <div class="ui-desc__label">{{ row[0] }}</div>
          <div class="ui-desc__value">{{ row[1] }}</div>
        </div>
      </div>
    </div>

    <div class="cd-block">
      <div class="cd-block__title">变更与解除记录</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>生效时间</th><th>变更模板</th><th>变更前</th><th>变更后</th><th>变更原因</th><th>状态</th><th>签署方式</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(ch, i) in contract.changes || []" :key="i">
              <td class="pv-num">{{ ch.effectiveDate || ch.date || '—' }}</td>
              <td>{{ ch.tplName || '—' }}</td>
              <td>{{ ch.before || '—' }}</td>
              <td>{{ ch.after || '—' }}</td>
              <td>{{ ch.reason || '—' }}</td>
              <td>{{ ch.status || '—' }}</td>
              <td>{{ ch.way || '—' }}</td>
            </tr>
            <tr v-if="!(contract.changes || []).length">
              <td colspan="7"><div class="pv-empty-cell">暂无变更记录，合同变更协议归档后会自动写入这里</div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="cd-block">
      <div class="cd-block__title">操作记录<span class="cd-block__sub">共 {{ (contract.logs || []).length }} 条</span></div>
      <div class="cd-timeline">
        <div v-for="(l, i) in contract.logs || []" :key="i" class="cd-timeline__item">
          <span class="cd-timeline__time">{{ l.time }}</span>
          <span>{{ l.action }}</span>
          <span class="cd-timeline__op">（{{ l.operator }}）</span>
          <div v-if="l.note" class="cd-timeline__note">{{ l.note }}</div>
        </div>
        <div v-if="!(contract.logs || []).length" class="cd-timeline__empty">暂无操作记录</div>
      </div>
    </div>

    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">关闭</button>
      <button v-if="tpl" type="button" class="ui-btn ui-btn--primary" @click="previewOpen = true">预览合同模板</button>
    </template>

    <UiModal v-model="previewOpen" :title="`模板预览 · ${tpl?.name || ''}`" size="lg">
      <div class="cd-preview-head">
        <UiTag :text="tpl?.type || ''" type="outline" />
        <UiTag :text="tpl?.version || ''" type="outline" />
        <span class="ui-text--tertiary" style="font-size: 12px; margin-left: auto">变量已按本合同与员工数据填充，仅用于预览</span>
      </div>
      <div class="cd-preview" v-html="previewHtml"></div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="previewOpen = false">关闭</button>
      </template>
    </UiModal>
  </UiModal>
</template>

<script setup>
import { computed, ref } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import {
  contractVarCtx, daysLeft, effectOf, effectTone, renderTemplateHtml,
  stageText, stageTone, useContractStore
} from '@/stores/contracts'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  contract: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:modelValue'])

const store = useContractStore()
const effect = computed(() => effectOf(props.contract))
const previewOpen = ref(false)

const tpl = computed(() => {
  const c = props.contract
  if (!c || !c.tplName) return null
  return (
    store.templates.find((t) => c.tplId && t.id === Number(c.tplId)) ||
    store.templates.find((t) => t.name === c.tplName) ||
    null
  )
})
const previewHtml = computed(() => renderTemplateHtml(tpl.value?.body || '', contractVarCtx(props.contract)))

const flow = computed(() => {
  const c = props.contract
  const full = ['待发起', '待法务审核', '待员工签署', '待企业盖章', '待上传签署文件', '已归档']
  if (c.useTpl !== false && c.stage !== '待法务审核' && c.stage !== '审核驳回') {
    return ['待发起', '待员工签署', '待企业盖章', '待上传签署文件', '已归档']
  }
  return full
})
const currentStep = computed(() => {
  const c = props.contract
  if (c.stage === '审核驳回') {
    const i = flow.value.indexOf('待法务审核')
    return i < 0 ? 0 : i
  }
  const i = flow.value.indexOf(c.stage)
  return i < 0 ? 0 : i
})

function stepLabel(s) {
  return stageText({ ...props.contract, stage: s })
}
function daysCell() {
  const c = props.contract
  if (c.stage !== '已归档') return '—'
  const d = daysLeft(c.end)
  if (d < 0) return `已逾期 ${-d} 天`
  return `剩余 ${d} 天`
}
function money(n) {
  return `¥${Number(n || 0).toLocaleString('zh-CN')}`
}

const infoRows = computed(() => {
  const c = props.contract
  const rows = [
    ['合同编号', c.code],
    ['合同类型', c.type],
    ['签约主体', c.entity],
    ['合同开始日期', c.start],
    ['合同结束日期', c.end],
    ['剩余天数', daysCell()],
    ['签署方式', c.stage === '待发起' ? '未选择（发起时确定）' : `${c.way || '—'}${c.way === '电子签' && c.signPlatform ? `（${c.signPlatform}）` : ''}`],
    ['合同模板', c.tplName ? `${c.tplName}${tpl.value ? ` · ${tpl.value.version}` : ''}` : '未使用模板（上传线下合同）'],
    ['合同文件', c.file || c.fileName || (c.useTpl ? '由模板生成，无需上传' : '—')],
    ['合同状态', effect.value],
    ['流程状态', stageText(c)],
    ['归档方式', c.archiveType || '—'],
    ['归档时间', c.archiveAt || '—']
  ]
  if (c.bizType !== 'biz') rows.splice(6, 0, ['续签次数', String(c.renewCount || 0)])
  return rows
})

const signRows = computed(() => {
  const c = props.contract
  return [
    ['签署方式', c.stage === '待发起' ? '未选择（发起时确定）' : c.way || '—'],
    ['电子签平台', c.signPlatform || '—'],
    ['签署有效期', c.signExpire ? `${c.signExpire} 天` : '—'],
    ['平台任务号', c.signTaskId || '—'],
    ['签署状态', c.signState || '—'],
    ['发起时间', c.signSentAt || '—'],
    ['用印与签署顺序', c.sealOrder || '—'],
    ['盖章日期', c.sealDate || '—'],
    ['签署件扫描件', c.scan || '—'],
    ['合同文件', c.file || c.fileName || (c.useTpl ? '由模板生成，无需上传' : '—')]
  ]
})

const partyRows = computed(() => {
  const c = props.contract
  if (c.bizType === 'biz') {
    return [
      ['客户名称', c.customer],
      ['业务类型', c.business],
      ['客户联系人', c.customerSigner || '—'],
      ['联系电话', c.customerPhone || '—'],
      ['联系邮箱', c.customerEmail || '—'],
      ['我方签署人', c.owner || '—'],
      ['合同金额', money(c.amount)],
      ['结算方式', c.settle || '—'],
      ['签署件扫描件', c.scan || '—']
    ]
  }
  const rows = [
    ['员工姓名', c.empName],
    ['工号', c.empNo],
    ['身份证号', c.idCard],
    ['部门', c.dept],
    ['职务', c.position],
    ['合同文件', c.file || c.fileName || (c.useTpl ? '由模板生成，无需上传' : '—')],
    ['签署件扫描件', c.scan || '—'],
    ['变更说明', c.changeNote || '—']
  ]
  if (c.trialStart || c.trialEnd) rows.push(['试用期', `${c.trialStart || '—'} ~ ${c.trialEnd || '—'}`])
  if (c.salary) rows.push(['基本薪资（元 / 月）', Number(c.salary).toLocaleString('zh-CN')])
  return rows
})
</script>

<style scoped>
.cd-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
.cd-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.cd-time { font-size: 12px; color: var(--muted-foreground); }
.cd-alert { padding: 9px 12px; margin-bottom: 12px; font-size: 12px; line-height: 1.6; border-radius: 6px; }
.cd-alert--error { color: var(--palette-error-7); background: var(--palette-error-1); border: 1px solid var(--palette-error-3); }
.cd-alert--warning { color: var(--palette-warning-7); background: var(--palette-warning-1); border: 1px solid var(--palette-warning-3); }
.cd-block { margin-top: 16px; }
.cd-block__title { margin-bottom: 8px; font-size: 13px; font-weight: 600; }
.cd-block__sub { margin-left: 8px; font-size: 12px; font-weight: 400; color: var(--muted-foreground); }
.cd-steps { display: flex; align-items: center; gap: 2px; padding: 6px 0; overflow-x: auto; }
.cd-steps__item { display: flex; align-items: center; gap: 5px; flex: none; font-size: 12px; color: var(--muted-foreground); }
.cd-steps__idx { width: 20px; height: 20px; display: grid; place-items: center; font-size: 11px; border: 1px solid var(--border); border-radius: 50%; }
.cd-steps__item.is-done, .cd-steps__item.is-active { color: var(--primary); }
.cd-steps__item.is-done .cd-steps__idx { color: #fff; background: var(--primary); border-color: var(--primary); }
.cd-steps__item.is-active .cd-steps__idx { font-weight: 600; border-color: var(--primary); }
.cd-steps__line { flex: 1; min-width: 14px; height: 1px; margin: 0 6px; background: var(--border); }
.cd-steps__line.is-done { background: var(--primary); }
.cd-timeline { display: flex; flex-direction: column; gap: 8px; }
.cd-timeline__item { padding-left: 10px; font-size: 12px; line-height: 1.6; border-left: 2px solid var(--divider-color); }
.cd-timeline__time { margin-right: 8px; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
.cd-timeline__op { color: var(--muted-foreground); }
.cd-timeline__note { color: var(--muted-foreground); }
.cd-timeline__empty { font-size: 12px; color: var(--muted-foreground); }
.cd-preview-head { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
.cd-preview { max-height: 52vh; overflow: auto; padding: 16px 18px; font-size: 13px; line-height: 2; white-space: pre-wrap; border: 1px solid var(--card-border); border-radius: var(--radius); background: #fff; }
.cd-preview :deep(.ct-var-miss) { color: var(--palette-error-6); background: var(--palette-error-1); padding: 0 3px; border-radius: 3px; }
</style>
