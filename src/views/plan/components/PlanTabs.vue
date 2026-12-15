<template>
  <div class="ui-tabs" style="margin-bottom: 16px">
    <button
      type="button"
      class="ui-tabs__tab"
      :aria-selected="active === 'plans'"
      @click="emit('select', 'plans')"
    >
      我的服务方案
    </button>
    <button
      type="button"
      class="ui-tabs__tab"
      :aria-selected="active === 'charges'"
      @click="emit('select', 'charges')"
    >
      收费项字典
    </button>
  </div>
</template>

<script setup>
defineProps({
  active: { type: String, default: 'plans' }
})
const emit = defineEmits(['select'])
</script>
