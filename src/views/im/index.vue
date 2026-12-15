<template>
  <component :is="page" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import './im.css'
import MessagesPage from './pages/MessagesPage.vue'
import ContactsPage from './pages/ContactsPage.vue'
import GroupsPage from './pages/GroupsPage.vue'

const route = useRoute()
const MAP = {
  我的消息: MessagesPage,
  通讯录: ContactsPage,
  群聊: GroupsPage
}
const page = computed(() => MAP[route.params.page] || MessagesPage)
</script>
