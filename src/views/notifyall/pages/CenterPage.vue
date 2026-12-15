<template>
  <div>
    <PageHead title="通知中心" />

    <div class="nt-layout">
      <aside class="nt-side">
        <div class="nt-side__group">
          <div class="nt-side__title">收件箱</div>
          <button
            v-for="v in views"
            :key="v.key"
            type="button"
            class="nt-side__item"
            :class="{ 'is-on': view === v.key && !activeCat }"
            @click="selectView(v.key)"
          >
            <span>{{ v.label }}</span><span class="nt-side__count">{{ viewCount(v.key) }}</span>
          </button>
        </div>
        <div class="nt-side__group">
          <div class="nt-side__title">按业务模块</div>
          <button
            v-for="c in cats"
            :key="c.key"
            type="button"
            class="nt-side__item"
            :class="{ 'is-on': activeCat === c.key }"
            @click="selectCat(c.key)"
          >
            <span>{{ c.key }}</span><span class="nt-side__count">{{ catCount(c.key) }}</span>
          </button>
        </div>
        <div class="nt-side__foot">通知只做提醒，业务处理请回到对应模块完成，避免两处状态不一致。</div>
      </aside>

      <section class="nt-main ui-card">
        <div class="nt-head">
          <div class="nt-head__row">
            <div class="nt-head__title">{{ headTitle }}</div>
            <span class="nt-head__sub">共 {{ filtered.length }} 条 · 未读 {{ unreadOfList }} 条</span>
            <div class="nt-head__act">
              <input v-model="kw" class="ui-input" style="width: 200px" placeholder="搜索标题 / 单据号" />
              <button type="button" class="ui-btn ui-btn--default" @click="showFilter = !showFilter">筛选<template v-if="filterNum"> ({{ filterNum }})</template></button>
              <button type="button" class="ui-btn ui-btn--default" @click="markPageRead">本页标为已读</button>
            </div>
          </div>
        </div>

        <div v-if="showFilter" class="nt-filters">
          <select v-model="priority" class="ui-select" style="width: 130px">
            <option value="">全部优先级</option><option>P0</option><option>P1</option><option>P2</option><option>P3</option>
          </select>
          <select v-model="readStatus" class="ui-select" style="width: 130px">
            <option value="">全部读取状态</option><option value="unread">仅未读</option><option value="read">仅已读</option>
          </select>
          <select v-model="timeRange" class="ui-select" style="width: 130px">
            <option value="">不限时间</option><option value="today">今天</option><option value="7">近 7 天</option><option value="30">近 30 天</option>
          </select>
          <button type="button" class="ui-btn ui-btn--text" @click="resetFilter">重置</button>
        </div>

        <div v-if="unreadTotal" class="nt-newbar">
          <span>有 {{ unreadTotal }} 条新通知</span>
          <button type="button" @click="selectView('pending')">查看</button>
        </div>

        <div v-for="g in groups" :key="g.day" class="nt-group">
          <div class="nt-group__head"><span>{{ g.day }}</span><span>{{ g.items.length }} 条</span></div>
          <div v-for="m in g.items" :key="m.id" class="nt-item">
            <span class="nt-item__dot" :class="{ 'is-read': m.read }"></span>
            <span class="nt-prio" :class="'nt-prio--' + m.priority">{{ m.priority }}</span>
            <div class="nt-item__body" style="cursor: pointer" @click="openDetail(m)">
              <div class="nt-item__title" :class="{ 'is-read': m.read }">
                {{ m.title }}
                <span v-if="m.tag" class="nt-tag-receipt">{{ m.tag }}</span>
              </div>
              <div class="nt-item__sub">{{ m.sub }}</div>
            </div>
            <div class="nt-item__right">
              <span class="nt-item__time">{{ m.time.slice(11) }}</span>
              <button v-if="view === 'archived'" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="st.restoreMessage(m.id)">恢复</button>
              <button v-else type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="go(m)">{{ m.action }}</button>
              <button v-if="view !== 'archived'" type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="st.archiveMessage(m.id)">归档</button>
            </div>
          </div>
        </div>

        <div v-if="!filtered.length" class="pv-empty-cell" style="padding: 60px 0">暂无匹配的通知</div>

        <div v-if="filtered.length > visible" class="nt-more">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="visible += 20">加载更早的 20 条</button>
          <span>已显示 {{ visible }} / {{ filtered.length }} 条</span>
        </div>
      </section>
    </div>

    <UiModal v-model="detailOpen" :title="current?.title || '通知详情'" size="lg">
      <template v-if="current">
        <div class="nc-detail-tags">
          <span class="nt-prio" :class="'nt-prio--' + current.priority">{{ current.priority }}</span>
          <span class="ui-tag ui-tag--outline">{{ current.cat }}</span>
          <span v-if="current.tag" class="ui-tag ui-tag--outline">{{ current.tag }}</span>
          <span class="ui-tag" :class="current.read ? '' : 'ui-tag--warning'">{{ current.read ? '已读' : '未读' }}</span>
        </div>
        <div class="ui-desc" style="margin-top: 14px">
          <div class="ui-desc__item"><div class="ui-desc__label">通知类型</div><div class="ui-desc__value">{{ current.cat }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">到达时间</div><div class="ui-desc__value pv-num">{{ current.time }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ current.sub }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ current.read ? '已读' : '未读' }}</div></div>
        </div>
        <div class="nc-detail-note">本页不承载业务操作。点击「去{{ current.action }}」将跳转到对应业务模块，处理进度以该模块为准。</div>
        <div class="nc-detail-more">
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="snooze">稍后提醒</button>
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="toggleUnread">{{ current.read ? '标为未读' : '标为已读' }}</button>
          <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="toggleArchive">{{ st.archivedIds.includes(current.id) ? '取消归档' : '归档' }}</button>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="go(current)">{{ current?.action || '知道了' }}</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastInfo, toastOk } from '@/utils/toast'
