export function tagOf(text) {
  const map = {
    生效中: 'success',
    已通过: 'success',
    已确认: 'success',
    已结算: 'success',
    招募中: 'success',
    可接单: 'success',
    已认证: 'success',
    已开票: 'success',
    执行中: 'primary',
    履约中: 'primary',
    已推送: 'primary',
    已推送·待开票: 'primary',
    已推送·已开票: 'primary',
    待确认: 'warning',
    待验收: 'warning',
    待结算: 'warning',
    待签署: 'warning',
    待报验: 'warning',
    已满员: 'warning',
    不可接单: 'warning',
    待认证: 'warning',
    待发布: 'outline',
    已作废: 'outline',
    已过期: 'outline',
    已撤回: 'outline',
    已终止: 'error',
    退回整改: 'error',
    已冻结: 'error',
    筹备中: 'outline',
    已结束: 'outline'
  }
  return map[text] || ''
}

export function amt(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
