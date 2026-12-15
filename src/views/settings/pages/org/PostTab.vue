<template>
  <div class="st-card">
    <div class="st-card__head st-card__head--row">
      <div>
        <h3>岗位列表</h3>
        <p>岗位用于员工档案、招聘需求与任职信息关联</p>
      </div>
      <div class="st-card__act">
        <input v-model="kw" class="ui-input ui-input--sm" style="width: 200px" placeholder="搜索岗位名称" />
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openPos()">新增岗位</button>
      </div>
    </div>

    <div class="pv-table-wrap pv-table-wrap--fit">
      <table class="ui-table st-table st-table--post">
        <thead>
          <tr>
            <th style="width: 70px">ID</th>
            <th style="width: 22%">岗位名称</th>
            <th>岗位备注</th>
            <th style="width: 150px">创建时间</th>
            <th style="width: 130px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in rows" :key="p.id">
            <td class="pv-num">{{ p.id }}</td>
            <td class="pv-strong">{{ p.name }}</td>
            <td class="st-ellipsis" :title="p.remark || ''">{{ p.remark || '—' }}</td>
            <td class="pv-num">{{ p.createdAt }}</td>
            <td>
              <div class="pv-ops">
                <button type="button" class="ui-btn ui-btn--link" @click="openPos(p)">编辑</button>
                <button type="button" class="ui-btn ui-btn--link st-link-danger" @click="removePos(p)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="5" class="pv-empty-cell">
              <div class="ui-empty">
                <div class="ui-empty__title">没有符合条件的岗位</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
  </div>

  <UiModal v-model="posModal" :title="posForm.id ? '编辑岗位' : '新增岗位'">
    <div class="ui-field">
      <div class="ui-field__label ui-field__label--required">岗位名称</div>
      <input v-model="posForm.name" class="ui-input" maxlength="30" placeholder="请输入岗位名称" />
    </div>
    <div class="ui-field" style="margin-top: 14px">
      <div class="ui-field__label">岗位备注</div>
      <textarea v-model="posForm.remark" class="ui-textarea" rows="4" maxlength="200" placeholder="请输入岗位职责或备注说明（选填）"></textarea>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="posModal = false">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="savePos">保存</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useSettingsStore } from '@/stores/settings'
import { toastOk, toastWarn } from '@/utils/toast'

const st = useSettingsStore()
const kw = ref('')
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  const k = kw.value.trim()
  return st.positions.filter((p) => !k || p.name.includes(k) || (p.remark || '').includes(k))
})
const rows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([kw, size], () => {
  page.value = 1
})
watch(() => filtered.value.length, (len) => {
  const maxPage = Math.max(1, Math.ceil(len / size.value))
  if (page.value > maxPage) page.value = maxPage
})

const posModal = ref(false)
const posForm = reactive({ id: '', name: '', remark: '' })
function openPos(p) {
  Object.assign(posForm, p ? { id: p.id, name: p.name, remark: p.remark || '' } : { id: '', name: '', remark: '' })
  posModal.value = true
}
function savePos() {
  const name = posForm.name.trim()
  if (!name) return toastWarn('请填写岗位名称')
  if (st.positions.some((p) => p.name === name && p.id !== posForm.id)) return toastWarn('岗位名称已存在')
  st.savePosition({ ...posForm, name, remark: posForm.remark.trim() })
  posModal.value = false
  toastOk(posForm.id ? '岗位已更新' : '岗位已添加')
}
async function removePos(p) {
  try {
    await ElMessageBox.confirm(`确定删除岗位「${p.name}」吗？删除后不可恢复。`, '删除岗位', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    st.removePosition(p.id)
    toastOk('岗位已删除')
  } catch { /* cancelled */ }
}
</script>
