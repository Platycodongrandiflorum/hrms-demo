<template>
  <div>
    <PageHead title="人才库">
      <button type="button" class="ui-btn ui-btn--default" @click="openImport">导入人才</button>
      <button type="button" class="ui-btn ui-btn--default" @click="exportCsv">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openForm()">新增人才</button>
    </PageHead>

    <div class="stat-grid">
      <div v-for="s in stats" :key="s.label" class="ui-card stat">
        <div class="ui-stat">
          <div class="ui-stat__title">{{ s.label }}</div>
          <div class="ui-stat__value">{{ s.value }}</div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="姓名 / 手机号 / 公司 / 岗位" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">人员类型</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.type" class="ui-select" @change="apply">
                  <option value="">全部人员类型</option>
                  <option v-for="c in TALENT_CATEGORIES" :key="c" :value="c">{{ c }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">人员分组</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.group" class="ui-select" @change="apply">
                  <option value="">全部人员分组</option>
                  <option v-for="g in store.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
                  <option value="none">未分组</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">来源</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.source" class="ui-select" @change="apply">
                  <option value="">全部来源</option>
                  <option v-for="s in TALENT_SOURCES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">学历</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.edu" class="ui-select" @change="apply">
                  <option value="">全部学历</option>
                  <option v-for="s in TALENT_EDUCATIONS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="active">正常人才</option>
                  <option value="archived">已归档</option>
                  <option value="all">全部状态</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>

      <div v-if="selected.length" class="pv-bulkbar">
        <span class="pv-bulkbar__count">已选 <b>{{ selected.length }}</b> 项</span>
        <div class="pv-bulkbar__acts">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openMove(selected)">移入分组</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openBatchTag">打标签</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="batchArchive">
            {{ draft.status === 'archived' ? '恢复' : '归档' }}
          </button>
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="selected = []">取消选择</button>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th class="pv-checkcol">
                <label class="ui-check">
                  <input type="checkbox" :checked="allChecked" @change="toggleAll" />
                  <span class="ui-check__box"></span>
                </label>
              </th>
              <th>姓名</th>
              <th>手机号</th>
              <th>人员类型</th>
              <th>当前公司 / 岗位</th>
              <th>经验</th>
              <th>学历</th>
              <th>来源</th>
              <th>标签</th>
              <th>分组</th>
              <th style="width: 190px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in pageRows" :key="t.id">
              <td class="pv-checkcol">
                <label class="ui-check">
                  <input type="checkbox" :checked="selected.includes(t.id)" @change="toggleOne(t.id)" />
                  <span class="ui-check__box">
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>
                  </span>
                </label>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">
                    {{ t.name }}
                    <span v-if="t.status === '已归档'" class="ui-tag ui-tag--outline">已归档</span>
                  </div>
                  <div class="pv-cell__sub">{{ t.city || '—' }}</div>
                </div>
              </td>
              <td class="pv-num">{{ maskMobile(t.mobile) }}</td>
              <td>{{ t.category }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ t.company || '—' }}</div>
                  <div class="pv-cell__sub">{{ t.position || '—' }}</div>
                </div>
              </td>
              <td>{{ t.years || '—' }}</td>
              <td>{{ t.education || '—' }}</td>
              <td>{{ t.source }}</td>
              <td>
                <span v-if="!t.tags.length" class="muted">—</span>
                <span v-for="tag in t.tags" :key="tag" class="ui-tag ui-tag--primary tag-gap">{{ tag }}</span>
              </td>
              <td>{{ t.groupId ? groupName(t.groupId) : '未分组' }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(t)">查看</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openForm(t)">编辑</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openMove([t.id])">移入分组</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="toggleArchive(t)">
                    {{ t.status === '正常' ? '归档' : '恢复' }}
                  </button>
                  <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemove(t)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="11"><div class="pv-empty-cell">没有符合条件的人才，请调整筛选条件</div></td>
            </tr>
          </tbody>
        </table>
      </div>

      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 新增 / 编辑 -->
    <UiModal v-model="formVisible" :title="editing ? '编辑人才' : '新增人才'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">姓名</span>
          <input v-model="form.name" class="ui-input" placeholder="请输入姓名" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">手机号</span>
          <input v-model="form.mobile" class="ui-input" maxlength="11" placeholder="请输入 11 位手机号" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">人员类型</span>
          <select v-model="form.category" class="ui-select">
            <option v-for="c in TALENT_CATEGORIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">性别</span>
          <select v-model="form.gender" class="ui-select">
            <option value="">未填写</option>
            <option value="男">男</option>
            <option value="女">女</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">当前公司</span>
          <input v-model="form.company" class="ui-input" placeholder="请输入当前公司" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">当前岗位</span>
          <input v-model="form.position" class="ui-input" placeholder="请输入当前岗位" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">工作年限</span>
          <select v-model="form.years" class="ui-select">
            <option value="">未填写</option>
            <option v-for="y in TALENT_YEARS" :key="y" :value="y">{{ y }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">最高学历</span>
          <select v-model="form.education" class="ui-select">
            <option value="">未填写</option>
            <option v-for="e in TALENT_EDUCATIONS" :key="e" :value="e">{{ e }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">毕业院校</span>
          <input v-model="form.school" class="ui-input" placeholder="请输入毕业院校" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">专业</span>
          <input v-model="form.major" class="ui-input" placeholder="请输入专业" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">期望薪资</span>
          <input v-model="form.expectSalary" class="ui-input" placeholder="如 20-25K" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">所在城市</span>
          <input v-model="form.city" class="ui-input" placeholder="请输入城市" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">邮箱</span>
          <input v-model="form.email" class="ui-input" placeholder="请输入邮箱" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">来源渠道</span>
          <select v-model="form.source" class="ui-select">
            <option v-for="s in TALENT_SOURCES" :key="s" :value="s">{{ s }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">人才分组</span>
          <select v-model="form.groupId" class="ui-select">
            <option value="">未分组</option>
            <option v-for="g in store.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">简历附件</span>
          <span class="file-line">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="pickResume">选择文件</button>
            <span class="muted">{{ form.resumeFile || '未选择' }}</span>
          </span>
        </label>
        <div class="ui-field pv-span-2">
          <span class="ui-field__label">标签</span>
          <div class="chips">
            <button
              v-for="tag in store.tags"
              :key="tag"
              type="button"
              class="chip"
              :class="{ 'is-on': form.tags.includes(tag) }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
          <div class="chips-add">
            <input v-model="newTag" class="ui-input" placeholder="输入新标签后点添加" @keyup.enter="addNewTag" />
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="addNewTag">添加</button>
          </div>
        </div>
        <label class="ui-field pv-span-2">
          <span class="ui-field__label">备注</span>
          <textarea v-model="form.note" class="ui-textarea" rows="3" placeholder="补充说明（选填）"></textarea>
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveForm">保存</button>
      </template>
    </UiModal>

    <!-- 详情 -->
    <UiModal v-model="detailVisible" title="人才详情" size="lg">
      <template v-if="current">
        <div class="detail-title">
          {{ current.name }}
          <span class="muted detail-sub">{{ current.category }} · {{ current.years || '经验未填' }} · {{ current.position || '岗位未填' }}</span>
          <UiTag :text="current.status" style="margin-left: auto" />
        </div>
        <div class="ui-desc" style="margin-top: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value pv-num">{{ maskMobile(current.mobile) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">性别</div><div class="ui-desc__value">{{ current.gender || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">邮箱</div><div class="ui-desc__value">{{ current.email || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">城市</div><div class="ui-desc__value">{{ current.city || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">学历</div><div class="ui-desc__value">{{ current.education || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">院校 / 专业</div><div class="ui-desc__value">{{ current.school || '—' }}{{ current.major ? ' / ' + current.major : '' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">当前公司</div><div class="ui-desc__value">{{ current.company || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">当前岗位</div><div class="ui-desc__value">{{ current.position || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">期望薪资</div><div class="ui-desc__value">{{ current.expectSalary || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源渠道</div><div class="ui-desc__value">{{ current.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">人才分组</div><div class="ui-desc__value">{{ current.groupId ? groupName(current.groupId) : '未分组' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">入库时间</div><div class="ui-desc__value pv-num">{{ current.createdAt }}</div></div>
        </div>
        <div class="sec-title">标签</div>
        <div class="chips">
          <span v-for="tag in current.tags" :key="tag" class="ui-tag ui-tag--primary">{{ tag }}</span>
          <span v-if="!current.tags.length" class="muted">暂无标签</span>
        </div>
        <div class="sec-title">简历附件</div>
        <div class="file-line">
          <template v-if="current.resumeFile">
            {{ current.resumeFile }}
            <button type="button" class="ui-btn ui-btn--link" @click="toastInfo('正在打开简历预览')">预览</button>
          </template>
          <span v-else class="muted">未上传</span>
        </div>
        <div class="sec-title">备注</div>
        <div class="note-text">{{ current.note || '—' }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailVisible = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--default" @click="openMove([current.id])">移入分组</button>
        <button type="button" class="ui-btn ui-btn--default" @click="toggleArchive(current)">{{ current.status === '正常' ? '归档' : '恢复' }}</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="editFromDetail">编辑</button>
      </template>
    </UiModal>

    <!-- 移入分组 -->
    <UiModal v-model="moveVisible" title="移入分组">
      <div class="ui-field">
        <span class="ui-field__label">目标分组</span>
        <select v-model="moveGroup" class="ui-select">
          <option value="">未分组</option>
          <option v-for="g in store.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
      </div>
      <div class="muted" style="margin-top: 10px">将 {{ moveIds.length }} 位人才移入所选分组</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="moveVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveMove">确定</button>
      </template>
    </UiModal>

    <!-- 批量打标签 -->
    <UiModal v-model="tagVisible" title="批量打标签">
      <div class="ui-field">
        <span class="ui-field__label">选择标签</span>
        <div class="chips">
          <button
            v-for="tag in store.tags"
            :key="tag"
            type="button"
            class="chip"
            :class="{ 'is-on': batchTags.includes(tag) }"
            @click="toggleBatchTag(tag)"
          >
            {{ tag }}
          </button>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="tagVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveBatchTag">保存</button>
      </template>
    </UiModal>

    <!-- 导入 -->
    <UiModal v-model="importVisible" title="导入人才" size="lg">
      <div style="display: flex; align-items: center; justify-content: space-between">
        <span class="muted">仅支持 CSV（UTF-8），列头需与模板一致</span>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadTemplate">下载导入模板</button>
      </div>
      <div style="margin-top: 12px">
        <input ref="csvInput" type="file" accept=".csv,text/csv" style="display: none" @change="onCsvFile" />
        <button type="button" class="ui-btn ui-btn--default" @click="csvInput?.click()">选择 CSV 文件</button>
        <span v-if="importFileName" class="muted" style="margin-left: 8px">{{ importFileName }}</span>
      </div>
      <div v-if="importError" class="ui-alert ui-alert--error" style="margin-top: 12px">
        <span class="ui-alert__icon">!</span><span>{{ importError }}</span>
      </div>
      <template v-if="importRows.length">
        <div class="imp-summary">
          文件：{{ importFileName }} · 共 {{ importRows.length }} 行：
          <b>可导入 {{ importOkCount }}</b> · 重复 {{ importDupCount }} · 缺失/异常 {{ importBadCount }}
        </div>
        <div class="pv-table-wrap" style="margin-top: 8px; max-height: 280px; overflow-y: auto">
          <table class="ui-table">
            <thead><tr><th>姓名</th><th>手机号</th><th>人员类型</th><th>结果</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in importRows.slice(0, 20)" :key="i">
                <td>{{ r.name || '—' }}</td>
                <td class="pv-num">{{ r.mobile || '—' }}</td>
                <td>{{ r.category || '—' }}</td>
                <td :class="{ 'imp-bad': r.reason }">{{ r.reason || '可导入' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="importRows.length > 20" class="muted" style="margin-top: 6px; font-size: 12px">仅预览前 20 行</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!importOkCount" @click="doImport">确认导入 {{ importOkCount }} 条</button>
      </template>
    </UiModal>

    <!-- 删除确认 -->
    <UiModal v-model="confirmVisible" title="删除确认">
      <div>{{ confirmText }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmAction">删除</button>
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
import { toastOk, toastErr, toastInfo } from '@/utils/toast'
import {
  useTalentStore,
  TALENT_CATEGORIES,
  TALENT_SOURCES,
  TALENT_EDUCATIONS,
  TALENT_YEARS
} from '@/stores/talent'

const store = useTalentStore()

const draft = reactive({ kw: '', type: '', group: '', source: '', edu: '', status: 'active' })
const applied = reactive({ kw: '', type: '', group: '', source: '', edu: '', status: 'active' })
const page = ref(1)
const size = ref(10)
const selected = ref([])

const stats = computed(() => [
  { label: '在库人才', value: store.tally.active },
  { label: '候选人', value: store.tally.candidate },
  { label: '灵活用工', value: store.tally.flex },
  { label: '已归档', value: store.tally.archived }
])

const filtered = computed(() => {
  const f = applied
  const kw = f.kw.trim().toLowerCase()
  return store.talents.filter((t) => {
    if (f.status === 'active' && t.status !== '正常') return false
    if (f.status === 'archived' && t.status !== '已归档') return false
    if (f.type && t.category !== f.type) return false
    if (f.group === 'none' && t.groupId) return false
    if (f.group && f.group !== 'none' && t.groupId !== f.group) return false
    if (f.source && t.source !== f.source) return false
    if (f.edu && t.education !== f.edu) return false
    if (kw) {
      const hay = [t.name, t.mobile, t.company, t.position, t.email].join(' ').toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const pageRows = computed(() => {
  const start = (page.value - 1) * size.value
  return filtered.value.slice(start, start + size.value)
})

const allChecked = computed(() => pageRows.value.length > 0 && pageRows.value.every((t) => selected.value.includes(t.id)))

watch([filtered, size], () => {
  const pages = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > pages) page.value = pages
  selected.value = selected.value.filter((id) => store.talents.some((t) => t.id === id))
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}

function resetFilters() {
  Object.assign(draft, { kw: '', type: '', group: '', source: '', edu: '', status: 'active' })
  apply()
}

function groupName(id) {
  return store.groupById(id)?.name || '未分组'
}

function maskMobile(m) {
  return m ? m.slice(0, 3) + '****' + m.slice(7) : '—'
}

function toggleAll(e) {
  if (e.target.checked) {
    const ids = new Set(selected.value)
    pageRows.value.forEach((t) => ids.add(t.id))
    selected.value = [...ids]
  } else {
    const pageIds = pageRows.value.map((t) => t.id)
    selected.value = selected.value.filter((id) => !pageIds.includes(id))
  }
}

function toggleOne(id) {
  selected.value = selected.value.includes(id) ? selected.value.filter((x) => x !== id) : [...selected.value, id]
}

// ------- 表单 -------
const formVisible = ref(false)
const editing = ref(null)
const newTag = ref('')
const emptyForm = () => ({
  name: '', mobile: '', category: '候选人', gender: '', company: '', position: '',
  years: '', education: '', school: '', major: '', expectSalary: '', city: '',
  email: '', source: '手动录入', groupId: '', resumeFile: '', note: '', tags: []
})
const form = reactive(emptyForm())

function openForm(t) {
  editing.value = t || null
  Object.assign(form, emptyForm(), t ? { ...t, tags: [...t.tags] } : {})
  formVisible.value = true
}

function toggleTag(tag) {
  form.tags = form.tags.includes(tag) ? form.tags.filter((x) => x !== tag) : [...form.tags, tag]
}

function addNewTag() {
  const name = newTag.value.trim()
  if (!name) return
  if (name.length > 20) return toastErr('标签名称不能超过 20 个字符')
  if (!store.tags.includes(name)) store.addTag(name)
  if (!form.tags.includes(name)) form.tags.push(name)
  newTag.value = ''
}

function pickResume() {
  form.resumeFile = `${form.name || '人才'}-简历.pdf`
  toastInfo('简历文件已选择')
}

function saveForm() {
  if (!form.name.trim()) return toastErr('请输入姓名')
  if (!/^1\d{10}$/.test(form.mobile)) return toastErr('请输入正确的 11 位手机号')
  if (editing.value) {
    store.updateTalent(editing.value.id, { ...form, tags: [...form.tags] })
    toastOk('人才信息已更新')
  } else {
    store.addTalent({ ...form, tags: [...form.tags] })
    toastOk('人才已新增，列表已更新')
  }
  formVisible.value = false
  if (store.talents.length > 0 && !editing.value) page.value = 1
}

// ------- 详情 -------
const detailVisible = ref(false)
const current = ref(null)

function openDetail(t) {
  current.value = t
  detailVisible.value = true
}

function editFromDetail() {
  const t = current.value
  detailVisible.value = false
  openForm(t)
}

// ------- 归档 / 删除 -------
function toggleArchive(t) {
  const ids = [t.id]
  store.setStatus(ids, t.status === '正常' ? '已归档' : '正常')
  toastOk(t.status === '正常' ? `已将「${t.name}」归档` : `已恢复「${t.name}」`)
}

function batchArchive() {
  if (!selected.value.length) return
  const status = applied.status === 'archived' ? '正常' : '已归档'
  const n = selected.value.length
  store.setStatus(selected.value, status)
  toastOk(`已${status === '正常' ? '恢复' : '归档'} ${n} 位人才`)
  selected.value = []
}

const confirmVisible = ref(false)
const confirmText = ref('')
let confirmHandler = null

function askRemove(t) {
  confirmText.value = `确认删除「${t.name}」？删除后人才档案不可恢复。`
  confirmHandler = () => {
    store.removeTalents([t.id])
    selected.value = selected.value.filter((id) => id !== t.id)
    toastOk('人才已删除')
  }
  confirmVisible.value = true
}

function confirmAction() {
  confirmHandler?.()
  confirmVisible.value = false
}

// ------- 移入分组 -------
const moveVisible = ref(false)
const moveIds = ref([])
const moveGroup = ref('')

function openMove(ids) {
  moveIds.value = [...ids]
  moveGroup.value = ''
  moveVisible.value = true
}

function saveMove() {
  store.moveTalents(moveIds.value, moveGroup.value)
  toastOk(`已将 ${moveIds.value.length} 位人才移入「${moveGroup.value ? groupName(moveGroup.value) : '未分组'}」`)
  moveVisible.value = false
  selected.value = []
}

// ------- 批量打标签 -------
const tagVisible = ref(false)
const batchTags = ref([])

function openBatchTag() {
  batchTags.value = []
  tagVisible.value = true
}

function toggleBatchTag(tag) {
  batchTags.value = batchTags.value.includes(tag)
    ? batchTags.value.filter((x) => x !== tag)
    : [...batchTags.value, tag]
}

function saveBatchTag() {
  if (!batchTags.value.length) return toastErr('请选择至少一个标签')
  const ids = selected.value
  store.talents = store.talents.map((t) => (ids.includes(t.id) ? { ...t, tags: [...new Set([...t.tags, ...batchTags.value])] } : t))
  toastOk(`已为 ${ids.length} 位人才添加标签`)
  tagVisible.value = false
  selected.value = []
}

// ------- 导入 / 导出 -------
const CSV_HEADER = ['姓名', '手机号', '人员类型', '性别', '邮箱', '当前公司', '当前岗位', '工作年限', '最高学历', '毕业院校', '专业', '期望薪资', '城市', '来源渠道', '标签', '备注']
const importVisible = ref(false)
const csvInput = ref(null)
const importFileName = ref('')
const importError = ref('')
const importRows = ref([])

const importOkCount = computed(() => importRows.value.filter((r) => !r.reason).length)
const importDupCount = computed(() => importRows.value.filter((r) => r.reason && String(r.reason).includes('重复')).length)
const importBadCount = computed(() => importRows.value.filter((r) => r.reason && !String(r.reason).includes('重复')).length)

function openImport() {
  importFileName.value = ''
  importError.value = ''
  importRows.value = []
  importVisible.value = true
}

function downloadTemplate() {
  const blob = new Blob(['\ufeff' + CSV_HEADER.join(',') + '\r\n'], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = '人才库导入模板.csv'
  a.click()
}

function parseCsvLine(line) {
  const out = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ } else q = false
      } else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { out.push(cur); cur = '' } else cur += c
  }
  out.push(cur)
  return out
}

function onCsvFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  importFileName.value = file.name
  importError.value = ''
  importRows.value = []
  const reader = new FileReader()
  reader.onload = () => {
    const text = String(reader.result || '').replace(/^\ufeff/, '')
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
    if (!lines.length) { importError.value = '文件为空'; return }
    const header = parseCsvLine(lines.shift()).map((x) => x.trim())
    const idx = {}
    CSV_HEADER.forEach((h) => { idx[h] = header.indexOf(h) })
    if (idx['姓名'] < 0 || idx['手机号'] < 0 || idx['人员类型'] < 0) {
      importError.value = '列头缺少「姓名 / 手机号 / 人员类型」，请使用模板'
      return
    }
    const rows = lines.map((line) => {
      const cells = parseCsvLine(line)
      const cell = (name) => (idx[name] >= 0 ? (cells[idx[name]] || '').trim() : '')
      const rawTags = cell('标签')
      return {
        name: cell('姓名'), mobile: cell('手机号'), category: cell('人员类型'), gender: cell('性别'),
        email: cell('邮箱'), company: cell('当前公司'), position: cell('当前岗位'), years: cell('工作年限'),
        education: cell('最高学历'), school: cell('毕业院校'), major: cell('专业'), expectSalary: cell('期望薪资'),
        city: cell('城市'), source: cell('来源渠道') || '手动录入',
        tags: rawTags ? rawTags.split(/[|、,，]/).map((x) => x.trim()).filter(Boolean) : [],
        note: cell('备注'), reason: ''
      }
    })
    const seen = new Set()
    rows.forEach((r) => {
      if (!r.name || !r.mobile || !r.category) { r.reason = '必填项缺失，跳过'; return }
      if (!/^1\d{10}$/.test(r.mobile)) { r.reason = '手机号格式不正确，跳过'; return }
      if (!TALENT_CATEGORIES.includes(r.category)) { r.reason = '人员类型无效，跳过'; return }
      if (store.talents.some((t) => t.mobile === r.mobile)) { r.reason = '手机号已存在，跳过'; return }
      if (seen.has(r.mobile)) { r.reason = '文件内手机号重复，跳过'; return }
      seen.add(r.mobile)
    })
    importRows.value = rows
  }
  reader.readAsText(file, 'utf-8')
  e.target.value = ''
}

function doImport() {
  const okRows = importRows.value.filter((r) => !r.reason)
  if (!okRows.length) return toastErr('没有可导入的数据')
  okRows.forEach((r) => {
    const { reason, ...data } = r
    store.addTalent({
      ...data,
      position: data.position || '',
      resumeFile: '', note: data.note || '', gender: data.gender || '',
      education: data.education || '', school: data.school || '', major: data.major || '',
      years: data.years || '', expectSalary: data.expectSalary || '', email: data.email || ''
    })
  })
  importVisible.value = false
  toastOk(`已导入 ${okRows.length} 条人才数据`)
  page.value = 1
}

function exportCsv() {
  const header = ['姓名', '手机号', '人员类型', '性别', '邮箱', '当前公司', '当前岗位', '工作年限', '最高学历', '毕业院校', '专业', '期望薪资', '城市', '来源渠道', '标签', '备注']
  const rows = filtered.value.map((t) => [t.name, t.mobile, t.category, t.gender, t.email, t.company, t.position, t.years, t.education, t.school, t.major, t.expectSalary, t.city, t.source, t.tags.join('|'), t.note])
  const csv = '﻿' + [header, ...rows].map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `人才库-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
  toastOk(`已导出 ${rows.length} 条人才数据`)
}
</script>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}
.stat {
  padding: 16px 20px;
}
.tag-gap + .tag-gap {
  margin-left: 4px;
}
.detail-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}
.detail-sub {
  font-size: 12px;
  font-weight: 400;
}
.sec-title {
  margin: 18px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.85);
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip {
  padding: 2px 10px;
  border: 1px solid var(--border);
  border-radius: 9999px;
  background: #fff;
  color: rgba(0, 0, 0, 0.65);
  font-size: 12px;
  cursor: pointer;
}
.chip.is-on {
  border-color: var(--palette-primary-6);
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
}
.chips-add {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.file-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
}
.note-text {
  font-size: 12.5px;
  color: var(--foreground);
  line-height: 1.7;
}
.link-danger {
  color: var(--palette-error-6);
}
@media (max-width: 1100px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
