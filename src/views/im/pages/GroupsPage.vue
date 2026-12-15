<template>
  <div class="im-page">
    <PageHead title="群聊">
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

    <div class="im-shell ui-card im-shell--groups">
      <aside class="im-side">
        <div class="im-side__search">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" />
          </svg>
          <input v-model="kw" placeholder="搜索群聊" />
        </div>

        <div class="im-side__group-head">
          <span>我的群聊</span>
          <em>{{ st.groups.length }}</em>
        </div>

        <div class="im-conv-list">
          <div v-if="!filtered.length" class="im-list-empty">
            {{ kw ? '没有匹配的群聊' : '还没有群聊，点击右上角发起群聊' }}
          </div>

          <button
            v-for="g in filtered"
            :key="g.id"
            type="button"
            class="im-conv"
            :class="{ 'is-on': g.id === selectedId }"
            @click="select(g.id)"
          >
            <span class="im-ava im-ava--group">群</span>
            <span class="im-conv__body">
              <span class="im-conv__top">
                <span class="im-conv__name">
                  {{ g.name }}
                  <span v-if="g.pinned" class="im-pin">置顶</span>
                </span>
                <span class="im-conv__time">{{ g.time }}</span>
              </span>
              <span class="im-conv__bottom">
                <span class="im-conv__preview">{{ g.memberIds.length + 1 }} 人 · {{ g.last || '暂无消息' }}</span>
                <span v-if="g.unread" class="im-unread">{{ g.unread }}</span>
                <span v-else-if="g.muted" class="im-muted-ico" title="免打扰">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M18 8a6 6 0 0 0-9.5-4.9M6 9v4l-2 4h13" /><path d="m3 3 18 18" />
                  </svg>
                </span>
              </span>
            </span>
          </button>
        </div>
      </aside>

      <ChatPanel
        :conversation-id="activeGroup ? activeGroup.id : ''"
        :show-members="showMembers"
        @update:show-members="showMembers = $event"
        @settings="settingsModal = true"
      />
    </div>

    <GroupModal v-model="groupModal" @created="onCreated" />
    <GroupSettingsModal
      v-model="settingsModal"
      :conversation-id="activeGroup ? activeGroup.id : ''"
      @disbanded="onDisbanded"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import ChatPanel from '../ChatPanel.vue'
import GroupModal from '../GroupModal.vue'
import GroupSettingsModal from '../GroupSettingsModal.vue'
import { useImStore } from '@/stores/im'
import { toastOk } from '@/utils/toast'

const st = useImStore()

const kw = ref('')
const groupModal = ref(false)
const settingsModal = ref(false)
const showMembers = ref(true)
const selectedId = ref('')

const filtered = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return st.groups.filter((g) => !q || g.name.toLowerCase().includes(q))
})
const activeGroup = computed(() => {
  const g = st.conversationById(selectedId.value)
  return g && g.type === 'group' ? g : null
})

function select(id) {
  selectedId.value = id
  st.setActive(id)
}
function onCreated(id) {
  selectedId.value = id
  st.setActive(id)
  showMembers.value = true
}
function onDisbanded() {
  const next = st.groups[0]
  selectedId.value = next ? next.id : ''
  if (next) st.setActive(next.id)
}
function toggleOffline() {
  const next = !st.offline
  st.setOffline(next)
  if (!next) toastOk('网络已恢复')
}

onMounted(() => {
  const current = st.conversationById(st.activeId)
  if (current && current.type === 'group') selectedId.value = current.id
  else if (st.groups.length) {
    selectedId.value = st.groups[0].id
    st.setActive(selectedId.value)
  }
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
