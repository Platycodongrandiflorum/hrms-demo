<template>
  <div>
    <PageHead title="我的绩效" />

    <div class="ui-tabs pm-tabs">
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'todo'" @click="tab = 'todo'">
        待我处理<span v-if="store.pendingCount" class="pm-tab-count">（{{ store.pendingCount }}）</span>
      </button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'result'" @click="tab = 'result'">我的结果</button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'fb'" @click="tab = 'fb'">我的反馈</button>
    </div>

    <template v-if="tab === 'todo'">
      <div class="ui-card pm-task">
        <div class="pm-task__head">
          <span class="pm-task__title">绩效指标确认</span>
          <UiTag :text="cmState.text" :type="cmState.type" />
        </div>
        <div class="ui-card__body">
          <div class="pm-muted">{{ cm.form }} · {{ cm.cycle }} · {{ cm.items.length }} 项指标 · 超时 {{ cm.timeoutDays }} 天默认通过</div>
          <div v-if="cm.fb" class="pm-fb-line">异议 {{ cm.fb.time }}：{{ cm.fb.text }}</div>
          <div class="pm-actions">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="cmDetailOpen = true">查看指标</button>
            <template v-if="!cm.done">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openFb('cm')">提出异议</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="confirmIndicators">确认无误</button>
            </template>
          </div>
        </div>
      </div>

      <div class="ui-card pm-task">
        <div class="pm-task__head">
          <span class="pm-task__title">绩效自评</span>
          <UiTag :text="evalData.done ? '已提交' : '待自评'" :type="evalData.done ? 'success' : 'warning'" />
        </div>
        <div class="ui-card__body">
          <div class="pm-muted pm-eval-meta">{{ evalData.form }} · {{ evalData.cycle }} · 请按各项考核标准填写自评得分（0-100）。</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>绩效指标</th>
                  <th style="width: 70px">权重</th>
                  <th>考核标准</th>
                  <th style="width: 110px">自评得分</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, i) in evalData.items" :key="item.name">
                  <td class="pm-strong">{{ item.name }}</td>
                  <td class="pv-num">{{ item.wt }}%</td>
                  <td class="pm-muted">{{ item.std }}</td>
                  <td>
                    <input
                      class="ui-input pm-score-input"
                      type="number"
                      min="0"
                      max="100"
                      :value="item.self ?? ''"
                      :disabled="evalData.done"
                      @input="onScore(i, $event)"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="pm-note-field">
            <label class="pm-note-label">自评说明</label>
            <textarea
              class="ui-textarea"
              rows="2"
              :value="evalData.note"
              :disabled="evalData.done"
              placeholder="补充说明本周期的工作亮点与不足"
              @input="store.saveEvalNote($event.target.value)"
            ></textarea>
          </div>
          <div v-if="!evalData.done" class="pm-actions">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="saveEvalDraft">保存草稿</button>
            <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="submitEval">提交自评</button>
          </div>
        </div>
      </div>

      <div class="ui-card pm-task">
        <div class="pm-task__head">
          <span class="pm-task__title">绩效分数确认</span>
          <UiTag :text="scoreState.text" :type="scoreState.type" />
        </div>
        <div class="ui-card__body">
          <div class="pm-muted">{{ score.form }} · {{ score.cycle }}</div>
          <div class="pm-score-line">
            <span class="pm-muted">最终得分</span>
            <b class="pm-score-value">{{ score.score }}</b>
            <UiTag :text="`${score.grade} ${score.gradeName}`" type="primary" />
            <span class="pm-muted">绩效系数</span>
            <b>{{ score.coef.toFixed(2) }}</b>
          </div>
          <div v-if="score.fb" class="pm-fb-line">异议 {{ score.fb.time }}：{{ score.fb.text }}</div>
          <div v-if="!score.done" class="pm-actions">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openFb('score')">提出异议</button>
            <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="confirmScore">确认分数</button>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="tab === 'result'">
      <div class="ui-card">
        <div class="pm-card-head">
          <span class="pm-card-head__title">我的绩效结果</span>
          <span class="pm-muted">共 {{ store.results.length }} 个周期</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>考核周期</th>
                <th>考评表</th>
                <th>最终得分</th>
                <th>等级</th>
                <th>系数</th>
                <th>状态</th>
                <th style="width: 110px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in store.results" :key="r.id">
                <td class="pm-strong">{{ r.cycle }}</td>
                <td>{{ r.form }}</td>
                <td class="pm-strong pv-num">{{ r.score }}</td>
                <td><UiTag :text="`${r.grade} ${r.gradeName}`" type="primary" /></td>
                <td class="pv-num">{{ r.coef.toFixed(2) }}</td>
                <td><UiTag :text="r.status" :type="r.status === '已归档' ? 'success' : 'warning'" /></td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link" @click="openResult(r)">查看明细</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="ui-card">
        <div class="pm-card-head pm-card-head--wrap">
          <span class="pm-card-head__title">反馈记录</span>
          <div class="ui-segmented">
            <button type="button" :aria-selected="fbType === 'cm'" @click="switchFbType('cm')">
              指标确认反馈<span class="pm-seg-n">{{ countFb('cm') }}</span>
            </button>
            <button type="button" :aria-selected="fbType === 'score'" @click="switchFbType('score')">
              分数确认反馈<span class="pm-seg-n">{{ countFb('score') }}</span>
            </button>
          </div>
        </div>
        <div class="ui-card__body">
          <div class="pm-fb-toolbar">
            <div class="ui-segmented">
              <button type="button" :aria-selected="fbState === 'pending'" @click="fbState = 'pending'">
                未处理<span class="pm-seg-n">{{ fbPending.length }}</span>
              </button>
              <button type="button" :aria-selected="fbState === 'done'" @click="fbState = 'done'">
                已处理<span class="pm-seg-n">{{ fbDone.length }}</span>
              </button>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openFb(fbType)">＋ 发起反馈</button>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th style="width: 86px">考核周期</th>
                  <th style="width: 148px">考评表</th>
                  <th style="width: 70px">考核人</th>
                  <th>我的反馈</th>
                  <th style="width: 92px">反馈时间</th>
                  <th style="width: 78px">状态</th>
                  <th style="width: 200px">发起人回复</th>
                  <th style="width: 160px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in fbRows" :key="r.id">
                  <td class="pm-strong">{{ r.cycle }}</td>
                  <td>{{ r.form }}</td>
                  <td>{{ r.assessor }}</td>
                  <td class="pm-cell-text">{{ r.text }}</td>
                  <td>
                    {{ dateOf(r.time) }}
                    <div class="pm-time">{{ timeOf(r.time) }}</div>
                  </td>
                  <td><UiTag :text="r.state" :type="r.state === '已处理' ? 'success' : 'warning'" /></td>
                  <td class="pm-cell-text">
                    <span v-if="r.reply">{{ r.reply }}</span>
                    <span v-else class="pm-muted">待发起人处理</span>
                  </td>
                  <td>
                    <div class="pm-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="openFbDetail(r)">查看详情</button>
                      <button v-if="r.state !== '已处理'" type="button" class="ui-btn ui-btn--link" @click="openFb(r.type, r)">追问/补充</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!fbRows.length">
                  <td colspan="8">
                    <div class="pv-empty-cell">{{ fbState === 'done' ? '暂无已处理的反馈记录' : '暂无未处理的反馈记录' }}</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <UiModal v-model="cmDetailOpen" title="绩效指标明细" size="lg">
      <div class="pm-modal-meta">{{ cm.form }} · {{ cm.cycle }} · 被考核人：我</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>绩效指标</th>
              <th style="width: 80px">类型</th>
              <th>考核标准</th>
              <th style="width: 70px">权重</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in cm.items" :key="item.name">
              <td class="pm-strong">{{ item.name }}</td>
              <td>{{ item.type }}</td>
              <td class="pm-muted">{{ item.std }}</td>
              <td class="pm-strong pv-num">{{ item.wt }}%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="cmDetailOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="resultOpen" title="绩效结果明细" size="lg">
      <div class="pm-result-meta">
        <b>我</b>
        <span class="pm-muted">{{ currentResult.cycle }}</span>
        <b>{{ currentResult.form }}</b>
        <UiTag :text="`最终得分 ${currentResult.score}`" type="primary" />
        <UiTag :text="`${currentResult.grade} ${currentResult.gradeName} · 系数 ${currentResult.coef?.toFixed(2)}`" type="primary" />
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 70px">维度</th>
              <th style="width: 130px">指标</th>
              <th>考核标准</th>
              <th style="width: 60px">权重</th>
              <th style="width: 60px">自评</th>
              <th style="width: 74px">上级评分</th>
              <th style="width: 74px">加权得分</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in resultRows" :key="i">
              <td class="pm-strong">{{ row.dim }}</td>
              <td>{{ row.name }}</td>
              <td class="pm-muted">{{ row.std }}</td>
              <td class="pv-num">{{ row.wt }}%</td>
              <td class="pv-num">{{ row.self }}</td>
              <td class="pv-num">{{ row.leader }}</td>
              <td class="pm-strong pv-num">{{ row.weighted }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="resultOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="fbOpen" :title="fbTitle">
      <div v-if="fbRec && fbRec.reply" class="pm-reply-box">
        <div class="pm-reply-label">发起人回复</div>
        <div>{{ fbRec.reply }}</div>
        <div class="pm-time">{{ fbRec.replyTime }}</div>
      </div>
      <div class="pm-fb-context">
        <template v-if="fbRec">{{ fbRec.cycle }} · {{ fbRec.form }} · 考核人：{{ fbRec.assessor }}</template>
        <template v-else>{{ score.cycle }} · {{ score.form }}</template>
      </div>
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">反馈内容</label>
        <textarea v-model="fbText" class="ui-textarea" rows="4" placeholder="请填写反馈或补充说明"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="fbOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitFb">提交</button>
      </template>
    </UiModal>

    <UiModal v-model="fbDetailOpen" :title="fbDetailTitle">
      <div class="pm-modal-meta">{{ fbDetail.cycle }} · {{ fbDetail.form }} · 考核人：{{ fbDetail.assessor }}</div>
      <div class="pm-chat">
        <div class="pm-chat__item">
          <div class="pm-chat__meta">我（被考核人） · {{ fbDetail.time }}</div>
          <div>{{ fbDetail.text }}</div>
        </div>
        <div v-for="(t, i) in fbDetail.tails || []" :key="i" class="pm-chat__item">
          <div class="pm-chat__meta">我（被考核人） · {{ t.time }} 追问</div>
          <div>{{ t.text }}</div>
        </div>
        <div v-if="fbDetail.reply" class="pm-chat__item pm-chat__item--reply">
          <div class="pm-chat__meta">发起人（主管/HR） · {{ fbDetail.replyTime }} 回复</div>
          <div>{{ fbDetail.reply }}</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="fbDetailOpen = false">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { usePerfSelfStore } from '@/stores/perfself'
import { toastOk, toastWarn } from '@/utils/toast'

const store = usePerfSelfStore()
const cm = computed(() => store.cmTask)
const evalData = computed(() => store.evalTask)
const score = computed(() => store.scoreTask)

const tab = ref('todo')

const cmState = computed(() => {
  if (cm.value.fb) return { text: cm.value.fb.state, type: 'warning' }
  return cm.value.done ? { text: '已确认', type: 'success' } : { text: '待确认', type: 'warning' }
})
const scoreState = computed(() => {
  if (score.value.fb) return { text: score.value.fb.state, type: 'warning' }
  return score.value.done ? { text: '已确认归档', type: 'success' } : { text: '待确认', type: 'warning' }
})

function confirmIndicators() {
  store.confirmIndicators()
  toastOk('指标已确认，可进入绩效自评')
}
function confirmScore() {
  store.confirmScore()
  toastOk('分数已确认并归档')
}

function onScore(index, e) {
  store.updateEvalItem(index, e.target.value)
}
function saveEvalDraft() {
  toastOk('自评草稿已保存')
}
function submitEval() {
  if (evalData.value.items.some((it) => it.self === null || Number.isNaN(it.self))) {
    toastWarn('请先完成全部指标的自评打分')
    return
  }
  if (evalData.value.items.some((it) => it.self < 0 || it.self > 100)) {
    toastWarn('自评得分需在 0-100 之间')
    return
  }
  store.submitEval(evalData.value.note)
  toastOk('自评已提交，等待上级评分')
}

// 指标明细
const cmDetailOpen = ref(false)

// 结果明细
const resultOpen = ref(false)
const currentResult = ref({})
const resultRows = computed(() => {
  const rows = []
  for (const d of currentResult.value.dims || []) {
    d.items.forEach((it, i) => {
      rows.push({ ...it, dim: i === 0 ? d.dim : '', weighted: (it.self * 0.4 + it.leader * 0.6).toFixed(1) })
    })
  }
  return rows
})
function openResult(r) {
  currentResult.value = r
  resultOpen.value = true
}

// 反馈
const fbType = ref('cm')
const fbState = ref('pending')
const fbOpen = ref(false)
const fbRec = ref(null)
const fbText = ref('')

const fbList = computed(() => store.feedback.filter((f) => f.type === fbType.value))
const fbPending = computed(() => fbList.value.filter((f) => f.state !== '已处理'))
const fbDone = computed(() => fbList.value.filter((f) => f.state === '已处理'))
const fbRows = computed(() => (fbState.value === 'done' ? fbDone.value : fbPending.value))

function countFb(type) {
  return store.feedback.filter((f) => f.type === type).length
}
function switchFbType(type) {
  fbType.value = type
  fbState.value = 'pending'
}
const fbTitle = computed(() => {
  const base = fbType.value === 'cm' ? '指标确认反馈' : '分数确认反馈'
  return fbRec.value ? `${base} · 追问补充` : base
})
function openFb(type, rec = null) {
  fbType.value = type
  fbRec.value = rec
  fbText.value = ''
  fbOpen.value = true
}
function submitFb() {
  const text = fbText.value.trim()
  if (!text) return toastWarn('请填写反馈内容')
  if (fbRec.value) {
    store.addTail(fbRec.value.id, text)
    toastOk('追问已提交，发起人会继续处理')
  } else {
    store.addFeedback(fbType.value, text)
    fbState.value = 'pending'
    toastOk('反馈已提交，可在「我的反馈」查看处理进度')
  }
  fbOpen.value = false
}
function dateOf(t) {
  return (t || '').split(' ')[0]
}
function timeOf(t) {
  return (t || '').split(' ')[1] || ''
}

// 反馈详情
const fbDetailOpen = ref(false)
const fbDetail = ref({})
const fbDetailTitle = computed(() =>
  fbDetail.value.type === 'cm' ? '指标确认反馈详情' : '分数确认反馈详情'
)
function openFbDetail(r) {
  fbDetail.value = r
  fbDetailOpen.value = true
}
</script>

<style scoped>
.pm-tabs { margin-bottom: 12px; }
.pm-tab-count { color: var(--palette-primary-6); }
.pm-task { margin-bottom: 12px; }
.pm-task__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 16px; border-bottom: 1px solid var(--divider-color); }
.pm-task__title { font-size: 13px; font-weight: 600; }
.pm-muted { font-size: 12px; color: var(--muted-foreground); }
.pm-eval-meta { margin-bottom: 8px; }
.pm-fb-line { margin-top: 6px; font-size: 12px; color: var(--muted-foreground); }
.pm-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.pm-strong { font-weight: 600; }
.pm-score-input { width: 88px; height: 30px; }
.pm-note-field { margin-top: 10px; }
.pm-note-label { display: block; margin-bottom: 4px; font-size: 12px; color: var(--muted-foreground); }
.pm-note-field .ui-textarea { width: 100%; }
.pm-score-line { display: flex; align-items: center; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
.pm-score-value { font-size: 18px; }
.pm-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--divider-color); }
.pm-card-head--wrap { flex-wrap: wrap; }
.pm-card-head__title { font-size: 13px; font-weight: 600; }
.pm-seg-n { margin-left: 5px; font-size: 11px; color: var(--muted-foreground); }
.pm-fb-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.pm-cell-text { font-size: 12px; line-height: 1.6; }
.pm-time { font-size: 11px; color: var(--muted-foreground); }
.pm-ops { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pm-modal-meta { margin-bottom: 8px; font-size: 12px; color: var(--muted-foreground); }
.pm-result-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; font-size: 13px; }
.pm-reply-box { padding: 10px 12px; margin-bottom: 12px; font-size: 12px; line-height: 1.7; background: var(--palette-neutral-2); border-radius: 6px; }
.pm-reply-label { margin-bottom: 2px; font-weight: 600; color: var(--muted-foreground); }
.pm-fb-context { margin-bottom: 10px; font-size: 12px; color: var(--muted-foreground); }
.pm-chat { display: flex; flex-direction: column; gap: 8px; }
.pm-chat__item { padding: 2px 0 2px 10px; font-size: 13px; line-height: 1.7; border-left: 3px solid var(--primary); }
.pm-chat__item--reply { border-left-color: var(--palette-neutral-5); }
.pm-chat__meta { font-size: 12px; color: var(--muted-foreground); }
</style>
