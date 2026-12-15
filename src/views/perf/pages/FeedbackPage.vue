<template>
  <div>
    <PageHead title="绩效反馈" />

    <div class="ui-alert ui-alert--info" style="margin-bottom: 14px">
      <span class="ui-alert__icon">i</span>
      <span>记录被考核人在「指标确认」与「分数确认」环节提交的反馈及异议。未处理的反馈由发起人核对后回复或标记已处理；已处理的反馈会同步回对应考核环节，可前往「我的绩效」核对并继续确认。</span>
    </div>

    <div class="page-tabs pf-nav-tabs">
      <button type="button" class="page-tab" :class="{ 'is-on': kind === '指标确认' }" @click="kind = '指标确认'">
        指标确认反馈（{{ countOf('指标确认') }}）
      </button>
      <button type="button" class="page-tab" :class="{ 'is-on': kind === '分数确认' }" @click="kind = '分数确认'">
        分数确认反馈（{{ countOf('分数确认') }}）
      </button>
    </div>

    <div class="pf-steps">
      <template v-for="(s, i) in PERF_STEPS" :key="s">
        <span v-if="i" class="pf-step__sep">→</span>
        <span class="pf-step" :class="{ 'is-on': i === (kind === '指标确认' ? 2 : 5) }">{{ i + 1 }}.{{ s }}</span>
      </template>
    </div>

    <div class="ui-card">
      <div class="pf-card-head">
        <h3>反馈记录</h3>
        <div class="pf-card-head__act">
          <div class="pf-seg">
            <button type="button" class="pf-seg__i" :class="{ 'is-on': stateFilter === '' }" @click="stateFilter = ''">
              未处理<span class="pf-seg__n">{{ pendingCount }}</span>
            </button>
            <button type="button" class="pf-seg__i" :class="{ 'is-on': stateFilter === '已处理' }" @click="stateFilter = '已处理'">
              已处理<span class="pf-seg__n">{{ doneCount }}</span>
            </button>
          </div>
        </div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 150px">考核名称</th><th style="width: 100px">考核周期</th><th style="width: 86px">考核人</th>
              <th style="width: 88px">被考核人</th><th>我的反馈</th><th style="width: 96px">反馈时间</th>
              <th style="width: 82px">状态</th><th style="width: 210px">发起人回复</th><th style="width: 216px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in pageRows" :key="row.id">
              <td class="pv-strong">{{ row.form }}</td>
              <td>{{ row.cycle }}</td>
              <td>{{ row.assessor }}</td>
              <td>{{ row.target || '—' }}</td>
              <td class="pf-feedback-text">{{ row.text }}</td>
              <td class="pv-num">
                <div>{{ (row.time || '').split(' ')[0] || '—' }}</div>
                <div class="pf-row-sub">{{ (row.time || '').split(' ')[1] || '' }}</div>
              </td>
              <td><UiTag :text="row.status" /></td>
              <td class="pf-feedback-text">
                <template v-if="hasReply(row)">
                  <div>{{ row.reply }}</div>
                  <div class="pf-row-sub">{{ row.replyTime || '' }}</div>
                </template>
                <span v-else class="pf-muted">待发起人处理</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="detail = row">查看详情</button>
                  <template v-if="row.status !== '已处理'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openReply(row)">追问 / 补充</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openHandle(row)">标记已处理</button>
                  </template>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="goCheck">核对{{ kind === '指标确认' ? '该考核' : '该绩效' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="9" class="pv-empty-cell">{{ stateFilter === '已处理' ? `暂无已处理的${kind === '指标确认' ? '反馈记录' : '异议反馈'}` : `暂无未处理的${kind === '指标确认' ? '反馈记录' : '异议反馈'}` }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="rows.length" />
    </div>

    <!-- 反馈详情 -->
    <UiModal v-model="detailModal" title="反馈详情" size="lg">
      <template v-if="detail">
        <div class="pf-detail-grid">
          <div class="ui-desc__item"><span class="ui-desc__label">考核名称</span><span class="ui-desc__value">{{ detail.form }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">考核周期</span><span class="ui-desc__value">{{ detail.cycle }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">考核人</span><span class="ui-desc__value">{{ detail.assessor }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">被考核人</span><span class="ui-desc__value">{{ detail.target || '—' }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">反馈类型</span><span class="ui-desc__value">{{ detail.kind }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">状态</span><span class="ui-desc__value"><UiTag :text="detail.status" /></span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">反馈时间</span><span class="ui-desc__value">{{ detail.time }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">回复时间</span><span class="ui-desc__value">{{ detail.replyTime || '—' }}</span></div>
        </div>
        <div style="margin: 10px 0 6px; font-weight: 600">我的反馈</div>
        <div class="pf-fb-box">{{ detail.text }}</div>
        <div style="margin: 14px 0 6px; font-weight: 600">发起人回复</div>
        <div class="pf-fb-box" :class="{ 'is-empty': !hasReply(detail) }">{{ hasReply(detail) ? detail.reply : '待发起人处理' }}</div>
        <div class="pf-rule-note" style="margin: 12px 0 0">
          {{ detail.kind === '指标确认' ? '指标确认反馈由发起人核对指标权重与考核标准后处理；处理完成后被考核人可重新确认指标并进入自评。' : '分数确认异议由发起人复核加权得分与评分口径后处理；处理完成后被考核人可重新确认最终得分并归档。' }}
        </div>
      </template>
      <template #footer>
        <button v-if="detail && detail.status !== '已处理'" type="button" class="ui-btn ui-btn--primary" @click="openHandle(detail)">处理反馈</button>
        <button type="button" class="ui-btn ui-btn--default" @click="detail = null">关闭</button>
      </template>
    </UiModal>

    <!-- 追问 / 补充 -->
    <UiModal v-model="replyModal" title="追问 / 补充说明">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>补充内容会追加为发起人回复并保留回复时间，反馈状态保持「反馈中」，等待发起人进一步处理。</span>
      </div>
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">补充内容</div>
        <textarea v-model="replyText" class="ui-textarea" rows="4" placeholder="请输入需要补充说明的内容"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="replyModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitReply">提交</button>
      </template>
    </UiModal>

    <!-- 处理反馈 -->
    <UiModal v-model="handleModal" title="处理反馈">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>确认后该反馈状态变更为「已处理」，回复内容将展示在被考核人的反馈记录中。</span>
      </div>
      <div class="ui-field">
        <div class="ui-field__label ui-field__label--required">回复内容</div>
        <textarea v-model="handleText" class="ui-textarea" rows="4" placeholder="请输入处理回复，如：已核对反馈并更新考评表，请重新确认"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="handleModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitHandle">确认处理</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { PERF_STEPS, usePerfStore } from '@/stores/perf'
import { toastOk, toastWarn } from '@/utils/toast'

const perf = usePerfStore()
const router = useRouter()
const kind = ref('指标确认')
const stateFilter = ref('')
const page = ref(1)
const size = ref(10)

function countOf(k) {
  return perf.feedbacks.filter((x) => x.kind === k).length
}
const baseRows = computed(() => perf.feedbacks.filter((x) => x.kind === kind.value))
const pendingCount = computed(() => baseRows.value.filter((x) => x.status !== '已处理').length)
const doneCount = computed(() => baseRows.value.filter((x) => x.status === '已处理').length)
const rows = computed(() => baseRows.value.filter((x) => (stateFilter.value === '已处理' ? x.status === '已处理' : x.status !== '已处理')))
const pageRows = computed(() => rows.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([kind, stateFilter], () => { page.value = 1 })

function hasReply(row) {
  return !!row.reply && !String(row.reply).startsWith('待发起人处理')
}
function goCheck() {
  router.push('/m/perf/我的绩效')
}

const detail = ref(null)
const detailModal = computed({ get: () => !!detail.value, set: (v) => { if (!v) detail.value = null } })

const handleModal = ref(false)
const handleText = ref('')
const handleTarget = ref(null)
function openHandle(row) {
  handleTarget.value = row
  handleText.value = hasReply(row) ? row.reply : (row.kind === '指标确认' ? '已核对反馈并更新考评表，请重新确认' : '已复核核算口径，请重新核对后确认')
  handleModal.value = true
}
function submitHandle() {
  if (!handleText.value.trim()) return toastWarn('请填写回复内容')
  perf.handleFeedback(handleTarget.value.id, handleText.value.trim())
  handleModal.value = false
  toastOk('该反馈已标记为已处理')
}

const replyModal = ref(false)
const replyText = ref('')
const replyTarget = ref(null)
function openReply(row) {
  replyTarget.value = row
  replyText.value = ''
  replyModal.value = true
}
function submitReply() {
  if (!replyText.value.trim()) return toastWarn('请填写补充内容')
  const prefix = hasReply(replyTarget.value) ? '' : '待发起人处理；'
  perf.replyFeedback(replyTarget.value.id, `${prefix}${replyText.value.trim()}`)
  replyModal.value = false
  toastOk('补充说明已提交，等待发起人处理')
}
</script>

<style scoped>
.pf-seg { display: inline-flex; border: 1px solid #d9d9d9; border-radius: 6px; overflow: hidden; }
.pf-seg__i {
  display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px; border: 0; background: #fff;
  color: #595959; font-size: 13px; cursor: pointer;
}
.pf-seg__i + .pf-seg__i { border-left: 1px solid #d9d9d9; }
.pf-seg__i.is-on { background: #003eb3; color: #fff; }
.pf-seg__n {
  min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px; background: #f0f2f5; color: #595959;
  font-size: 11px; line-height: 16px; text-align: center;
}
.pf-seg__i.is-on .pf-seg__n { background: rgba(255, 255, 255, 0.25); color: #fff; }
.pf-fb-box {
  padding: 10px 12px; background: #fafafa; border-radius: 6px; color: #1f1f1f; font-size: 13px; line-height: 1.7;
  white-space: pre-wrap;
}
.pf-fb-box.is-empty { color: #8c8c8c; }
</style>
