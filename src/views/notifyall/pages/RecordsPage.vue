<template>
  <div>
    <PageHead title="发送记录" />
    <div class="lg-tip-top">记录每条通知的生成、投递、送达、已读与处理状态。外部通道失败可查看原因并重试，用于「用户说没收到」时的定位与举证。</div>

    <div class="ui-card">
      <div class="pv-toolbar">
        <div class="pv-filters">
          <input v-model="kw" class="ui-input" style="width: 210px" placeholder="搜索模板 / 接收人" />
          <select v-model="template" class="ui-select" style="width: 190px">
            <option value="">全部模板</option>
            <option v-for="t in templateOptions" :key="t">{{ t }}</option>
          </select>
          <select v-model="channel" class="ui-select" style="width: 120px">
            <option value="">全部渠道</option>
            <option v-for="c in channelOptions" :key="c">{{ c }}</option>
          </select>
          <select v-model="status" class="ui-select" style="width: 120px">
            <option value="">全部状态</option>
            <option>已读</option>
            <option>已送达</option>
            <option>失败</option>
            <option>处理中</option>
          </select>
          <select v-model="range" class="ui-select" style="width: 120px">
            <option value="">全部时间</option>
            <option value="1">今天</option>
            <option value="7">近 7 天</option>
            <option value="30">近 30 天</option>
          </select>
          <button type="button" class="ui-btn ui-btn--text" @click="resetFilter">重置</button>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--default" @click="exportRecords">导出记录</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="retryAll">重试全部失败</button>
        </div>
      </div>

      <div class="nt-summary">
        <span>共 {{ filtered.length }} 条发送记录</span>
        <span class="nt-summary__fail">失败 {{ failCount }} 条</span>
        <span>已读 {{ readCount }} 条</span>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 150px">发送时间</th>
              <th style="width: 240px">模板 / 接收人</th>
              <th style="width: 110px">接收角色</th>
              <th style="width: 80px">通道</th>
              <th style="width: 90px">状态</th>
              <th>备注</th>
              <th style="width: 70px">重试</th>
              <th style="width: 130px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.id">
              <td class="nt-muted">{{ r.time }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ r.template }}</div>
                  <div class="pv-cell__sub">{{ r.receiver }}</div>
                </div>
              </td>
              <td>{{ r.role }}</td>
              <td>{{ r.channel }}</td>
              <td>
                <span class="ui-tag" :class="tagClass(r.status)">{{ r.status }}</span>
              </td>
              <td class="nt-muted">{{ r.note }}</td>
              <td>{{ r.retry }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="detail(r)">详情</button>
                  <button v-if="r.status === '失败'" type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="retry(r)">重试</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!filtered.length" class="pv-empty-cell">暂无匹配的发送记录</div>
      </div>

      <UiPager :total="filtered.length" :page="page" :size="size" @update:page="page = $event" @update:size="onSize" />
    </div>

    <div class="ui-alert ui-alert--info" style="margin-top: 12px">
      <span class="ui-alert__icon">i</span>
      <span><b>关于留存：</b>发送记录与通知正文按合规要求保留 12 个月，超期自动清理；清理前 30 天会输出一次归档摘要。记录不可删除，仅可导出。</span>
    </div>

    <UiModal v-model="modal" title="发送详情" size="lg">
      <dl v-if="current" class="nt-detail-list">
        <div><dt>发送时间</dt><dd>{{ current.time }}</dd></div>
        <div><dt>通知模板</dt><dd>{{ current.template }}</dd></div>
        <div><dt>接收人</dt><dd>{{ current.receiver }}</dd></div>
        <div><dt>接收角色</dt><dd>{{ current.role }}</dd></div>
        <div><dt>发送渠道</dt><dd>{{ current.channel }}</dd></div>
        <div><dt>送达状态</dt><dd>{{ current.status }}</dd></div>
        <div><dt>重试次数</dt><dd>{{ current.retry }}</dd></div>
        <div><dt>备注</dt><dd>{{ current.note }}</dd></div>
      </dl>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="modal = false">关闭</button>
        <button v-if="current && current.status === '失败'" type="button" class="ui-btn ui-btn--primary" @click="retry(current)">重新发送</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useNotifyStore } from '@/stores/notify'
import { toastOk, toastWarn } from '@/utils/toast'

const st = useNotifyStore()
const channelOptions = ['站内信', '邮件', '短信', 'IM']

const kw = ref('')
const template = ref('')
const channel = ref('')
const status = ref('')
const range = ref('')
const page = ref(1)
const size = ref(10)
const modal = ref(false)
const current = ref(null)

const templateOptions = computed(() => [...new Set(st.sendRecords.map((r) => r.template))])

const base = computed(() => {
  const k = kw.value.trim()
  let cutoff = 0
  if (range.value) cutoff = Date.now() - Number(range.value) * 86400000
  return st.sendRecords.filter((r) => {
    if (k && !r.template.includes(k) && !r.receiver.includes(k)) return false
    if (template.value && r.template !== template.value) return false
    if (channel.value && r.channel !== channel.value) return false
    if (status.value && r.status !== status.value) return false
    if (cutoff && new Date(r.time.replace(' ', 'T')).getTime() < cutoff) return false
    return true
  })
})
const filtered = computed(() => base.value)
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const failCount = computed(() => filtered.value.filter((r) => r.status === '失败').length)
const readCount = computed(() => filtered.value.filter((r) => r.status === '已读').length)

function tagClass(s) {
  if (s === '已读') return 'ui-tag--success'
  if (s === '已送达') return 'ui-tag--primary'
  if (s === '失败') return 'ui-tag--error'
  return 'ui-tag--warning'
}
function resetFilter() {
  kw.value = ''
  template.value = ''
  channel.value = ''
  status.value = ''
  range.value = ''
  page.value = 1
}
function onSize(v) {
  size.value = v
  page.value = 1
}
function detail(r) {
  current.value = r
  modal.value = true
}
function retry(r) {
  st.retryRecord(r.id)
  toastOk('已重新发送，稍后刷新送达状态')
}
function retryAll() {
  const n = failCount.value
  if (!n) return toastWarn('当前没有失败的发送记录')
  st.retryAllFailed()
  toastOk(`已提交 ${n} 条失败记录重试`)
  page.value = 1
}
function exportRecords() {
  toastOk(`已导出 ${filtered.value.length} 条记录`)
}
</script>

<style scoped>
.lg-tip-top {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  margin: -6px 0 12px;
}
</style>
