<template>
  <div>
    <PageHead title="合同模板">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建模板</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-tabs ct-tabs">
        <button
          v-for="s in scopeTabs"
          :key="s.key"
          type="button"
          class="ui-tabs__tab"
          :aria-selected="scope === s.key"
          @click="switchScope(s.key)"
        >{{ s.label }}（{{ countScope(s.key) }}）</button>
      </div>
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">模板名称</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <input v-model="filters.name" class="ui-input" placeholder="输入模板名称" @keyup.enter="query" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">模板类型</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.type" class="ui-select">
                  <option value="">全部类型</option>
                  <option v-for="t in TPL_TYPES" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">审核状态</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.audit" class="ui-select">
                  <option value="">全部状态</option>
                  <option value="审核通过">审核通过</option>
                  <option value="待法务审核">待法务审核</option>
                  <option value="审核驳回">审核驳回</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">启用状态</span>
              <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                <select v-model="filters.enable" class="ui-select">
                  <option value="">全部</option>
                  <option value="启用">启用</option>
                  <option value="停用">停用</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="query">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ct-table">
          <thead>
            <tr>
              <th style="width: 210px">模板名称</th>
              <th style="width: 86px">模板类型</th>
              <th style="width: 86px">适用范围</th>
              <th style="width: 50px">版本</th>
              <th>模板说明</th>
              <th style="width: 62px">使用次数</th>
              <th style="width: 88px">审核状态</th>
              <th style="width: 72px">启用状态</th>
              <th style="width: 120px">创建时间</th>
              <th style="width: 202px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in pageRows" :key="t.id">
              <td class="ct-name">
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ t.name }}</div>
                  <div class="pv-cell__sub">{{ t.source }}{{ t.fileName ? ` · ${t.fileName}` : '' }}</div>
                </div>
              </td>
              <td><UiTag :text="t.type" type="outline" /></td>
              <td><UiTag :text="scopeLabel(t.scope)" type="outline" /></td>
              <td class="pv-num">{{ t.version }}</td>
              <td class="ct-summary" :title="t.summary">{{ t.summary }}</td>
              <td class="pv-num">{{ store.templateUsed(t.name) }}</td>
              <td><UiTag :text="t.auditStatus" :type="auditTone(t.auditStatus)" /></td>
              <td>
                <UiTag v-if="t.auditStatus === '审核通过'" :text="t.enableStatus" :type="t.enableStatus === '启用' ? 'success' : 'default'" />
                <span v-else class="ct-muted" title="审核通过后才可启用">未启用</span>
              </td>
              <td class="pv-num ct-nowrap">{{ t.createTime || t.createdAt || '—' }}</td>
              <td>
                <div class="ct-ops">
                  <template v-if="t.auditStatus === '待法务审核'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openAudit(t)">去审核</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(t)">编辑</button>
                  </template>
                  <template v-else-if="t.auditStatus === '审核驳回'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(t)">编辑并重新提交</button>
                  </template>
                  <template v-else>
                    <button type="button" class="ui-btn ui-btn--link" @click="toggle(t)">{{ t.enableStatus === '启用' ? '停用' : '启用' }}</button>
                  </template>
                  <button type="button" class="ui-btn ui-btn--link" @click="openPreview(t)">预览</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="downloadTemplate(t)">下载</button>
                  <button
                    type="button"
                    class="ui-btn ui-btn--link ct-danger"
                    :disabled="!canDelete(t)"
                    :title="deleteTip(t)"
                    @click="remove(t)"
                  >删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="10"><div class="pv-empty-cell">没有符合条件的模板，可调整筛选条件后重新查询</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <div class="ui-alert ui-alert--info" style="margin-top: 14px">
      <span>模板审核闭环：新建 → 待法务审核 → 法务通过（可启用）或驳回（可编辑后重新提交）；停用的模板不再出现在签署页的模板选择中。</span>
    </div>

    <!-- 新建 / 编辑模板 2 步向导 -->
    <UiModal v-model="wizardOpen" :title="wizard.editId ? '编辑模板' : '新建模板'" size="xl">
      <div class="ct-steps">
        <div v-for="(s, i) in WIZ_STEPS" :key="s" class="ct-step" :class="{ 'is-on': wizard.step === i + 1, 'is-done': wizard.step > i + 1 }">
          <span class="ct-step__idx">{{ wizard.step > i + 1 ? '✓' : i + 1 }}</span>
          <span>{{ s }}</span>
        </div>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-bottom: 12px">
        分两步完成：先设置基础信息，再设置模板正文。提交后进入「待法务审核」，法务通过并启用后即可在合同签署时选用。
      </div>

      <template v-if="wizard.step === 1">
        <div class="ct-section-title">基础信息</div>
        <div class="pv-form-grid">
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">模板名称</label>
            <input v-model="wizard.name" class="ui-input" placeholder="如 标准劳动合同模板（3 年固定期限）" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">模板类型</label>
            <select v-model="wizard.type" class="ui-select">
              <option v-for="t in TPL_TYPES" :key="t" :value="t">{{ t }}</option>
            </select>
            <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">模板类型决定该模板可用于哪类合同</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">适用签约主体</label>
            <select v-model="wizard.entity" class="ui-select">
              <option v-for="e in CONTRACT_ENTITIES" :key="e" :value="e">{{ e }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">适用范围</label>
            <select v-model="wizard.scope" class="ui-select">
              <option v-for="s in TPL_SCOPES" :key="s.key" :value="s.key">{{ s.label }}</option>
            </select>
            <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">决定该模板在合同签署时可被哪类合同选用</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">是否需要盖章</label>
            <select v-model="wizard.needSeal" class="ui-select">
              <option value="是">是</option>
              <option value="否">否</option>
            </select>
            <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">选择「否」时签署流程不产生盖章节点</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">盖章与签署顺序</label>
            <select v-model="wizard.sealOrder" class="ui-select" :disabled="wizard.needSeal === '否'">
              <option v-for="o in SEAL_ORDERS" :key="o" :value="o">{{ o }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">当前版本</label>
            <input class="ui-input" :value="wizard.editId ? wizard.version : 'v1.0'" disabled />
          </div>
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">模板说明</label>
            <input v-model="wizard.summary" class="ui-input" placeholder="一句话说明适用场景，将展示在模板列表" />
          </div>
          <div class="ui-field pv-span-2">
            <label class="ui-field__label">备注</label>
            <input v-model="wizard.remark" class="ui-input" placeholder="选填" />
          </div>
        </div>
      </template>

      <template v-else>
        <div class="ct-section-title">模板生成方式</div>
        <div class="ui-segmented" style="margin-bottom: 14px">
          <button v-for="s in TPL_SOURCES" :key="s" type="button" :aria-selected="wizard.source === s" @click="wizard.source = s">{{ s }}</button>
        </div>

        <template v-if="wizard.source === '在线编辑'">
          <div class="ct-var-bar">
            <select v-model="varPick" class="ui-select ct-var-select" @change="insertVar">
              <option value="">选择要插入的变量…</option>
              <optgroup v-for="g in VARIABLE_LIB" :key="g.group" :label="g.group">
                <option v-for="it in g.items" :key="it[0]" :value="it[0]">{{ it[0] }}　{{ it[1] }}</option>
              </optgroup>
            </select>
            <button type="button" class="ui-btn ui-btn--default" @click="varLibOpen = true">在线查看变量库</button>
            <button type="button" class="ui-btn ui-btn--default" @click="downloadVarTemplate">下载系统变量模板</button>
            <button type="button" class="ui-btn ui-btn--default" @click="openDraftPreview">预览</button>
          </div>
          <textarea
            ref="bodyRef"
            v-model="wizard.body"
            class="ui-textarea ct-doc-editor"
            rows="14"
            placeholder="在此编写模板正文，可通过上方下拉或变量库插入 ${变量}"
          ></textarea>
        </template>

        <template v-else>
          <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
            <span>线下制作三步：① 下载系统变量模板 → ② 在 Word 中编辑并把变量保留为 ${变量名} 形式（变量名可从变量库复制）→ ③ 上传保存。</span>
          </div>
          <div class="ct-var-bar">
            <button type="button" class="ui-btn ui-btn--default" @click="downloadVarTemplate">下载系统变量模板</button>
            <button type="button" class="ui-btn ui-btn--default" @click="varLibOpen = true">在线查看变量库</button>
            <button type="button" class="ui-btn ui-btn--default" @click="pickFile">上传模板文件</button>
            <input ref="fileRef" type="file" accept=".doc,.docx,.pdf" style="display: none" @change="onFilePicked" />
          </div>
          <div v-if="wizard.fileName" class="ct-upload-card">
            <div>
              <UiTag text="已上传" type="success" />
              <span class="ct-upload-name">{{ wizard.fileName }} · {{ wizard.fileSize || 86 }} KB · 解析出 {{ bodyVars(wizard.body).length }} 个变量</span>
            </div>
            <button type="button" class="ui-btn ui-btn--link" @click="openDraftPreview">预览解析结果</button>
          </div>
          <div v-else class="ct-upload-empty">
            <div class="ct-upload-empty__title">尚未上传模板文件</div>
            <div class="ui-text--tertiary">支持 .doc / .docx / .pdf，单个不超过 20 MB；上传后可预览变量解析结果</div>
          </div>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">上传后将按系统变量模板解析正文，生成预览结果供核对。</div>
        </template>

        <div class="ct-used-vars">
          <template v-if="usedVars.length">
            已使用变量 <b>{{ usedVars.length }}</b> 个：
            <span v-for="v in usedVars" :key="v" class="ui-tag ui-tag--outline ct-var-chip">{{ v }}</span>
            <div v-if="badVars.length" class="ct-var-bad">未知变量（不会替换）：{{ badVars.join('、') }}</div>
          </template>
          <template v-else>尚未使用任何变量。未使用变量的模板在生成合同时内容固定，无法按员工自动填充。</template>
        </div>
      </template>

      <template #footer>
        <div class="ct-foot">
          <span class="ui-text--tertiary" style="font-size: 12px">
            第 {{ wizard.step }} / 2 步<template v-if="wizard.step === 2">　当前方式：{{ wizard.source }}　已识别变量 {{ usedVars.length }} 个</template>
          </span>
          <div class="ct-foot__btns">
            <button type="button" class="ui-btn ui-btn--default" @click="wizardOpen = false">取消</button>
            <button v-if="wizard.step === 2" type="button" class="ui-btn ui-btn--default" @click="wizard.step = 1">上一步</button>
            <button v-if="wizard.step === 1" type="button" class="ui-btn ui-btn--primary" @click="nextStep">下一步 · 模板设置</button>
            <button v-else type="button" class="ui-btn ui-btn--primary" @click="saveWizard">{{ wizard.editId ? '保存并重新提交审核' : '提交法务审核' }}</button>
          </div>
        </div>
      </template>
    </UiModal>

    <!-- 模板预览 -->
    <UiModal v-model="previewOpen" :title="`模板预览 · ${previewTpl.name || ''}`" size="lg">
      <div class="ct-preview-head">
        <UiTag :text="previewTpl.type || ''" type="outline" />
        <UiTag :text="previewTpl.auditStatus || ''" :type="auditTone(previewTpl.auditStatus)" />
        <UiTag :text="previewTpl.version || ''" type="outline" />
        <span class="ui-text--tertiary" style="font-size: 12px; margin-left: auto">变量已用示例数据填充，仅用于预览</span>
      </div>
      <div class="ct-doc-preview" v-html="previewHtml"></div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="previewOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="downloadTemplate(previewTpl)">下载模板</button>
      </template>
    </UiModal>

    <!-- 模板审核 -->
    <UiModal v-model="auditOpen" title="法务审核模板" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span>审核通过后该模板可被启用并在合同签署时选用；驳回必须填写原因，创建人修改后可重新提交审核。</span>
      </div>
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">模板名称</div><div class="ui-desc__value pv-strong">{{ auditTpl.name }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">模板类型</div><div class="ui-desc__value">{{ auditTpl.type }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">模板版本</div><div class="ui-desc__value pv-num">{{ auditTpl.version }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">创建人</div><div class="ui-desc__value">{{ auditTpl.creator }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">创建时间</div><div class="ui-desc__value pv-num">{{ auditTpl.createTime || auditTpl.createdAt || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">生成方式</div><div class="ui-desc__value">{{ auditTpl.source }}{{ auditTpl.fileName ? `（${auditTpl.fileName}）` : '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">适用范围</div><div class="ui-desc__value">{{ scopeLabel(auditTpl.scope) }} · {{ auditTpl.entity || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">盖章要求</div><div class="ui-desc__value">{{ auditTpl.needSeal ? `需盖章 · ${auditTpl.sealOrder || '先员工签后公司盖章'}` : '无需盖章 · 仅员工签署' }}</div></div>
      </div>
      <div class="ct-section-title" style="margin-top: 14px">模板正文（变量未替换）</div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-bottom: 6px">共 {{ bodyVars(auditTpl.body).length }} 个变量：{{ bodyVars(auditTpl.body).join('、') || '无' }}</div>
      <pre class="ct-body">{{ auditTpl.body }}</pre>
      <div class="ct-audit-field" style="margin-top: 14px">
        <span class="ct-label">审核结论</span>
        <div class="ui-segmented">
          <button type="button" :aria-selected="auditPass" @click="auditPass = true">审核通过</button>
          <button type="button" :aria-selected="!auditPass" @click="auditPass = false">审核驳回</button>
        </div>
      </div>
      <div class="ui-field">
        <label class="ui-field__label" :class="{ 'ui-field__label--required': !auditPass }">审核意见</label>
        <textarea v-model="auditReason" class="ui-textarea" rows="3" placeholder="驳回时必填，如：第三条责任表述与法务口径不一致"></textarea>
        <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">通过时可留空</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="auditOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAudit">提交审核结论</button>
      </template>
    </UiModal>

    <!-- 系统变量库 -->
    <UiModal v-model="varLibOpen" title="系统变量库" size="xl">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span>在模板正文中保留 <code class="ct-code">${变量名}</code> 形式即可，生成合同时系统会按员工与合同数据自动替换。线下制作模板时先把变量复制到 Word 中再上传。</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th style="width: 180px">变量名</th><th style="width: 180px">说明</th><th>示例值</th><th style="width: 70px">操作</th></tr></thead>
          <tbody>
            <template v-for="g in VARIABLE_LIB" :key="g.group">
              <tr><td colspan="4" class="ct-var-group">{{ g.group }}（{{ g.items.length }} 个）</td></tr>
              <tr v-for="it in g.items" :key="it[0]">
                <td><code class="ct-code">{{ it[0] }}</code></td>
                <td>{{ it[1] }}</td>
                <td class="ui-text--tertiary">{{ it[2] }}</td>
                <td><button type="button" class="ui-btn ui-btn--link" @click="copyVar(it[0])">复制</button></td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 10px">共 {{ varList().length }} 个系统变量。变量名区分大小写，且不能改名，否则生成合同时会保留原样并在校验时报错。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="varLibOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="downloadVarTemplate">下载系统变量模板</button>
      </template>
    </UiModal>

    <!-- 草稿预览 -->
    <UiModal v-model="draftPreviewOpen" title="模板预览（草稿）" size="lg">
      <div class="ct-preview-head">
        <b>{{ wizard.name || '未命名模板' }}</b>
        <UiTag :text="wizard.type" type="outline" />
        <span class="ui-text--tertiary" style="font-size: 12px; margin-left: auto">变量已用示例数据填充，仅用于预览</span>
      </div>
      <div class="ct-doc-preview" v-html="draftPreviewHtml"></div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="draftPreviewOpen = false">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import {
  CONTRACT_ENTITIES, SEAL_ORDERS, TPL_SCOPES, TPL_SOURCES, TPL_TYPES, VARIABLE_LIB,
  bodyVars, renderTemplateHtml, sampleVarCtx, templateBody, unknownVars, useContractStore, varList
} from '@/stores/contracts'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const store = useContractStore()
const scopeTabs = [{ key: '', label: '全部' }, ...TPL_SCOPES]
const scope = ref('')
const filters = reactive({ name: '', type: '', audit: '', enable: '' })
const applied = reactive({ name: '', type: '', audit: '', enable: '' })
const page = ref(1)
const size = ref(10)
const WIZ_STEPS = ['基础信息设置', '模板设置']

const filtered = computed(() => {
  let list = store.templates.slice()
  if (scope.value) list = list.filter((t) => t.scope === scope.value)
  const f = applied
  if (f.name) list = list.filter((t) => t.name.includes(f.name))
  if (f.type) list = list.filter((t) => t.type === f.type)
  if (f.audit) list = list.filter((t) => t.auditStatus === f.audit)
  if (f.enable) list = list.filter((t) => t.enableStatus === f.enable)
  return list.slice().sort((a, b) => {
    const ta = a.createTime || a.createdAt || ''
    const tb = b.createTime || b.createdAt || ''
    return ta < tb ? 1 : ta > tb ? -1 : 0
  })
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function countScope(key) {
  return store.templates.filter((t) => !key || t.scope === key).length
}
function switchScope(key) {
  scope.value = key
  page.value = 1
}
function query() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { name: '', type: '', audit: '', enable: '' })
  query()
}
watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})

function scopeLabel(key) {
  return TPL_SCOPES.find((s) => s.key === key)?.label || '通用'
}
function auditTone(s) {
  return { 审核通过: 'success', 待法务审核: 'warning', 审核驳回: 'error' }[s] || ''
}
function canDelete(t) {
  return t.auditStatus !== '审核通过' && store.templateUsed(t.name) === 0
}
function deleteTip(t) {
  if (t.auditStatus === '审核通过') return '已审核通过的模板不可删除，如需停用请点击停用'
  const used = store.templateUsed(t.name)
  if (used) return `该模板已被 ${used} 份合同引用，不可删除`
  return ''
}

/* ---------- 下载 / 复制 ---------- */
function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a)
    URL.revokeObjectURL(url)
  }, 200)
  toastOk(`已下载：${filename}`)
}
function downloadVarTemplate() {
  const lines = ['系统变量模板（合同模板制作说明）', '说明：把下表「变量名」原样粘贴到 Word 模板中，不要改动花括号与变量名。', '']
  VARIABLE_LIB.forEach((g) => {
    lines.push(`【${g.group}】`)
    g.items.forEach((it) => lines.push(`${it[0]}\t${it[1]}\t示例：${it[2]}`))
    lines.push('')
  })
  const d = new Date()
  const p = (n) => (n < 10 ? '0' : '') + n
  lines.push(`导出时间：${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`)
  downloadText('系统变量模板.txt', lines.join('\n'))
}
function downloadTemplate(t) {
  if (!t || !t.id) return
  const lines = [
    `合同模板文件`,
    `模板名称：${t.name}`,
    `模板类型：${t.type}`,
    `版本：${t.version}`,
    `适用范围：${scopeLabel(t.scope)}`,
    `生成方式：${t.source}`,
    `使用变量（${bodyVars(t.body).length}）：${bodyVars(t.body).join(' ') || '无'}`,
    '',
    '———————— 模板正文 ————————',
    t.body || '',
    '',
    `导出时间：${new Date().toLocaleString('zh-CN')}`
  ]
  downloadText(`${t.name}.txt`, lines.join('\n'))
}
function copyVar(v) {
  const text = v
  const done = () => toastOk(`已复制到剪贴板：${text}`)
  const fallback = () => {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      ok ? done() : toastWarn(`复制失败，请手动选中后复制：${text}`)
    } catch {
      toastWarn(`复制失败，请手动选中后复制：${text}`)
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(fallback)
  } else {
    fallback()
  }
}

