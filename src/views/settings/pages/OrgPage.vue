<template>
  <div>
    <PageHead title="组织与权限" />

    <div class="st-tabs">
      <button v-for="t in tabs" :key="t.key" type="button" class="st-tab" :class="{ 'is-on': tab === t.key }" @click="tab = t.key">{{ t.label }}</button>
    </div>

    <DeptTab v-if="tab === 'dept'" />
    <PostTab v-else-if="tab === 'position'" />
    <UserTab v-else-if="tab === 'user'" />
    <RoleTab v-else-if="tab === 'role'" />
    <DataPermTab v-else />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import DeptTab from './org/DeptTab.vue'
import PostTab from './org/PostTab.vue'
import UserTab from './org/UserTab.vue'
import RoleTab from './org/RoleTab.vue'
import DataPermTab from './org/DataPermTab.vue'

const tabs = [
  { key: 'dept', label: '组织架构管理' },
  { key: 'position', label: '岗位管理' },
  { key: 'user', label: '用户管理' },
  { key: 'role', label: '角色管理' },
  { key: 'dperm', label: '数据权限' }
]
const tab = ref('dept')
</script>
