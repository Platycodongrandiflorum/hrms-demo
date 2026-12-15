<template>
  <div>
    <PageHead title="我的绩效" />

    <div class="ui-tabs pf-nav-tabs">
      <button v-for="t in tabs" :key="t.key" type="button" class="ui-tabs__tab" :aria-selected="tab === t.key ? 'true' : 'false'" @click="tab = t.key">
        {{ t.label }}
      </button>
    </div>

    <div class="pf-steps">
      <template v-for="(s, i) in PERF_STEPS" :key="s">
        <span v-if="i" class="pf-step__sep">→</span>
        <span class="pf-step" :class="{ 'is-on': i === stepIndex }">{{ i + 1 }}.{{ s }}</span>
      </template>
    </div>

    <!-- 绩效指标确认 -->
    <template v-if="tab === 'confirm'">
      <div class="ui-card">
        <div class="pf-card-head">
          <h3>我的绩效 · 指标确认</h3>
          <div class="pf-card-head__act">
            <UiTag :text="`待确认/反馈中 ${pendingCount} 场`" type="primary" />
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr><th>考核名称</th><th>考核周期</th><th>指标数</th><th>超时自动确认</th><th>状态</th><th>操作</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in perf.myConfirm" :key="row.id">
                <td>
                  <div class="pv-strong">{{ row.form }}</div>
                  <div v-if="row.fbText" class="pf-row-sub">
                    异议 {{ row.fbTime }}：{{ row.fbText }}
                    <span v-if="row.fbReply" class="pf-ok">　→ 发起人已回复</span>
                  </div>
                </td>
                <td>{{ row.cycle }}</td>
                <td class="pv-num">{{ row.items.length }} 项</td>
                <td>{{ row.timeout }} 天</td>
                <td>
                  <UiTag v-if="row.status === '已确认'" text="已确认" type="success" />
                  <UiTag v-else-if="row.fbState === '已处理'" text="已处理" type="success" />
                  <UiTag v-else-if="row.fbState === '反馈中'" text="反馈中" type="warning" />
                  <UiTag v-else text="待确认" type="warning" />
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openCmDetail(row)">查看详情</button>
                    <template v-if="row.status === '已确认'">
                      <span class="pf-muted">已确认</span>
                    </template>
                    <template v-else-if="row.fbState === '反馈中'">
                      <span class="pf-muted">反馈处理中</span>
                      <button type="button" class="ui-btn ui-btn--link" @click="openCmDetail(row)">查看反馈</button>
                    </template>
                    <template v-else-if="row.fbState === '已处理'">
                      <button type="button" class="ui-btn ui-btn--link" @click="openCmDetail(row)">查看处理结果</button>
                      <button type="button" class="ui-btn ui-btn--link ap-primary" @click="confirmIndicator(row)">确认</button>
                    </template>
                    <template v-else>
                      <button type="button" class="ui-btn ui-btn--link" @click="openIndicatorFeedback(row)">反馈</button>
                      <button type="button" class="ui-btn ui-btn--link ap-primary" @click="confirmIndicator(row)">确认</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!perf.myConfirm.length">
                <td colspan="6"><div class="pv-empty-cell">暂无待确认的绩效指标</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page1" v-model:size="size" :total="perf.myConfirm.length" />
      </div>
    </template>

    <!-- 绩效评定 -->
    <template v-else-if="tab === 'eval'">
      <div class="eval-switch">
        <div class="ui-segmented">
          <button type="button" :aria-selected="evalTab === 'self' ? 'true' : 'false'" @click="evalTab = 'self'">自评</button>
          <button type="button" :aria-selected="evalTab === 'other' ? 'true' : 'false'" @click="evalTab = 'other'">评他</button>
        </div>
      </div>

      <template v-if="evalTab === 'self'">
        <div class="ui-card">
          <div class="pf-card-head">
            <h3>我的自评 · 绩效考评表列表</h3>
            <div class="pf-card-head__act"><span class="pf-card-head__count">点击对应考核的「自评」按钮，对各项指标进行自评打分</span></div>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>考评表</th><th>考核周期</th><th>需自评指标数</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="row in selfList" :key="row.id">
                  <td class="pv-strong">{{ row.form }}</td>
                  <td class="pf-muted">{{ row.cycle }}</td>
                  <td class="pv-num">{{ itemsOf(row.form).length }} 项</td>
                  <td><UiTag :text="row.status" :type="row.status === '已自评' ? 'success' : 'warning'" /></td>
                  <td>
                    <div class="pv-ops">
                      <span v-if="row.status === '已自评'" class="pf-muted">已提交</span>
                      <button v-else type="button" class="ui-btn ui-btn--link ap-primary" @click="openSelf(row)">自评</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="ui-card">
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>被考核人</th><th>考核</th><th>需评指标数</th><th>领导评分</th><th>状态</th></tr></thead>
              <tbody>
                <tr v-for="row in otherList" :key="row.name">
                  <td class="pv-strong">{{ row.name }}</td>
                  <td>{{ row.form }}</td>
                  <td class="pv-num">{{ itemsOf(row.form).length }} 项</td>
                  <td>
                    <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openGrade(row)">去评分</button>
                  </td>
                  <td><UiTag :text="row.status" :type="row.status === '已评分' ? 'success' : 'default'" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="eval-submit">
          <button type="button" class="ui-btn ui-btn--primary" @click="submitOtherAll">提交评分</button>
        </div>
      </template>
    </template>

    <!-- 绩效分数确认 -->
    <template v-else>
      <div class="ui-card">
        <div class="pf-card-head">
          <h3>我的绩效 · 分数确认</h3>
          <div class="pf-card-head__act">
            <UiTag :text="`待确认 ${scorePending} 份`" type="primary" />
            <UiTag :text="`已归档 ${scoreDone} 份`" type="success" />
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr><th style="width: 104px">考核周期</th><th>考评表</th><th style="width: 88px">指标数</th><th style="width: 96px">最终得分</th><th style="width: 112px">状态</th><th style="width: 260px">操作</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in perf.myScores" :key="row.id">
                <td class="pv-strong">{{ row.cycle }}</td>
                <td>
                  <div>{{ row.form }}</div>
                  <div v-if="row.note && row.note.includes('异议')" class="pf-row-sub">异议：{{ row.note }}</div>
                </td>
                <td class="pv-num">{{ row.items.length }} 项</td>
                <td class="pv-strong pv-num">{{ row.score != null ? row.score : '—' }}</td>
                <td>
                  <UiTag v-if="row.status === '已确认归档'" text="已确认归档" type="success" />
                  <UiTag v-else-if="isDisputing(row)" text="异议中" type="warning" />
                  <UiTag v-else text="待确认" type="warning" />
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openScoreDetail(row)">查看考核详情</button>
                    <template v-if="row.status === '已确认归档'">
                      <span class="pf-muted">已归档</span>
                    </template>
                    <template v-else-if="isDisputing(row)">
                      <span class="pf-muted">异议处理中</span>
                      <button type="button" class="ui-btn ui-btn--link" @click="openScoreDetail(row)">查看反馈</button>
                    </template>
                    <template v-else-if="row.note && row.note.includes('异议')">
                      <button type="button" class="ui-btn ui-btn--link" @click="openScoreDetail(row)">查看异议处理</button>
                      <button v-if="!blocked(row)" type="button" class="ui-btn ui-btn--link ap-primary" @click="confirmScore(row)">确认归档</button>
                      <span v-else class="pf-blocked">上级未评·不可确认</span>
                    </template>
                    <template v-else>
                      <button type="button" class="ui-btn ui-btn--link" @click="openScoreDispute(row)">异议反馈</button>
                      <button v-if="!blocked(row)" type="button" class="ui-btn ui-btn--link ap-primary" @click="confirmScore(row)">确认归档</button>
                      <span v-else class="pf-blocked">上级未评·不可确认</span>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!perf.myScores.length"><td colspan="6"><div class="pv-empty-cell">暂无绩效记录</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page3" v-model:size="size" :total="perf.myScores.length" />
      </div>
    </template>

    <!-- 指标详情 -->
    <UiModal v-model="cmDetailOpen" title="绩效指标详情" size="xl">
      <template v-if="cmDetail">
        <div class="pf-modal-meta"><b>{{ cmDetail.form }}</b> · {{ cmDetail.cycle }} · 被考核人：我</div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th style="width: 110px">维度</th><th style="width: 128px">名称</th><th>考核标准</th><th style="width: 62px">权重</th></tr></thead>
            <tbody>
              <template v-for="d in cmDims" :key="d.name">
                <tr v-for="(it, i) in d.items" :key="d.name + it.name">
                  <td v-if="i === 0" :rowspan="d.items.length" class="pf-dim">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pf-std">{{ it.std || stdOf(it.name) }}</td>
                  <td class="pv-strong pv-num">{{ it.wt }}%</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pf-thread">
          <div class="pf-thread__title">反馈记录</div>
          <template v-if="cmDetail.fbText">
            <div class="pf-chat__item">
              <div class="pf-chat__meta">我（被考核人） · {{ cmDetail.fbTime }} 反馈</div>
              <div>{{ cmDetail.fbText }}</div>
            </div>
            <div v-for="(t, i) in cmDetail.fbTails || []" :key="i" class="pf-chat__item">
              <div class="pf-chat__meta">我（被考核人） · {{ t.time }} 追问</div>
              <div>{{ t.tx }}</div>
            </div>
            <div v-if="cmDetail.fbReply" class="pf-chat__item pf-chat__item--reply">
              <div class="pf-chat__meta">发起人（主管/HR） · {{ cmDetail.fbReplyTime }} 回复</div>
              <div>{{ cmDetail.fbReply }}</div>
            </div>
          </template>
          <div v-else class="pf-muted">暂无反馈记录；如对指标/权重/得分有异议，可在列表点击「反馈」。</div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="cmDetailOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 指标反馈 -->
    <UiModal v-model="indicatorFbOpen" :title="indicatorFbFollow ? '指标确认反馈 · 补充说明' : '指标确认反馈'">
      <div v-if="indicatorFbRow && indicatorFbRow.fbReply" class="pf-reply-box">
        <div class="pf-reply-label">发起人回复</div>
        <div>{{ indicatorFbRow.fbReply }}</div>
        <div class="pf-row-sub">{{ indicatorFbRow.fbReplyTime }}</div>
      </div>
      <div class="pf-modal-meta">{{ indicatorFbRow?.form }} · {{ indicatorFbRow?.cycle }}</div>
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">反馈内容</label>
        <textarea v-model="indicatorFbText" class="ui-textarea" rows="4" placeholder="请填写反馈内容"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="indicatorFbOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitIndicatorFeedback">提交</button>
      </template>
    </UiModal>

    <!-- 自评 -->
    <UiModal v-model="selfOpen" :title="`自评 · ${activeSelf?.form || ''} · ${activeSelf?.cycle || ''}`" size="xl">
      <div v-if="activeSelf">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr><th style="width: 72px">维度</th><th style="width: 128px">指标</th><th style="width: 72px">类型</th><th>考核标准</th><th style="width: 56px">权重</th><th style="width: 112px">自评分数</th><th style="width: 168px">评分说明</th><th style="width: 80px">状态</th></tr>
            </thead>
            <tbody>
              <template v-for="d in dimsOf(activeSelf.form)" :key="d.name">
                <tr v-for="(it, i) in d.items" :key="d.name + it.name">
                  <td v-if="i === 0" :rowspan="d.items.length" class="pf-dim">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td>{{ typeOf(it.name) }}</td>
                  <td class="pf-std">{{ it.std || stdOf(it.name) }}</td>
                  <td class="pv-strong pv-num">{{ it.wt }}%</td>
                  <td><input v-model.number="selfScore[it.name]" type="number" min="0" max="100" class="ui-input" placeholder="0-100" /></td>
                  <td><input v-model="selfNote[it.name]" class="ui-input" placeholder="评分说明" /></td>
                  <td><UiTag text="待自评" /></td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="selfOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitSelf">提交自评</button>
      </template>
    </UiModal>

    <!-- 评他 -->
    <UiModal v-model="gradeOpen" :title="`上级评分 · ${activeOther?.name || ''} · ${activeOther?.form || ''}`" size="lg">
      <template v-if="activeOther">
        <div class="pf-modal-meta">{{ activeOther.form }} · {{ activeOther.cycle }}</div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th style="width: 72px">维度</th><th style="width: 128px">绩效指标</th><th style="width: 72px">类型</th><th>考核标准</th><th style="width: 56px">权重</th><th style="width: 88px">评分</th></tr></thead>
            <tbody>
              <template v-for="d in dimsOf(activeOther.form)" :key="d.name">
                <tr v-for="it in d.items" :key="d.name + it.name">
                  <td class="pf-dim">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td>{{ typeOf(it.name) }}</td>
                  <td class="pf-std">{{ it.std || stdOf(it.name) }}</td>
                  <td class="pv-strong pv-num">{{ it.wt }}%</td>
                  <td><input v-model.number="gradeScore[it.name]" type="number" min="0" max="100" class="ui-input" style="width: 90px" placeholder="0-100" /></td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="gradeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitGrade">提交评分</button>
      </template>
    </UiModal>

    <!-- 分数详情 -->
    <UiModal v-model="scoreDetailOpen" title="绩效分数确认详情" size="xl">
      <template v-if="scoreDetail">
        <div class="pf-result-meta">
          <b>我</b>
          <span class="pf-muted">{{ scoreDetail.cycle }}</span>
          <b>{{ scoreDetail.form }}</b>
          <UiTag :text="scoreDetail.status === '已确认归档' ? '已确认归档' : '待确认'" :type="scoreDetail.status === '已确认归档' ? 'success' : 'warning'" />
          <UiTag v-if="scoreDetail.status === '已确认归档'" :text="`最终得分 ${scoreDetail.score}`" type="primary" />
        </div>
        <div v-if="scoreDetail.note" class="pf-row-sub" style="margin-bottom: 8px">{{ scoreDetail.note }}</div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr><th style="width: 110px">维度</th><th style="width: 128px">名称</th><th>考核标准</th><th style="width: 60px">权重</th><th style="width: 60px">自评</th><th style="width: 70px">上级评分</th><th style="width: 74px">加权得分</th></tr>
            </thead>
            <tbody>
              <template v-for="d in scoreDims" :key="d.name">
                <tr v-for="(it, i) in d.items" :key="d.name + it.name">
                  <td v-if="i === 0" :rowspan="d.items.length" class="pf-dim">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pf-std">{{ it.std || stdOf(it.name) }}</td>
                  <td class="pv-num">{{ it.wt }}%</td>
                  <td class="pv-num">{{ it.self ?? '—' }}</td>
                  <td class="pv-num">{{ it.leader != null ? it.leader : '未评分' }}</td>
                  <td class="pv-strong pv-num">{{ weighted(it) }}</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pf-result-line">
          最终得分：<b>{{ scoreDetail.status === '已确认归档' ? scoreDetail.score : calcScore(scoreDetail) }}</b>
          <template v-if="scoreDetail.status === '已确认归档'">
            <span class="pf-sep-dot">·</span>等级 <b>{{ gradeOf(scoreDetail.score) }} {{ gradeName(gradeOf(scoreDetail.score)) }}</b>
            <span class="pf-sep-dot">·</span>系数 <b>{{ coefOf(gradeOf(scoreDetail.score)).toFixed(2) }}</b>
          </template>
        </div>
        <div class="pf-thread">
          <div class="pf-thread__title">异议反馈记录</div>
          <div v-if="scoreFeedback.length">
            <div v-for="f in scoreFeedback" :key="f.id" class="pf-chat__item">
              <div class="pf-chat__meta">我（被考核人） · {{ f.time }} 异议</div>
              <div>{{ f.text }}</div>
              <div v-if="f.reply && f.reply !== '待发起人处理'" class="pf-chat__meta" style="margin-top: 4px">发起人（主管/HR） · 回复</div>
              <div v-if="f.reply && f.reply !== '待发起人处理'">{{ f.reply }}</div>
            </div>
          </div>
          <div v-else class="pf-muted">暂无异议反馈记录。</div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="scoreDetailOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 分数异议 -->
    <UiModal v-model="scoreFbOpen" title="分数确认反馈">
      <div class="pf-modal-meta">{{ scoreFbRow?.cycle }} · {{ scoreFbRow?.form }}</div>
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">反馈内容</label>
        <textarea v-model="scoreFbText" class="ui-textarea" rows="4" placeholder="请填写反馈内容"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="scoreFbOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitScoreDispute">提交</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { PERF_STEPS, coefOf, gradeName, gradeOf, usePerfStore } from '@/stores/perf'
