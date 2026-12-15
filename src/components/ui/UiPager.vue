<template>
  <div class="pv-pager">
    <span class="pv-pager__total">共 {{ total }} 条，第 {{ page }} / {{ pageCount }} 页</span>
    <div class="pv-pager__right">
      <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="page <= 1" @click="go(page - 1)">上一页</button>
      <button
        v-for="p in visiblePages"
        :key="p"
        type="button"
        class="ui-btn ui-btn--sm"
        :class="p === page ? 'ui-btn--primary' : 'ui-btn--default'"
        @click="go(p)"
      >
        {{ p }}
      </button>
      <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="page >= pageCount" @click="go(page + 1)">下一页</button>
      <select class="ui-select pv-pager__size" :value="size" @change="changeSize">
        <option :value="10">每页 10</option>
        <option :value="20">每页 20</option>
        <option :value="50">每页 50</option>
      </select>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  total: { type: Number, default: 0 },
  page: { type: Number, default: 1 },
  size: { type: Number, default: 10 }
})
const emit = defineEmits(['update:page', 'update:size'])

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.size)))

const visiblePages = computed(() => {
  const count = pageCount.value
  const cur = props.page
  let start = Math.max(1, cur - 2)
  const end = Math.min(count, start + 4)
  start = Math.max(1, end - 4)
  const out = []
  for (let i = start; i <= end; i++) out.push(i)
  return out
})

function go(p) {
  if (p < 1 || p > pageCount.value) return
  emit('update:page', p)
}

function changeSize(e) {
  emit('update:size', Number(e.target.value))
  emit('update:page', 1)
}
</script>
