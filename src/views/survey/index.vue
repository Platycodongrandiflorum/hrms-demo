<template>
  <FillPage v-if="filling" :key="'fill-' + fillId" :survey-id="fillId" @exit="filling = false" @done="onDone" />
  <EditorPage v-else-if="editing" :key="'edit-' + editorId" :survey-id="editorId" @exit="editing = false" />
  <div v-else>
    <PageHead title="问卷调查" />
    <div class="page-tabs sv-tabs">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        class="page-tab"
        :class="{ 'is-on': tab === t.key }"
        @click="tab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <SurveyListPage v-if="tab === 'list'" @responses="goResponses" @dashboard="goDashboard" @edit="startEdit" />
    <ResponsesPage v-else-if="tab === 'responses'" :initial-id="selectedId" />
    <DashboardPage v-else-if="tab === 'dashboard'" :initial-id="selectedId" @responses="goResponses" />
    <MySurveysPage v-else-if="tab === 'my'" @fill="startFill" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import './survey.css'
import SurveyListPage from './pages/SurveyListPage.vue'
import ResponsesPage from './pages/ResponsesPage.vue'
import DashboardPage from './pages/DashboardPage.vue'
import MySurveysPage from './pages/MySurveysPage.vue'
import FillPage from './pages/FillPage.vue'
import EditorPage from './pages/EditorPage.vue'

const tabs = [
  { key: 'list', label: '问卷列表' },
  { key: 'responses', label: '答卷明细' },
  { key: 'dashboard', label: '数据看板' },
  { key: 'my', label: '我的问卷' }
]
const tab = ref('list')
const selectedId = ref(1)
const filling = ref(false)
const fillId = ref(1)
const editing = ref(false)
const editorId = ref(null)

function startEdit(id) {
  editorId.value = id
  editing.value = true
}
function goResponses(id) {
  selectedId.value = id
  tab.value = 'responses'
}
function goDashboard(id) {
  selectedId.value = id
  tab.value = 'dashboard'
}
function startFill(id) {
  fillId.value = id
  filling.value = true
}
function onDone() {
  filling.value = false
  tab.value = 'my'
}
</script>
