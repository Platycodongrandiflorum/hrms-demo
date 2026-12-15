<template>
  <div>
    <PageHead title="标签管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openForm()">新建标签</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">标签名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入标签名称" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>标签名称</th><th>使用人数</th><th style="width: 200px">操作</th></tr></thead>
          <tbody>
            <tr v-for="tag in pageRows" :key="tag">
              <td><span class="ui-tag ui-tag--primary">{{ tag }}</span></td>
              <td class="pv-num">{{ usage(tag) }} 人</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openForm(tag)">重命名</button>
                  <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemove(tag)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="3"><div class="pv-empty-cell">暂无标签</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formVisible" :title="editing ? '重命名标签' : '新建标签'">
      <div class="ui-field">
        <span class="ui-field__label ui-field__label--required">标签名称</span>
        <input v-model="name" class="ui-input" maxlength="20" placeholder="最多 20 个字符" />
      </div>
      <div class="muted" style="margin-top: 8px">最多 20 个字符，不可与现有标签重名。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveForm">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmVisible" title="删除标签">
      <div>确认删除标签「{{ pending }}」？删除后会同时从 {{ usage(pending) }} 位人才档案中移除。</div>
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

const filtered = computed(() => store.tags.filter((t) => !applied.kw || t.includes(applied.kw)))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([filtered, size], () => {
  const pages = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > pages) page.value = pages
})

function usage(tag) {
  return store.talents.filter((t) => t.tags.includes(tag)).length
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
const editing = ref('')
const name = ref('')

function openForm(tag) {
  editing.value = tag || ''
  name.value = tag || ''
  formVisible.value = true
}

function saveForm() {
  const v = name.value.trim()
  if (!v) return toastErr('请输入标签名称')
  if (v.length > 20) return toastErr('标签名称不能超过 20 个字符')
  if (store.tags.some((t) => t === v && t !== editing.value)) return toastErr('标签名称已存在')
  if (editing.value) {
    store.renameTag(editing.value, v)
    toastOk(`标签已重命名为「${v}」`)
  } else {
    store.addTag(v)
    toastOk(`已新建标签「${v}」`)
    page.value = 1
  }
  formVisible.value = false
}

const confirmVisible = ref(false)
const pending = ref('')

function askRemove(tag) {
  pending.value = tag
  confirmVisible.value = true
}

function doRemove() {
  const tag = pending.value
  store.removeTag(tag)
  toastOk(`标签「${tag}」已删除`)
  confirmVisible.value = false
}
</script>

<style scoped>
.link-danger {
  color: var(--palette-error-6);
}
</style>
