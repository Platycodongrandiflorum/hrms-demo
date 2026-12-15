<template>
  <span class="ui-tag" :class="tagClass">{{ text }}</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, default: '' },
  type: { type: String, default: '' }
})

const MAP = {
  在职: 'success',
  正常: 'success',
  启用: 'success',
  已完成: 'success',
  已通过: 'success',
  已生效: 'success',
  已发放: 'success',
  已支付: 'success',
  已签约: 'success',
  已归档: 'success',
  已发送: 'success',
  成功: 'success',
  生效: 'success',
  已处理: 'success',
  草稿: 'default',
  已撤回: 'default',
  生效中: 'success',
  已失效: 'default',
  反馈中: 'warning',
  已结算: 'success',
  已收款: 'success',
  已到岗: 'success',
  待办: 'warning',
  审批中: 'warning',
  待审批: 'warning',
  待处理: 'warning',
  待审核: 'warning',
  待确认: 'warning',
  待入职: 'warning',
  待签约: 'warning',
  待复审: 'warning',
  待发放: 'warning',
  待支付: 'warning',
  待结算: 'warning',
  试用期: 'primary',
  休假: 'primary',
  进行中: 'primary',
  执行中: 'primary',
  招聘中: 'primary',
  培训中: 'primary',
  已退回: 'error',
  已驳回: 'error',
  审核失败: 'error',
  已取消: 'error',
  逾期: 'error',
  异常: 'error',
  离职: 'default',
  停用: 'default',
  已停用: 'default',
  已关闭: 'default',
  未开始: 'default'
}

const tagClass = computed(() => {
  const t = props.type || MAP[props.text] || 'default'
  return t === 'default' ? 'ui-tag--outline' : `ui-tag--${t}`
})
</script>
