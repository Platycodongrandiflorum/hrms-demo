<template>
  <div class="im-chat">
    <div v-if="!conversation" class="im-chat-empty">
      <div class="im-chat-empty__icon">💬</div>
      <p>选择一个会话开始聊天</p>
    </div>

    <template v-else>
      <div class="im-chat__main">
        <div class="im-chat-head">
          <div class="im-chat-head__left">
            <span v-if="isGroup" class="im-ava im-ava--group">群</span>
            <span v-else class="im-ava" :class="gradOf(peerName)">{{ initialOf(peerName) }}</span>
            <div class="im-chat-head__info">
              <div class="im-chat-head__name">
                {{ title }}
                <span v-if="conversation.muted" class="im-tag im-tag--muted">免打扰</span>
                <span v-if="conversation.pinned" class="im-tag im-tag--pin">置顶</span>
              </div>
              <div class="im-chat-head__meta">
                <template v-if="isGroup">{{ memberCount }} 人 · 群主 {{ ownerName }}</template>
                <template v-else>
                  <span class="im-online" :class="{ 'is-off': !peerOnline }"></span>
                  {{ peer ? peer.position + ' · ' + peer.dept : '企业成员' }}
                </template>
              </div>
            </div>
          </div>
          <div class="im-chat-head__tools">
            <button type="button" class="im-icon-btn" title="语音通话" @click="notReady('语音通话')">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M6.5 3.5 9 4l1 4-2 1.5a12 12 0 0 0 6.5 6.5L16 14l4 1 .5 2.5A2.5 2.5 0 0 1 18 20.5C10 20.5 3.5 14 3.5 6A2.5 2.5 0 0 1 6.5 3.5Z" />
              </svg>
            </button>
            <button type="button" class="im-icon-btn" title="视频通话" @click="notReady('视频通话')">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="3" y="6" width="12" height="12" rx="2" />
                <path d="m15 11 6-3v8l-6-3" />
              </svg>
            </button>
            <button v-if="isGroup" type="button" class="im-icon-btn" title="群设置" @click="emit('settings')">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="5" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="12" cy="19" r="1.4" />
              </svg>
            </button>
            <button type="button" class="im-icon-btn" title="会话信息" @click="toggleMembers">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="9" /><path d="M12 10.5v6M12 7.4v.2" />
              </svg>
            </button>
          </div>
        </div>

        <div v-if="isGroup && conversation.notice" class="im-notice">
          <b>群公告</b>
          <span>{{ conversation.notice }}</span>
        </div>

        <div ref="msgArea" class="im-msg-area">
          <div class="im-date-sep"><span>今天</span></div>

          <template v-for="(m, i) in conversation.messages" :key="i">
            <div v-if="m.name === '系统通知'" class="im-sysmsg">{{ m.text }}</div>
            <div v-else class="im-msg" :class="{ 'im-msg--self': m.from === 'self' }">
              <span
                v-if="m.from !== 'self'"
                class="im-ava im-ava--s36"
                :class="gradOf(nameOf(m))"
              >{{ initialOf(nameOf(m)) }}</span>
              <div class="im-msg__box">
                <div v-if="m.from !== 'self' && isGroup" class="im-msg__sender">{{ nameOf(m) }}</div>
                <div class="im-bubble">{{ m.text }}</div>
                <div class="im-msg__status" :class="{ 'is-fail': m.status === 'failed' }">
                  <span>{{ m.time }}</span>
                  <template v-if="m.status === 'failed'">
                    <span>发送失败</span>
                    <button type="button" @click="retry(conversation.id, i)">重试</button>
                  </template>
                  <span v-else-if="m.from === 'self'">已发送</span>
                </div>
              </div>
              <span
                v-if="m.from === 'self'"
                class="im-ava im-ava--s36"
                :class="gradOf(myName)"
              >{{ initialOf(myName) }}</span>
            </div>
          </template>

          <div v-if="!conversation.messages.length" class="im-chat-hint">
            <p>还没有消息，发个招呼开始聊天吧</p>
          </div>
        </div>

        <div class="im-composer">
          <div class="im-composer__tools">
            <button
              v-for="e in EMOJIS"
              :key="e"
              type="button"
              class="im-emoji"
              :title="'插入表情 ' + e"
              @click="draft += e"
            >{{ e }}</button>
            <span class="im-composer__divider"></span>
            <button type="button" class="im-tool" title="发送图片" @click="notReady('图片消息')">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4 17 5-5 4 4 3-2 4 4" />
              </svg>
              图片
            </button>
            <button type="button" class="im-tool" title="发送文件" @click="notReady('文件消息')">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5" />
              </svg>
              文件
            </button>
            <button type="button" class="im-tool" title="语音消息" @click="notReady('语音消息')">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
              </svg>
              语音
            </button>
          </div>
          <textarea
            ref="inputEl"
            v-model="draft"
            class="im-input"
            rows="3"
            placeholder="输入消息，Enter 发送"
            @keydown.enter.exact.prevent="send"
          ></textarea>
          <div class="im-composer__bottom">
            <span v-if="st.offline" class="im-offline-tip">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="m3 3 18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.6M19 13a10 10 0 0 0-5-2.6" />
              </svg>
              离线：发送将失败
            </span>
            <span v-else class="im-composer__hint">Enter 发送 · Shift + Enter 换行</span>
            <button type="button" class="ui-btn ui-btn--primary" @click="send">发送</button>
          </div>
        </div>
      </div>

      <aside v-if="showMembers && isGroup" class="im-members">
        <div class="im-members__head">
          <b>群成员</b>
          <span>{{ memberCount }}</span>
          <button type="button" class="im-members__close" title="收起" @click="emit('update:showMembers', false)">×</button>
        </div>
        <div class="im-members__list">
          <div class="im-member">
            <span class="im-ava im-ava--s32" :class="gradOf('我')">我</span>
            <div class="im-member__info">
              <div class="im-member__name">
                我
                <span v-if="iAmOwner" class="im-tag im-tag--owner">群主</span>
              </div>
              <div class="im-member__sub">{{ myDept }}</div>
            </div>
            <span class="im-online"></span>
          </div>
          <div v-for="p in members" :key="p.id" class="im-member">
            <span class="im-ava im-ava--s32" :class="gradOf(p.name)">{{ initialOf(p.name) }}</span>
            <div class="im-member__info">
              <div class="im-member__name">
                {{ p.name }}
                <span v-if="String(p.id) === String(conversation.ownerId)" class="im-tag im-tag--owner">群主</span>
              </div>
              <div class="im-member__sub">{{ p.position }} · {{ p.dept }}</div>
            </div>
            <span class="im-online" :class="{ 'is-off': !onlineOf(p) }"></span>
          </div>
        </div>
      </aside>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useImStore } from '@/stores/im'
