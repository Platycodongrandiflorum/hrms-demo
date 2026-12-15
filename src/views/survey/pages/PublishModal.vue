<template>
  <UiModal :model-value="modelValue" title="发布问卷" size="lg" @update:model-value="close">
    <div v-if="survey" class="sv-form">
      <div class="sv-field sv-field--full">
        <label>问卷名称</label>
        <input v-model="form.title" class="ui-input" maxlength="100" placeholder="请输入问卷名称" />
      </div>

      <template v-if="variant === 'list'">
        <div class="sv-field">
          <label>开始时间</label>
          <input v-model="form.start" type="date" class="ui-input" />
        </div>
        <div class="sv-field">
          <label>截止时间</label>
          <input v-model="form.end" type="date" class="ui-input" />
        </div>
      </template>

      <div class="sv-field sv-field--full">
        <label>发放对象</label>
        <div class="sv-pub-modes">
          <button
            type="button"
            class="sv-pub-mode"
            :class="{ 'is-on': form.mode === 'link' }"
            @click="form.mode = 'link'"
          >
            <span class="sv-pub-mode__ico"><SurveyIcon name="link" :size="18" /></span>
            <span class="sv-pub-mode__text">
              <b>{{ variant === 'editor' ? '公开链接 / 二维码' : '公开链接' }}</b>
              <small>生成访问链接，可转发给员工填写</small>
            </span>
          </button>
          <button
            type="button"
            class="sv-pub-mode"
            :class="{ 'is-on': form.mode === 'emp' }"
            @click="form.mode = 'emp'"
          >
            <span class="sv-pub-mode__ico"><SurveyIcon name="users" :size="18" /></span>
            <span class="sv-pub-mode__text">
              <b>指定系统员工</b>
              <small>仅被选中的员工在「我的问卷」中可见</small>
            </span>
          </button>
        </div>
      </div>

      <div v-if="form.mode === 'link'" class="sv-field sv-field--full">
        <label>访问链接</label>
        <div class="sv-linkbox">
          <div class="sv-linkbox__row">
            <span class="sv-linkbox__url">{{ link }}</span>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="copyLink">
              <SurveyIcon name="copy" :size="14" />复制链接
            </button>
          </div>
          <div v-if="variant === 'editor'" class="sv-qr-row">
            <div class="pv-qr sv-pub-qr">
              <SurveyQr :value="link" :size="132" />
            </div>
            <div class="sv-qr-row__info">
              <b>扫码预览</b>
              <span class="sv-muted">员工可扫码直接进入填写页面</span>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadQr">
                <SurveyIcon name="download" :size="14" />下载二维码图片
              </button>
            </div>
          </div>
        </div>
      </div>

      <template v-else>
        <div class="sv-field sv-field--full">
          <label>已选员工 <span class="sv-muted">{{ selectedEmployees.length }} 人</span></label>
          <div v-if="selectedEmployees.length" class="sv-tags sv-pub-tags">
            <span v-for="e in selectedEmployees" :key="e.id" class="sv-tag">
              {{ e.name }}
              <button type="button" aria-label="移除员工" @click="removeEmp(e.id)">×</button>
            </span>
          </div>
          <div v-else class="sv-pub-empty">尚未选择员工，请从企业员工中选择发放对象</div>
          <div style="margin-top: 8px">
            <button type="button" class="ui-btn ui-btn--default" @click="pickerOpen = true">
              <SurveyIcon name="users" :size="14" />选择员工
            </button>
          </div>
          <span class="sv-hint">仅被选中的企业员工可填写，填写入口展示在其「我的问卷」页面</span>
        </div>
      </template>

      <template v-if="variant === 'editor'">
        <div class="sv-field">
          <label>访问状态</label>
          <select v-model="form.accessStatus" class="ui-select">
            <option>未开始</option>
            <option>收集中</option>
            <option>已截止</option>
          </select>
        </div>
        <div class="sv-field">
          <label>收集周期</label>
          <div class="sv-num sv-pub-period">
            <template v-if="form.start && form.end">{{ form.start }} ~ {{ form.end }}</template>
            <template v-else>未设置</template>
          </div>
        </div>
        <div class="sv-field sv-field--full">
          <div class="sv-note">发布后生成唯一访问链接与二维码（公开方式）；到期后自动停止收集。</div>
        </div>
      </template>
    </div>

    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="close">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="confirmPublish">确认发布</button>
    </template>
  </UiModal>

  <EmployeePickerModal v-model="pickerOpen" :selected-ids="form.ids" @confirm="onPick" />
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import EmployeePickerModal from './EmployeePickerModal.vue'
import SurveyIcon from './SurveyIcon.vue'
import SurveyQr from './SurveyQr.vue'
import { useSurveyStore } from '@/stores/survey'
import { usePeopleStore } from '@/stores/people'
import { copyText, qrModules } from '../utils'
import { toastOk, toastWarn } from '@/utils/toast'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  surveyId: { type: [Number, String], default: null },
  variant: { type: String, default: 'list' }
})
const emit = defineEmits(['update:modelValue', 'published'])

