<template>
  <div>
    <div class="ui-card">
      <div class="pv-toolbar">
        <div class="pv-filters">
          <input v-model="kw" class="ui-input" style="width: 220px" placeholder="搜索问卷名称" />
          <select v-model="status" class="ui-select" style="width: 140px">
            <option value="">全部状态</option>
            <option value="active">进行中</option>
            <option value="draft">草稿</option>
            <option value="closed">已结束</option>
          </select>
          <button type="button" class="ui-btn ui-btn--text" @click="resetFilter">重置</button>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--default" @click="refresh">
            <SurveyIcon name="refresh" :size="14" />刷新
          </button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">
            <SurveyIcon name="plus" :size="14" />新建问卷
          </button>
        </div>
      </div>

      <div class="sv-summary">
        共 {{ st.surveys.length }} 份问卷 · 进行中 {{ activeCount }} 份 · 草稿 {{ draftCount }} 份 · 已结束 {{ closedCount }} 份
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 224px">问卷名称</th>
              <th style="width: 82px">状态</th>
              <th style="width: 108px">发放对象</th>
              <th style="width: 184px">回收进度</th>
              <th style="width: 176px">收集周期</th>
              <th style="width: 72px">创建人</th>
              <th style="width: 240px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in rows" :key="s.id">
              <td>
                <div class="pv-cell__main">{{ s.title }}</div>
                <div v-if="s.desc" class="pv-cell__sub sv-desc" :title="s.desc">{{ s.desc }}</div>
              </td>
              <td>
                <UiTag
                  :text="SURVEY_STATUS[s.status]"
                  :type="s.status === 'active' ? 'primary' : 'default'"
                  :class="{ 'sv-tag--closed': s.status === 'closed' }"
                />
              </td>
              <td>
                <span class="sv-scope" :class="{ 'sv-muted': s.status === 'draft' }">
                  {{ s.status === 'draft' ? '未发布' : s.scope || '全部员工' }}
                </span>
              </td>
              <td class="sv-progress-cell">
                <template v-if="s.status === 'draft' || !s.target">
                  <span class="sv-muted">未发布</span>
                </template>
                <template v-else>
                  <div class="sv-progress"><span class="sv-progress__bar" :style="{ width: pct(s) + '%' }"></span></div>
                  <span class="sv-progress__text">{{ s.collected }} / {{ s.target }} · {{ pct(s) }}%</span>
                </template>
              </td>
              <td>
                <span v-if="s.start && s.end" class="sv-num">{{ s.start }} ~ {{ s.end }}</span>
                <span v-else class="sv-muted">未设置</span>
              </td>
              <td>{{ s.owner }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="emit('edit', s.id)">编辑</button>
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="openPublish(s)">
                    {{ s.status === 'closed' ? '重新发布' : '发布' }}
                  </button>
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="emit('responses', s.id)">答卷明细</button>
                  <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="emit('dashboard', s.id)">数据看板</button>
                  <el-dropdown trigger="click" @command="(cmd) => onMore(cmd, s)">
                    <button type="button" class="ui-btn ui-btn--text ui-btn--sm sv-more-btn">
                      更多<SurveyIcon name="chevron-down" :size="12" />
                    </button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="delete" class="sv-drop-danger">删除问卷</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!filtered.length" class="pv-empty-cell">暂无匹配的问卷</div>
      </div>

      <UiPager :total="filtered.length" :page="page" :size="size" @update:page="page = $event" @update:size="onSize" />
    </div>

    <!-- 新建问卷 -->
    <UiModal v-model="createModal" title="新建问卷" size="lg">
      <div class="sv-form">
        <div class="sv-field sv-field--full">
          <label>问卷标题 <i>*</i></label>
          <input
            v-model="createForm.title"
            class="ui-input"
            maxlength="100"
            placeholder="请输入问卷标题"
            @keyup.enter="create"
          />
          <span class="sv-hint">最多 100 字</span>
        </div>
        <div class="sv-field sv-field--full">
          <label>问卷描述</label>
          <textarea
            v-model="createForm.desc"
            class="ui-input"
            rows="3"
            maxlength="300"
            placeholder="选填，向填写人说明问卷目的与注意事项"
          ></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="create">创建并进入编辑</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="deleteOpen"
      title="删除问卷"
      :text="deleteTarget ? `确定删除问卷「${deleteTarget.title}」？删除后不可恢复。` : ''"
      ok-text="确认删除"
      danger
      @confirm="confirmDelete"
    />

    <PublishModal v-model="publishOpen" :survey-id="publishingId" variant="list" />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import UiTag from '@/components/ui/UiTag.vue'
import SurveyIcon from './SurveyIcon.vue'
import PublishModal from './PublishModal.vue'
import { SURVEY_STATUS, useSurveyStore } from '@/stores/survey'
import { toastOk, toastWarn } from '@/utils/toast'

const emit = defineEmits(['responses', 'dashboard', 'edit'])
const st = useSurveyStore()

const kw = ref('')
const status = ref('')
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  const k = kw.value.trim()
  return st.surveys.filter((s) => {
    if (k && !s.title.includes(k)) return false
    if (status.value && s.status !== status.value) return false
    return true
  })
})
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const activeCount = computed(() => st.surveys.filter((s) => s.status === 'active').length)
const draftCount = computed(() => st.surveys.filter((s) => s.status === 'draft').length)
const closedCount = computed(() => st.surveys.filter((s) => s.status === 'closed').length)

watch([kw, status], () => {
  page.value = 1
})

function pct(s) {
  if (!s.target) return 0
  return Math.min(100, Math.round((s.collected / s.target) * 100))
}
function resetFilter() {
  kw.value = ''
  status.value = ''
}
function refresh() {
  toastOk('问卷列表已刷新')
}
function onSize(v) {
  size.value = v
  page.value = 1
}

const createModal = ref(false)
const createForm = reactive({ title: '', desc: '' })
function openCreate() {
  createForm.title = ''
  createForm.desc = ''
  createModal.value = true
}
function create() {
  if (!createForm.title.trim()) return toastWarn('请输入问卷标题')
  const id = st.createSurvey({
    title: createForm.title,
    desc: createForm.desc,
    owner: '王芳',
    type: '满意度调研',
    anonymous: true,
    minutes: 5
  })
  createModal.value = false
  toastOk('草稿已创建，正在进入编辑器')
  emit('edit', id)
}

const publishOpen = ref(false)
const publishingId = ref(null)
function openPublish(s) {
  publishingId.value = s.id
  publishOpen.value = true
}

const deleteOpen = ref(false)
const deleteTarget = ref(null)
function onMore(cmd, s) {
  if (cmd === 'delete') {
    deleteTarget.value = s
    deleteOpen.value = true
  }
}
function confirmDelete() {
  const target = deleteTarget.value
  if (!target) return
  st.removeSurvey(target.id)
  deleteTarget.value = null
  const maxPage = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > maxPage) page.value = maxPage
  toastOk(`问卷「${target.title}」已删除`)
}
</script>
