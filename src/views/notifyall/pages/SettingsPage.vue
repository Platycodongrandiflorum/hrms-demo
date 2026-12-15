<template>
  <div>
    <PageHead title="通知设置">
      <span class="ns-headtip">设置你希望接收哪些通知、通过什么方式接收。涉及时效的强制通知不支持关闭，只能切换接收方式。</span>
    </PageHead>

    <div class="ui-card nt-main" style="margin-bottom: 14px">
      <div class="nt-head">
        <div class="nt-head__title">接收偏好</div>
      </div>
      <div class="ns-carddesc">选择一套预设，下方明细会自动套用，你可以在此基础上微调</div>
      <div class="nt-presets">
        <button
          v-for="p in presets"
          :key="p.key"
          type="button"
          class="nt-preset"
          :class="{ 'is-on': preset === p.key }"
          @click="applyPreset(p.key)"
        >
          <b>{{ p.label }}</b>
          <span>{{ p.desc }}</span>
        </button>
      </div>
    </div>

    <div class="ui-card nt-main" style="margin-bottom: 14px">
      <div class="nt-head" style="display: flex; align-items: flex-start; justify-content: space-between">
        <div>
          <div class="nt-head__title">按类型设置接收方式</div>
          <div class="ns-carddesc">带锁标识的为强制通知，只能切换接收方式，不能关闭</div>
        </div>
        <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="toggleFoldAll">{{ allFolded ? '全部展开' : '全部折叠' }}</button>
      </div>
      <table class="nt-matrix">
        <thead>
          <tr>
            <th style="width: 34%">通知类型</th>
            <th>站内信</th>
            <th>邮件</th>
            <th>短信</th>
            <th>企业 IM</th>
            <th>APP 推送</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="group in groupList" :key="group.name">
            <tr class="nt-cat-row ns-grouprow">
              <td colspan="6" style="padding: 0; text-align: left">
                <button type="button" class="ns-grouphead" @click="toggleFold(group.name)">
                  <span class="ns-caret" :class="{ 'is-folded': folded[group.name] }">▾</span>
                  <span>{{ group.name }}</span>
                  <span class="ns-groupcount">{{ group.rows.length }} 项</span>
                </button>
              </td>
            </tr>
            <template v-if="!folded[group.name]">
              <tr v-for="(row, idx) in group.rows" :key="group.name + idx" :class="{ 'is-locked': row.forced }">
                <td>
                  <span class="nt-lvl" :class="'nt-prio--' + row.level">{{ row.level }}</span>
                  <span>{{ row.name }}</span>
                  <span v-if="row.forced" class="nt-forced" style="margin-left: 8px" title="涉及时效与合规，不可关闭">🔒 强制</span>
                </td>
                <td>
                  <label class="ui-check" :class="{ 'is-locked': row.forced }" :title="row.forced ? '强制开启，仅可切换接收方式' : ''">
                    <input v-model="pending[group.name][idx].site" type="checkbox" :disabled="row.forced" /><span class="ui-check__box"></span>
                  </label>
                </td>
                <td>
                  <label class="ui-check" :class="{ 'is-locked': row.forced }">
                    <input v-model="pending[group.name][idx].email" type="checkbox" :disabled="row.forced" /><span class="ui-check__box"></span>
                  </label>
                </td>
                <td>
                  <label class="ui-check" :class="{ 'is-locked': row.forced }">
                    <input v-model="pending[group.name][idx].sms" type="checkbox" :disabled="row.forced" /><span class="ui-check__box"></span>
                  </label>
                </td>
                <td>
                  <label class="ui-check" :class="{ 'is-locked': row.forced }">
                    <input v-model="pending[group.name][idx].im" type="checkbox" :disabled="row.forced" /><span class="ui-check__box"></span>
                  </label>
                </td>
                <td>
                  <label class="ui-check" :class="{ 'is-locked': row.forced }">
                    <input v-model="pending[group.name][idx].app" type="checkbox" :disabled="row.forced" @change="checkRowClosed(group.name, idx)" /><span class="ui-check__box"></span>
                  </label>
                </td>
              </tr>
            </template>
          </template>
        </tbody>
      </table>
    </div>

    <div class="ui-card nt-main" style="margin-bottom: 14px">
      <div class="nt-head"><div class="nt-head__title">打扰控制</div></div>
      <div class="ns-line">
        <div class="ns-line__main">
          <div class="ns-line__title">免打扰时段</div>
          <div class="ns-line__desc">时段内仅保留 P0 紧急通知，其余延后到次日工作时间合并推送</div>
        </div>
        <span class="ui-switch" :class="{ 'ui-switch--on': prefs.dnd }" role="switch" :aria-checked="prefs.dnd" tabindex="0" @click="prefs.dnd = !prefs.dnd"></span>
        <div class="ns-time">
          <input v-model="prefs.dndStart" class="ui-input" />
          <span>至</span>
          <input v-model="prefs.dndEnd" class="ui-input" />
        </div>
      </div>
      <div class="ns-line">
        <div class="ns-line__main">
          <div class="ns-line__title">每日汇总</div>
          <div class="ns-line__desc">把 P2/P3 通知合并成一条摘要，避免频繁打扰</div>
        </div>
        <span class="ui-switch" :class="{ 'ui-switch--on': prefs.digest }" role="switch" :aria-checked="prefs.digest" tabindex="0" @click="prefs.digest = !prefs.digest"></span>
        <select v-model="prefs.digestTime" class="ui-select">
          <option>每天 09:00</option>
          <option>每天 12:00</option>
          <option>每天 18:00</option>
        </select>
      </div>
      <div class="ns-line">
        <div class="ns-line__main">
          <div class="ns-line__title">同类通知合并</div>
          <div class="ns-line__desc">同一单据或同一类型的多条事件，5 分钟内合并为一条</div>
        </div>
        <span class="ui-switch" :class="{ 'ui-switch--on': prefs.merge }" role="switch" :aria-checked="prefs.merge" tabindex="0" @click="prefs.merge = !prefs.merge"></span>
      </div>
    </div>

    <div class="ui-card nt-main" style="margin-bottom: 14px">
      <div class="ns-tip">
        <span>ⓘ</span>
        <span><b>关于强制通知：</b>审批待处理、合同到期、薪资条发放、社保申报截止等属于涉及时效与合规的通知，由企业管理员统一设定，个人不可关闭，但可切换接收方式。其余通知你可以自由开启或关闭。</span>
      </div>
    </div>

    <div class="nt-savebar">
      <span v-if="dirty" class="ns-dirty">有未保存的更改</span>
      <button type="button" class="ui-btn ui-btn--default" @click="resetDefault">恢复默认</button>
      <button type="button" class="ui-btn ui-btn--default" @click="cancel">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="save">保存设置</button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import { useNotifyStore } from '@/stores/notify'
