<template>
  <div>
    <PageHead title="通知模板管理">
      <button type="button" class="ui-btn ui-btn--default" @click="importTpl">导入模板</button>
      <button type="button" class="ui-btn ui-btn--default" @click="exportTpl">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">新建模板</button>
    </PageHead>
    <div class="tp-tip">模板由「触发条件 + 文案 + 接收角色」组成。修改文案无需发版，停用后不再生成新通知，已生成的历史通知保留。</div>

    <div class="ui-card">
      <div class="pv-toolbar">
        <div class="pv-filters">
          <input v-model="kw" class="ui-input" style="width: 220px" placeholder="搜索模板名称 / 编码" />
          <select v-model="fMod" class="ui-select" style="width: 130px">
            <option value="">全部模块</option>
            <option v-for="m in MODS" :key="m" :value="m">{{ m }}</option>
          </select>
          <select v-model="fLevel" class="ui-select" style="width: 130px">
            <option value="">全部级别</option>
            <option>P0</option><option>P1</option><option>P2</option><option>P3</option>
          </select>
          <select v-model="fStatus" class="ui-select" style="width: 120px">
            <option value="">全部状态</option>
            <option value="on">启用</option>
            <option value="off">停用</option>
          </select>
          <button type="button" class="ui-btn ui-btn--text" @click="resetFilter">重置</button>
        </div>
      </div>

      <div v-if="checked.length" class="tp-bulk">
        <span>已选 <b>{{ checked.length }}</b> 项</span>
        <div class="tp-bulk__right">
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="bulkOn(true)">批量启用</button>
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="bulkOn(false)">批量停用</button>
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="checked = []">取消选择</button>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 44px">
                <label class="ui-check"><input type="checkbox" :checked="allChecked" @change="toggleAll" /><span class="ui-check__box"></span></label>
              </th>
              <th style="width: 23%">模板名称 / 编码</th>
              <th style="width: 8%">模块</th>
              <th style="width: 7%">级别</th>
              <th style="width: 22%">推送通道 <span class="tp-ch-hint" title="灰色删除线 = 该模板未开启此通道">ⓘ</span></th>
              <th style="width: 8%">状态</th>
              <th style="width: 13%">最近更新</th>
              <th style="width: 14%">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in rows" :key="t.id" class="tp-row" @click="openEdit(t)">
              <td @click.stop>
                <label class="ui-check"><input v-model="checked" type="checkbox" :value="t.id" /><span class="ui-check__box"></span></label>
              </td>
              <td>
                <div class="pv-cell__main pv-strong">{{ t.name }}</div>
                <div class="pv-cell__sub tp-code">{{ t.id }}</div>
              </td>
              <td>{{ t.mod }}</td>
              <td><UiTag :text="t.level" /></td>
              <td>
                <div class="tp-ch">
                  <span v-for="c in CHANNELS" :key="c.k" :class="{ 'is-off': !t.ch?.[c.k] }" :title="t.ch?.[c.k] ? '' : `未开启${c.n}通道`">{{ c.short }}</span>
                </div>
              </td>
              <td>
                <span class="ui-tag" :class="t.on ? 'ui-tag--success' : ''">{{ t.on ? '启用' : '停用' }}</span>
              </td>
              <td>
                <div class="pv-cell__sub">{{ t.upd }}</div>
                <div class="pv-cell__sub">{{ t.by }}</div>
              </td>
              <td @click.stop>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="openEdit(t)">编辑</button>
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="toggle(t)">{{ t.on ? '停用' : '启用' }}</button>
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="copy(t)">复制</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filtered.length"><td colspan="8"><div class="pv-empty-cell">暂无匹配的模板</div></td></tr>
          </tbody>
        </table>
      </div>

      <UiPager :total="filtered.length" :page="page" :size="size" @update:page="page = $event" @update:size="onSize" />
    </div>

    <UiModal v-model="modal" :title="drawerTitle" size="lg">
      <div class="tp-sec">
        <div class="tp-sec__t">基本信息</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">模板名称</label>
            <input v-model="form.name" class="ui-input" placeholder="请输入模板名称" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">模板编码</label>
            <input v-model="form.id" class="ui-input" :disabled="!!form._editing" placeholder="保存后自动生成" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">所属模块</label>
            <select v-model="form.mod" class="ui-select">
              <option v-for="m in MODS" :key="m">{{ m }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">通知级别</label>
            <select v-model="form.level" class="ui-select">
              <option>P0</option><option>P1</option><option>P2</option><option>P3</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">状态</label>
            <select v-model="form.on" class="ui-select">
              <option :value="true">启用</option>
              <option :value="false">停用</option>
            </select>
          </div>
          <div class="ui-field" v-if="form._editing">
            <label class="ui-field__label">最近更新</label>
            <input class="ui-input" :value="`${form.upd || '—'} · ${form.by || '—'}`" disabled />
          </div>
        </div>
      </div>

      <div class="tp-sec">
        <div class="tp-sec__t">触发条件</div>
        <div class="pv-form-grid">
          <div class="ui-field pv-span-2">
            <label class="ui-field__label">触发事件</label>
            <input v-model="form.event" class="ui-input" placeholder="例如：审批节点流转至某审批人时触发" />
          </div>
          <div class="ui-field pv-span-2">
            <label class="ui-field__label">频控规则</label>
            <input v-model="form.cond" class="ui-input" placeholder="例如：同一单据 10 分钟内合并" />
          </div>
        </div>
      </div>

      <div class="tp-sec">
        <div class="tp-sec__t">通知文案</div>
        <div class="tp-preview">
          <button v-for="c in CHANNELS" :key="c.k" type="button" :class="{ 'is-on': contentCh === c.k }" :disabled="!form.ch?.[c.k]" @click="contentCh = c.k">{{ c.n }}</button>
        </div>
        <textarea v-model="form.content" class="ui-input" rows="4" placeholder="请输入通知正文，支持变量占位"></textarea>
        <div class="tp-varhint">可用变量：{员工姓名} {单据号} {当前节点} {剩余时长} {法人主体}</div>
      </div>

      <div class="tp-sec">
        <div class="tp-sec__t">接收人</div>
        <div class="pv-form-grid">
          <div class="ui-field pv-span-2">
            <label class="ui-field__label">接收角色（逗号分隔）</label>
            <input v-model="rolesText" class="ui-input" placeholder="例如：员工本人，直属主管" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">法人范围</label>
            <input v-model="form.entity" class="ui-input" placeholder="例如：本单据所属法人" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">兜底规则</label>
            <input class="ui-input" value="角色空缺时依次转给法人负责人 → 租户管理员" disabled />
          </div>
        </div>
      </div>

      <div class="tp-sec">
        <div class="tp-sec__t">推送通道</div>
        <div class="tp-chchecks">
          <label v-for="c in CHANNELS" :key="c.k" class="ui-check">
            <input v-model="form.ch[c.k]" type="checkbox" /><span class="ui-check__box"></span>
            <span>{{ c.n }}</span>
          </label>
        </div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--text" style="margin-right: auto" @click="viewLog">查看发送记录</button>
        <button type="button" class="ui-btn ui-btn--default" @click="testSend">测试发送</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit">保存并发布</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useNotifyStore } from '@/stores/notify'
import { toastInfo, toastOk, toastWarn } from '@/utils/toast'

const CHANNELS = [
  { k: 'site', n: '站内信', short: '站' },
  { k: 'mail', n: '邮件', short: '邮' },
  { k: 'sms', n: '短信', short: '短' },
  { k: 'im', n: '企业 IM', short: 'IM' },
  { k: 'app', n: 'APP 推送', short: 'APP' }
]
const MODS = ['审批', '合同', '薪酬', '社保', '考勤', '绩效', '公告', '系统']

const st = useNotifyStore()
const router = useRouter()
const kw = ref('')
const fMod = ref('')
const fLevel = ref('')
const fStatus = ref('')
const page = ref(1)
const size = ref(10)
const checked = ref([])

const filtered = computed(() => {
  const k = kw.value.trim().toLowerCase()
  return st.templates.filter((t) => {
    if (k && !t.name.toLowerCase().includes(k) && !String(t.id).toLowerCase().includes(k)) return false
    if (fMod.value && t.mod !== fMod.value) return false
    if (fLevel.value && t.level !== fLevel.value) return false
    if (fStatus.value === 'on' && !t.on) return false
    if (fStatus.value === 'off' && t.on) return false
    return true
  })
})
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const allChecked = computed(() => rows.value.length > 0 && rows.value.every((t) => checked.value.includes(t.id)))

function resetFilter() {
  kw.value = ''
  fMod.value = ''
  fLevel.value = ''
  fStatus.value = ''
  page.value = 1
}
function onSize(v) {
  size.value = v
  page.value = 1
}
function toggleAll() {
  if (allChecked.value) checked.value = checked.value.filter((id) => !rows.value.some((t) => t.id === id))
  else rows.value.forEach((t) => { if (!checked.value.includes(t.id)) checked.value.push(t.id) })
}
function bulkOn(on) {
  st.setTemplatesOn(checked.value, on)
  toastOk(on ? '已批量启用所选模板' : '已批量停用所选模板')
  checked.value = []
}

const modal = ref(false)
const contentCh = ref('site')
const rolesText = ref('')
const form = reactive({
  _editing: false, id: '', name: '', mod: '审批', level: 'P1', on: true, upd: '', by: '',
  event: '', cond: '', entity: '本单据所属法人', content: '',
  ch: { site: true, mail: false, sms: false, im: false, app: false }, roles: []
})
const drawerTitle = computed(() => (form.name ? `${form._editing ? '编辑模板' : '新建模板'} · ${form.name}` : form._editing ? '编辑模板' : '新建模板'))

function openCreate() {
  Object.assign(form, {
    _editing: false, id: '', name: '', mod: '审批', level: 'P1', on: true, upd: '', by: '',
    event: '', cond: '', entity: '本单据所属法人', content: '',
    ch: { site: true, mail: false, sms: false, im: false, app: false }, roles: []
  })
  rolesText.value = ''
  contentCh.value = 'site'
  modal.value = true
}
function openEdit(t) {
  Object.assign(form, {
    ...JSON.parse(JSON.stringify(t)),
    ch: { site: false, mail: false, sms: false, im: false, app: false, ...(t.ch || {}) },
    roles: [...(t.roles || [])],
    _editing: true
  })
  rolesText.value = (t.roles || []).join('，')
  contentCh.value = CHANNELS.find((c) => form.ch[c.k])?.k || 'site'
  modal.value = true
}
function submit() {
  if (!form.name.trim()) return toastWarn('请填写模板名称')
  if (!form.event.trim()) return toastWarn('请填写触发事件')
  if (!form.content.trim()) return toastWarn('请填写通知文案')
  if (!CHANNELS.some((c) => form.ch[c.k])) return toastWarn('请至少开启一个推送通道')
  const roles = rolesText.value.split(/[，,]/).map((s) => s.trim()).filter(Boolean)
  const nowText = new Date().toISOString().slice(0, 16).replace('T', ' ')
  st.saveTemplate({
    id: form.id.trim(),
    name: form.name.trim(),
    mod: form.mod,
    level: form.level,
    on: form.on,
    event: form.event.trim(),
    cond: form.cond.trim(),
    entity: form.entity.trim(),
    content: form.content.trim(),
    ch: { ...form.ch },
    roles,
    by: form.by || '李静',
    upd: nowText
  })
  modal.value = false
  toastOk('已保存并发布')
}
function testSend() {
  toastOk('测试通知已发送给当前账号')
}
function viewLog() {
  modal.value = false
  router.push({ name: 'module-page', params: { module: 'notifyall', page: '发送记录' } })
}
function toggle(t) {
  st.toggleTemplate(t.id)
  toastOk(t.on ? `已启用「${t.name}」` : '已停用，历史通知保留')
}
function copy(t) {
  st.addTemplateCopy(t.id)
  toastOk('已复制为副本，可在列表中编辑')
}
function importTpl() {
  toastInfo('支持按 Excel 模板批量导入')
}
function exportTpl() {
  toastOk(`已导出 ${filtered.value.length} 条模板配置`)
}
</script>

<style scoped>
.tp-tip {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  margin: -6px 0 12px;
}
.tp-bulk {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f5f8ff;
  border-bottom: 1px solid var(--color-border-2);
  font-size: 12px;
}
.tp-bulk__right {
  margin-left: auto;
  display: flex;
  gap: 4px;
}
.tp-row {
  cursor: pointer;
}
.tp-code {
  font-family: var(--font-mono, monospace);
  font-size: 12px;
}
.tp-ch {
  display: flex;
  gap: 8px;
  font-size: 12px;
}
.tp-ch .is-off {
  color: rgba(0, 0, 0, 0.3);
  text-decoration: line-through;
}
.tp-ch-hint {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.35);
}
.tp-sec {
  margin-bottom: 18px;
}
.tp-sec__t {
  font-size: 13px;
  font-weight: 600;
  padding-left: 8px;
  border-left: 3px solid var(--primary);
  margin-bottom: 12px;
}
.tp-preview {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
.tp-preview button {
  padding: 4px 12px;
  border: 1px solid var(--color-border-2);
  border-radius: 4px;
  background: #fff;
  font-size: 12px;
  cursor: pointer;
}
.tp-preview button.is-on {
  border-color: var(--primary);
  color: var(--primary);
  background: #eef4ff;
}
.tp-preview button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.tp-varhint {
  margin-top: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.tp-chchecks {
  display: flex;
  gap: 20px;
  font-size: 13px;
}
.tp-chchecks .ui-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
