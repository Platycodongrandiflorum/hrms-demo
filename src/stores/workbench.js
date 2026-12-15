import { defineStore } from 'pinia'

function seedWorkbench() {
  return {
    groups: [
      { id: 'g1', name: '默认分组' },
      { id: 'g2', name: '项目开发' },
      { id: 'g3', name: '学习成长' }
    ],
    items: [
      { id: 'i1', content: '完成审批模块PRD文档评审', type: 'todo', important: true, urgent: true, startDate: '2026-12-07', endDate: '2026-12-09', groupId: 'g1', completed: false },
      { id: 'i2', content: '修复流程图显示问题', type: 'todo', important: true, urgent: false, startDate: '2026-12-08', endDate: '2026-12-10', groupId: 'g1', completed: false },
      { id: 'i3', content: '搭建工作汇报模块页面', type: 'plan', important: true, urgent: false, startDate: '2026-12-10', endDate: '2026-12-15', groupId: 'g2', completed: false },
      { id: 'i4', content: '学习 React Hooks 进阶用法', type: 'plan', important: false, urgent: false, startDate: '2026-12-08', endDate: '2026-12-20', groupId: 'g3', completed: false },
      { id: 'i5', content: '设计系统规范文档V2', type: 'project', important: true, urgent: true, startDate: '2026-12-01', endDate: '2026-12-31', groupId: 'g2', completed: false },
      { id: 'i6', content: '参加部门周例会', type: 'todo', important: false, urgent: true, startDate: '2026-12-08', endDate: '2026-12-08', groupId: 'g1', completed: false },
      { id: 'i7', content: '接口联调完成', type: 'todo', important: true, urgent: false, startDate: '2026-12-05', endDate: '2026-12-06', groupId: 'g1', completed: true },
      { id: 'i8', content: '数据库表结构设计评审', type: 'project', important: true, urgent: true, startDate: '2026-11-25', endDate: '2026-12-05', groupId: 'g2', completed: true }
    ],
    nextItemId: 100,
    nextGroupId: 100
  }
}

export const useWorkbenchStore = defineStore('workbench', {
  state: () => seedWorkbench(),
  getters: {
    groupName: (state) => (id) => state.groups.find((g) => g.id === id)?.name || '',
    groupCount: (state) => (id) => state.items.filter((i) => i.groupId === id).length
  },
  actions: {
    addItem(payload) {
      const id = `i${this.nextItemId++}`
      this.items.push({ id, completed: false, ...payload })
      return id
    },
    updateItem(id, patch) {
      const item = this.items.find((i) => i.id === id)
      if (item) Object.assign(item, patch)
    },
    toggleItem(id) {
      const item = this.items.find((i) => i.id === id)
      if (item) item.completed = !item.completed
      return item?.completed
    },
    removeItem(id) {
      this.items = this.items.filter((i) => i.id !== id)
    },
    addGroup(name) {
      const id = `g${this.nextGroupId++}`
      this.groups.push({ id, name })
      return id
    },
    renameGroup(id, name) {
      const group = this.groups.find((g) => g.id === id)
      if (group) group.name = name
    },
    removeGroup(id) {
      this.groups = this.groups.filter((g) => g.id !== id)
    }
  }
})