import { NOTIFY_CATEGORIES, useNotifyStore } from '@/stores/notify'
import { pagePath } from '@/data/menu'

const st = useNotifyStore()
const router = useRouter()
const views = [
  { key: 'pending', label: '待处理' },
  { key: 'all', label: '全部通知' },
  { key: 'announce', label: '公告提醒' },
  { key: 'system', label: '系统消息' },
  { key: 'archived', label: '已归档' }
]
const view = ref('all')
const activeCat = ref('')
const kw = ref('')
const priority = ref('')
const readStatus = ref('')
const showFilter = ref(false)
const timeRange = ref('')
const visible = ref(20)
const detailOpen = ref(false)
const current = ref(null)
const filterNum = computed(() => [priority.value, readStatus.value, timeRange.value].filter(Boolean).length)

const cats = NOTIFY_CATEGORIES

const inbox = computed(() => st.inboxMessages)
const archived = computed(() => st.messages.filter((m) => st.archivedIds.includes(m.id)))

function baseOf(key) {
  if (key === 'pending') return inbox.value.filter((m) => !m.read)
  if (key === 'archived') return archived.value
  if (key === 'announce') return inbox.value.filter((m) => m.cat === '公告')
  if (key === 'system') return inbox.value.filter((m) => m.cat === '系统')
  return inbox.value
}
function viewCount(key) {
  return baseOf(key).length
}
function catCount(key) {
  return inbox.value.filter((m) => m.cat === key).length
}

const base = computed(() => {
  if (activeCat.value) return inbox.value.filter((m) => m.cat === activeCat.value)
  return baseOf(view.value)
})
const filtered = computed(() => {
  const k = kw.value.trim()
  return base.value.filter((m) => {
    if (k && !m.title.includes(k) && !m.sub.includes(k)) return false
    if (priority.value && m.priority !== priority.value) return false
    if (readStatus.value === 'unread' && m.read) return false
    if (readStatus.value === 'read' && !m.read) return false
    if (timeRange.value) {
      const ts = new Date(m.time.replace(' ', 'T')).getTime()
      const end = new Date('2026-12-14T23:59:59').getTime()
      if (timeRange.value === 'today') {
        if (!m.time.startsWith('2026-12-14')) return false
      } else {
        if (ts < end - Number(timeRange.value) * 86400000) return false
      }
    }
    return true
  })
})
const unreadOfList = computed(() => filtered.value.filter((m) => !m.read).length)
const unreadTotal = computed(() => inbox.value.filter((m) => !m.read).length)
const headTitle = computed(() => {
  if (activeCat.value) return activeCat.value + '通知'
  return views.find((v) => v.key === view.value)?.label || '全部通知'
})

const groups = computed(() => {
  const seen = []
  const map = {}
  filtered.value.slice(0, visible.value).forEach((m) => {
    if (!map[m.day]) {
      map[m.day] = { day: m.day, items: [] }
      seen.push(m.day)
    }
    map[m.day].items.push(m)
  })
  return seen.map((d) => map[d])
})

function selectView(key) {
  view.value = key
  activeCat.value = ''
  visible.value = 20
}
function selectCat(key) {
  activeCat.value = key
  visible.value = 20
}
function resetFilter() {
  priority.value = ''
  readStatus.value = ''
  timeRange.value = ''
}
function go(m) {
  if (!m) return
  st.markRead(m.id)
  detailOpen.value = false
  router.push(pagePath(m.module, m.page))
}
function openDetail(m) {
  current.value = m
  detailOpen.value = true
  st.markRead(m.id)
}
function markPageRead() {
  const ids = filtered.value.slice(0, visible.value).map((m) => m.id)
  st.markManyRead(ids)
  toastOk('本页通知已标为已读')
}
function snooze() {
  detailOpen.value = false
  toastInfo('已设置稍后提醒：30 分钟后再次提示')
}
function toggleUnread() {
  if (!current.value) return
  if (current.value.read) st.markUnread(current.value.id)
  else st.markRead(current.value.id)
  toastOk(current.value.read ? '已标为未读' : '已标为已读')
}
function toggleArchive() {
  if (!current.value) return
  const archived = st.archivedIds.includes(current.value.id)
  if (archived) st.restoreMessage(current.value.id)
  else st.archiveMessage(current.value.id)
  toastOk(archived ? '已取消归档' : '已归档')
  detailOpen.value = false
}
</script>

<style scoped>
.nt-side__foot {
  margin-top: 16px;
  padding: 10px 12px;
  font-size: 12px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.45);
  background: #fafafa;
  border-radius: 6px;
}
.nc-detail-tags {
  display: flex;
  align-items: center;
  gap: 8px;
}
.nc-detail-note {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 6px;
  background: #f5f8ff;
  font-size: 12px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.6);
}
.nc-detail-more {
  margin-top: 12px;
  display: flex;
  gap: 6px;
}
</style>