import { toastOk, toastWarn } from '@/utils/toast'

const perf = usePerfStore()
const tabs = [
  { key: 'confirm', label: '绩效指标确认' },
  { key: 'eval', label: '绩效评定' },
  { key: 'score', label: '绩效分数确认' }
]
const tab = ref('confirm')
const evalTab = ref('self')
const stepIndex = computed(() => (tab.value === 'eval' ? 3 : tab.value === 'score' ? 5 : 2))
const size = ref(10)
const page1 = ref(1)
const page3 = ref(1)

const pendingCount = computed(() => perf.myConfirm.filter((x) => x.status !== '已确认' || x.fbState === '反馈中').length)
const scorePending = computed(() => perf.myScores.filter((s) => s.status !== '已确认归档').length)
const scoreDone = computed(() => perf.myScores.filter((s) => s.status === '已确认归档').length)

function stdOf(name) {
  return perf.indicators.find((i) => i.name === name)?.std || '—'
}
function typeOf(name) {
  return perf.indicators.find((i) => i.name === name)?.type || '定性'
}
function formOf(name) {
  return perf.forms.find((f) => f.name === name) || perf.forms[0]
}
function itemsOf(name) {
  return dimsOf(name).flatMap((d) => d.items)
}
function dimsOf(name) {
  return formOf(name).dims || []
}
function groupItems(form, items) {
  const dims = dimsOf(form).map((d) => ({ name: d.name, items: d.items.map((it) => ({ ...it })) }))
  const flat = dims.flatMap((d) => d.items)
  items.forEach((it) => {
    const hit = flat.find((x) => x.name === it.name)
    if (hit) {
      if (it.wt != null) hit.wt = it.wt
      if (it.std) hit.std = it.std
      if (it.self != null) hit.self = it.self
      if (it.leader !== undefined) hit.leader = it.leader
    } else {
      let other = dims.find((d) => d.name === '其他')
      if (!other) {
        other = { name: '其他', items: [] }
        dims.push(other)
      }
      other.items.push({ ...it })
    }
  })
  return dims
}

