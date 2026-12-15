<template>
  <div>
    <PageHead title="人才分组">
      <button type="button" class="ui-btn ui-btn--primary" @click="openForm()">新建分组</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">分组名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入分组名称" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>分组名称</th>
              <th>人数</th>
              <th>说明</th>
              <th style="width: 240px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in pageRows" :key="g.id">
              <td class="pv-strong">{{ g.name }}</td>
              <td class="pv-num">{{ countOf(g.id) }} 人</td>
              <td class="muted">{{ g.desc || '—' }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="viewMembers(g.id)">查看成员</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openForm(g)">重命名</button>
                  <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemove(g)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="showUngrouped">
              <td class="muted">未分组</td>
              <td class="pv-num">{{ countOf(null) }} 人</td>
              <td class="muted">—</td>
              <td>
                <button type="button" class="ui-btn ui-btn--link" @click="viewMembers(null)">查看成员</button>
              </td>
            </tr>
            <tr v-if="!pageRows.length && !showUngrouped">
              <td colspan="4"><div class="pv-empty-cell">没有匹配的分组</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formVisible" :title="editing ? '重命名分组' : '新建分组'">
      <div class="ui-field">
        <span class="ui-field__label ui-field__label--required">分组名称</span>
        <input v-model="form.name" class="ui-input" maxlength="20" placeholder="请输入分组名称" />
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label">说明</span>
        <input v-model="form.desc" class="ui-input" maxlength="30" placeholder="选填，如「高优先级储备」" />
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveForm">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="membersVisible" :title="membersTitle" size="lg">
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>姓名</th><th>人员类型</th><th>当前公司 / 岗位</th><th>手机号</th></tr></thead>
          <tbody>
            <tr v-for="m in members" :key="m.id">
              <td class="pv-strong">{{ m.name }}</td>
              <td>{{ m.category }}</td>
              <td>{{ m.company || '—' }}<span v-if="m.position" class="muted"> · {{ m.position }}</span></td>
              <td class="pv-num">{{ m.mobile.slice(0, 3) + '****' + m.mobile.slice(7) }}</td>
            </tr>
            <tr v-if="!members.length"><td colspan="4"><div class="pv-empty-cell">该分组暂无成员</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="membersVisible = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmVisible" title="删除分组">
      <div>{{ confirmText }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doRemove">删除</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastErr } from '@/utils/toast'
import { useTalentStore } from '@/stores/talent'

const store = useTalentStore()
const draft = reactive({ kw: '' })
const applied = reactive({ kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() => store.groups.filter((g) => !applied.kw || g.name.includes(applied.kw)))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const showUngrouped = computed(() => !applied.kw)

watch([filtered, size], () => {
  const pages = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > pages) page.value = pages
})

function countOf(groupId) {
  return store.talents.filter((t) => (groupId ? t.groupId === groupId : !t.groupId) && t.status !== '已归档').length
}

function apply() {
  applied.kw = draft.kw
  page.value = 1
}

function resetFilters() {
  draft.kw = ''
  apply()
}

const formVisible = ref(false)
const editing = ref(null)
const form = reactive({ name: '', desc: '' })

function openForm(g) {
  editing.value = g || null
  form.name = g?.name || ''
  form.desc = g?.desc || ''
  formVisible.value = true
}

function saveForm() {
  const name = form.name.trim()
  if (!name) return toastErr('请输入分组名称')
  if (store.groups.some((g) => g.name === name && g.id !== editing.value?.id)) return toastErr('分组名称已存在')
  if (editing.value) {
    store.renameGroup(editing.value.id, { name, desc: form.desc })
    toastOk('分组已更新')
  } else {
    store.addGroup({ name, desc: form.desc })
    toastOk('分组已创建')
    page.value = 1
  }
  formVisible.value = false
}

const membersVisible = ref(false)
const membersTitle = ref('')
const members = ref([])

function viewMembers(groupId) {
  membersTitle.value = groupId ? `${store.groupById(groupId)?.name} · 成员` : '未分组 · 成员'
  members.value = store.talents.filter((t) => (groupId ? t.groupId === groupId : !t.groupId))
  membersVisible.value = true
}

const confirmVisible = ref(false)
const confirmText = ref('')
let pending = null

function askRemove(g) {
  const n = countOf(g.id)
  confirmText.value = n
    ? `该分组下还有 ${n} 位人才，删除后人才将变为「未分组」，人才档案不会被删除。`
    : `确认删除分组「${g.name}」？`
  pending = g
  confirmVisible.value = true
}

function doRemove() {
  store.removeGroup(pending.id)
  toastOk('分组已删除')
  confirmVisible.value = false
}
</script>

<style scoped>
.link-danger {
  color: var(--palette-error-6);
}
</style>
