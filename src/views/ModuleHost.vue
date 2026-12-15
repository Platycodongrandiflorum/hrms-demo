<template>
  <div class="module-page">
    <nav class="ui-breadcrumb pv-crumbs">
      <template v-for="(item, idx) in trail" :key="idx">
        <span class="ui-breadcrumb__sep" v-if="idx">/</span>
        <span>{{ item }}</span>
      </template>
    </nav>
    <component :is="view" :key="route.params.module" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ModuleScaffold from '@/components/ModuleScaffold.vue'
import { breadcrumbOf } from '@/data/menu'
import { moduleViews } from './modules'

const route = useRoute()

const view = computed(() => moduleViews[route.params.module] || ModuleScaffold)
const trail = computed(() => breadcrumbOf(route.params.module, route.params.page))
</script>