/* ---------------- 指标确认 ---------------- */
const cmDetailOpen = ref(false)
const cmDetail = ref(null)
function openCmDetail(row) {
  cmDetail.value = row
  cmDetailOpen.value = true
}

const indicatorFbOpen = ref(false)
const indicatorFbRow = ref(null)
const indicatorFbText = ref('')
const indicatorFbFollow = computed(() => !!(indicatorFbRow.value && indicatorFbRow.value.fbText))
function openIndicatorFeedback(row) {
  indicatorFbRow.value = row
  indicatorFbText.value = ''
  indicatorFbOpen.value = true
}
function submitIndicatorFeedback() {
  const text = indicatorFbText.value.trim()
  if (!text) return toastWarn('请填写反馈内容')
  perf.submitIndicatorFeedback(indicatorFbRow.value.id, text)
  indicatorFbOpen.value = false
  toastOk('指标确认反馈已提交给发起人')
}
function confirmIndicator(row) {
  perf.confirmMyIndicator(row.id)
  toastOk('指标已确认，可进入自评')
}

/* ---------------- 自评 ---------------- */
const SELF_ROWS = [
  { id: 'sf1', form: '月度绩效考评表', cycle: '2026年9月' },
  { id: 'sf2', form: '季度绩效考评表', cycle: '2026年Q3' },
  { id: 'sf3', form: '半年度绩效考评表', cycle: '2026年上半年' },
  { id: 'sf4', form: '月度绩效考评表', cycle: '2026年8月' }
]
const selfList = computed(() =>
  SELF_ROWS.map((r) => ({
    ...r,
    status: r.cycle === '2026年8月' || perf.selfDone[`${r.form}|${r.cycle}`] ? '已自评' : '待自评'
  }))
)
const selfOpen = ref(false)
const activeSelf = ref(null)
const selfScore = reactive({})
const selfNote = reactive({})

