import { defineStore } from 'pinia'
import { clearAllDemoData } from '@/utils/storage'

export const useAppStore = defineStore('app', {
  state: () => ({
    collapsed: false
  }),
  actions: {
    toggleCollapse() {
      this.collapsed = !this.collapsed
    },
    resetDemo() {
      clearAllDemoData()
      location.hash = ''
      location.reload()
    }
  }
})