import { usePeopleStore } from '@/stores/people'
import { useAuthStore } from '@/stores/auth'
import { toastInfo, toastWarn } from '@/utils/toast'
import { gradOf, initialOf } from './avatar'

const props = defineProps({
  conversationId: { type: String, default: '' },
  showMembers: { type: Boolean, default: false }
})
const emit = defineEmits(['settings', 'update:showMembers'])

const st = useImStore()
const people = usePeopleStore()
const auth = useAuthStore()

const EMOJIS = ['😀', '😄', '👍', '🎉', '🙏', '❤️']
const myName = computed(() => '我')
const myDept = computed(() => auth.roleName || '公司成员')

const conversation = computed(() => st.conversationById(props.conversationId))
const isGroup = computed(() => conversation.value?.type === 'group')
const peer = computed(() =>
  !isGroup.value && conversation.value ? people.employeeById(conversation.value.peerId) : null
)
const peerName = computed(() => peer.value?.name || '企业成员')
const peerOnline = computed(() => (peer.value ? onlineOf(peer.value) : false))
const title = computed(() => (isGroup.value ? conversation.value?.name : peerName.value))
const members = computed(() => {
  if (!isGroup.value) return []
  const ids = (conversation.value?.memberIds || []).map(Number)
  return people.employees.filter((e) => ids.includes(e.id))
})
const memberCount = computed(() => members.value.length + 1)
const iAmOwner = computed(() => conversation.value?.ownerId === 'me')
const ownerName = computed(() => {
  if (iAmOwner.value) return myName.value
  return people.employeeById(conversation.value?.ownerId)?.name || '—'
})

const draft = ref('')
const msgArea = ref(null)
const inputEl = ref(null)

function onlineOf(p) {
  return p.status !== '离职' && p.id % 5 !== 0
}
function nameOf(m) {
  if (m.from === 'self') return myName.value
  if (isGroup.value) return m.name || people.employeeById(m.senderId)?.name || '企业成员'
  return peerName.value
}
function scrollBottom() {
  nextTick(() => {
    if (msgArea.value) msgArea.value.scrollTop = msgArea.value.scrollHeight
  })
}
watch(
  () => props.conversationId,
  () => {
    draft.value = ''
    scrollBottom()
    nextTick(() => inputEl.value?.focus())
  }
)
watch(() => conversation.value?.messages.length, scrollBottom)
onMounted(scrollBottom)

function send() {
  const text = draft.value.trim()
  if (!text) return toastWarn('请输入消息内容')
  st.sendMessage(props.conversationId, text)
  draft.value = ''
  scrollBottom()
  if (st.offline) toastWarn('发送失败：网络连接已断开')
  const c = conversation.value
  if (c && c.type === 'single' && !st.offline) {
    setTimeout(() => {
      if (!st.offline && st.conversationById(props.conversationId)) st.autoReply(props.conversationId)
    }, 1100)
  }
}
function retry(id, index) {
  if (!st.retryMessage(id, index)) toastWarn('仍处于离线状态，请先恢复连接')
}
function notReady(name) {
  toastInfo(`该功能暂未开通${name}`)
}
function toggleMembers() {
  if (!isGroup.value) return notReady('成员信息')
  emit('update:showMembers', !props.showMembers)
}

defineExpose({ scrollBottom })
</script>

<style scoped>
.im-offline-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  color: var(--palette-error-7, #b42318);
  background: var(--palette-error-1, #fef0f0);
}
</style>