function openSelf(row) {
  activeSelf.value = row
  const saved = perf.selfScores[`${row.form}|${row.cycle}`] || {}
  itemsOf(row.form).forEach((it) => {
    selfScore[it.name] = saved[it.name] ? saved[it.name] : ''
    if (selfNote[it.name] == null) selfNote[it.name] = ''
  })
  selfOpen.value = true
}
function submitSelf() {
  const items = itemsOf(activeSelf.value.form)
  const invalid = items.some((it) => selfScore[it.name] === '' || selfScore[it.name] == null)
  if (invalid) return toastWarn('存在未评分的指标，请填全后再提交')
  items.forEach((it) => perf.saveSelfScore(activeSelf.value.form, activeSelf.value.cycle, it.name, selfScore[it.name]))
  perf.markSelfDone(activeSelf.value.form, activeSelf.value.cycle)
  selfOpen.value = false
  toastOk('自评已提交')
}

/* ---------------- 评他 ---------------- */
const otherList = reactive([
  { name: '陈嘉宁', form: '月度绩效考评表', cycle: '2026年9月', status: '待评他' },
  { name: '许文清', form: '月度绩效考评表', cycle: '2026年9月', status: '待评他' },
  { name: '周杰', form: '月度绩效考评表', cycle: '2026年9月', status: '待评他' },
  { name: '李静', form: '月度绩效考评表', cycle: '2026年9月', status: '待评他' }
])
const gradeOpen = ref(false)
const activeOther = ref(null)
const gradeScore = reactive({})
function openGrade(row) {
  activeOther.value = row
  itemsOf(row.form).forEach((it) => {
    if (gradeScore[it.name] == null) gradeScore[it.name] = ''
  })
  gradeOpen.value = true
}
function submitGrade() {
  const items = itemsOf(activeOther.value.form)
  if (items.some((it) => gradeScore[it.name] === '' || gradeScore[it.name] == null)) return toastWarn('请补全所有指标打分')
  activeOther.value.status = '已评分'
  gradeOpen.value = false
  toastOk(`「${activeOther.value.name}」上级评分已完成`)
}
function submitOtherAll() {
  const pending = otherList.filter((r) => r.status !== '已评分').length
  if (pending) return toastWarn(`还有 ${pending} 人未完成评分`)
  toastOk('领导评分已提交，可进入「绩效分数确认」')
}

