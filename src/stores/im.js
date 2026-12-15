import { defineStore } from 'pinia'

function nowText() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

function seedConversations() {
  return [
    {
      id: 'c3',
      type: 'single',
      peerId: 3,
      unread: 2,
      last: '合同续签的材料我下午发你',
      time: '14:26',
      pinned: false,
      muted: false,
      messages: [
        { from: 'other', senderId: 3, name: '李娜', text: '张老师，Q4 的绩效面评安排好了吗？', time: '14:20', status: 'sent' },
        { from: 'self', text: '已经排好了，明天上午开始', time: '14:22', status: 'sent' },
        { from: 'other', senderId: 3, name: '李娜', text: '合同续签的材料我下午发你', time: '14:26', status: 'sent' }
      ]
    },
    {
      id: 'c4',
      type: 'single',
      peerId: 4,
      unread: 1,
      last: '好的，我这边同步一下',
      time: '13:48',
      pinned: false,
      muted: false,
      messages: [
        { from: 'other', senderId: 4, name: '王芳', text: '12 月的社保增减员清单已经核对完了', time: '13:45', status: 'sent' },
        { from: 'self', text: '好的，我这边同步一下', time: '13:48', status: 'sent' }
      ]
    },
    {
      id: 'c1',
      type: 'single',
      peerId: 1,
      unread: 0,
      last: '设计稿已更新到最新版本',
      time: '11:20',
      pinned: false,
      muted: false,
      messages: [
        { from: 'other', senderId: 1, name: '陈嘉宁', text: '设计稿已更新到最新版本，麻烦帮忙看一下', time: '11:20', status: 'sent' }
      ]
    },
    {
      id: 'c8',
      type: 'single',
      peerId: 8,
      unread: 0,
      last: '收到，晚点看',
      time: '昨天',
      pinned: false,
      muted: false,
      messages: [
        { from: 'self', text: '后端接口文档有空帮忙确认一下', time: '昨天', status: 'sent' },
        { from: 'other', senderId: 8, name: '吴磊', text: '收到，晚点看', time: '昨天', status: 'sent' }
      ]
    },
    {
      id: 'g1',
      type: 'group',
      name: '部门群',
      memberIds: [3, 1, 7, 8, 26],
      ownerId: 3,
      unread: 0,
      last: '周会改到周四下午三点',
      time: '12:05',
      pinned: true,
      muted: false,
      notice: '本周周会改到周四 15:00，会议室 B-302。',
      messages: [
        { from: 'other', senderId: 3, name: '李娜', text: '本周周会材料请大家提前准备', time: '11:58', status: 'sent' },
        { from: 'other', senderId: 1, name: '陈嘉宁', text: '好的', time: '12:02', status: 'sent' },
        { from: 'other', senderId: 3, name: '李娜', text: '周会改到周四下午三点', time: '12:05', status: 'sent' }
      ]
    },
    {
      id: 'g2',
      type: 'group',
      name: '公司群',
      memberIds: [3, 4, 1, 7, 8, 16, 26],
      ownerId: 4,
      unread: 0,
      last: '通知：明天召开年度总结会',
      time: '昨天',
      pinned: false,
      muted: false,
      notice: '',
      messages: [
        { from: 'other', senderId: 4, name: '王芳', text: '通知：明天召开年度总结会，请各位准时参加', time: '昨天', status: 'sent' }
      ]
    },
    {
      id: 'g3',
      type: 'group',
      name: '项目协作群',
      memberIds: [1, 7, 8, 26],
      ownerId: 'me',
      unread: 0,
      last: '接口联调已完成',
      time: '12-12',
      pinned: false,
      muted: true,
      notice: '',
      messages: [
        { from: 'other', senderId: 7, name: '周杰', text: '接口联调已完成，可以开始测试了', time: '12-12', status: 'sent' }
      ]
    }
  ]
}

const REPLIES = ['收到，我稍后回复你', '好的，没问题', '我看一下，晚点同步', '明白，辛苦了']

export const useImStore = defineStore('im', {
  state: () => ({
    conversations: seedConversations(),
    activeId: 'c3',
    replyIndex: 0,
    offline: false
  }),
  getters: {
    conversationById: (state) => (id) => state.conversations.find((c) => c.id === id),
    groups: (state) => state.conversations.filter((c) => c.type === 'group'),
    totalUnread: (state) => state.conversations.reduce((n, c) => n + (c.muted ? 0 : c.unread), 0)
  },
  actions: {
    setOffline(v) {
      this.offline = !!v
    },
    setActive(id) {
      this.activeId = id
      this.markRead(id)
    },
    markRead(id) {
      const c = this.conversationById(id)
      if (c) c.unread = 0
    },
    sendMessage(id, text) {
      const c = this.conversationById(id)
      if (!c) return
      c.messages.push({ from: 'self', text, time: nowText(), status: this.offline ? 'failed' : 'sent' })
      c.last = text
      c.time = nowText()
    },
    receiveMessage(id, senderId, name, text) {
      const c = this.conversationById(id)
      if (!c) return
      c.messages.push({ from: 'other', senderId, name, text, time: nowText(), status: 'sent' })
      c.last = text
      c.time = nowText()
      if (this.activeId !== id && !c.muted) c.unread += 1
    },
    autoReply(id) {
      const c = this.conversationById(id)
      if (!c || c.type !== 'single' || this.offline) return
      const reply = REPLIES[this.replyIndex % REPLIES.length]
      this.replyIndex += 1
      this.receiveMessage(id, c.peerId, '', reply)
    },
    retryMessage(id, index) {
      const c = this.conversationById(id)
      const m = c && c.messages[index]
      if (!m) return false
      if (this.offline) return false
      m.status = 'sent'
      return true
    },
    ensureSingle(peerId) {
      const exist = this.conversations.find((c) => c.type === 'single' && c.peerId === Number(peerId))
      if (exist) return exist.id
      const c = {
        id: 'c_' + peerId + '_' + Date.now(),
        type: 'single',
        peerId: Number(peerId),
        unread: 0,
        last: '',
        time: '',
        pinned: false,
        muted: false,
        messages: []
      }
      this.conversations.unshift(c)
      return c.id
    },
    createGroup(name, memberIds) {
      const id = 'g_' + Date.now()
      this.conversations.unshift({
        id,
        type: 'group',
        name: name.trim(),
        memberIds: [...new Set(memberIds.map(Number))],
        ownerId: 'me',
        unread: 0,
        last: '群创建成功',
        time: nowText(),
        pinned: false,
        muted: false,
        notice: '',
        messages: [
          { from: 'other', name: '系统通知', text: `群聊「${name.trim()}」创建成功`, time: nowText(), status: 'sent' },
          { from: 'self', text: '大家好，欢迎加入', time: nowText(), status: 'sent' }
        ]
      })
      return id
    },
    updateGroup(id, patch) {
      const c = this.conversationById(id)
      if (c) Object.assign(c, patch)
    },
    removeConversation(id) {
      this.conversations = this.conversations.filter((c) => c.id !== id)
      if (this.activeId === id) this.activeId = this.conversations[0]?.id || ''
    }
  }
})
