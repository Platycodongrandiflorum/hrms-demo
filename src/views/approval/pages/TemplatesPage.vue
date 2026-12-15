<template>
  <!-- 模板列表 -->
  <div v-if="view === 'list'">
    <div class="pv-page-head">
      <div>
        <h1 class="pv-page-head__title">审批模板设置</h1>
        <div class="pv-page-head__desc">管理审批表单模板。标记为「默认」的模板与发起申请中的功能卡片对应。</div>
      </div>
      <div class="pv-page-head__act">
        <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">+ 新增模板</button>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">模板名称</span>
              <div class="pv-filter__ctrl">
                <input v-model="kw" class="ui-input" placeholder="搜索模板名称" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">分组</span>
              <div class="pv-filter__ctrl">
                <select v-model="group" class="ui-select">
                  <option value="">全部分组</option>
                  <option v-for="g in APPROVAL_CATS" :key="g" :value="g">{{ g }}</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="ap-tpl-grid">
          <div v-for="t in filtered" :key="t.id" class="ap-tpl-card">
            <div class="ap-tpl-card__name">
              <span class="ap-tpl-card__icon">{{ t.icon }}</span>
              <span>{{ t.name }}</span>
              <UiTag v-if="t.isDefault" text="默认" type="primary" />
              <UiTag v-if="t.detail" text="明细表" type="warning" />
            </div>
            <div class="ap-tpl-card__meta">
              分组：{{ t.group }}<template v-if="t.detail">　明细列：{{ (t.detailCols || []).length }} 列</template>
            </div>
            <div class="ap-tpl-card__fields">字段：{{ t.fields || '—' }}</div>
            <div class="ap-tpl-card__actions">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openEdit(t)">编辑</button>
              <button type="button" class="ui-btn ui-btn--text ui-btn--sm ap-danger" @click="remove(t)">删除</button>
            </div>
          </div>
          <div v-if="!filtered.length" class="ap-tpl-empty">
            <div class="ui-empty">
              <div class="ui-empty__title">暂无模板</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 模板编辑 -->
  <div v-else>
    <div class="pv-page-head">
      <div>
        <h1 class="pv-page-head__title">{{ isEdit ? `编辑模板 - ${draft.name || '未命名模板'}` : '新增模板' }}</h1>
        <div class="pv-page-head__desc">设置模板信息、审批流程与明细规则，保存后同时生效</div>
      </div>
      <div class="pv-page-head__act">
        <button type="button" class="ui-btn ui-btn--default" @click="backToList">← 返回列表</button>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="ui-tabs" role="tablist">
          <button
            v-for="tab in TABS"
            :key="tab.key"
            type="button"
            class="ui-tabs__tab"
            role="tab"
            :aria-selected="activeTab === tab.key"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 1 模板设置 -->
        <div v-if="activeTab === 'setting'" class="ap-tab-pane">
          <div class="ap-form-section">
            <div class="ap-form-section__title">基本信息</div>
            <div class="pv-form-grid">
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">模板名称</label>
                <input v-model="draft.name" class="ui-input" placeholder="如：请假审批模板" />
              </div>
              <div class="ui-field">
                <label class="ui-field__label">模板图标</label>
                <input v-model="draft.icon" class="ui-input" placeholder="如：📝" />
              </div>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">分组</label>
                <select v-model="draft.group" class="ui-select">
                  <option v-for="g in APPROVAL_CATS" :key="g" :value="g">{{ g }}</option>
                </select>
              </div>
              <div class="ui-field pv-span-2">
                <label class="ui-field__label">适用单据</label>
                <input class="ui-input" disabled :value="bizScopeText" />
                <div class="fb-hint">由「业务类型注册」维护，HR 不可修改；发起审批时按此自动匹配模板</div>
              </div>
            </div>
          </div>

          <hr class="ui-divider" />

          <div class="ap-form-section">
            <div class="ap-form-section__title">表单设计</div>
            <TemplateFormDesigner
              v-model:controls="draft.controls"
              v-model:detail="draft.detail"
              :tpl-id="draft.id"
              :tpl-name="draft.name"
              :tpl-group="draft.group"
            />
          </div>
        </div>

        <!-- Tab 2 流程设置 -->
        <div v-else-if="activeTab === 'flow'" class="ap-tab-pane">
          <TemplateFlowEditor
            v-model:flow="draft.flow"
            :detail="draft.detail"
            :tpl-id="draft.id"
          />
        </div>

        <!-- Tab 3 明细设置 -->
        <div v-else-if="activeTab === 'detail'" class="ap-tab-pane">
          <div class="ap-form-section">
            <div class="ap-form-section__title">明细能力</div>
            <div class="ap-detail-cfg">
              <div class="ap-detail-cfg__row">
                <div>
                  <div class="ap-detail-cfg__label">启用明细（一张单据包含多条明细）</div>
                  <div class="ap-detail-cfg__hint">启用后审批人可按明细逐条通过 / 驳回，支持部分通过；不启用则为普通单条审批。</div>
                </div>
                <span
                  class="ui-switch"
                  :class="{ 'ui-switch--on': draft.detail }"
                  role="switch"
                  :aria-checked="draft.detail"
                  @click="toggleDetail"
                ></span>
              </div>
            </div>

            <div v-if="!draft.detail" class="ap-desc ap-detail-off">
              「{{ draft.name || '当前模板' }}」是单条审批，没有明细：来源、明细列、校验与回写都随明细一起关闭。如果这类单据确实存在「一张单多条明细」的场景（批量异动、报销费用清单），打开上面的开关再配置。
            </div>
          </div>

          <template v-if="draft.detail">
            <div class="pv-form-grid ap-detail-grid">
              <div class="ui-field">
                <label class="ui-field__label">明细数据来源</label>
                <select v-model="draft.detailCfg.source" class="ui-select">
                  <option v-for="o in DETAIL_SOURCES" :key="o[0]" :value="o[0]">{{ o[1] }}</option>
                </select>
              </div>
              <div class="ui-field">
                <label class="ui-field__label">拆单规则</label>
                <select v-model="draft.detailCfg.split" class="ui-select">
                  <option value="none">不拆单（一张单走完）</option>
                  <option value="plan">按服务方案拆单</option>
                  <option value="customer">按客户拆单</option>
                  <option value="dept">按部门拆单</option>
                </select>
              </div>
              <div class="ui-field">
                <label class="ui-field__label">审批粒度</label>
                <select v-model="draft.detailCfg.gran" class="ui-select">
                  <option value="all">整单审批（一次通过全部明细）</option>
                  <option value="detail">逐条审批（可部分通过）</option>
                  <option value="both">整单 + 支持部分通过</option>
                </select>
              </div>
              <div class="ui-field">
                <label class="ui-field__label">明细上限</label>
                <input v-model.number="draft.detailCfg.limit" class="ui-input" type="number" min="0" />
              </div>
            </div>

            <hr class="ui-divider" />

            <div class="ap-form-section">
              <div class="ui-flex-between ap-detail-head">
                <div>
                  <div class="ap-form-section__title ap-mt-none">明细列（由表单设计决定）</div>
                  <div class="ap-desc">列由「表单设计」里明细表控件的子列决定，这里只读同步；要增减列请回表单设计调整。</div>
                </div>
                <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="gotoFormDesign">去表单设计调整子列</button>
              </div>
              <div class="ap-table-plain">
                <table class="ui-table ap-mirror-table">
                  <thead>
                    <tr>
                      <th style="width: 64px">序号</th>
                      <th>列名</th>
                      <th>字段来源</th>
                      <th style="width: 140px">列类型</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!detailControl">
                      <td colspan="4" class="ap-sep">尚未在表单设计中添加明细表</td>
                    </tr>
                    <tr v-else-if="!mirrorCols.length">
                      <td colspan="4" class="ap-sep">明细表还没有勾选任何子列</td>
                    </tr>
                    <template v-else>
                      <tr v-for="(c, i) in mirrorCols" :key="c.id">
                        <td class="ap-num">{{ i + 1 }}</td>
                        <td>{{ c.label }}</td>
                        <td class="ap-num">{{ c.id }}</td>
                        <td>
                          <UiTag :text="detailControl.source === 'biz' ? '业务字段' : '申请人填写'" type="default" />
                        </td>
                      </tr>
                    </template>
                  </tbody>
                </table>
              </div>
            </div>

            <hr class="ui-divider" />

            <div class="ap-form-section">
              <div class="ap-form-section__title">校验与回写</div>
              <div class="ui-alert ui-alert--error ap-alert-gap">
                <span class="ui-alert__icon">!</span>
                <span><b>阻断：</b>{{ (draft.detailCfg.block || []).join('、') }} —— 该明细不允许提交。</span>
              </div>
              <div class="ui-alert ui-alert--warning">
                <span class="ui-alert__icon">!</span>
                <span><b>警告：</b>{{ (draft.detailCfg.warn || []).join('、') }} —— 允许提交，但需审批人确认。</span>
              </div>
              <div class="ap-form-section__title ap-mt-md">审批结果回写</div>
              <div class="ap-table-plain">
                <table class="ui-table ap-mirror-table">
                  <thead>
                    <tr>
                      <th style="width: 180px">下游模块</th>
                      <th>回写字段</th>
                      <th style="width: 160px">触发时机</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(w, i) in draft.detailCfg.writeback || []" :key="i">
                      <td class="ap-nowrap">{{ w[0] }}</td>
                      <td>{{ w[1] }}</td>
                      <td class="ap-nowrap">{{ w[2] }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>

        <!-- Tab 4 发起方 -->
        <div v-else class="ap-tab-pane">
          <div v-if="draft.group !== '人事审批'" class="ap-empty">
            「发起方」只对人事类模板生效：其它审批（假勤、报销、用印等）默认由申请人本人发起，不需要额外配置。
          </div>
          <template v-else>
            <div class="ap-form-section">
              <div class="ap-form-section__title">谁可以在「发起申请」里建这张单？</div>
              <div class="ap-flow-note">
                当前：<b>{{ INIT_TAG[draft.initiator] || draft.initiator }}</b>　·　模板 {{ draft.id }}（{{ draft.name || '未命名模板' }}）
              </div>
              <div class="ap-radio-list">
                <label v-for="r in INIT_OPTIONS" :key="r[0]" class="ap-radio">
                  <input v-model="draft.initiator" type="radio" name="initInitiator" :value="r[0]" />
                  <span>{{ r[1] }}<span class="ap-radio__desc">{{ r[2] }}</span></span>
                </label>
              </div>
            </div>

            <div class="ap-form-section ap-mt-lg">
              <div class="ap-form-section__title">允许的自助场景（勾选后出现在发起申请页）</div>
              <div class="ap-radio-list">
                <label v-for="n in SELF_SCENE_ORDER" :key="n" class="ap-radio">
                  <input
                    type="checkbox"
                    :checked="(draft.selfScenes || []).includes(n)"
                    :disabled="draft.initiator === 'biz'"
                    @change="toggleScene(n, $event.target.checked)"
                  />
                  <span>
                    {{ SELF_SCENE_META[n].icon }} {{ n }}申请
                    <span class="ap-radio__desc">{{ SELF_SCENE_META[n].desc }}{{ SELF_SCENE_META[n].open ? '' : ' · 本期未开放建单' }}</span>
                  </span>
                </label>
              </div>
            </div>

            <div class="ap-form-section ap-mt-lg">
              <div class="ap-form-section__title">自助单额外限制</div>
              <div class="ap-radio-list">
                <label class="ap-radio">
                  <input v-model="draft.lockSelf" type="checkbox" />
                  <span>只能选择本人<span class="ap-radio__desc">工号取自登录态，不可修改；HR 代发起不受此限</span></span>
                </label>
                <label class="ap-radio">
                  <input v-model="draft.lockFields" type="checkbox" />
                  <span>提交后锁定花名册字段<span class="ap-radio__desc">审批期间该员工的部门 / 岗位 / 状态不允许被其它单改动</span></span>
                </label>
              </div>
            </div>

            <div class="ap-start-note ap-mt-lg">
              影响范围：发起申请 › 人事审批 › 员工自助区（{{ SELF_SCENE_ORDER.length }} 项中展示 {{ openedScenesCount }} 项可建单）。{{ draft.initiator === 'biz' ? '当前配置为仅 HR 发起，自助区不展示任何卡片。' : '' }}
              <br />注：入职 / 调动 / 调薪 / 主体变更不在本页建单，已在「HR 发起区」做入口引导。
            </div>
            <div class="ui-space ap-mt-md ap-justify-end">
              <button type="button" class="ui-btn ui-btn--primary" @click="save">保存并发布</button>
            </div>
          </template>
        </div>

        <hr class="ui-divider" />
        <div class="ui-space ap-justify-end">
          <button type="button" class="ui-btn ui-btn--default" @click="backToList">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="save">保存模板（含流程与明细）</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import TemplateFormDesigner from '../components/TemplateFormDesigner.vue'
import TemplateFlowEditor from '../components/TemplateFlowEditor.vue'
import { APPROVAL_CATS, useApprovalStore } from '@/stores/approval'
import { toastOk, toastInfo, toastWarn } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'
import {
  BIZ_OBJECTS, DETAIL_SOURCES, INIT_TAG, SELF_SCENE_ORDER, SELF_SCENE_META,
  clone, controlsToFields, defaultDetailCfg, detailCfgFor, detailColsOfControl,
  flowDefaultFor, makeControl
} from '../data/approvalMeta'

const store = useApprovalStore()

const TABS = [
  { key: 'setting', label: '模板设置' },
  { key: 'flow', label: '流程设置' },
  { key: 'detail', label: '明细设置' },
  { key: 'initiator', label: '发起方' }
]
const INIT_OPTIONS = [
  ['biz', '仅 HR / 业务经办人', '只在员工管理生成，发起申请不展示'],
  ['self', '仅员工本人', '展示在「员工自助」，只能选自己'],
  ['both', '两者均可', 'HR 可代发起，员工也可自己发起']
]

const view = ref('list')
const kw = ref('')
const group = ref('')

const filtered = computed(() => store.templates.filter((t) => {
  if (group.value && t.group !== group.value) return false
  if (kw.value && !t.name.toLowerCase().includes(kw.value.toLowerCase())) return false
  return true
}))

const editingId = ref('')
const activeTab = ref('setting')
const draft = reactive({})

const isEdit = computed(() => !!editingId.value)

const bizScopeText = computed(() => {
  const hits = store.bizTypes.filter((b) => b.tplId === draft.id)
  return hits.length
    ? hits.map((r) => `${r.name}（${r.biz}）`).join('、')
    : '未注册：需先在「业务类型注册」绑定'
})

const detailControl = computed(() => (draft.controls || []).find((c) => c.ctrl === '明细表') || null)
const mirrorCols = computed(() => (detailControl.value ? detailColsOfControl(detailControl.value) : []))

const openedScenesCount = computed(() => (draft.selfScenes || []).filter((n) => {
  const m = SELF_SCENE_META[n]
  return m && m.open
}).length)

function resetDraft(payload) {
  Object.keys(draft).forEach((k) => { delete draft[k] })
  Object.assign(draft, payload)
}

function normalizeTemplate(t) {
  const copy = clone(t)
  if (!copy.controls) {
    return {
      ...copy,
      controls: [],
      fields: copy.fields || '',
      detail: !!copy.detail,
      detailCols: copy.detailCols || [],
      flow: copy.flow || flowDefaultFor(copy),
      detailCfg: detailCfgFor(copy),
      initiator: copy.initiator || 'biz',
      selfScenes: copy.selfScenes || [],
      lockSelf: copy.lockSelf !== false,
      lockFields: copy.lockFields !== false
    }
  }
  copy.flow = copy.flow || flowDefaultFor(copy)
  copy.detailCfg = detailCfgFor(copy)
  copy.initiator = copy.initiator || 'biz'
  copy.selfScenes = copy.selfScenes || []
  copy.lockSelf = copy.lockSelf !== false
  copy.lockFields = copy.lockFields !== false
  copy.detailCols = copy.detailCols || []
  return copy
}

function openCreate() {
  editingId.value = ''
  const id = `TPL-NEW-${Date.now()}`
  resetDraft({
    id,
    name: '',
    icon: '',
    group: APPROVAL_CATS[0],
    enabled: true,
    detail: false,
    isDefault: false,
    fields: '',
    detailCols: [],
    controls: [],
    flow: flowDefaultFor({ id, detail: false }),
    detailCfg: defaultDetailCfg(),
    initiator: 'biz',
    selfScenes: [],
    lockSelf: true,
    lockFields: true
  })
  activeTab.value = 'setting'
  view.value = 'edit'
}

function openEdit(t) {
  editingId.value = t.id
  resetDraft(normalizeTemplate(t))
  activeTab.value = draft.detail ? 'detail' : 'setting'
  view.value = 'edit'
}

function backToList() {
  view.value = 'list'
  editingId.value = ''
}

function makeDetailControl() {
  const max = (draft.controls || []).reduce((m, c) => Math.max(m, Number(c.id) || 0), 0)
  const node = makeControl('人员明细', '明细表', max + 1)
  node.required = false
  node.source = 'biz'
  node.bizObject = 'emp_change_batch'
  node.bizKey = 'empNo'
  node.bizMax = 5000
  node.columns = BIZ_OBJECTS.emp_change_batch.fields.slice(0, 7).map((f) => f.id)
  return node
}

function toggleDetail() {
  const next = !draft.detail
  draft.detail = next
  if (next) {
    if (!(draft.controls || []).some((c) => c.ctrl === '明细表')) {
      draft.controls = [...(draft.controls || []), makeDetailControl()]
    }
    toastOk('已启用明细：本模板支持批量审批')
  } else {
    draft.controls = (draft.controls || []).filter((c) => c.ctrl !== '明细表')
    toastOk('已关闭明细：本模板退化为单条审批')
  }
}

function gotoFormDesign() {
  activeTab.value = 'setting'
  toastInfo('列的增减在「表单设计」的明细表控件里调整')
}

function toggleScene(name, checked) {
  const set = new Set(draft.selfScenes || [])
  if (checked) set.add(name)
  else set.delete(name)
  draft.selfScenes = SELF_SCENE_ORDER.filter((n) => set.has(n))
}

function save() {
  const name = (draft.name || '').trim()
  if (!name) {
    toastWarn('请输入模板名称')
    return
  }
  const controls = clone(draft.controls || [])
  const dn = controls.find((c) => c.ctrl === '明细表')
  const fields = controlsToFields(controls)
  const detailCols = dn ? detailColsOfControl(dn).map((f) => f.label) : []
  const flow = clone(draft.flow || flowDefaultFor(draft))
  const detailCfg = clone(draft.detailCfg || detailCfgFor(draft))
  const payload = {
    name,
    icon: (draft.icon || '').trim() || '📋',
    group: draft.group,
    enabled: true,
    detail: !!draft.detail,
    fields,
    detailCols,
    controls,
    flow,
    detailCfg,
    initiator: draft.group === '人事审批' ? (draft.initiator || 'biz') : 'biz',
    selfScenes: draft.group === '人事审批' ? [...(draft.selfScenes || [])] : [],
    lockSelf: draft.lockSelf !== false,
    lockFields: draft.lockFields !== false
  }
  if (editingId.value) {
    store.updateTemplate(editingId.value, payload)
  } else {
    store.addTemplate(payload)
  }
  toastOk(`模板「${name}」已保存并发布：${flow.nodes.length} 个流程节点`)
  backToList()
}

async function remove(t) {
  try {
    await ElMessageBox.confirm('确认删除该模板吗？删除后不可恢复。', '删除确认', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    store.removeTemplate(t.id)
    toastOk('模板已删除')
  } catch {}
}
</script>

<style scoped>
.ap-tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
  margin-top: 12px;
}
.ap-tpl-empty { grid-column: 1 / -1; }
.ap-tpl-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  padding: 12px 14px;
  background: var(--background);
}
.ap-tpl-card__name { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 14px; font-weight: 600; }
.ap-tpl-card__icon { font-size: 18px; line-height: 1; }
.ap-tpl-card__meta { margin-top: 10px; font-size: 12px; color: var(--muted-foreground); }
.ap-tpl-card__fields { margin-top: 6px; font-size: 12px; color: var(--muted-foreground); line-height: 1.6; word-break: break-word; }
.ap-tpl-card__actions { display: flex; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--divider-color); }
.ap-danger { color: var(--palette-error-6); }
.ap-tab-pane { padding-top: var(--space-md); }
.ap-form-section__title { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.ap-mt-none { margin-top: 0 !important; }
.ap-mt-md { margin-top: var(--space-md); }
.ap-mt-lg { margin-top: var(--space-lg); }
.ap-justify-end { justify-content: flex-end; }
.fb-hint { margin-top: 4px; font-size: 12px; color: var(--muted-foreground); line-height: 1.6; }
.ap-desc { font-size: 12px; color: var(--muted-foreground); line-height: 1.6; }
.ap-detail-cfg { border: 1px solid var(--divider-color); border-radius: 8px; padding: 12px 14px; }
.ap-detail-cfg__row { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ap-detail-cfg__label { font-size: 13px; font-weight: 500; }
.ap-detail-cfg__hint { margin-top: 3px; font-size: 12px; color: var(--muted-foreground); line-height: 1.6; }
.ap-detail-off { margin-top: var(--space-md); }
.ap-detail-grid { margin-top: var(--space-md); }
.ap-detail-head { align-items: flex-start; gap: var(--space-md); }
.ap-table-plain { overflow-x: auto; }
.ap-mirror-table { min-width: 560px; }
.ap-num { font-variant-numeric: tabular-nums; }
.ap-nowrap { white-space: nowrap; }
.ap-sep { text-align: center; color: var(--muted-foreground); padding: 14px 8px !important; }
.ap-alert-gap { margin-bottom: var(--space-sm); }
.ap-empty {
  padding: 36px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--muted-foreground);
  border: 1px dashed var(--divider-color);
  border-radius: 8px;
  line-height: 1.8;
}
.ap-flow-note { font-size: 12px; color: var(--muted-foreground); margin-bottom: var(--space-xs); }
.ap-radio-list { display: grid; gap: 8px; margin-top: var(--space-sm); }
.ap-radio { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer; line-height: 1.5; }
.ap-radio > input { margin-top: 3px; }
.ap-radio__desc { display: block; font-size: 12px; color: var(--muted-foreground); }
.ap-start-note {
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--palette-info-1);
  border: 1px solid var(--palette-info-3);
  font-size: 12px;
  line-height: 1.8;
  color: var(--foreground);
}
@media (max-width: 720px) {
  .ap-detail-head { flex-direction: column; }
  .ap-detail-cfg__row { align-items: flex-start; }
}
</style>