/* ---------------- 分数确认 ---------------- */
const scoreDetailOpen = ref(false)
const scoreDetail = ref(null)
const cmDims = computed(() => (cmDetail.value ? groupItems(cmDetail.value.form, cmDetail.value.items) : []))
const scoreDims = computed(() => (scoreDetail.value ? groupItems(scoreDetail.value.form, scoreDetail.value.items) : []))
const scoreFeedback = computed(() => {
  const row = scoreDetail.value
  if (!row) return []
  return perf.feedbacks.filter((f) => f.kind === '分数确认' && f.cycle === row.cycle && f.form === row.form)
})
function weighted(it) {
  if (it.leader == null) return '—'
  return (it.leader * it.wt / 100).toFixed(1)
}
function calcScore(row) {
  const items = row.items.filter((i) => i.leader != null)
  const wt = items.reduce((s, i) => s + i.wt, 0)
  return wt ? (items.reduce((s, i) => s + i.leader * i.wt, 0) / wt).toFixed(1) : '—'
}
function blocked(row) {
  return row.items.some((i) => i.leader == null)
}
function isDisputing(row) {
  if (row.status === '已确认归档') return false
  const hit = perf.feedbacks.find((f) => f.kind === '分数确认' && f.cycle === row.cycle && f.form === row.form)
  return !!hit && (hit.status === '反馈中' || hit.status === '异议中')
}
function openScoreDetail(row) {
  scoreDetail.value = row
  scoreDetailOpen.value = true
}
function confirmScore(row) {
  if (blocked(row)) {
    toastWarn('该周期存在上级（领导）评分未完成的指标，不允许确认；请等待领导评分')
    return
  }
  perf.confirmMyScore(row.id)
  scoreDetailOpen.value = false
  const g = gradeOf(row.score)
  toastOk(`该周期绩效已确认并归档，最终得分 ${row.score} 分 · ${g} ${gradeName(g)} · 系数 ${coefOf(g).toFixed(2)}`)
}

