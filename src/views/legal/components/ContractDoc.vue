<template>
  <div class="contract-doc">
    <div v-if="contract.stage === '已驳回'" class="doc-alert doc-alert--reject">
      <b>驳回意见</b>　{{ contract.opinion || '' }}
    </div>
    <template v-if="contract.signSource === '上传线下合同'">
      <div class="file-item">
        <span class="file-icon">PDF</span>
        <span class="file-name">{{ contract.files[0]?.name || '合同文件' }}</span>
        <span class="file-meta">{{ contract.files[0]?.size }} · 客户版本</span>
        <button type="button" class="ui-btn ui-btn--link" @click="download">下载查看</button>
      </div>
      <div class="doc-alert">
        客户自有版本，请逐条比对服务范围、计价口径、违约责任与赔偿上限、争议解决、数据保护。
      </div>
    </template>
    <template v-else>
      <div class="doc-paper">
        <div class="doc-paper__title">{{ contract.business }}服务合同</div>
        <div class="doc-paper__no">合同编号：{{ contract.no }}</div>
        <div class="doc-paper__party">甲方（用工单位）：{{ contract.customer }}</div>
        <div class="doc-paper__party">乙方（服务方）：{{ contract.entity }}</div>
        <div class="doc-paper__party">
          服务内容：{{ contract.business }}　合同金额：￥{{ money(contract.amount) }} 元 / 年　结算方式：{{ contract.settle }}
        </div>
        <div v-for="(cl, i) in clauses" :key="cl.t" class="doc-paper__clause">
          <b>第{{ numCn(i + 1) }}条　{{ cl.t }}</b><br />{{ fillVars(cl.c, contract) }}
        </div>
        <div class="doc-paper__sign">
          <div>甲方（盖章）：{{ contract.customer }}<br />授权代表：<br />签署日期：</div>
          <div>乙方（盖章）：{{ contract.entity }}<br />授权代表：<br />签署日期：</div>
        </div>
      </div>
      <div v-if="contract.clauseEdited" class="doc-alert">
        <b>条款已调整</b>　{{ contract.remark || '业务方未填写差异说明' }}
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { LEGAL_CLAUSES } from '@/stores/legal'
import { toastInfo } from '@/utils/toast'

const props = defineProps({ contract: { type: Object, required: true } })

const clauses = computed(() => LEGAL_CLAUSES[props.contract.business] || [])

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN')
}
function numCn(n) {
  const map = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  return map[n] || String(n)
}
function fillVars(text, c) {
  return String(text || '')
    .replace(/\$\{合同期限\}/g, `${c.start || ''} 至 ${c.end || ''}`)
    .replace(/\$\{合同金额\}/g, `￥${money(c.amount)} 元 / 年`)
    .replace(/\$\{结算方式\}/g, c.settle || '月结 30 天')
}
function download() {
  toastInfo('正在打开客户合同 PDF')
}
</script>

<style scoped>
.contract-doc {
  font-size: 12px;
}
.file-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
  background: var(--palette-neutral-1, #fafafa);
}
.file-icon {
  padding: 3px 6px;
  border-radius: 4px;
  background: var(--palette-error-1);
  color: var(--palette-error-6);
  font-size: 10px;
  font-weight: 700;
}
.file-name {
  flex: 1;
  font-weight: 600;
}
.file-meta {
  color: rgba(0, 0, 0, 0.45);
}
.doc-alert {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  line-height: 1.7;
}
.doc-alert--reject {
  margin: 0 0 12px;
  background: var(--palette-error-1);
  color: var(--palette-error-7);
}
.doc-paper {
  padding: 28px 32px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 4px;
  background: #fff;
}
.doc-paper__title {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 2px;
  margin-bottom: 6px;
}
.doc-paper__no {
  text-align: center;
  color: rgba(0, 0, 0, 0.45);
  margin-bottom: 18px;
}
.doc-paper__party {
  margin-bottom: 4px;
  color: rgba(0, 0, 0, 0.7);
  line-height: 1.7;
}
.doc-paper__clause {
  margin-top: 14px;
  line-height: 1.9;
  color: rgba(0, 0, 0, 0.75);
}
.doc-paper__clause b {
  color: rgba(0, 0, 0, 0.85);
}
.doc-paper__sign {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  margin-top: 32px;
  padding-top: 16px;
  border-top: 1px dashed var(--divider-color, #eee);
  line-height: 2;
  color: rgba(0, 0, 0, 0.65);
}
</style>
