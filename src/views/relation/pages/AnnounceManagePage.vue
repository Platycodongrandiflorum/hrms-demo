<template>
  <div>
    <PageHead title="公告管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openEdit()">+ 创建公告</button>
    </PageHead>

    <div class="ui-card">
      <div class="pv-toolbar" style="padding: 14px 20px">
        <div class="pv-filters">
          <div class="pv-filter">
            <span class="pv-filter__label">标题</span>
            <input v-model="kw" class="ui-input pv-filter__ctrl" placeholder="输入公告标题" />
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">状态</span>
            <select v-model="status" class="ui-select pv-filter__ctrl">
              <option value="">全部状态</option><option>已发送</option><option>已撤回</option><option>草稿</option>
            </select>
          </div>
          <button type="button" class="ui-btn ui-btn--primary" @click="page = 1">查询</button>
          <button type="button" class="ui-btn ui-btn--text" @click="reset">重置</button>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>标题</th><th>类别</th><th>发布人</th><th>发布时间</th><th>阅读情况</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="row in pageRows" :key="row.id">
              <td>
                <div class="pv-strong"><span v-if="row.pinned" class="ui-tag ui-tag--primary" style="margin-right: 6px">置顶</span>{{ row.title }}</div>
                <div class="rl-ann-sub">接收人：全公司（128 人）</div>
              </td>
              <td>{{ row.cat }}</td>
              <td>{{ row.publisher }}</td>
              <td class="pv-num">{{ row.publishAt }}</td>
              <td class="pv-num">
                <template v-if="row.status === '已发送'"><span class="pv-num">{{ row.readCount }} 已读 / {{ row.total - row.readCount }} 未读</span></template>
                <span v-else class="ui-tag ui-tag--outline">未发布</span>
              </td>
              <td><UiTag :text="row.status" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="detail = row">查看</button>
                  <template v-if="row.status === '已发送'">
                    <button type="button" class="ui-btn ui-btn--link" @click="withdraw(row)">撤回</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="remove(row)">删除</button>
                  </template>
                  <template v-else>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(row)">编辑</button>
                    <button v-if="row.status === '草稿'" type="button" class="ui-btn ui-btn--link" @click="publish(row)">发布</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="remove(row)">删除</button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="7" class="pv-empty-cell">暂无匹配的公告</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailModal" title="公告详情" size="lg">
      <template v-if="detail">
        <div class="rl-detail-meta">
          <span>类别：{{ detail.cat }}</span>
          <span>发布人：{{ detail.publisher }}</span>
          <span>接收人：全公司（128 人）</span>
          <span>发布时间：{{ detail.publishAt }}</span>
          <span>状态：{{ detail.status }}</span>
          <span v-if="detail.expiry">过期：{{ detail.expiry }}</span>
          <span v-if="detail.needConfirm" class="ui-tag ui-tag--warning">需确认已读</span>
        </div>
        <div class="rl-detail-body">{{ detail.content }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detail = null">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="editModal" :title="form.id ? '编辑公告' : '创建公告'" size="lg">
      <div class="rl-form-grid">
        <div class="ui-field ui-field--full">
          <div class="ui-field__label ui-field__label--required">公告标题</div>
          <input v-model="form.title" class="ui-input" placeholder="请输入公告标题" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">类别</div>
          <select v-model="form.cat" class="ui-select"><option>通知</option><option>制度</option><option>活动</option><option>紧急</option><option>其他</option></select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">公告接收人</div>
          <select v-model="form.recipient" class="ui-select">
            <option>全公司（128 人）</option><option>管理层（12 人）</option><option>产品中心（36 人）</option><option>行政部（8 人）</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">发布人</div>
          <input class="ui-input" value="人力资源部" disabled />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">过期时间（选填）</div>
          <input v-model="form.expiry" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">置顶</div>
          <label class="ui-check" style="margin-top: 8px">
            <input v-model="form.pinned" type="checkbox" />
            <span class="ui-check__box"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg></span>
            <span style="margin-left: 8px; font-size: 13px">在公告列表顶部展示</span>
          </label>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">需员工确认已读</div>
          <label class="ui-check" style="margin-top: 8px">
            <input v-model="form.needConfirm" type="checkbox" />
            <span class="ui-check__box"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg></span>
            <span style="margin-left: 8px; font-size: 13px">员工需点击「确认已读」</span>
          </label>
        </div>
        <div class="ui-field ui-field--full">
          <div class="ui-field__label ui-field__label--required">公告正文</div>
          <textarea v-model="form.content" class="ui-textarea" rows="6" placeholder="请输入公告正文"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="editModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--default" @click="save('草稿')">保存草稿</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save('已发送')">立即发布</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useRelationStore } from '@/stores/relation'
import { toastOk, toastWarn } from '@/utils/toast'

const rl = useRelationStore()
const kw = ref('')
const status = ref('')
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  const k = kw.value.trim()
  return rl.announcements.filter((a) => (!status.value || a.status === status.value) && (!k || a.title.includes(k)))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([kw, status], () => { page.value = 1 })
function reset() {
  kw.value = ''
  status.value = ''
  page.value = 1
}

const detail = ref(null)
const detailModal = computed({ get: () => !!detail.value, set: (v) => { if (!v) detail.value = null } })

const editModal = ref(false)
const form = reactive({})
function openEdit(row) {
  Object.assign(form, row
    ? { ...row }
    : { id: '', title: '', cat: '通知', recipient: '全公司（128 人）', expiry: '', pinned: false, needConfirm: true, content: '' })
  editModal.value = true
}
function save(nextStatus) {
  if (!form.title.trim()) return toastWarn('请填写公告标题')
  if (!form.content.trim()) return toastWarn('请填写公告正文')
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  rl.saveAnnouncement({
    ...form,
    publisher: form.publisher || '人力资源部',
    status: nextStatus,
    publishAt: nextStatus === '已发送' ? time : form.publishAt || time,
    readCount: nextStatus === '已发送' ? form.readCount || 0 : form.readCount || 0
  })
  editModal.value = false
  toastOk(nextStatus === '已发送' ? '公告已发布' : '草稿已保存')
}
async function withdraw(row) {
  try {
    await ElMessageBox.confirm(`确定撤回公告「${row.title}」吗？撤回后员工不可再查看。`, '撤回公告', { confirmButtonText: '确认撤回', cancelButtonText: '取消', type: 'warning' })
    rl.withdrawAnnouncement(row.id)
    toastOk('公告已撤回')
  } catch { /* cancelled */ }
}
async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定删除公告「${row.title}」吗？`, '删除公告', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    rl.removeAnnouncement(row.id)
    toastOk('公告已删除')
  } catch { /* cancelled */ }
}
function publish(row) {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  row.status = '已发送'
  row.publishAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  toastOk('公告已发布')
}
</script>
