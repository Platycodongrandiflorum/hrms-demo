<template>
  <div>
    <PageHead title="证书管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openForm()">新建证书模板</button>
    </PageHead>

    <div class="cert-grid">
      <div v-for="t in store.certTemplates" :key="t.id" class="cert-card">
        <div class="cert-preview" :class="`is-${t.color}`">
          <div class="cert-preview__brand">正华中天 · 企业培训</div>
          <div class="cert-preview__title">{{ t.title }}</div>
          <div class="cert-preview__body">兹证明 员工姓名 已完成相关课程学习，授予此证书。</div>
          <div class="cert-preview__foot">
            <span>人力资源管理系统</span>
            <span>{{ t.issued }} 份已颁发</span>
          </div>
        </div>
        <div class="cert-body">
          <div class="cert-name">
            {{ t.name }}
            <UiTag :text="t.enabled ? '已启用' : '未启用'" :type="t.enabled ? 'success' : 'default'" />
          </div>
          <div class="cert-rule">{{ t.rule }}</div>
          <div class="cert-meta">已颁发 <b>{{ t.issued }}</b> 份</div>
          <div class="cert-ops">
            <button type="button" class="ui-btn ui-btn--link" @click="preview(t)">预览</button>
            <button type="button" class="ui-btn ui-btn--link" @click="openForm(t)">编辑</button>
            <button type="button" class="ui-btn ui-btn--link" @click="toggle(t)">{{ t.enabled ? '停用' : '启用' }}</button>
            <button type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="removeTpl(t)">删除</button>
          </div>
        </div>
      </div>
      <div v-if="!store.certTemplates.length" class="ui-card" style="grid-column: 1 / -1">
        <div class="pv-empty-cell">暂无证照模板，点击右上角新建</div>
      </div>
    </div>

    <UiModal v-model="formVisible" :title="editing ? '编辑证书模板' : '新建证书模板'" size="lg">
      <div class="form-row">
        <div class="form-fields">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">模板名称</span>
            <input v-model="form.name" class="ui-input" maxlength="20" placeholder="如：课程完成证书" />
            <span class="ui-field__help">用于区分不同的颁证场景</span>
          </label>
          <label class="ui-field" style="margin-top: 12px">
            <span class="ui-field__label ui-field__label--required">证书抬头</span>
            <input v-model="form.title" class="ui-input" maxlength="16" placeholder="如：荣誉证书" />
          </label>
          <label class="ui-field" style="margin-top: 12px">
            <span class="ui-field__label">证书正文</span>
            <textarea v-model="form.body" class="ui-textarea" rows="3" placeholder="兹证明 __员工姓名__ 已完成《课程名》的学习并考核合格，授予此证书。"></textarea>
            <span class="ui-field__help">证书正文固定内容；员工姓名与课程名由系统自动填充。</span>
          </label>
          <label class="ui-field" style="margin-top: 12px">
            <span class="ui-field__label">颁发规则</span>
            <select v-model="form.rule" class="ui-select">
              <option value="完成课程后自动颁发">完成课程后自动颁发</option>
              <option value="考试达到分数线后自动颁发">考试达到分数线后自动颁发</option>
              <option value="综合评分排名前 10% 颁发">综合评分排名前 10% 颁发</option>
            </select>
          </label>
        </div>
        <div class="form-preview">
          <div class="cert-preview cert-preview--live">
            <div class="cert-preview__brand">正华中天 · 企业培训</div>
            <div class="cert-preview__title">{{ form.title || '荣誉证书' }}</div>
            <div class="cert-preview__body">{{ liveBody }}</div>
            <div class="cert-preview__foot">
              <span>人力资源管理系统</span>
              <span>证书编号 CERT-2026-XXXX</span>
            </div>
          </div>
          <div class="muted" style="margin-top: 8px">实际颁发以生成 PDF 为准</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存模板</button>
      </template>
    </UiModal>

    <UiModal v-model="previewVisible" title="证书模板预览">
      <div v-if="previewCert" class="cert-preview cert-preview--big">
        <div class="cert-preview__brand">正华中天 · 企业培训</div>
        <div class="cert-preview__title">{{ previewCert.title }}</div>
        <div class="cert-preview__body">{{ previewBody }}</div>
        <div class="cert-preview__foot">
          <span>人力资源管理系统</span>
          <span>证书编号 CERT-2026-XXXX</span>
        </div>
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="previewVisible = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastErr } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'
import { ElMessageBox } from 'element-plus'

const store = useLearnStore()

