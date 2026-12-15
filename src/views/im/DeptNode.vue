<template>
  <div class="im-tree__dept">
    <button
      type="button"
      class="im-tree__row"
      :style="{ paddingLeft: 8 + depth * 16 + 'px' }"
      @click="open = !open"
    >
      <span class="im-tree__arrow" :class="{ 'is-open': open }">
        <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="m4 2 4 4-4 4" />
        </svg>
      </span>
      <span class="im-tree__folder">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      </span>
      <span class="im-tree__name">{{ node.name }}</span>
      <span class="im-tree__count">{{ employees.length }}</span>
    </button>

    <div v-show="open">
      <button
        v-for="p in employees"
        :key="p.id"
        type="button"
        class="im-tree__member"
        :class="{ 'is-on': Number(selectedId) === p.id }"
        :style="{ paddingLeft: 30 + depth * 16 + 'px' }"
        @click="emit('select', p)"
      >
        <span class="im-ava im-ava--s26" :class="gradOf(p.name)">{{ initialOf(p.name) }}</span>
        <span class="im-tree__member-name">{{ p.name }}</span>
        <span class="im-online" :class="{ 'is-off': p.id % 5 === 0 }"></span>
      </button>

      <DeptNode
        v-for="c in node.children"
        :key="c.name"
        :node="c"
        :selected-id="selectedId"
        :depth="depth + 1"
        @select="emit('select', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { gradOf, initialOf } from './avatar'

const props = defineProps({
  node: { type: Object, required: true },
  selectedId: { type: [Number, String], default: '' },
  depth: { type: Number, default: 0 }
})
const emit = defineEmits(['select'])

const people = usePeopleStore()
const open = ref(props.depth < 2)
const employees = computed(() =>
  people.employees.filter((e) => e.dept === props.node.name && e.status !== '离职')
)
</script>
