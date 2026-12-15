<template>
  <div class="node" :class="{ 'is-open': isOpen }">
    <div
      class="row"
      :class="{ 'is-current': hasActiveLeaf, 'is-parent-active': hasActiveLeaf && hasChildren, 'row--tagged': !!node.tag }"
      :title="node.n"
      @click="onClick"
    >
      <span v-if="node.icon" class="row__icon"><Icon :name="node.icon" /></span>
      <span v-if="depth > 0 && !node.icon" class="dot"></span>
      <span class="row__lbl">{{ node.n }}</span>
      <span v-if="node.tag" class="row__tag">{{ node.tag }}</span>
      <span v-if="hasChildren" class="row__chev" v-html="chevron"></span>
    </div>
    <div v-if="hasChildren" class="subs">
      <NavItem
        v-for="(child, idx) in node.children"
        :key="idx"
        :node="child"
        :inherited-module="moduleOf"
        :depth="depth + 1"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from './Icon.vue'
import { pagePath } from '@/data/menu'

defineOptions({ name: 'NavItem' })

const props = defineProps({
  node: { type: Object, required: true },
  inheritedModule: { type: String, default: '' },
  depth: { type: Number, default: 0 }
})

const route = useRoute()
const router = useRouter()

const chevron =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>'

const hasChildren = computed(() => Array.isArray(props.node.children) && props.node.children.length > 0)
const moduleOf = computed(() => props.node.m || props.inheritedModule || '')

function keyOf(node) {
  return node.p && node.p.length ? node.p.join('~') : node.n
}

function isLeafActive(node, inherited) {
  const module = node.m || inherited
  if (!module) return false
  if (hasChildrenOf(node)) return false
  return (
    route.name === 'module-page' &&
    route.params.module === module &&
    route.params.page === keyOf(node)
  )
}

function hasChildrenOf(node) {
  return Array.isArray(node.children) && node.children.length > 0
}

function containsActive(node, inherited) {
  const module = node.m || inherited
  if (isLeafActive(node, inherited)) return true
  if (Array.isArray(node.children)) {
    return node.children.some((child) => containsActive(child, module))
  }
  return false
}

const hasActiveLeaf = computed(() => containsActive(props.node, props.inheritedModule))
const isOpen = ref(props.node.children ? hasActiveLeaf.value : false)

watch(hasActiveLeaf, (value) => {
  if (value) isOpen.value = true
})

function onClick() {
  if (hasChildren.value) {
    isOpen.value = !isOpen.value
    return
  }
  if (!moduleOf.value) return
  router.push(pagePath(moduleOf.value, keyOf(props.node)))
}
</script>
