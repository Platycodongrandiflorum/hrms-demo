<template>
  <UiModal :model-value="modelValue" :title="scheme ? `方案快照 · ${scheme.planId}` : '方案快照'" size="lg" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="scheme">
      <div class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">方案 ID / 编码</div><div class="ui-desc__value">{{ scheme.planId }} · {{ scheme.code }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">方案名称</div><div class="ui-desc__value">{{ scheme.name }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户 / 合同</div><div class="ui-desc__value">{{ clientName }} · {{ scheme.contractNo || '无合同' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">服务费率</div><div class="ui-desc__value">{{ scheme.ratio }}%（按代收代付计提）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">开票税点</div><div class="ui-desc__value">{{ scheme.taxRate || 6 }}%</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计价周期</div><div class="ui-desc__value">{{ scheme.cycle || '月结' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">默认结算口径</div><div class="ui-desc__value">{{ scheme.settleMode || '代收代付' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">版本</div><div class="ui-desc__value">{{ scheme.ver || '—' }}</div></div>
      </div>
      <p class="pv-section__title" style="margin-top: 16px">福利包目录（方案快照只读）</p>
      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead><tr><th>业务线</th><th>福利包 / 产品</th><th>单位</th><th class="pv-num">基准价</th><th>结算 / 等待期</th></tr></thead>
          <tbody>
            <tr v-for="(pk, i) in scheme.pkgs || []" :key="i">
              <td><UiTag :text="pk.line" type="primary" /></td>
              <td class="pv-strong">{{ pk.name || pk.pkgName || pk.id || '—' }}</td>
              <td>{{ pk.unit || '—' }}</td>
              <td class="pv-num">{{ pk.price == null ? '按方案' : money0(pk.price) }}</td>
              <td>{{ pk.settle || (pk.wait ? `等待期 ${pk.wait} 天` : '—') }}</td>
            </tr>
            <tr v-if="!(scheme.pkgs || []).length"><td colspan="5" class="pv-empty-cell">方案快照未包含福利包</td></tr>
          </tbody>
        </table>
      </div>
      <div class="pv-note" style="margin-top: 12px">该快照由「服务方案」模块维护，福利侧只读；如需改价请在方案模块新增版本。</div>
    </template>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="$emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { useWelfareStore } from '@/stores/welfare'
import { schemeOf } from '../welfare'
import { money0 } from '../status'

const props = defineProps({ modelValue: Boolean, projectId: { type: String, default: '' } })
defineEmits(['update:modelValue'])

const store = useWelfareStore()
const project = computed(() => store.projectById(props.projectId))
const scheme = computed(() => schemeOf(store, project.value))
const clientName = computed(() => store.clientById(project.value?.customerId)?.short || '—')
</script>

<style scoped>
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