import { toastInfo, toastOk, toastWarn } from '@/utils/toast'

const st = useNotifyStore()

const presets = [
  { key: 'all', label: '全部接收', desc: '所有通知都按默认通道推送' },
  { key: 'key', label: '仅关键通知', desc: '只推送 P0/P1，其余仅进通知中心' },
  { key: 'at', label: '仅与我相关', desc: '只保留待我处理与 @我' },
  { key: 'quiet', label: '尽量安静', desc: '仅保留强制通知，其余关闭' }
]

const preset = ref(st.preset)
const pending = ref(JSON.parse(JSON.stringify(st.matrix)))
const prefs = reactive({ ...(st.prefs || {}) })
const folded = reactive({})
const dirty = ref(false)
const snapshot = ref('')

function serialize() {
  return JSON.stringify({ preset: preset.value, pending: pending.value, prefs })
}
function markDirty() {
  dirty.value = serialize() !== snapshot.value
}
function refreshSnapshot() {
  snapshot.value = serialize()
  dirty.value = false
}
refreshSnapshot()

const allFolded = computed(() => groupList.value.length > 0 && groupList.value.every((g) => folded[g.name]))
const groupList = computed(() => Object.keys(pending.value).map((name) => ({ name, rows: pending.value[name] })))

watch(pending, markDirty, { deep: true })
watch(prefs, markDirty, { deep: true })
watch(preset, markDirty)