/* ---------- 预览 ---------- */
const previewOpen = ref(false)
const previewTpl = ref({})
const previewHtml = computed(() => renderTemplateHtml(previewTpl.value.body || '', sampleVarCtx()))
function openPreview(t) {
  previewTpl.value = t
  previewOpen.value = true
}
const draftPreviewOpen = ref(false)
const draftPreviewHtml = computed(() => renderTemplateHtml(wizard.body || '', sampleVarCtx()))
function openDraftPreview() {
  if (!wizard.body || !wizard.body.trim()) return toastWarn('请先编辑模板正文或上传模板文件')
  draftPreviewOpen.value = true
}

/* ---------- 2 步向导 ---------- */
const wizardOpen = ref(false)
const bodyRef = ref(null)
const fileRef = ref(null)
const varPick = ref('')
const wizard = reactive({
  step: 1, editId: 0, version: 'v1.0',
  name: '', type: TPL_TYPES[0], entity: CONTRACT_ENTITIES[0], scope: 'labor',
  needSeal: '是', sealOrder: SEAL_ORDERS[0], summary: '', remark: '',
  source: TPL_SOURCES[0], fileName: '', fileSize: '', body: ''
})
const usedVars = computed(() => bodyVars(wizard.body))
const badVars = computed(() => unknownVars(wizard.body))

