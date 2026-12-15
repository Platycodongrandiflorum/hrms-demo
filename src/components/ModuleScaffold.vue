<template>
  <div class="page" data-stub="true">
    <div class="page-head">
      <div>
        <h1 class="page-head__title">{{ title }}</h1>
      </div>
    </div>

    <div v-if="pages.length > 1" class="page-tabs">
      <button
        v-for="p in pages"
        :key="p.key"
        type="button"
        class="page-tab"
        :class="{ 'is-on': p.key === currentKey }"
        @click="go(p)"
      >
        {{ p.title }}
      </button>
    </div>

    <div class="card">
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16M9 13h6"/></svg>
        <span>暂无数据</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { findPage, pagePath, pagesOfModule } from '@/data/menu'

const route = useRoute()
const router = useRouter()

const moduleKey = computed(() => route.params.module)
const currentKey = computed(() => route.params.page)
const pages = computed(() => pagesOfModule(moduleKey.value))
const title = computed(() => {
  const found = findPage(moduleKey.value, currentKey.value)
  return found ? found.title : '页面'
})

function go(page) {
  router.push(pagePath(moduleKey.value, page.key))
}
</script>
