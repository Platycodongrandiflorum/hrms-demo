<template>
  <div>
    <PageHead title="工资条管理">
      <button type="button" class="ui-btn ui-btn--default" @click="exportRecords">导出发送记录</button>
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!draftAll.length" @click="openSendAll">全部发送草稿（{{ draftAll.length }}）</button>
    </PageHead>

    <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
      <span class="ui-alert__icon">i</span>
      <span>工资条按账期与薪资组生成批次，发送渠道支持钉钉工作通知、短信与邮件。重发会覆盖上次发送内容并重置已读状态；撤回后员工端不再显示，已读记录保留在发送记录中。员工对工资条金额有疑问时，可对照「一键算薪」的工资表明细核对。</span>
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body">
        <div class="pv-filters" style="margin-bottom: 0">
          <div class="pv-filter">
            <span class="pv-filter__label">账期</span>
            <select v-model="period" class="ui-select" style="width: 120px">
              <option v-for="p in periods" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">状态</span>
            <select v-model="statusFilter" class="ui-select" style="width: 110px">
              <option value="">全部状态</option>
              <option value="草稿">草稿</option>
              <option value="已发送">已发送</option>
            </select>
          </div>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="period = '2026-11'; statusFilter = ''">重置</button>
          <span class="slips-count">共 {{ rows.length }} 个批次</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 190px">账期 / 薪资组</th>
              <th style="width: 70px">人数</th>
              <th style="width: 76px">已发送</th>
              <th style="width: 110px">已读</th>
              <th style="width: 86px">状态</th>
              <th style="width: 190px">发送时间 / 渠道</th>
              <th style="width: 210px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in pageRows" :key="b.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ b.period }} · {{ b.groupName }}</div>
                  <div class="pv-cell__sub">批次编号 SLIP-{{ b.period.replace('-', '') }}-{{ String(b.groupId).padStart(2, '0') }}</div>
                </div>
              </td>
              <td class="pv-num">{{ b.count }}</td>
              <td class="pv-num">{{ b.sent }}</td>
              <td>
                <template v-if="b.status === '已发送'">
                  <span class="pv-num">{{ b.read }} / {{ b.sent }}</span>
                  <span class="slips-read-pct">{{ pct(b) }}%</span>
                </template>
                <span v-else class="ui-text--tertiary">—</span>
              </td>
              <td><UiTag :text="b.status" :type="b.status === '已发送' ? 'success' : 'default'" /></td>
              <td>
                <template v-if="b.status === '已发送'">
                  <div>{{ b.sendTime || '—' }}</div>
                  <div class="pv-cell__sub">{{ b.channel || '钉钉工作通知' }}</div>
                </template>
                <span v-else class="ui-text--tertiary">未发送</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(b)">明细</button>
                  <template v-if="b.status === '已发送'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openResend(b)">重发</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openRevoke(b)">撤回</button>
                  </template>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="openSend(b)">发送</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="7"><div class="pv-empty-cell">当前筛选条件下暂无工资条批次</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="rows.length" />
    </div>

    <!-- 工资条明细 -->
    <UiModal v-model="detailModal" :title="detailBatch ? `工资条明细 · ${detailBatch.period} ${detailBatch.groupName}` : '工资条明细'" size="xl">
      <template v-if="detailBatch">
        <div class="slips-detail-head">
          <div class="slips-detail-kpis">
            <span>人数 <b>{{ detailPayslips.length }}</b></span>
            <span>已发送 <b>{{ detailBatch.sent }}</b></span>
            <span>已读 <b>{{ detailBatch.read }}</b></span>
            <span>未读 <b>{{ Math.max(0, detailBatch.sent - detailBatch.read) }}</b></span>
            <span v-if="detailBatch.status === '已发送'">已读率 <b>{{ pct(detailBatch) }}%</b></span>
          </div>
          <div class="slips-detail-act">
            <input v-model.trim="detailKeyword" class="ui-input" placeholder="搜索工号 / 姓名 / 部门" style="width: 190px" />
            <button v-if="detailBatch.status === '已发送'" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openResend(detailBatch)">重发</button>
            <button v-if="detailBatch.status === '已发送'" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openRevoke(detailBatch)">撤回</button>
            <button v-else type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openSend(detailBatch)">发送</button>
          </div>
        </div>
        <div v-if="detailBatch.status !== '已发送'" class="sal-info-box" style="margin-bottom: 10px">
          <span class="sal-info-box__icon">i</span>
          <span>该批次尚未发送，下方阅读状态暂不统计；点击右上角「发送」后生成发送记录并开始回写已读。</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 84px">工号</th>
                <th style="width: 84px">姓名</th>
                <th style="width: 120px">部门</th>
                <th style="width: 110px" class="sal-num">应发</th>
                <th style="width: 110px" class="sal-num">社保公积金</th>
                <th style="width: 96px" class="sal-num">个税</th>
                <th style="width: 110px" class="sal-num">实发</th>
                <th style="width: 96px">阅读状态</th>
                <th style="width: 80px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in detailPageRows" :key="row.p.empNo">
                <td class="pv-num">{{ row.p.empNo }}</td>
                <td class="pv-strong">{{ row.p.name }}</td>
                <td>{{ row.p.dept }}</td>
                <td class="sal-num">{{ money(row.p.gross) }}</td>
                <td class="sal-num">{{ money(row.p.social) }}</td>
                <td class="sal-num">{{ money(row.p.tax) }}</td>
                <td class="sal-num pv-strong">{{ money(row.p.net) }}</td>
                <td>
                  <template v-if="detailBatch.status === '已发送'">
                    <UiTag :text="row.read ? '已读' : '未读'" :type="row.read ? 'success' : 'default'" />
                  </template>
                  <span v-else class="ui-text--tertiary">—</span>
                </td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link" @click="openPreview(row.p)">预览</button>
                </td>
              </tr>
              <tr v-if="!detailPageRows.length"><td colspan="9"><div class="pv-empty-cell">暂无符合条件的工资条明细</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="detailPage" v-model:size="detailSize" :total="detailRows.length" />
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailModal = false">关闭</button>
      </template>
    </UiModal>

    <!-- 工资条预览 -->
    <UiModal v-model="previewModal" title="工资条预览">
      <template v-if="previewP">
        <div class="sal-slip">
          <div class="sal-slip__head">
            <div class="sal-slip__title">{{ Number(previewP.period.slice(5)) }} 月工资条</div>
            <div class="sal-slip__sub">{{ previewP.period.slice(0, 4) }} 年 {{ previewP.period.slice(5) }} 月 · {{ previewP.groupName }}</div>
          </div>
          <div class="sal-slip__person">
            <span>姓名：<b>{{ previewP.name }}</b></span>
            <span>部门：<b>{{ previewP.dept }}</b></span>
            <span>工号：<b>{{ previewP.empNo }}</b></span>
          </div>
          <div class="sal-slip__group">应发项目</div>
          <div class="sal-slip__line"><span>基本工资</span><b>{{ money(previewP.base) }}</b></div>
          <div class="sal-slip__line"><span>岗位工资</span><b>{{ money(previewP.post) }}</b></div>
          <div class="sal-slip__line"><span>固定补贴</span><b>{{ money(previewP.allowance) }}</b></div>
          <div class="sal-slip__line"><span>绩效奖金（系数 {{ previewP.perfCoef }}）</span><b>{{ money(previewP.perf) }}</b></div>
          <div class="sal-slip__line"><span>加班费（{{ previewP.overtime }} 小时）</span><b>{{ money(previewP.otPay) }}</b></div>
          <div v-if="previewP.salesBonus" class="sal-slip__line"><span>销售提成</span><b>{{ money(previewP.salesBonus) }}</b></div>
          <div v-if="previewP.other" class="sal-slip__line"><span>其他补贴</span><b>{{ money(previewP.other) }}</b></div>
          <div class="sal-slip__line"><span>考勤扣款{{ previewDeductNote }}</span><b>-{{ money(previewDeduct) }}</b></div>
          <div class="sal-slip__line is-total"><span>应发工资</span><b>{{ money(previewP.gross) }}</b></div>
          <div class="sal-slip__group">扣除项目</div>
          <div class="sal-slip__line"><span>社保公积金（个人）</span><b>-{{ money(previewP.social) }}</b></div>
          <div class="sal-slip__line"><span>个人所得税</span><b>-{{ money(previewP.tax) }}</b></div>
          <div class="sal-slip__line is-total is-net"><span>实发工资</span><b>{{ money(previewP.net) }}</b></div>
          <div class="sal-slip__foot">
            实发工资已发放至尾号 {{ previewP.bank.slice(-4) }} 的银行账户，请留意到账。<br />
            本工资条为个人薪资明细，请妥善保管；如对金额有疑问，请在 3 个工作日内联系人力资源部核对。
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="previewModal = false">关闭</button>
      </template>
    </UiModal>

    <!-- 发送工资条 -->
    <UiModal v-model="sendModal" :title="sendMode === 'all' ? '全部发送草稿工资条' : '发送工资条'">
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>发送后员工端即时可见，接收人阅读后回写已读状态；发送记录按批次保留发送时间与渠道。</span>
      </div>
      <template v-if="sendMode === 'all'">
        <div class="sal-sub-title" style="margin-top: 4px">待发送批次 <small>共 {{ draftAll.length }} 个</small></div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>账期</th><th>薪资组</th><th class="sal-num">人数</th></tr></thead>
            <tbody>
              <tr v-for="d in draftAll" :key="d.id">
                <td>{{ d.period }}</td><td>{{ d.groupName }}</td><td class="sal-num">{{ d.count }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template v-else-if="targetBatch">
        <div class="sal-detail-grid" style="margin-top: 4px">
          <div class="sal-kv"><span class="sal-kv__label">账期</span><span class="sal-kv__value">{{ targetBatch.period }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">薪资组</span><span class="sal-kv__value">{{ targetBatch.groupName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">接收人数</span><span class="sal-kv__value">{{ targetBatch.count }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">发送范围</span><span class="sal-kv__value">该批次全部人员（{{ targetBatch.count }} 人）</span></div>
        </div>
      </template>
      <div class="ui-field" style="margin-top: 12px">
        <div class="ui-field__label">发送渠道</div>
        <select v-model="channel" class="ui-select" style="max-width: 240px">
          <option v-for="c in CHANNELS" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="sendModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmSend">确认发送</button>
      </template>
    </UiModal>

    <!-- 重发确认 -->
    <UiModal v-model="resendModal" title="重发工资条">
      <template v-if="targetBatch">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>重发会覆盖上次发送的工资条内容，接收人再次收到的工资条以本次为准，<b>已读状态重置为未读</b>。发送时间更新为本次重发时间。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账期 / 薪资组</span><span class="sal-kv__value">{{ targetBatch.period }} · {{ targetBatch.groupName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">接收人数</span><span class="sal-kv__value">{{ targetBatch.count }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">上次发送</span><span class="sal-kv__value">{{ targetBatch.sendTime || '—' }}（{{ targetBatch.channel || '钉钉工作通知' }}）</span></div>
          <div class="sal-kv"><span class="sal-kv__label">上次已读</span><span class="sal-kv__value">{{ targetBatch.read }} / {{ targetBatch.sent }}</span></div>
        </div>
        <div class="ui-field" style="margin-top: 12px">
          <div class="ui-field__label">发送渠道</div>
          <select v-model="channel" class="ui-select" style="max-width: 240px">
            <option v-for="c in CHANNELS" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="resendModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmResend">确认重发</button>
      </template>
    </UiModal>

    <!-- 撤回确认 -->
    <UiModal v-model="revokeModal" title="撤回工资条">
      <template v-if="targetBatch">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>撤回后员工端不再显示该批次工资条；<b>已发送与已读记录保留在发送记录中</b>。如需再次发送，请从「发送」重新生成发送记录。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账期 / 薪资组</span><span class="sal-kv__value">{{ targetBatch.period }} · {{ targetBatch.groupName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">接收人数</span><span class="sal-kv__value">{{ targetBatch.count }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">已发送</span><span class="sal-kv__value">{{ targetBatch.sent }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">已读</span><span class="sal-kv__value">{{ targetBatch.read }} 人</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="revokeModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmRevoke">确认撤回</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSalaryStore } from '@/stores/salary'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const people = usePeopleStore()
const sal = useSalaryStore()
onMounted(() => sal.ensureSeeded(people.employees))

const CHANNELS = ['钉钉工作通知', '短信', '邮件']
const period = ref('2026-11')
const statusFilter = ref('')
const page = ref(1)
const size = ref(10)

const periods = computed(() => [...new Set(sal.slips.map((s) => s.period))].sort().reverse())
const rows = computed(() => sal.slips.filter((s) => (!period.value || s.period === period.value) && (!statusFilter.value || s.status === statusFilter.value)))
const pageRows = computed(() => rows.value.slice((page.value - 1) * size.value, page.value * size.value))
const draftAll = computed(() => sal.slips.filter((s) => s.status === '草稿'))
watch([period, statusFilter], () => { page.value = 1 })

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function pct(b) {
  if (!b.sent) return 0
  return Math.min(100, Math.round((b.read / b.sent) * 100))
}

/* 明细 */
const detailModal = ref(false)
const detailBatch = ref(null)
const detailKeyword = ref('')
const detailPage = ref(1)
const detailSize = ref(10)
const detailAll = computed(() => {
  if (!detailBatch.value) return []
  const run = sal.runBy(detailBatch.value.period, detailBatch.value.groupId)
  const list = run ? run.payslips : []
  const b = detailBatch.value
  const total = list.length
  const read = Math.max(0, Math.min(total, b.read || 0))
  const flags = new Array(total).fill(false)
  if (b.status === '已发送' && read > 0 && total > 0) {
    if (read >= total) flags.fill(true)
    else {
      const step = total / read
      for (let k = 0; k < read; k++) flags[Math.min(total - 1, Math.floor(k * step + 0.5))] = true
    }
  }
  return list.map((p, idx) => ({ p, read: flags[idx] }))
})
const detailPayslips = computed(() => detailAll.value.map((x) => x.p))
const detailRows = computed(() => {
  const kw = detailKeyword.value.toLowerCase()
  if (!kw) return detailAll.value
  return detailAll.value.filter((x) => `${x.p.empNo} ${x.p.name} ${x.p.dept}`.toLowerCase().includes(kw))
})
const detailPageRows = computed(() => detailRows.value.slice((detailPage.value - 1) * detailSize.value, detailPage.value * detailSize.value))
watch([detailKeyword, detailSize], () => { detailPage.value = 1 })
function openDetail(b) {
  detailBatch.value = b
  detailKeyword.value = ''
  detailPage.value = 1
  detailModal.value = true
}

/* 预览 */
const previewModal = ref(false)
const previewP = ref(null)
const previewDeduct = computed(() => {
  const p = previewP.value
  if (!p) return 0
  return (p.leaveDeduct || 0) + (p.sickDeduct || 0) + (p.absentDeduct || 0) + (p.lateDeduct || 0)
})
const previewDeductNote = computed(() => {
  const p = previewP.value
  if (!p) return ''
  const parts = []
  if (p.personalLeave || p.gapDays) parts.push(`事假 ${(p.personalLeave || 0) + (p.gapDays || 0)} 天`)
  if (p.sick) parts.push(`病假 ${p.sick} 天`)
  if (p.absent) parts.push(`旷工 ${p.absent} 天`)
  if (p.late) parts.push(`迟到 ${p.late} 次`)
  return parts.length ? `（${parts.join('、')}）` : ''
})
function openPreview(p) {
  previewP.value = p
  previewModal.value = true
}

/* 发送 / 重发 / 撤回 */
const sendModal = ref(false)
const sendMode = ref('one')
const resendModal = ref(false)
const revokeModal = ref(false)
const targetBatch = ref(null)
const channel = ref('钉钉工作通知')

function openSend(b) {
  sendMode.value = 'one'
  targetBatch.value = b
  channel.value = b.channel || '钉钉工作通知'
  sendModal.value = true
  if (detailModal.value) detailModal.value = false
}
function openSendAll() {
  sendMode.value = 'all'
  targetBatch.value = null
  channel.value = '钉钉工作通知'
  sendModal.value = true
}
function confirmSend() {
  if (sendMode.value === 'all') {
    const n = sal.sendAllDrafts(channel.value)
    sendModal.value = false
    toastOk(`已通过${channel.value}发送 ${n} 个草稿批次工资条`)
    return
  }
  const b = targetBatch.value
  if (!b) return
  sal.sendSlips(b.id, channel.value)
  sendModal.value = false
  toastOk(`工资条已通过${channel.value}发送给 ${b.count} 人`)
}
function openResend(b) {
  targetBatch.value = b
  channel.value = b.channel || '钉钉工作通知'
  resendModal.value = true
}
function confirmResend() {
  const b = targetBatch.value
  if (!b) return
  sal.resendSlips(b.id, channel.value)
  resendModal.value = false
  toastOk(`已重发 ${b.count} 人工资条，已读状态已重置为未读`)
}
function openRevoke(b) {
  targetBatch.value = b
  revokeModal.value = true
}
function confirmRevoke() {
  const b = targetBatch.value
  if (!b) return
  sal.revokeSlips(b.id)
  revokeModal.value = false
  toastOk(`已撤回 ${b.period} ${b.groupName} 工资条，员工端不再显示`)
}

function exportRecords() {
  const lines = ['账期,薪资组,批次编号,人数,已发送,已读,已读率,状态,发送时间,渠道']
  rows.value.forEach((b) => {
    lines.push([
      b.period, b.groupName, `SLIP-${b.period.replace('-', '')}-${String(b.groupId).padStart(2, '0')}`, b.count, b.sent, b.read,
      `${pct(b)}%`, b.status, b.sendTime || '', b.channel || ''
    ].join(','))
  })
  csvDownload(`工资条发送记录_${period.value || '全部'}.csv`, lines)
  toastOk(`已导出 ${rows.value.length} 条发送记录`)
}
</script>

<style scoped>
.slips-count { margin-left: auto; align-self: center; font-size: 12px; color: #8c8c8c; }
.slips-read-pct { margin-left: 5px; font-size: 12px; color: #389e0d; }
.slips-detail-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.slips-detail-kpis { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; color: #595959; }
.slips-detail-kpis b { color: #1f1f1f; margin-left: 2px; }
.slips-detail-act { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
</style>
