<template>
  <div>
    <PageHead title="考勤数据源">
      <button type="button" class="ui-btn ui-btn--default" @click="refreshAll">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>
        刷新状态
      </button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        新增数据源
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="page-tabs">
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'app' }" @click="tab = 'app'">第三方应用与自有 App</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'device' }" @click="tab = 'device'">考勤机</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'import' }" @click="tab = 'import'">导入批次</button>
        </div>
      </div>

      <template v-if="tab === 'app'">
        <div class="ui-card__body" style="padding-top: 0">
          <div class="ui-alert ui-alert--warning" style="margin-bottom: 8px">
            <span class="ui-alert__icon">!</span>
            <div style="display: flex; align-items: center; gap: 12px; width: 100%">
              <span>「企业微信」授权 2027-01-13 到期，到期后增量拉取会中断</span>
              <button type="button" class="ui-btn ui-btn--link" style="margin-left: auto" @click="renew(att.sources[2])">去续期 ›</button>
            </div>
          </div>
          <div class="ui-alert ui-alert--error" style="margin-bottom: 12px">
            <span class="ui-alert__icon">!</span>
            <div style="display: flex; align-items: center; gap: 12px; width: 100%">
              <span>「飞书」未授权，接入后流水会全部落入「未吸收」</span>
              <button type="button" class="ui-btn ui-btn--link" style="margin-left: auto" @click="authorize(att.sources[3])">去授权 ›</button>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr><th>数据来源</th><th>类型</th><th>授权 / 状态</th><th>授权人 · 到期</th><th>采信范围</th><th>拉取策略</th><th>上次同步</th><th>今日 / 成功率</th><th>取证能力</th><th>操作</th></tr>
            </thead>
            <tbody>
              <tr v-for="s in appSources" :key="s.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ s.name }}</div>
                  </div>
                </td>
                <td><span class="ui-tag ui-tag--outline">{{ s.type }}</span></td>
                <td>
                  <span class="ui-status-dot" :style="{ background: dotColor(s.status), marginRight: '6px' }"></span>
                  <span>{{ s.status }}</span>
                </td>
                <td>{{ s.auth }}</td>
                <td>{{ s.scope }}</td>
                <td>{{ s.strategy }}</td>
                <td class="pv-num">{{ s.lastSync }}</td>
                <td class="pv-num">{{ s.today }}</td>
                <td><span class="ui-tag" :class="s.evidence === '可取证' ? 'ui-tag--success' : 'ui-tag--outline'">{{ s.evidence }}</span></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openConfig(s)">配置</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="sync(s)">同步</button>
                    <button v-if="s.status !== '未授权'" type="button" class="ui-btn ui-btn--link" @click="toggle(s)">{{ s.status === '停用' ? '启用' : '停用' }}</button>
                    <button v-else type="button" class="ui-btn ui-btn--link" @click="authorize(s)">去授权</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-else-if="tab === 'device'">
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>设备名称</th><th>序列号</th><th>安装位置</th><th>连接状态</th><th>待补传</th><th>上次心跳</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="d in devices" :key="d.sn">
                <td class="pv-strong">{{ d.name }}</td><td class="pv-num">{{ d.sn }}</td><td>{{ d.place }}</td>
                <td><span class="ui-status-dot" :style="{ background: d.online ? '#52c41a' : '#faad14', marginRight: '6px' }"></span>{{ d.online ? '在线' : '离线' }}</td>
                <td class="pv-num">{{ d.pending }} 条</td><td class="pv-num">{{ d.heartbeat }}</td>
                <td><button type="button" class="ui-btn ui-btn--link" @click="syncDevice(d)">补传</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-pager"><span class="pv-pager__total">共 4 台设备</span></div>
      </template>

      <template v-else>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>批次号</th><th>文件</th><th>类型</th><th>导入时间</th><th>总数</th><th>成功 / 失败</th><th>失败原因</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="b in imports" :key="b.id">
                <td class="pv-num">{{ b.id }}</td><td>{{ b.file }}</td><td>{{ b.kind }}</td><td class="pv-num">{{ b.at }}</td>
                <td class="pv-num">{{ b.total }}</td><td class="pv-num">{{ b.ok }} / {{ b.fail }}</td>
                <td>{{ b.reason || '—' }}</td>
                <td><button type="button" class="ui-btn ui-btn--link" @click="showImport(b)">详情</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-pager"><span class="pv-pager__total">共 {{ imports.length }} 个批次</span></div>
      </template>
    </div>

    <UiModal v-model="formOpen" :title="editing ? `配置数据源 · ${form.name}` : '新增数据源'">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">数据源名称</label>
          <input v-model="form.name" class="ui-input" placeholder="如 钉钉" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">类型</label>
          <select v-model="form.type" class="ui-select">
            <option>自有 App</option><option>钉钉</option><option>企业微信</option><option>飞书</option><option>考勤机</option><option>闸机/门禁</option><option>手工补录</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">拉取策略</label>
          <select v-model="form.strategy" class="ui-select">
            <option>实时上报</option><option>5 分钟轮询</option><option>15 分钟增量</option><option>30 分钟增量</option><option>事件推送</option><option>随审批通过写入</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">采信范围</label>
          <input v-model="form.scope" class="ui-input" placeholder="如 总部固定班考勤组" />
        </div>
      </div>
      <div class="ui-field" style="margin-top: 10px">
        <label class="ui-field__label">说明</label>
        <textarea v-model="form.desc" class="ui-input" rows="2" placeholder="选填"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="importOpen" title="导入批次详情">
      <div v-if="currentImport" class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">批次号</div><div class="ui-desc__value">{{ currentImport.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">来源文件</div><div class="ui-desc__value">{{ currentImport.file }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">导入时间</div><div class="ui-desc__value">{{ currentImport.at }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">成功 / 失败</div><div class="ui-desc__value">{{ currentImport.ok }} / {{ currentImport.fail }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">失败明细</div><div class="ui-desc__value">{{ currentImport.reason || '无' }}</div></div>
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'

const att = useAttendanceStore()
onMounted(() => att.ensureSeeded([]))

const tab = ref('app')
const appSources = computed(() => att.sources)

const devices = ref([
  { name: 'ZK-8812 考勤机', sn: 'ZK-8812-003', place: '研发中心 3F 电梯厅', online: true, pending: 0, heartbeat: '2026-12-14 09:14' },
  { name: 'ZK-8812 考勤机', sn: 'ZK-8812-004', place: '总部大厦 A 座 1F', online: true, pending: 0, heartbeat: '2026-12-14 09:14' },
  { name: 'ZK-6600 考勤机', sn: 'ZK-6600-001', place: '总部大厦 B 座 2F', online: false, pending: 126, heartbeat: '2026-12-13 18:42' },
  { name: 'ZK-8812 考勤机', sn: 'ZK-8812-007', place: '客户现场 · 华宇电子', online: true, pending: 0, heartbeat: '2026-12-14 09:12' }
])

const imports = ref([
  { id: 'IM-20261213-01', file: '打卡记录_1213.xlsx', kind: '打卡记录', at: '2026-12-13 21:12', total: 126, ok: 124, fail: 2, reason: '2 人工号不存在' },
  { id: 'IM-20261201-02', file: '12月排班表.xlsx', kind: '排班表', at: '2026-12-01 09:03', total: 806, ok: 806, fail: 0, reason: '' },
  { id: 'IM-20261120-01', file: '人员映射_1120.csv', kind: '人员映射', at: '2026-11-20 15:26', total: 3480, ok: 3476, fail: 4, reason: '4 人工号不存在' }
])

function dotColor(status) {
  if (status === '已启用') return '#52c41a'
  if (status === '停用' || status === '未授权') return '#bfbfbf'
  return '#faad14'
}
function refreshAll() {
  att.sources.forEach((s) => {
    if (s.status === '已启用') s.lastSync = '2026-12-14 10:26'
  })
  toastOk('已刷新所有数据源状态')
}
function sync(s) {
  const r = att.syncSource(s.id)
  if (r && r.blocked) toastErr(r.message)
  else toastOk(`「${s.name}」同步完成，本次拉取 0 条新流水`)
}
function toggle(s) {
  const r = att.toggleSource(s.id)
  toastOk(`「${r.name}」已${r.status}`)
}
function renew(s) {
  s.status = '已启用'
  s.auth = '已授权 · 陈静 · 2027-12-31'
  toastOk(`「${s.name}」授权已续期至 2027-12-31`)
}
function authorize(s) {
  s.status = '已启用'
  s.auth = '已授权 · 陈静 · 2027-12-31'
  s.lastSync = '2026-12-14 10:26'
  toastOk(`「${s.name}」已完成授权并接入`)
}
function syncDevice(d) {
  if (d.pending) {
    toastOk(`已触发补传，待补传 ${d.pending} 条流水已进入队列`)
    d.pending = 0
    d.online = true
    d.heartbeat = '2026-12-14 10:26'
  } else {
    toastOk('设备数据已是最新')
  }
}

const formOpen = ref(false)
const editing = ref(null)
const form = reactive({ name: '', type: '钉钉', strategy: '15 分钟增量', scope: '', desc: '' })
function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', type: '钉钉', strategy: '15 分钟增量', scope: '', desc: '' })
  formOpen.value = true
}
function openConfig(s) {
  editing.value = s
  Object.assign(form, { name: s.name, type: s.type, strategy: s.strategy, scope: s.scope, desc: s.desc })
  formOpen.value = true
}
function submit() {
  if (!form.name) {
    toastWarn('请输入数据源名称')
    return
  }
  if (editing.value) {
    Object.assign(editing.value, { name: form.name, type: form.type, strategy: form.strategy, scope: form.scope, desc: form.desc })
    toastOk('数据源配置已保存')
  } else {
    att.addSource({ name: form.name, type: form.type, status: '已启用', auth: '自有渠道，无需授权', scope: form.scope || '未映射', strategy: form.strategy, lastSync: '2026-12-14 10:26', today: '0 / 100%', evidence: '可取证', desc: form.desc })
    toastOk('已新增数据源，请在考勤组管理中为其选择采信范围')
  }
  formOpen.value = false
}

const importOpen = ref(false)
const currentImport = ref(null)
function showImport(b) {
  currentImport.value = b
  importOpen.value = true
}
</script>