function checkRowClosed(group, idx) {
  const row = pending.value[group]?.[idx]
  if (!row) return
  if (!row.site && !row.email && !row.sms && !row.im && !row.app) {
    toastInfo(`「${row.name}」已关闭全部通道，将只在通知中心可见`)
  }
}

function toggleFold(name) {
  folded[name] = !folded[name]
}
function toggleFoldAll() {
  const target = !allFolded.value
  groupList.value.forEach((g) => { folded[g.name] = target })
}

function applyPreset(key) {
  preset.value = key
  Object.values(pending.value).forEach((rows) => {
    rows.forEach((row) => {
      if (row.forced) {
        if (key === 'quiet') {
          row.site = true
          row.email = false
          row.sms = false
          row.im = true
          row.app = false
        } else {
          row.site = true
          row.email = true
          row.im = true
        }
        return
      }
      if (key === 'all') {
        row.site = true
        row.email = true
        row.sms = false
        row.im = true
        row.app = false
      } else if (key === 'key') {
        const keep = row.level === 'P0' || row.level === 'P1'
        row.site = true
        row.email = keep
        row.sms = false
        row.im = keep
        row.app = false
      } else if (key === 'at') {
        const mine = ['任务派发 / 被退回', '审批待我处理'].includes(row.name)
        row.site = true
        row.email = false
        row.sms = false
        row.im = mine
        row.app = false
      } else {
        row.site = false
        row.email = false
        row.sms = false
        row.im = false
        row.app = false
      }
    })
  })
}

function save() {
  if (!dirty.value) {
    toastInfo('设置未发生变化')
    return
  }
  st.saveSettings(preset.value, pending.value, { ...prefs })
  refreshSnapshot()
  toastOk('已保存，新的设置将从下一条通知开始生效')
}
function cancel() {
  if (dirty.value) {
    toastWarn('有未保存的更改，已放弃修改')
  }
  pending.value = JSON.parse(JSON.stringify(st.matrix))
  preset.value = st.preset
  Object.assign(prefs, st.prefs || {})
  refreshSnapshot()
  toastInfo('已撤销未保存的修改')
}
function resetDefault() {
  st.resetSettings()
  pending.value = JSON.parse(JSON.stringify(st.matrix))
  preset.value = st.preset
  Object.assign(prefs, st.prefs || {})
  markDirty()
  toastInfo('已恢复默认配置，保存后生效')
}
</script>

<style scoped>
.ns-headtip {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.ns-carddesc {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  margin: 2px 0 12px;
}
.ns-grouprow {
  background: #fafafa;
}
.ns-grouphead {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border: 0;
  background: transparent;
  font-weight: 600;
  font-size: 13px;
  color: rgba(0, 0, 0, 0.85);
  cursor: pointer;
}
.ns-caret {
  display: inline-block;
  transition: transform 0.15s;
}
.ns-caret.is-folded {
  transform: rotate(-90deg);
}
.ns-groupcount {
  margin-left: auto;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}
.is-locked {
  color: rgba(0, 0, 0, 0.75);
}
.ui-check.is-locked {
  opacity: 0.75;
}
.ns-line {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--color-border-2);
}
.ns-line:last-child {
  border-bottom: 0;
}
.ns-line__main {
  flex: 1;
}
.ns-line__title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 2px;
}
.ns-line__desc {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.ns-time {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ns-time .ui-input {
  width: 86px;
  text-align: center;
}
.ns-tip {
  display: flex;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 6px;
  background: #f5f8ff;
  font-size: 12px;
  line-height: 1.8;
  color: rgba(0, 0, 0, 0.65);
}
.ns-dirty {
  margin-right: auto;
  font-size: 12px;
  color: var(--palette-warning-7);
}
</style>
