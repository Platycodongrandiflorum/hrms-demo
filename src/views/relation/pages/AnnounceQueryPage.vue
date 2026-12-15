<template>
  <div>
    <PageHead title="公告查询" />
    <div class="rl-note" style="margin: -6px 0 12px">公告查询面向全体员工，展示已发布且未过期的公告；需员工确认已读的公告可点击「确认已读」</div>

    <div class="ui-card">
      <div class="pv-toolbar" style="padding: 14px 20px">
        <div class="pv-filters">
          <div class="pv-filter">
            <span class="pv-filter__label">标题</span>
            <input v-model="kw" class="ui-input pv-filter__ctrl" placeholder="输入公告标题" />
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">类别</span>
            <select v-model="cat" class="ui-select pv-filter__ctrl">
              <option value="">全部</option><option>通知</option><option>制度</option><option>活动</option><option>紧急</option><option>其他</option>
            </select>
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">发布时间起始</span>
            <input v-model="start" type="date" class="ui-input pv-filter__ctrl" />
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">发布时间截止</span>
            <input v-model="end" type="date" class="ui-input pv-filter__ctrl" />
          </div>
          <button type="button" class="ui-btn ui-btn--primary" @click="page = 1">查询</button>
          <button type="button" class="ui-btn ui-btn--text" @click="reset">重置</button>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>标题</th><th>类别</th><th>发布人</th><th>发布时间</th><th>已读状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="row in pageRows" :key="row.id">
              <td>
                <span v-if="row.pinned" class="ui-tag ui-tag--primary" style="margin-right: 6px">置顶</span>
                <button type="button" class="rl-link-strong" @click="openDetail(row)">{{ row.title }}</button>
                <div class="rl-ann-sub">{{ row.content.slice(0, 40) }}…</div>
              </td>
              <td>{{ row.cat }}</td>
              <td>{{ row.publisher }}</td>
              <td class="pv-num">{{ row.publishAt }}</td>
              <td>
                <span v-if="!row.needConfirm" class="ui-tag ui-tag--outline">不要求</span>
                <span v-else-if="rl.myReadIds.includes(row.id)" class="ui-tag ui-tag--success">已确认</span>
                <span v-else class="ui-tag ui-tag--warning">未确认</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(row)">查看</button>
                  <button v-if="row.needConfirm && !rl.myReadIds.includes(row.id)" type="button" class="ui-btn ui-btn--link" @click="confirmRead(row)">确认已读</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="6" class="pv-empty-cell">暂无匹配的公告</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailModal" :title="detail ? detail.title : '公告详情'" size="lg">
      <template v-if="detail">
        <div class="rl-detail-meta">
          <span>类别：{{ detail.cat }}</span>
          <span>发布人：{{ detail.publisher }}</span>
          <span>发布时间：{{ detail.publishAt }}</span>
          <span>接收人：全公司（128 人）</span>
          <span v-if="detail.expiry">过期：{{ detail.expiry }}</span>
          <span v-if="detail.needConfirm" class="ui-tag ui-tag--warning">需确认已读</span>
        </div>
        <div class="rl-detail-body">{{ detail.content }}</div>
      </template>
      <template #footer>
        <button v-if="detail && detail.needConfirm && !rl.myReadIds.includes(detail.id)" type="button" class="ui-btn ui-btn--primary" @click="confirmRead(detail)">确认已读</button>
        <button type="button" class="ui-btn ui-btn--default" @click="detail = null">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useRelationStore } from '@/stores/relation'
import { toastOk } from '@/utils/toast'

const rl = useRelationStore()
const kw = ref('')
const cat = ref('')
const start = ref('')
const end = ref('')
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  const k = kw.value.trim()
  return rl.announcements.filter((a) => {
    if (a.status !== '已发送') return false
    if (a.expiry && a.expiry < '2026-12-14') return false
    if (k && !a.title.includes(k)) return false
    if (cat.value && a.cat !== cat.value) return false
    const d = a.publishAt.slice(0, 10)
    if (start.value && d < start.value) return false
    if (end.value && d > end.value) return false
    return true
  })
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([kw, cat, start, end], () => { page.value = 1 })

function reset() {
  kw.value = ''
  cat.value = ''
  start.value = ''
  end.value = ''
  page.value = 1
}

const detail = ref(null)
const detailModal = computed({ get: () => !!detail.value, set: (v) => { if (!v) detail.value = null } })
function openDetail(row) {
  detail.value = row
}
async function confirmRead(row) {
  try {
    await ElMessageBox.confirm(`确认已读《${row.title}》？`, '确认已读', { confirmButtonText: '确认', cancelButtonText: '取消' })
    rl.markRead(row.id)
    toastOk('已确认阅读该公告')
  } catch { /* cancelled */ }
}
</script>