function resetWizard() {
  Object.assign(wizard, {
    step: 1, editId: 0, version: 'v1.0',
    name: '', type: TPL_TYPES[0], entity: CONTRACT_ENTITIES[0], scope: 'labor',
    needSeal: '是', sealOrder: SEAL_ORDERS[0], summary: '', remark: '',
    source: TPL_SOURCES[0], fileName: '', fileSize: '', body: ''
  })
  varPick.value = ''
}
function openCreate() {
  resetWizard()
  wizardOpen.value = true
}
function openEdit(t) {
  resetWizard()
  Object.assign(wizard, {
    step: 1, editId: t.id, version: t.version,
    name: t.name, type: t.type, entity: t.entity || CONTRACT_ENTITIES[0], scope: t.scope,
    needSeal: t.needSeal === false ? '否' : '是',
    sealOrder: t.sealOrder || (t.needSeal === false ? '仅员工签署' : SEAL_ORDERS[0]),
    summary: t.summary || '', remark: t.remark || '',
    source: t.source || '在线编辑', fileName: t.fileName || '',
    body: t.body || templateBody(t.name, t.type)
  })
  wizardOpen.value = true
}
function insertVar() {
  if (!varPick.value) return
  const el = bodyRef.value
  const ins = varPick.value
  if (el && typeof el.selectionStart === 'number') {
    const s = el.selectionStart
    const e = el.selectionEnd
    wizard.body = `${wizard.body.slice(0, s)}${ins}${wizard.body.slice(e)}`
    varPick.value = ''
    requestAnimationFrame(() => {
      el.focus()
      const pos = s + ins.length
      el.setSelectionRange(pos, pos)
    })
  } else {
    wizard.body = `${wizard.body || ''}${ins}`
    varPick.value = ''
  }
}
function nextStep() {
  if (!wizard.name.trim()) return toastWarn('请填写「模板名称」')
  if (!wizard.type) return toastWarn('请选择「模板类型」')
  if (!wizard.entity) return toastWarn('请选择「适用签约主体」')
  if (!wizard.scope) return toastWarn('请选择「适用范围」')
  if (!wizard.summary.trim()) return toastWarn('请填写「模板说明」')
  if (wizard.needSeal === '否' && wizard.sealOrder !== '仅员工签署') wizard.sealOrder = '仅员工签署'
  if (wizard.needSeal === '是' && wizard.sealOrder === '仅员工签署') wizard.sealOrder = SEAL_ORDERS[0]
  wizard.step = 2
}
function pickFile() {
  fileRef.value?.click()
}
function onFilePicked(e) {
  const f = e.target.files?.[0]
  if (!f) return
  const okExt = /\.(doc|docx|pdf)$/i.test(f.name)
  if (!okExt) {
    toastErr('仅支持 .doc / .docx / .pdf 格式')
    e.target.value = ''
    return
  }
  if (f.size > 20 * 1024 * 1024) {
    toastErr('单个文件不能超过 20 MB')
    e.target.value = ''
    return
  }
  wizard.fileName = f.name
  wizard.fileSize = Math.max(1, Math.round(f.size / 1024))
  wizard.body = templateBody(wizard.name.trim() || f.name.replace(/\.[^.]+$/, ''), wizard.type)
  e.target.value = ''
  toastOk(`已上传模板文件：${f.name}，并解析出 ${bodyVars(wizard.body).length} 个变量`)
}
function saveWizard() {
  const name = wizard.name.trim()
  const summary = wizard.summary.trim()
  if (!name) return toastWarn('请填写「模板名称」')
  if (!summary) return toastWarn('请填写「模板说明」')
  if (!wizard.body || !wizard.body.trim()) return toastWarn('请先编辑模板正文或上传模板文件')
  if (wizard.source === '本地上传' && !wizard.fileName) return toastWarn('已选择本地上传方式，请先上传模板文件')
  const bad = unknownVars(wizard.body)
  if (bad.length) return toastErr(`存在未定义的变量：${bad.join('、')}，请从变量库中插入`)
  const payload = {
    name,
    type: wizard.type,
    scope: wizard.scope,
    summary,
    entity: wizard.entity,
    needSeal: wizard.needSeal === '是',
    sealOrder: wizard.needSeal === '否' ? '仅员工签署' : wizard.sealOrder,
    remark: wizard.remark.trim(),
    source: wizard.source,
    fileName: wizard.source === '本地上传' ? wizard.fileName : '',
    body: wizard.body
  }
  if (wizard.editId) {
    store.updateTemplate(wizard.editId, payload)
    toastOk(`已保存并重新提交法务审核：${name}`)
  } else {
    store.addTemplate(payload)
    toastOk(`已提交法务审核：${name}`)
  }
  wizardOpen.value = false
}

