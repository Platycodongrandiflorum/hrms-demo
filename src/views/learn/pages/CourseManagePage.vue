<template>
  <div>
    <PageHead title="课程管理" />

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="pv-detail-tabs" style="border-bottom: none; margin-bottom: 0">
          <div class="ui-tabs">
            <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'list' ? 'true' : 'false'" @click="tab = 'list'">课程列表</button>
            <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'cat' ? 'true' : 'false'" @click="tab = 'cat'">课程类别</button>
          </div>
        </div>
      </div>

      <template v-if="tab === 'list'">
        <div class="ui-card__body" style="padding-bottom: var(--space-md)">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">课程名称</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入课程名称" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部</option>
                    <option value="已发布">已发布</option>
                    <option value="草稿">草稿</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
              <button type="button" class="ui-btn ui-btn--primary" style="margin-left: auto" @click="openCourseForm()">上传新课程</button>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>课程</th><th>类别</th><th>讲师</th><th>证书规则</th><th>状态</th><th style="width: 190px">操作</th></tr></thead>
            <tbody>
              <tr v-for="c in pageRows" :key="c.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ c.name }}</div>
                    <div class="pv-cell__sub">{{ c.chapters.length }} 章 · 上架 {{ c.createdAt }}</div>
                  </div>
                </td>
                <td>{{ c.cat }}</td>
                <td>{{ c.lecturer }}</td>
                <td>{{ c.certRule ? '完成即发证' : '不发证书' }}</td>
                <td><UiTag :text="c.status" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openCourseForm(c)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="togglePublish(c)">
                      {{ c.status === '已发布' ? '下架' : '发布' }}
                    </button>
                    <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemoveCourse(c)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="6"><div class="pv-empty-cell">没有符合条件的课程</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </template>

      <template v-else>
        <div class="ui-card__body" style="padding-bottom: var(--space-md)">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">类别名称</span>
                <input v-model="catDraft.kw" class="ui-input pv-filter__ctrl" placeholder="输入类别名称" @keyup.enter="applyCat" />
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="applyCat">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetCat">重置</button>
              <button type="button" class="ui-btn ui-btn--primary" style="margin-left: auto" @click="openCatForm()">新建类别</button>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>类别名称</th><th>描述</th><th>关联课程</th><th>状态</th><th>创建时间</th><th style="width: 140px">操作</th></tr></thead>
            <tbody>
              <tr v-for="c in catPageRows" :key="c.id">
                <td class="pv-strong">{{ c.name }}</td>
                <td>{{ c.desc || '—' }}</td>
                <td class="pv-num">{{ store.categoryCount(c.name) }} 门</td>
                <td><UiTag :text="c.status" /></td>
                <td class="pv-num">{{ c.created }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openCatForm(c)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemoveCat(c)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!catPageRows.length"><td colspan="6"><div class="pv-empty-cell">暂无类别</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="catPage" v-model:size="size" :total="catFiltered.length" />
      </template>
    </div>

    <!-- 课程编辑 -->
    <UiModal v-model="courseVisible" :title="editingCourse ? '编辑课程' : '上传新课程'" size="2xl">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">课程名称</span>
          <input v-model="courseForm.name" class="ui-input" placeholder="请输入课程名称" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">课程类别</span>
          <select v-model="courseForm.cat" class="ui-select">
            <option v-for="c in store.categories" :key="c.id" :value="c.name">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">讲师</span>
          <input v-model="courseForm.lecturer" class="ui-input" placeholder="请输入讲师姓名" />
        </label>
        <label class="ui-field pv-span-2">
          <span class="ui-field__label">课程简介</span>
          <textarea v-model="courseForm.desc" class="ui-textarea" rows="3" placeholder="请输入课程简介"></textarea>
        </label>
        <div class="ui-field pv-span-2">
          <span class="ui-field__label">章节目录</span>
          <div class="ce-box">
            <div class="ce-list">
              <div v-if="!editChapters.length" class="ce-empty">尚未添加章节，点击「＋ 新增章节」添加，或「批量导入章节」</div>
              <div v-for="(ch, i) in editChapters" :key="i" class="ce-row">
                <span class="ce-num pv-num">{{ String(i + 1).padStart(2, '0') }}</span>
                <input v-model="ch.title" class="ui-input ce-title" placeholder="章节标题" />
                <span class="ce-state">
                  <span v-if="ch.uploaded" class="ce-ok">已上传 · {{ ch.name || 'video.mp4' }}</span>
                  <span v-else class="ce-muted">待上传视频</span>
                </span>
                <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="uploadChapterVideo(ch, i)">
                  {{ ch.uploaded ? '重新上传' : '上传视频' }}
                </button>
                <button type="button" class="ui-btn ui-btn--link link-danger" @click="removeChapter(i)">删除</button>
              </div>
            </div>
            <div class="ce-ops">
              <button type="button" class="ui-btn ui-btn--default" @click="addChapter">＋ 新增章节</button>
              <button type="button" class="ui-btn ui-btn--default" @click="uploadNextVideo">上传视频</button>
              <button type="button" class="ui-btn ui-btn--default" @click="openImport">批量导入章节</button>
              <span class="ce-hint">支持 mp4 等格式；为每个章节设置标题并上传对应视频</span>
            </div>
          </div>
        </div>
        <div class="ui-field pv-span-2">
          <span class="ui-field__label">证书颁发规则</span>
          <div class="ce-cert-rules">
            <label class="ce-radio">
              <input v-model="certRuleValue" type="radio" value="no" />
              不颁发证书（默认）
            </label>
            <label class="ce-radio">
              <input v-model="certRuleValue" type="radio" value="yes" />
              完成本课程后自动颁发证书
            </label>
          </div>
          <div v-if="certRuleValue === 'yes'" class="ce-cert-tpl">
            <label class="ce-cert-tpl__label">选择启用的证书模板</label>
            <select v-model="certTemplateValue" class="ui-select" style="max-width: 320px">
              <option v-if="!enabledTemplates.length" value="">暂无启用的证书模板</option>
              <option v-for="t in enabledTemplates" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
            <div class="ce-hint" style="margin-top: 4px">仅「启用」状态的模板可选</div>
          </div>
          <div class="ce-hint" style="margin-top: 6px">（可选，可不设置）不设置则不颁发证书；若需「考试达标后发证书」，请在对应考试设置页面配置</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="courseVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--default" @click="saveCourse(false)">保存草稿</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveCourse(true)">发布</button>
      </template>
    </UiModal>

    <!-- 批量导入章节 -->
    <UiModal v-model="importVisible" title="批量导入章节">
      <div class="ui-field">
        <span class="ui-field__label">章节标题</span>
        <textarea
          v-model="importText"
          class="ui-textarea"
          rows="6"
          placeholder="每行一个章节标题，例如：&#10;第一章 人力资源规划&#10;第二章 招聘与配置"
        ></textarea>
        <div class="ui-field__help">导入后的章节默认为「待上传视频」，可逐个上传视频。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmImport">确认导入</button>
      </template>
    </UiModal>

    <!-- 类别编辑 -->
    <UiModal v-model="catVisible" :title="editingCat ? '编辑类别' : '新建类别'">
      <div class="ui-field">
        <span class="ui-field__label ui-field__label--required">类别名称</span>
        <input v-model="catForm.name" class="ui-input" maxlength="20" placeholder="请输入类别名称" />
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label">描述</span>
        <textarea v-model="catForm.desc" class="ui-textarea" rows="3" maxlength="60" placeholder="选填"></textarea>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="catVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveCat">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmVisible" title="删除确认">
      <div>{{ confirmText }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmRun">删除</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastErr } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'

const store = useLearnStore()
const tab = ref('list')

const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.courses.filter((c) => {
    if (applied.status && c.status !== applied.status) return false
    if (applied.kw && !c.name.includes(applied.kw.trim())) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function resetFilters() {
  Object.assign(draft, { kw: '', status: '' })
  apply()
}

const catDraft = reactive({ kw: '' })
const catApplied = reactive({ kw: '' })
const catPage = ref(1)
const catFiltered = computed(() => store.categories.filter((c) => !catApplied.kw || c.name.includes(catApplied.kw.trim())))
const catPageRows = computed(() => catFiltered.value.slice((catPage.value - 1) * size.value, catPage.value * size.value))

function applyCat() {
  catApplied.kw = catDraft.kw
  catPage.value = 1
}
function resetCat() {
  catDraft.kw = ''
  applyCat()
}

watch([filtered, catFiltered, size], () => {
  const p1 = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p1) page.value = p1
  const p2 = Math.max(1, Math.ceil(catFiltered.value.length / size.value))
  if (catPage.value > p2) catPage.value = p2
})

// 课程表单
const courseVisible = ref(false)
const editingCourse = ref(null)
const editChapters = ref([])
const certRuleValue = ref('no')
const certTemplateValue = ref('')
const importVisible = ref(false)
const importText = ref('')
const courseForm = reactive({ name: '', cat: '', lecturer: '', desc: '' })
const enabledTemplates = computed(() => store.certTemplates.filter((t) => t.enabled))

function openCourseForm(c) {
  editingCourse.value = c || null
  courseForm.name = c?.name || ''
  courseForm.cat = c?.cat || store.categories[0]?.name || ''
  courseForm.lecturer = c?.lecturer || ''
  courseForm.desc = c?.desc || ''
  certRuleValue.value = c?.certRule ? 'yes' : 'no'
  certTemplateValue.value =
    c?.certTemplate ||
    enabledTemplates.value.find((t) => t.id === 'ct1')?.id ||
    enabledTemplates.value[0]?.id ||
    ''
  editChapters.value = (c?.chapters || []).map((ch) => ({ title: ch.title, uploaded: !!ch.uploaded, name: ch.name || (ch.uploaded ? 'video.mp4' : '') }))
  courseVisible.value = true
}

function addChapter() {
  editChapters.value.push({ title: '', uploaded: false, name: '' })
}
function removeChapter(i) {
  editChapters.value.splice(i, 1)
}
function uploadChapterVideo(ch, i) {
  ch.uploaded = true
  ch.name = `video_${i + 1}.mp4`
  toastOk(`「${ch.title || `第 ${i + 1} 章`}」视频已上传`)
}
function uploadNextVideo() {
  if (!editChapters.value.length) return toastErr('请先新增章节再上传视频')
  const idx = editChapters.value.findIndex((c) => !c.uploaded)
  const target = idx >= 0 ? editChapters.value[idx] : editChapters.value[editChapters.value.length - 1]
  uploadChapterVideo(target, editChapters.value.indexOf(target))
}
function openImport() {
  importText.value = ''
  importVisible.value = true
}
function confirmImport() {
  const titles = importText.value.split('\n').map((x) => x.trim()).filter(Boolean)
  if (!titles.length) return toastErr('请输入至少一个章节标题')
  titles.forEach((title) => editChapters.value.push({ title, uploaded: false, name: '' }))
  importVisible.value = false
  toastOk(`已导入 ${titles.length} 个章节`)
}

function saveCourse(publish) {
  if (!courseForm.name.trim()) return toastErr('请输入课程名称')
  if (!courseForm.cat) return toastErr('请选择课程类别')
  const old = editingCourse.value
  const chapters = editChapters.value.map((ch, i) => ({
    title: (ch.title || '').trim() || `第${i + 1}章`,
    uploaded: !!ch.uploaded,
    name: ch.uploaded ? ch.name || `video_${i + 1}.mp4` : ''
  }))
  store.saveCourse(
    {
      name: courseForm.name.trim(),
      cat: courseForm.cat,
      lecturer: courseForm.lecturer.trim() || '内部讲师',
      desc: courseForm.desc,
      certRule: certRuleValue.value === 'yes',
      certTemplate: certRuleValue.value === 'yes' ? certTemplateValue.value : '',
      chapters,
      status: publish ? '已发布' : old?.status || '草稿'
    },
    old?.id
  )
  toastOk(publish ? '课程已发布，章节与视频已保存' : '已保存草稿')
  courseVisible.value = false
  page.value = 1
}

function togglePublish(c) {
  store.setCourseStatus(c.id, c.status === '已发布' ? '草稿' : '已发布')
  toastOk(c.status === '已发布' ? '课程已发布，已在课程中心展示' : '课程已下架')
}

// 类别表单
const catVisible = ref(false)
const editingCat = ref(null)
const catForm = reactive({ name: '', desc: '' })

function openCatForm(c) {
  editingCat.value = c || null
  catForm.name = c?.name || ''
  catForm.desc = c?.desc || ''
  catVisible.value = true
}

function saveCat() {
  if (!catForm.name.trim()) return toastErr('请输入类别名称')
  if (store.categories.some((c) => c.name === catForm.name.trim() && c.id !== editingCat.value?.id)) return toastErr('类别名称已存在')
  store.saveCategory({ name: catForm.name.trim(), desc: catForm.desc.trim() }, editingCat.value?.id)
  toastOk(editingCat.value ? '类别已更新' : '类别已创建')
  catVisible.value = false
}

// 删除
const confirmVisible = ref(false)
const confirmText = ref('')
let confirmRunFn = null
function confirmRun() {
  confirmRunFn?.()
  confirmVisible.value = false
}

function askRemoveCourse(c) {
  confirmText.value = `确认删除课程「${c.name}」？删除后学习记录与关联考试也会移除。`
  confirmRunFn = () => {
    store.removeCourse(c.id)
    toastOk('课程已删除')
  }
  confirmVisible.value = true
}

function askRemoveCat(c) {
  const n = store.categoryCount(c.name)
  confirmText.value = n
    ? `该类别已关联 ${n} 门课程，删除将影响课程归属。确认删除「${c.name}」？`
    : `确认删除类别「${c.name}」？`
  confirmRunFn = () => {
    store.removeCategory(c.id)
    toastOk('类别已删除')
  }
  confirmVisible.value = true
}
</script>

<style scoped>
.link-danger {
  color: var(--palette-error-6);
}
.ce-box {
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  overflow: hidden;
}
.ce-list {
  max-height: 240px;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ce-empty {
  padding: 22px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--muted-foreground);
  background: var(--palette-neutral-1, #fafafa);
  border-radius: 6px;
}
.ce-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ce-num {
  flex: none;
  width: 26px;
  font-size: 12px;
  color: var(--muted-foreground);
}
.ce-title {
  flex: 1;
  min-width: 120px;
  height: 30px;
}
.ce-state {
  flex: none;
  width: 150px;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ce-ok {
  color: var(--palette-success-6);
}
.ce-muted {
  color: var(--muted-foreground);
}
.ce-ops {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 10px;
  border-top: 1px solid var(--divider-color);
  background: var(--palette-neutral-1, #fafafa);
}
.ce-hint {
  font-size: 11px;
  color: var(--muted-foreground);
  line-height: 1.6;
}
.ce-cert-rules {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ce-radio {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  cursor: pointer;
}
.ce-cert-tpl {
  margin-top: 8px;
  padding: 8px 10px;
  background: var(--palette-neutral-1, #fafafa);
  border-radius: 6px;
}
.ce-cert-tpl__label {
  display: block;
  font-size: 12px;
  color: var(--muted-foreground);
  margin-bottom: 4px;
}
@media (max-width: 760px) {
  .ce-row {
    flex-wrap: wrap;
  }
  .ce-state {
    width: auto;
  }
}
</style>