const st = useSurveyStore()
const people = usePeopleStore()
const pickerOpen = ref(false)

const survey = computed(() => st.surveyById(props.surveyId))
const defaultLink = computed(() => `https://survey.hrzqzt.com/f/${props.surveyId}-2026`)
const link = computed(() => survey.value?.link || defaultLink.value)
const selectedEmployees = computed(() => people.employees.filter((e) => form.ids.includes(e.id)))

const form = reactive({
  title: '',
  start: '',
  end: '',
  mode: 'link',
  accessStatus: '收集中',
  ids: []
})

watch(
  () => props.modelValue,
  (v) => {
    if (!v || !survey.value) return
    const s = survey.value
    form.title = s.title
    form.start = s.start || ''
    form.end = s.end || ''
    form.mode = s.scope && s.scope.startsWith('指定') ? 'emp' : 'link'
    form.accessStatus = s.accessStatus || (s.status === 'closed' ? '已截止' : '收集中')
    form.ids = Array.isArray(s.scopeEmployeeIds) ? [...s.scopeEmployeeIds] : []
    pickerOpen.value = false
  }
)

function close() {
  emit('update:modelValue', false)
}
function onPick(ids) {
  form.ids = ids
}
function removeEmp(id) {
  const i = form.ids.indexOf(id)
  if (i >= 0) form.ids.splice(i, 1)
}
async function copyLink() {
  await copyText(link.value)
  toastOk('访问链接已复制')
}
function downloadQr() {
  const cells = qrModules(link.value)
  const rects = cells
    .map((c) => `<rect x="${c.x + 2}" y="${c.y + 2}" width="1" height="1" fill="#1f1f1f"/>`)
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420" viewBox="0 0 25 25"><rect width="25" height="25" fill="#ffffff"/>${rects}</svg>`
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `问卷二维码-${props.surveyId}.svg`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  toastOk('二维码图片已下载')
}

function confirmPublish() {
  const s = survey.value
  if (!s) return
  const title = form.title.trim()
  if (!title) return toastWarn('请输入问卷名称')
  if (form.start && form.end && form.start > form.end) return toastWarn('截止时间不能早于开始时间')
  if (form.mode === 'emp' && !form.ids.length) return toastWarn('请先选择发放员工')
  const group = people.employees.filter((e) => form.ids.includes(e.id))
  const isDraft = s.status === 'draft'
  const payload = {
    mode: form.mode,
    employees: group,
    link: link.value,
    start: form.start,
    end: form.end
  }
  if (form.mode === 'emp') {
    payload.target = Math.max(Number(s.target) || 0, group.length)
  } else {
    payload.target = isDraft ? 200 : Number(s.target) || 200
  }
  if (props.variant === 'editor') {
    payload.accessStatus = form.accessStatus
  } else {
    payload.accessStatus = '收集中'
  }
  st.updateSurvey(s.id, { title })
  st.publishSurvey(s.id, payload)
  close()
  if (props.variant === 'editor') {
    if (form.mode === 'emp') {
      toastOk(`发布成功 · 已定向发放给 ${group.length} 名员工，填写入口在员工「我的问卷」中`)
    } else {
      toastOk(`发布成功 · 问卷状态：${form.accessStatus}，链接已生成`)
    }
  } else if (form.mode === 'emp') {
    toastOk(`问卷「${title}」已发布 · 定向发放 ${group.length} 名员工`)
  } else {
    const statusText = form.accessStatus === '已截止' ? '已结束' : '进行中'
    toastOk(`问卷「${title}」已发布，状态：${statusText}`)
  }
  emit('published', { id: s.id, mode: form.mode })
}
</script>
