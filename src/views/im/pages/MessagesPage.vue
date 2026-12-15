<template>
  <div class="im-page">
    <PageHead title="我的消息">
      <button
        type="button"
        class="ui-btn ui-btn--default"
        :class="{ 'im-net-btn--off': st.offline }"
        :title="st.offline ? '恢复网络连接' : '断开网络连接'"
        @click="toggleOffline"
      >
        <svg v-if="!st.offline" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M5 12.5a10 10 0 0 1 14 0M8 15.5a6 6 0 0 1 8 0M12 19h.01" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="m3 3 18 18M8 15.5a6 6 0 0 1 7-1M19 12.5a10 10 0 0 0-6.5-2.8M5 12.5a10 10 0 0 1 4-2.4M12 19h.01" />
        </svg>
        {{ st.offline ? '恢复网络' : '断开网络' }}
      </button>
      <button type="button" class="ui-btn ui-btn--default" @click="groupModal = true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
          <path d="M17 5v6M14 8h6" />
        </svg>
        发起群聊
      </button>
    </PageHead>

    <div v-if="st.offline" class="im-offline-bar">
      <span>网络连接已断开，消息发送将失败，可在消息气泡上点击「重试」；</span>
      <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toggleOffline">恢复连接</button>
    </div>

    <div class="im-shell ui-card">
      <aside class="im-side">
        <div class="im-side__search">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" />
          </svg>
          <input v-model="kw" placeholder="搜索会话 / 群聊" />
        </div>

        <div class="im-side__tabs">
          <button type="button" :class="{ 'is-on': tab === 'all' }" @click="tab = 'all'">
            全部 <em>{{ st.conversations.length }}</em>
          </button>
          <button type="button" :class="{ 'is-on': tab === 'unread' }" @click="tab = 'unread'">
            未读 <em>{{ unreadCount }}</em>
          </button>
        </div>

        <div class="im-conv-list">
          <div v-if="!filtered.length" class="im-list-empty">
            {{ kw ? '没有匹配的会话' : tab === 'unread' ? '没有未读消息' : '暂无会话' }}
          </div>

          <button
            v-for="c in filtered"
            :key="c.id"
            type="button"
            class="im-conv"
            :class="{ 'is-on': c.id === st.activeId }"
            @click="select(c.id)"
          >
            <span v-if="c.type === 'group'" class="im-ava im-ava--group">群</span>
            <span v-else class="im-ava" :class="gradOf(nameOf(c))">{{ initialOf(nameOf(c)) }}</span>

            <span class="im-conv__body">
              <span class="im-conv__top">
                <span class="im-conv__name">
                  {{ nameOf(c) }}
                  <span v-if="c.pinned" class="im-pin">置顶</span>
                </span>
                <span class="im-conv__time">{{ c.time }}</span>
              </span>
              <span class="im-conv__bottom">
                <span class="im-conv__preview">{{ c.last || '暂无消息' }}</span>
                <span v-if="c.unread" class="im-unread">{{ c.unread > 99 ? '99+' : c.unread }}</span>
                <span v-else-if="c.muted" class="im-muted-ico" title="免打扰">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M18 8a6 6 0 0 0-9.5-4.9M6 9v4l-2 4h13" /><path d="m3 3 18 18" />
                  </svg>
                </span>
              </span>
            </span>

            <span class="im-conv__del" title="删除会话" @click.stop="askDelete(c)">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
              </svg>
            </span>
          </button>
        </div>
      </aside>

      <ChatPanel
        :conversation-id="st.activeId"
        :show-members="showMembers"
        @update:show-members="showMembers = $event"
        @settings="openSettings"
      />
    </div>

    <GroupModal v-model="groupModal" @created="onCreated" />
    <GroupSettingsModal v-model="settingsModal" :conversation-id="st.activeId" @disbanded="showMembers = false" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import ChatPanel from '../ChatPanel.vue'
import GroupModal from '../GroupModal.vue'
import GroupSettingsModal from '../GroupSettingsModal.vue'
import { useImStore } from '@/stores/im'
import { usePeopleStore } from '@/stores/people'
import { toastOk } from '@/utils/toast'
import { gradOf, initialOf } from '../avatar'

const st = useImStore()
const people = usePeopleStore()

const kw = ref('')
const tab = ref('all')
const groupModal = ref(false)
const settingsModal = ref(false)
const showMembers = ref(false)

const unreadCount = computed(() => st.conversations.reduce((n, c) => n + (c.unread || 0), 0))
const filtered = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return [...st.conversations]
    .filter((c) => {
      const name = nameOf(c)
      if (tab.value === 'unread' && !c.unread) return false
      if (!q) return true
      return name.toLowerCase().includes(q) || (c.last || '').toLowerCase().includes(q)
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
})

function nameOf(c) {
  if (c.type === 'group') return c.name
  return people.employeeById(c.peerId)?.name || '企业成员'
}
function select(id) {
  st.setActive(id)
  showMembers.value = false
}
function onCreated(id) {
  st.setActive(id)
  showMembers.value = true
}
function openSettings() {
  if (!st.conversationById(st.activeId)) return
  settingsModal.value = true
}
async function askDelete(c) {
  const isGroup = c.type === 'group'
  try {
    await ElMessageBox.confirm(
      isGroup
        ? `删除群聊「${c.name}」后，群内历史消息将一并删除，且不可恢复。确定删除？`
        : `删除会话「${nameOf(c)}」仅移除你的本地会话记录，历史消息不可恢复。确定删除？`,
      isGroup ? '删除群聊' : '删除会话',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  st.removeConversation(c.id)
  if (showMembers.value && st.activeId !== c.id) showMembers.value = false
  toastOk('已删除')
}

function toggleOffline() {
  const next = !st.offline
  st.setOffline(next)
  if (!next) toastOk('网络已恢复')
}

onMounted(() => {
  if (!st.conversationById(st.activeId)) st.activeId = st.conversations[0]?.id || ''
})
</script>

<style scoped>
.im-offline-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding: 8px 12px;
  font-size: 12px;
  color: var(--palette-error-7, #b42318);
  background: var(--palette-error-1, #fef0f0);
  border: 1px solid var(--palette-error-3, #fda29b);
  border-radius: 8px;
}
.im-offline-bar .ui-btn {
  margin-left: auto;
  color: var(--palette-error-7, #b42318);
  border-color: var(--palette-error-3, #fda29b);
}
.im-net-btn--off {
  color: var(--palette-error-7, #b42318);
  border-color: var(--palette-error-3, #fda29b);
}
</style>