const formVisible = ref(false)
const editing = ref(null)
const form = reactive({ name: '', title: '荣誉证书', body: '兹证明 __员工姓名__ 已完成《课程名》的学习并考核合格，授予此证书。', rule: '完成课程后自动颁发' })

const liveBody = computed(() =>
  form.body.replace(/__员工姓名__/g, '员工姓名').replace(/《课程名》/g, '《课程名称》')
)

function openForm(t) {
  editing.value = t || null
  form.name = t?.name || ''
  form.title = t?.title || '荣誉证书'
  form.body = t?.body || '兹证明 __员工姓名__ 已完成《课程名》的学习并考核合格，授予此证书。'
  form.rule = t?.rule || '完成课程后自动颁发'
  formVisible.value = true
}

function save() {
  if (!form.name.trim()) return toastErr('请输入模板名称')
  if (!form.title.trim()) return toastErr('请输入证书抬头')
  store.saveCert(
    {
      name: form.name.trim(),
      title: form.title.trim(),
      body: form.body,
      rule: form.rule
    },
    editing.value?.id
  )
  toastOk(editing.value ? '证书模板已更新' : '证书模板已创建，启用后可用于颁证')
  formVisible.value = false
}

const previewVisible = ref(false)
const previewCert = ref(null)
const previewBody = computed(() =>
  (previewCert.value?.body || '兹证明 __员工姓名__ 已完成《课程名》的学习并考核合格，授予此证书。')
    .replace(/__员工姓名__/g, '员工姓名')
    .replace(/《课程名》/g, '《课程名称》')
)

function preview(t) {
  previewCert.value = t
  previewVisible.value = true
}

async function removeTpl(t) {
  try {
    await ElMessageBox.confirm(`确认删除证书模板「${t.name}」？已颁发的 ${t.issued} 份证书记录不受影响。`, '删除证书模板', {
      type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消'
    })
    store.removeCert(t.id)
    toastOk('证书模板已删除')
  } catch {}
}
function toggle(t) {
  store.toggleCert(t.id)
  toastOk(t.enabled ? `已启用「${t.name}」` : `已停用「${t.name}」`)
}
</script>

<style scoped>
.cert-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.cert-card {
  background: #fff;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.cert-card:hover {
  border-color: var(--primary);
  box-shadow: var(--shadow-md);
}
.cert-preview {
  padding: 18px;
  background: linear-gradient(160deg, #fffdf5, #f7edcf);
  border-bottom: 3px solid #c9a44a;
}
.cert-preview.is-blue {
  background: linear-gradient(160deg, #f6f9ff, #dfe9fb);
  border-bottom-color: #6e93cf;
}
.cert-preview.is-green {
  background: linear-gradient(160deg, #f8fdf6, #e2f2da);
  border-bottom-color: #7aa864;
}
.cert-preview__brand {
  font-size: 11px;
  color: #8c6d2f;
  letter-spacing: 1px;
}
.cert-preview__title {
  font-size: 21px;
  font-weight: 700;
  color: #7a5a17;
  margin-top: 14px;
  letter-spacing: 2px;
}
.cert-preview__body {
  font-size: 11px;
  line-height: 1.8;
  color: #9c834e;
  margin-top: 8px;
  min-height: 38px;
}
.cert-preview__foot {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
  font-size: 10px;
  color: #9c834e;
}
.cert-body {
  padding: 12px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.cert-name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
}
.cert-rule,
.cert-meta {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}
.cert-meta b {
  font-family: var(--font-number);
  color: var(--foreground);
}
.cert-ops {
  display: flex;
  gap: 2px;
  padding-top: 8px;
  margin-top: auto;
  border-top: 1px solid var(--divider-color);
}
.form-row {
  display: flex;
  gap: 24px;
}
.form-fields {
  flex: 1;
  min-width: 0;
}
.form-preview {
  width: 300px;
  flex-shrink: 0;
}
.cert-preview--live .cert-preview__title {
  font-size: 18px;
}
.cert-preview--big {
  padding: 48px 40px;
  border-width: 1px;
  border-radius: 8px;
}
.cert-preview--big .cert-preview__title {
  font-size: 32px;
  text-align: center;
  margin: 26px 0 10px;
  letter-spacing: 6px;
}
.cert-preview--big .cert-preview__body {
  font-size: 14px;
  text-align: center;
  min-height: 44px;
}
.cert-preview--big .cert-preview__foot {
  margin-top: 42px;
  font-size: 12px;
}
@media (max-width: 1200px) {
  .cert-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .form-row { flex-direction: column; }
  .form-preview { width: 100%; }
}
</style>
