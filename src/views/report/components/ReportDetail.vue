<template>
  <UiModal :model-value="modelValue" title="汇报详情" size="lg" @update:model-value="emit('update:modelValue', $event)">
    <template #default>
      <div class="rp-detail-head">
        <div class="rp-detail-head__title">
          <UiTag :text="typeLabel" :type="typeTag" />
          <span>{{ report.title }}</span>
          <UiTag v-if="report.status" :text="report.status" :type="report.status === '已提交' ? 'success' : 'default'" />
        </div>
      </div>
      <div class="rp-detail-meta">
        <span>提交人：{{ report.submitter || '—' }}</span>
        <span>汇报对象：{{ report.receiver || '—' }}</span>
        <span>抄送：{{ ccText }}</span>
        <span>提交时间：{{ report.submitAt || '草稿未提交' }}</span>
        <span>日期：{{ report.date || '—' }}</span>
      </div>
      <div class="rp-section">
        <div class="rp-section__title">{{ mainLabel }}</div>
        <div class="rp-section__body">{{ report.main || '—' }}</div>
      </div>
      <div class="rp-section">
        <div class="rp-section__title">{{ nextLabel }}</div>
        <div class="rp-section__body">{{ report.next || '—' }}</div>
      </div>
      <div class="rp-section">
        <div class="rp-section__title">问题与协调</div>
        <div class="rp-section__body">{{ report.problem || '无' }}</div>
      </div>
      <div v-if="attachments.length" class="rp-section">
        <div class="rp-section__title">附件（{{ attachments.length }}）</div>
        <div class="rp-attach-list">
          <div v-for="(f, i) in attachments" :key="f.name + i" class="rp-attach">
            <div class="rp-attach__info">
              <span class="rp-attach__icon">{{ fileIcon(f.name) }}</span>
              <span class="rp-attach__name">{{ f.name }}</span>
              <span v-if="f.size && f.size !== '—'" class="rp-attach__size">{{ f.size }}</span>
            </div>
            <button type="button" class="ui-btn ui-btn--link" @click="emit('download', f.name)">下载</button>
          </div>
        </div>
      </div>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  report: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:modelValue', 'download'])

const typeLabel = computed(() => ({ daily: '日报', weekly: '周报', monthly: '月报' }[props.report.type] || '汇报'))
const typeTag = computed(() => ({ daily: 'primary', weekly: 'success', monthly: 'warning' }[props.report.type] || ''))
const mainLabel = computed(() => ({ daily: '今日工作', weekly: '本周工作', monthly: '本月工作' }[props.report.type] || '工作内容'))
const nextLabel = computed(() => ({ daily: '明日计划', weekly: '下周计划', monthly: '下月计划' }[props.report.type] || '后续计划'))

const ccText = computed(() => {
  const cc = props.report.cc
  if (Array.isArray(cc) && cc.length) return cc.join('、')
  if (typeof cc === 'string' && cc) return cc
  return '无'
})

const attachments = computed(() => {
  const r = props.report
  if (Array.isArray(r.attachments) && r.attachments.length) {
    return r.attachments.map((f) => (typeof f === 'string' ? { name: f, size: '' } : f))
  }
  if (r.attachment) {
    return String(r.attachment).split(/[、,，]/).filter(Boolean).map((name) => ({ name, size: '' }))
  }
  return []
})

function fileIcon(name) {
  if (/\.(png|jpe?g|gif|webp|bmp)$/i.test(name)) return '🖼️'
  if (/\.pdf$/i.test(name)) return '📕'
  if (/\.(xlsx?|csv)$/i.test(name)) return '📊'
  if (/\.(docx?)$/i.test(name)) return '📝'
  return '📎'
}
</script>

<style scoped>
.rp-detail-head { margin-bottom: 10px; }
.rp-detail-head__title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 16px; font-weight: 600; }
.rp-detail-meta { display: flex; flex-wrap: wrap; gap: 8px 20px; padding-bottom: 12px; font-size: 12px; color: var(--muted-foreground); border-bottom: 1px solid var(--divider-color); }
.rp-section { margin-top: 14px; }
.rp-section__title { font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.rp-section__body { font-size: 13px; line-height: 1.8; white-space: pre-wrap; color: rgba(0, 0, 0, .78); }
.rp-attach-list { display: flex; flex-direction: column; gap: 6px; }
.rp-attach { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; background: var(--palette-neutral-2); border-radius: 6px; font-size: 12px; }
.rp-attach__info { display: flex; align-items: center; gap: 6px; min-width: 0; }
.rp-attach__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rp-attach__size { color: var(--muted-foreground); font-size: 11px; }
</style>