/* ---------- 审核 ---------- */
const auditOpen = ref(false)
const auditTpl = ref({})
const auditPass = ref(true)
const auditReason = ref('')
function openAudit(t) {
  auditTpl.value = t
  auditPass.value = true
  auditReason.value = ''
  auditOpen.value = true
}
function submitAudit() {
  if (!auditPass.value && !auditReason.value.trim()) return toastErr('审核驳回必须填写原因')
  store.auditTemplate(auditTpl.value.id, auditPass.value, auditReason.value.trim())
  auditOpen.value = false
  toastOk(auditPass.value ? '模板审核通过，可启用后使用' : '已驳回并通知创建人修改')
}

const varLibOpen = ref(false)

function toggle(t) {
  store.toggleTemplate(t.id)
  toastOk(t.enableStatus === '启用' ? '模板已启用' : '模板已停用')
}

async function remove(t) {
  if (!canDelete(t)) return toastWarn(deleteTip(t))
  try {
    await ElMessageBox.confirm(`确定删除模板「${t.name}」吗？删除后不可恢复。`, '删除模板', {
      confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning'
    })
    store.removeTemplate(t.id)
    toastOk('已删除模板')
  } catch {}
}
</script>

<style scoped>
.ct-tabs { padding: 0 16px; }
.ct-table { min-width: 1120px; }
.ct-name { font-weight: 500; }
.ct-summary { max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted-foreground); font-size: 12px; }
.ct-muted { font-size: 12px; color: var(--muted-foreground); }
.ct-nowrap { white-space: nowrap; }
.ct-ops { display: flex; align-items: center; gap: 2px 6px; flex-wrap: wrap; }
.ct-ops .ui-btn--link { padding: 0; font-size: 12px; }
.ct-ops .ui-btn--link:disabled { color: var(--muted-foreground); opacity: .45; cursor: not-allowed; }
.ct-danger { color: var(--palette-error-6); }
.ct-steps { display: flex; align-items: center; gap: 24px; margin-bottom: 8px; }
.ct-step { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted-foreground); }
.ct-step__idx { width: 22px; height: 22px; display: grid; place-items: center; font-size: 12px; border: 1px solid var(--border); border-radius: 50%; }
.ct-step.is-on { color: var(--primary); font-weight: 600; }
.ct-step.is-on .ct-step__idx { color: #fff; background: var(--primary); border-color: var(--primary); }
.ct-step.is-done { color: var(--primary); }
.ct-step.is-done .ct-step__idx { color: var(--primary); border-color: var(--primary); background: var(--palette-primary-1); }
.ct-section-title { font-size: 13px; font-weight: 600; margin: 4px 0 12px; padding-left: 8px; border-left: 3px solid var(--primary); }
.ct-var-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.ct-var-select { width: 300px; max-width: 100%; }
.ct-doc-editor { width: 100%; min-height: 300px; font-family: inherit; line-height: 1.8; resize: vertical; }
.ct-var-chip { margin: 2px 4px 2px 0; }
.ct-used-vars { margin-top: 10px; font-size: 12px; line-height: 1.9; color: var(--muted-foreground); }
.ct-var-bad { margin-top: 4px; color: var(--palette-error-6); }
.ct-upload-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border: 1px solid var(--card-border); border-radius: var(--radius); background: var(--card); }
.ct-upload-name { margin-left: 8px; font-size: 13px; }
.ct-upload-empty { padding: 28px 0; text-align: center; border: 1px dashed var(--border); border-radius: var(--radius); }
.ct-upload-empty__title { font-size: 13px; margin-bottom: 4px; }
.ct-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; flex-wrap: wrap; }
.ct-foot__btns { display: flex; gap: 8px; margin-left: auto; }
.ct-preview-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; font-size: 13px; }
.ct-body { max-height: 40vh; overflow: auto; padding: 14px; margin: 0; font-family: inherit; font-size: 12px; line-height: 1.9; white-space: pre-wrap; color: rgba(0, 0, 0, .72); background: var(--palette-neutral-1); border-radius: 6px; }
.ct-doc-preview { max-height: 52vh; overflow: auto; padding: 16px 18px; font-size: 13px; line-height: 2; white-space: pre-wrap; border: 1px solid var(--card-border); border-radius: var(--radius); background: #fff; }
.ct-doc-preview :deep(.ct-var-miss) { color: var(--palette-error-6); background: var(--palette-error-1); padding: 0 3px; border-radius: 3px; }
.ct-audit-field { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.ct-label { width: 84px; flex: none; font-size: 12px; color: var(--muted-foreground); }
.ct-code { padding: 1px 5px; font-size: 12px; background: var(--palette-neutral-1); border-radius: 4px; }
.ct-var-group { background: rgba(0, 0, 0, .02); font-weight: 600; }
</style>