const scoreFbOpen = ref(false)
const scoreFbRow = ref(null)
const scoreFbText = ref('')
function openScoreDispute(row) {
  scoreFbRow.value = row
  scoreFbText.value = ''
  scoreFbOpen.value = true
}
function submitScoreDispute() {
  const text = scoreFbText.value.trim()
  if (!text) return toastWarn('请填写反馈内容')
  perf.disputeMyScore(scoreFbRow.value.id, text)
  scoreFbOpen.value = false
  scoreDetailOpen.value = false
  toastOk('分数异议反馈已提交给发起人')
}
</script>

<style scoped>
.pf-nav-tabs { margin-bottom: 12px; }
.pf-ok { color: #52c41a; }
.ap-primary { color: var(--primary); }
.pf-blocked { font-size: 12px; color: var(--muted-foreground); cursor: not-allowed; }
.pf-std { font-size: 12px; line-height: 1.6; color: rgba(0, 0, 0, .55); }
.pf-dim { font-weight: 600; color: rgba(0, 0, 0, .72); }
.pf-modal-meta { margin-bottom: 8px; font-size: 12px; color: var(--muted-foreground); }
.eval-switch { display: flex; margin-bottom: 12px; }
.eval-submit { display: flex; justify-content: flex-end; margin-top: 12px; }
.pf-result-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; font-size: 13px; }
.pf-result-line { margin-top: 10px; font-size: 13px; }
.pf-sep-dot { margin: 0 6px; color: var(--muted-foreground); }
.pf-thread { margin-top: 16px; }
.pf-thread__title { font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.pf-chat__item { margin: 6px 0; padding: 2px 0 2px 10px; font-size: 13px; line-height: 1.7; border-left: 3px solid var(--primary); }
.pf-chat__item--reply { border-left-color: var(--palette-neutral-5); }
.pf-chat__meta { font-size: 12px; color: var(--muted-foreground); }
.pf-reply-box { padding: 10px 12px; margin-bottom: 12px; font-size: 12px; line-height: 1.7; background: var(--palette-neutral-2); border-radius: 6px; }
.pf-reply-label { margin-bottom: 2px; font-weight: 600; color: var(--muted-foreground); }
</style>
