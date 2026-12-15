<template>
  <div>
    <PageHead title="薪资项管理">
      <button type="button" class="ui-btn ui-btn--default" @click="openCat(null)">新增薪资项类别</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openAdd">新增薪资项</button>
    </PageHead>

    <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
      <span class="ui-alert__icon">i</span>
      <span>薪资项是算薪公式与配置算薪表的基础。数据来源分为「同步」「导入」「公式」「内置」四类；启用后的薪资项可在配置算薪表时勾选，停用后不影响历史核算记录。内置项不可删除，编码与取数来源不可修改。</span>
    </div>

    <div class="items-layout">
      <div class="ui-card items-side">
        <div class="ui-card__body">
          <div class="items-side__head">
            <span>薪资项类别</span>
            <button type="button" class="ui-btn ui-btn--link" @click="openCat(null)">＋ 新增</button>
          </div>
          <div class="items-cat-list">
            <button type="button" class="items-cat" :class="{ 'is-on': activeCat === 'all' }" @click="activeCat = 'all'">
              <span class="items-cat__name">全部薪资项</span>
              <span class="items-cat__cnt">{{ sal.items.length }}</span>
            </button>
            <div v-for="c in sal.categories" :key="c.id" class="items-cat-wrap">
              <button type="button" class="items-cat" :class="{ 'is-on': activeCat === c.id }" @click="activeCat = c.id">
                <span class="items-cat__name">
                  {{ c.name }}
                  <span v-if="c.builtin" class="sal-mini-tag is-gray">内置</span>
                </span>
                <span class="items-cat__cnt">{{ sal.categoryCountById[c.id] || 0 }}</span>
              </button>
              <span v-if="!c.builtin" class="items-cat__ops">
                <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click.stop="openCat(c)">编辑</button>
                <button type="button" class="ui-btn ui-btn--link ui-btn--sm sal-danger" @click.stop="askDeleteCat(c)">删除</button>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card items-main">
        <div class="ui-card__body" style="padding-bottom: 8px">
          <div class="pv-filters items-filters">
            <div class="pv-filter">
              <input v-model.trim="keyword" class="ui-input" placeholder="搜索薪资项名称 / 编码 / 公式" style="width: 230px" />
            </div>
            <div class="pv-filter">
              <select v-model="source" class="ui-select" style="width: 128px">
                <option value="">全部来源</option>
                <option v-for="s in SOURCES" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <select v-model="builtin" class="ui-select" style="width: 140px">
                <option value="">内置 / 自定义</option>
                <option value="builtin">内置项</option>
                <option value="custom">自定义项</option>
              </select>
            </div>
            <div class="pv-filter">
              <select v-model="used" class="ui-select" style="width: 112px">
                <option value="">全部状态</option>
                <option value="used">已使用</option>
                <option value="unused">未使用</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetFilters">重置</button>
            <span class="items-filter-count">共 {{ rows.length }} 项</span>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 132px">薪资项</th>
                <th style="width: 88px">编码</th>
                <th style="width: 44px">类型</th>
                <th style="width: 68px">数据来源</th>
                <th>计算公式 / 取数说明</th>
                <th style="width: 44px">计税</th>
                <th style="width: 64px">状态</th>
                <th style="width: 112px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="it in pageRows" :key="it.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">
                      {{ it.name }}
                      <span v-if="it.builtin" class="sal-mini-tag is-gray">内置</span>
                    </div>
                    <div class="pv-cell__sub">{{ it.category }} · 保留 {{ it.dec }} 位小数</div>
                  </div>
                </td>
                <td><code class="items-code">{{ it.code }}</code></td>
                <td>{{ it.type }}</td>
                <td><span class="sal-mini-tag" :class="sourceTag(it.source)">{{ it.source }}</span></td>
                <td>
                  <div class="items-formula" :title="formulaText(it)">{{ formulaText(it) }}</div>
                </td>
                <td>{{ it.taxable ? '是' : '否' }}</td>
                <td><UiTag :text="it.used ? '已使用' : '未使用'" :type="it.used ? 'success' : 'default'" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openView(it)">查看</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(it)">编辑</button>
                    <button v-if="!it.builtin" type="button" class="ui-btn ui-btn--link" @click="toggleUsed(it)">{{ it.used ? '停用' : '启用' }}</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="8"><div class="pv-empty-cell">没有符合条件的薪资项</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="rows.length" />
      </div>
    </div>

    <!-- 查看薪资项 -->
    <UiModal v-model="viewModal" :title="`查看薪资项 · ${viewItem ? viewItem.name : ''}`" size="lg">
      <template v-if="viewItem">
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">薪资项名称</span><span class="sal-kv__value pv-strong">{{ viewItem.name }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">编码</span><span class="sal-kv__value"><code class="items-code">{{ viewItem.code }}</code></span></div>
          <div class="sal-kv"><span class="sal-kv__label">所属类别</span><span class="sal-kv__value">{{ viewItem.category }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">数据类型</span><span class="sal-kv__value">{{ viewItem.type }} · 保留 {{ viewItem.dec }} 位小数</span></div>
          <div class="sal-kv"><span class="sal-kv__label">数据来源</span><span class="sal-kv__value"><span class="sal-mini-tag" :class="sourceTag(viewItem.source)">{{ viewItem.source }}</span></span></div>
          <div class="sal-kv"><span class="sal-kv__label">是否内置</span><span class="sal-kv__value">{{ viewItem.builtin ? '是（不可删除）' : '否（自定义项）' }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">是否计税</span><span class="sal-kv__value">{{ viewItem.taxable ? '计入应税所得' : '不计税' }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">使用状态</span><span class="sal-kv__value">{{ viewItem.used ? '已使用' : '未使用' }}</span></div>
        </div>
        <div class="sal-sub-title" style="margin-top: 16px">取数配置</div>
        <div class="items-view-box">
          <template v-if="viewItem.source === '公式'">
            <div class="items-view-box__label">计算公式</div>
            <div class="items-formula-full">{{ viewItem.formula || '未配置公式' }}</div>
          </template>
          <template v-else>
            <div class="items-view-box__label">{{ viewItem.source === '同步' ? '同步来源' : viewItem.source === '导入' ? '导入方式' : '计算口径' }}</div>
            <div>{{ formulaText(viewItem) }}</div>
          </template>
          <div class="sal-note" style="margin-top: 8px">{{ sourceDesc(viewItem) }}</div>
        </div>
        <template v-if="viewItem.code === 'perf'">
          <div class="sal-sub-title">绩效取数配置</div>
          <div class="sal-detail-grid">
            <div class="sal-kv"><span class="sal-kv__label">取数方式</span><span class="sal-kv__value">{{ viewItem.perfSource || '同步绩效结果' }}</span></div>
            <div class="sal-kv"><span class="sal-kv__label">绩效批次</span><span class="sal-kv__value">{{ viewItem.perfBatch || PERF_BATCH.name }}</span></div>
            <div class="sal-kv"><span class="sal-kv__label">计算基数</span><span class="sal-kv__value">绩效基数 × 绩效系数</span></div>
            <div class="sal-kv"><span class="sal-kv__label">缺省系数</span><span class="sal-kv__value">{{ viewItem.perfDefault != null ? viewItem.perfDefault : 1.0 }}</span></div>
          </div>
          <div class="sal-note">同步绩效结果时，已发布且已取数的考核结果按等级系数写入绩效系数；未发布或无结果人员可按缺省系数兜底，并在算薪工作区标记取数来源。</div>
        </template>
        <div class="sal-sub-title">说明</div>
        <div class="items-view-box">{{ viewItem.remark || '暂无说明' }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewModal = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="editFromView">编辑</button>
      </template>
    </UiModal>

    <!-- 编辑 / 新增薪资项 -->
    <UiModal v-model="itemModal" :title="itemMode === 'add' ? '新增薪资项' : `编辑薪资项 · ${itemForm.name}`" size="lg">
      <div v-if="itemMode === 'edit' && itemIsBuiltin" class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>该薪资项为系统内置项，编码与取数来源不可修改；可调整名称、计税口径与说明。</span>
      </div>
      <div class="sal-form-grid">
        <div class="ui-field">
          <div class="ui-field__label">薪资项名称<span class="sal-req">*</span></div>
          <input v-model.trim="itemForm.name" class="ui-input" placeholder="如：高温补贴" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">编码<span class="sal-req">*</span></div>
          <input v-model.trim="itemForm.code" class="ui-input" placeholder="英文编码，如 heatAllow" :disabled="itemMode === 'edit' && itemIsBuiltin" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">所属类别<span class="sal-req">*</span></div>
          <select v-model="itemForm.category" class="ui-select">
            <option v-for="c in sal.categories" :key="c.id" :value="c.name">{{ c.name }}</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">数据类型</div>
          <select v-model="itemForm.type" class="ui-select">
            <option v-for="t in ['数字', '文本', '日期']" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">数据来源</div>
          <select v-model="itemForm.source" class="ui-select" :disabled="itemMode === 'edit' && itemIsBuiltin">
            <option v-for="s in SOURCES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">小数位</div>
          <select v-model.number="itemForm.dec" class="ui-select">
            <option :value="0">0 位</option>
            <option :value="1">1 位</option>
            <option :value="2">2 位</option>
          </select>
        </div>
      </div>
      <div class="items-form-row">
        <label class="items-check"><input v-model="itemForm.taxable" type="checkbox" /> 计入应税所得（计税）</label>
        <label class="items-check"><input v-model="itemForm.used" type="checkbox" /> 启用该项（可在配置算薪表中勾选）</label>
      </div>
      <div v-if="itemForm.source === '公式'" class="ui-field" style="margin-top: 6px">
        <div class="ui-field__label">计算公式</div>
        <textarea v-model="itemForm.formula" class="ui-textarea" rows="3" placeholder="如：绩效基数 * 绩效系数；支持 ROUND / MIN / MAX / IF 与 + - * / 运算"></textarea>
        <div class="items-help">公式中可直接引用薪资项名称（如「基本工资」「岗位工资」）或数字；内置项公式由系统维护，建议仅调整自定义项公式。</div>
      </div>
      <div v-if="itemForm.source === '导入'" class="ui-field" style="margin-top: 6px">
        <div class="ui-field__label">导入配置</div>
        <div class="items-view-box">
          <div>每月算薪前通过「一键算薪 → 导入浮动薪资」按模板导入，或在算薪工作区直接编辑。</div>
          <div style="margin-top: 8px">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadTpl">下载导入模板（{{ itemForm.code || 'item' }}）</button>
          </div>
        </div>
      </div>
      <div v-if="itemForm.code === 'perf'" class="items-perf-box">
        <div class="sal-sub-title" style="margin-top: 14px">绩效取数配置 <small>绩效奖金 = 绩效基数 × 绩效系数</small></div>
        <div class="sal-form-grid sal-form-grid--3">
          <div class="ui-field">
            <div class="ui-field__label">取数方式</div>
            <select v-model="itemForm.perfSource" class="ui-select">
              <option value="同步绩效结果">同步绩效结果</option>
              <option value="手工导入">手工导入</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">绩效批次</div>
            <select v-model="itemForm.perfBatch" class="ui-select">
              <option :value="PERF_BATCH.name">{{ PERF_BATCH.name }}</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">缺省系数（无结果时）</div>
            <input v-model.number="itemForm.perfDefault" type="number" step="0.05" class="ui-input" />
          </div>
        </div>
        <div class="items-help" style="margin-top: 6px">同步绩效结果时只取「已发布且已取数」的考核结果；存在未发布 / 无结果人员时，可在同步弹窗选择按缺省系数兜底或跳过。</div>
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <div class="ui-field__label">说明</div>
        <textarea v-model="itemForm.remark" class="ui-textarea" rows="2" placeholder="薪资项口径、取数说明等"></textarea>
      </div>
      <div v-if="itemError" class="ui-field__error" style="margin-top: 6px">{{ itemError }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="itemModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveItem">保存</button>
      </template>
    </UiModal>

    <!-- 类别新增 / 编辑 -->
    <UiModal v-model="catModal" :title="catForm.id ? '编辑薪资项类别' : '新增薪资项类别'">
      <div class="sal-form-grid" style="grid-template-columns: 1fr">
        <div class="ui-field">
          <div class="ui-field__label">类别名称<span class="sal-req">*</span></div>
          <input v-model.trim="catForm.name" class="ui-input" placeholder="如：福利与补贴" :disabled="catIsBuiltin" />
          <div v-if="catIsBuiltin" class="items-help">内置类别不可改名，可调整说明。</div>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">类别说明</div>
          <textarea v-model="catForm.desc" class="ui-textarea" rows="2" placeholder="说明该类别下的薪资项用途与取数口径"></textarea>
        </div>
      </div>
      <template v-if="catForm.id">
        <div class="sal-sub-title" style="margin-top: 14px">关联薪资项 <small>共 {{ catLinked.length }} 项</small></div>
        <div v-if="catLinked.length" class="items-linked">
          <span v-for="it in catLinked" :key="it.id" class="sal-mini-tag" :class="it.used ? 'is-blue' : 'is-gray'">{{ it.name }}</span>
        </div>
        <div v-else class="sal-note" style="margin-top: 0">该类别下暂无薪资项。</div>
      </template>
      <div v-if="catError" class="ui-field__error" style="margin-top: 8px">{{ catError }}</div>
      <template #footer>
        <button v-if="catForm.id && !catIsBuiltin" type="button" class="ui-btn ui-btn--link sal-danger" style="margin-right: auto" @click="askDeleteCat(catEditing)">删除类别</button>
        <button type="button" class="ui-btn ui-btn--default" @click="catModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveCat">保存</button>
      </template>
    </UiModal>

    <!-- 类别删除阻断 -->
    <UiModal v-model="blockModal" title="无法删除该类别">
      <template v-if="blockTarget">
        <div class="sal-warn-box is-danger" style="margin-bottom: 10px">
          <span class="sal-warn-box__icon">!</span>
          <span>类别「{{ blockTarget.name }}」下还有 <b>{{ blockTarget.items.length }}</b> 个薪资项，请先迁移或删除后再删除类别。</span>
        </div>
        <div class="items-linked">
          <span v-for="it in blockTarget.items" :key="it.id" class="sal-mini-tag" :class="it.used ? 'is-blue' : 'is-gray'">{{ it.name }}（{{ it.code }}）</span>
        </div>
        <div class="sal-note">可在薪资项编辑弹窗中调整所属类别，全部迁出后再删除该类别。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="blockModal = false">知道了</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="goFirstItem">去处理薪资项</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="delConfirm"
      title="删除薪资项类别"
      :text="`确认删除类别「${delCat ? delCat.name : ''}」吗？该类别下暂无薪资项，删除后不可恢复。`"
      ok-text="确认删除"
      danger
      @confirm="confirmDeleteCat"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useSalaryStore } from '@/stores/salary'
import { SOURCES, PERF_BATCH } from '../seed'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const sal = useSalaryStore()

const activeCat = ref('all')
const keyword = ref('')
const source = ref('')
const builtin = ref('')
const used = ref('')
const page = ref(1)
const size = ref(10)

watch([activeCat, keyword, source, builtin, used], () => { page.value = 1 })

const rows = computed(() => {
  const kw = keyword.value.toLowerCase()
  return sal.items.filter((it) => {
    if (activeCat.value !== 'all' && it.cat !== activeCat.value) return false
    if (source.value && it.source !== source.value) return false
    if (builtin.value === 'builtin' && !it.builtin) return false
    if (builtin.value === 'custom' && it.builtin) return false
    if (used.value === 'used' && !it.used) return false
    if (used.value === 'unused' && it.used) return false
    if (kw) {
      const txt = `${it.name} ${it.code} ${it.formula} ${it.category}`.toLowerCase()
      if (!txt.includes(kw)) return false
    }
    return true
  })
})
const pageRows = computed(() => rows.value.slice((page.value - 1) * size.value, page.value * size.value))

function resetFilters() {
  keyword.value = ''
  source.value = ''
  builtin.value = ''
  used.value = ''
  activeCat.value = 'all'
}

function sourceTag(s) {
  return s === '同步' ? 'is-blue' : s === '导入' ? 'is-green' : s === '公式' ? 'is-warn' : 'is-gray'
}
function formulaText(it) {
  if (it.formula) return it.formula
  if (it.source === '同步') return syncFrom(it)
  if (it.source === '导入') return '每月导入（Excel 模板 / 手工录入）'
  if (it.source === '内置') return '系统内置自动计算'
  return it.remark || '—'
}
function syncFrom(it) {
  const map = {
    empNo: '同步自花名册（工号）',
    name: '同步自花名册（姓名）',
    dept: '同步自花名册（部门）',
    joinDate: '同步自花名册（入职日期）',
    stdDays: '同步自考勤月报（应出勤天数）',
    actualDays: '同步自考勤月报（实际出勤天数）',
    absent: '同步自考勤月报（旷工天数）',
    personalLeave: '同步自考勤月报（事假天数）',
    sick: '同步自考勤月报（病假天数）',
    late: '同步自考勤月报（迟到次数）',
    overtime: '同步自考勤月报（加班时长）',
    base: '同步自定薪调薪记录（基本工资）',
    post: '同步自定薪调薪记录（岗位工资）',
    allowance: '同步自定薪调薪记录（固定补贴）',
    perfBase: '同步自定薪调薪记录（绩效基数）',
    siBase: '同步自社保台账（社保缴费基数）',
    fundBase: '同步自公积金台账（公积金基数）'
  }
  return map[it.code] || it.remark || '同步自业务台账'
}
function sourceDesc(it) {
  if (it.source === '同步') return '每月算薪时自动从对应业务台账同步，不支持在算薪工作区直接修改；台账未更新时沿用最近一次同步结果，可在工作区「调整考勤」「累计数据」中修订。'
  if (it.source === '导入') return '每月算薪前通过 Excel 模板或手工导入到算薪工作区，导入记录保存在当期核算结果中。'
  if (it.source === '公式') return '按计算公式由其他薪资项自动计算，公式中可引用薪资项名称、数字与 ROUND / MIN / MAX / IF 函数；修改后下次计算生效。'
  return '系统内置项，由算薪引擎直接计算，不支持人工修改、停用与删除。'
}

/* 查看 */
const viewModal = ref(false)
const viewItem = ref(null)
function openView(it) {
  viewItem.value = it
  viewModal.value = true
}
function editFromView() {
  const it = viewItem.value
  viewModal.value = false
  if (it) openEdit(it)
}

/* 编辑 / 新增 */
const itemModal = ref(false)
const itemMode = ref('edit')
const itemIsBuiltin = ref(false)
const itemError = ref('')
const itemForm = reactive({
  id: '', name: '', code: '', type: '数字', category: '', cat: '', source: '导入', taxable: true, dec: 2,
  used: true, formula: '', remark: '', builtin: false, perfSource: '同步绩效结果', perfBatch: PERF_BATCH.name, perfDefault: 1.0
})
function resetItemForm(src) {
  Object.assign(itemForm, {
    id: '', name: '', code: '', type: '数字', category: '', cat: '', source: '导入', taxable: true, dec: 2,
    used: true, formula: '', remark: '', builtin: false, perfSource: '同步绩效结果', perfBatch: PERF_BATCH.name, perfDefault: 1.0
  }, src || {})
}
function openAdd() {
  itemMode.value = 'add'
  itemIsBuiltin.value = false
  itemError.value = ''
  const cat = sal.categories.find((c) => !c.builtin) || sal.categories[0]
  resetItemForm({ category: cat ? cat.name : '', cat: cat ? cat.id : '', id: '' })
  itemModal.value = true
}
function openEdit(it) {
  itemMode.value = 'edit'
  itemIsBuiltin.value = !!it.builtin
  itemError.value = ''
  resetItemForm({
    ...it,
    perfSource: it.perfSource || '同步绩效结果',
    perfBatch: it.perfBatch || PERF_BATCH.name,
    perfDefault: it.perfDefault != null ? it.perfDefault : 1.0
  })
  itemModal.value = true
}
function saveItem() {
  itemError.value = ''
  if (!itemForm.name) { itemError.value = '请填写薪资项名称'; return }
  if (!itemForm.code) { itemError.value = '请填写薪资项编码'; return }
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(itemForm.code)) { itemError.value = '编码需以字母开头，仅可包含字母、数字与下划线'; return }
  const dupName = sal.items.find((i) => i.name === itemForm.name && i.id !== itemForm.id)
  if (dupName) { itemError.value = `已存在同名薪资项「${itemForm.name}」`; return }
  const dupCode = sal.items.find((i) => i.code === itemForm.code && i.id !== itemForm.id)
  if (dupCode) { itemError.value = `编码 ${itemForm.code} 已被薪资项「${dupCode.name}」使用`; return }
  if (itemForm.source === '公式' && !String(itemForm.formula || '').trim()) {
    itemError.value = '数据来源为「公式」时需填写计算公式'; return
  }
  if (itemForm.source === '公式' && !itemForm.formula.includes('=') && !/[+\-*/]|ROUND|MIN|MAX|IF|基础|基数|工资/.test(itemForm.formula)) {
    itemError.value = '计算公式无法识别，请引用薪资项名称并使用 + - * / 等运算'; return
  }
  if (itemIsBuiltin.value) {
    // 内置项只允许调整名称、类别、计税、说明与绩效取数配置
    const origin = sal.items.find((i) => i.id === itemForm.id)
    sal.updateItem(itemForm.id, {
      name: itemForm.name,
      category: itemForm.category,
      taxable: itemForm.taxable,
      dec: itemForm.dec,
      remark: itemForm.remark,
      perfSource: itemForm.perfSource,
      perfBatch: itemForm.perfBatch,
      perfDefault: itemForm.perfDefault,
      formula: origin && origin.source === '公式' ? itemForm.formula : origin.formula
    })
  } else if (itemMode.value === 'add') {
    sal.addItem({ ...itemForm })
  } else {
    sal.updateItem(itemForm.id, { ...itemForm })
  }
  itemModal.value = false
  toastOk(itemMode.value === 'add' ? `薪资项「${itemForm.name}」已新增` : `薪资项「${itemForm.name}」已保存`)
}
function toggleUsed(it) {
  sal.toggleItemUsed(it.id)
  toastOk(`薪资项「${it.name}」已${it.used ? '启用' : '停用'}`)
}
function downloadTpl() {
  const header = '工号,姓名,部门,' + (itemForm.name || '薪资项') + ',备注'
  const sample = `E1001,陈嘉宁,前端组,0,示例行请按实际金额填报`
  csvDownload(`薪资项导入模板_${itemForm.code || 'item'}.csv`, [header, sample])
  toastOk('导入模板已下载')
}

/* 类别 */
const catModal = ref(false)
const catEditing = ref(null)
const catError = ref('')
const catForm = reactive({ id: '', name: '', desc: '' })
const catIsBuiltin = computed(() => !!(catEditing.value && catEditing.value.builtin))
const catLinked = computed(() => {
  if (!catForm.id) return []
  return sal.items.filter((i) => i.cat === catForm.id)
})
function openCat(c) {
  catEditing.value = c || null
  catError.value = ''
  if (c) Object.assign(catForm, { id: c.id, name: c.name, desc: c.desc || '' })
  else Object.assign(catForm, { id: '', name: '', desc: '' })
  catModal.value = true
}
function saveCat() {
  catError.value = ''
  if (!catForm.name) { catError.value = '请填写类别名称'; return }
  if (catForm.name.length > 12) { catError.value = '类别名称不超过 12 个字符'; return }
  const res = catForm.id
    ? sal.updateCategory(catForm.id, { name: catForm.name, desc: catForm.desc })
    : sal.addCategory({ name: catForm.name, desc: catForm.desc })
  if (!res.ok) { catError.value = res.message; return }
  catModal.value = false
  toastOk(catForm.id ? '薪资项类别已保存' : `已新增类别「${catForm.name}」`)
}

const blockModal = ref(false)
const blockTarget = ref(null)
const delConfirm = ref(false)
const delCat = ref(null)
function askDeleteCat(c) {
  if (!c) return
  if (c.builtin) { toastWarn('内置类别不可删除'); return }
  const linked = sal.items.filter((i) => i.cat === c.id)
  if (linked.length) {
    blockTarget.value = { name: c.name, items: linked }
    catModal.value = false
    blockModal.value = true
    return
  }
  delCat.value = c
  catModal.value = false
  delConfirm.value = true
}
function confirmDeleteCat() {
  if (!delCat.value) return
  const res = sal.removeCategory(delCat.value.id)
  if (!res.ok) { toastWarn(res.message); return }
  if (activeCat.value === delCat.value.id) activeCat.value = 'all'
  toastOk(`类别「${delCat.value.name}」已删除`)
  delCat.value = null
}
function goFirstItem() {
  blockModal.value = false
  const first = blockTarget.value && blockTarget.value.items[0]
  if (first) openEdit(first)
}
</script>

<style scoped>
.items-layout { display: grid; grid-template-columns: 204px minmax(0, 1fr); gap: 12px; align-items: start; }
.items-side { position: sticky; top: 8px; }
.items-side__head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; padding-bottom: 8px; border-bottom: 1px solid #f0f0f0; margin-bottom: 6px; }
.items-cat-list { display: flex; flex-direction: column; gap: 2px; }
.items-cat-wrap { position: relative; display: flex; align-items: center; }
.items-cat {
  flex: 1; min-width: 0; display: flex; align-items: center; justify-content: space-between; gap: 6px;
  padding: 8px 9px; border: 0; border-radius: 6px; background: transparent; color: #595959; font-size: 13px; cursor: pointer; text-align: left;
}
.items-cat:hover { background: #f5f7fa; }
.items-cat.is-on { background: #e6f0ff; color: #003eb3; font-weight: 600; }
.items-cat__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }
.items-cat__cnt { flex: none; font-size: 11px; color: #8c8c8c; font-weight: 400; }
.items-cat-wrap:hover .items-cat { padding-right: 72px; }
.items-cat__ops { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: none; gap: 2px; }
.items-cat-wrap:hover .items-cat__ops { display: inline-flex; }
.items-cat__ops .ui-btn { padding: 0 3px; font-size: 11px; }
.items-main { min-width: 0; }
.items-filters { margin-bottom: 2px; }
.items-filter-count { margin-left: auto; font-size: 12px; color: #8c8c8c; align-self: center; }
.items-code { font-family: Consolas, Monaco, monospace; font-size: 12px; padding: 1px 5px; background: #f5f5f5; border-radius: 3px; color: #595959; }
.items-formula { font-size: 12px; color: #595959; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 360px; }
.items-form-row { display: flex; flex-wrap: wrap; gap: 18px; margin-top: 12px; font-size: 13px; }
.items-check { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; color: #1f1f1f; }
.items-help { font-size: 12px; color: #8c8c8c; margin-top: 4px; line-height: 1.6; }
.items-view-box { padding: 10px 12px; background: #fafafa; border-radius: 6px; font-size: 13px; color: #595959; line-height: 1.7; }
.items-view-box__label { font-size: 12px; color: #8c8c8c; margin-bottom: 4px; }
.items-formula-full { font-family: Consolas, Monaco, monospace; font-size: 12px; color: #1f1f1f; background: #fff; border: 1px solid #f0f0f0; border-radius: 4px; padding: 8px 10px; white-space: pre-wrap; word-break: break-word; }
.items-linked { display: flex; flex-wrap: wrap; gap: 6px; }
.items-perf-box { border-top: 1px dashed #e8e8e8; margin-top: 14px; padding-top: 2px; }
@media (max-width: 1000px) {
  .items-layout { grid-template-columns: 1fr; }
  .items-side { position: static; }
  .items-cat-list { flex-direction: row; flex-wrap: wrap; }
  .items-cat-wrap { width: calc(50% - 4px); }
}
</style>
