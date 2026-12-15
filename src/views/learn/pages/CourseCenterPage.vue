<template>
  <div>
    <PageHead title="课程中心" />

    <div class="ui-card filter-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">视频搜索</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入课程名称或讲师" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="cat-chips">
      <button
        v-for="c in categories"
        :key="c"
        type="button"
        class="cat-chip"
        :class="{ 'is-on': activeCat === c }"
        @click="chooseCat(c)"
      >
        {{ c }}
      </button>
    </div>

    <div v-if="list.length" class="course-grid">
      <div v-for="c in list" :key="c.id" class="ui-card course-card" @click="openDetail(c)">
        <div class="cover" :class="`cover--${coverTone(c.cat)}`">
          <span class="cover-cat">{{ c.cat }}</span>
          <span class="cover-initial">{{ c.name.slice(0, 2) }}</span>
          <button type="button" class="play" title="播放课程" @click.stop="playFromCard(c)">▶</button>
          <div class="cover-bar"><i :style="{ width: progressOf(c.id) + '%' }"></i></div>
        </div>
        <div class="course-body">
          <div class="course-name">{{ c.name }}</div>
          <div class="course-meta">
            <span class="mini-avatar">{{ c.lecturer.slice(0, 1) }}</span>
            {{ c.lecturer }} · 共 {{ c.chapters.length }} 章
          </div>
          <div class="course-foot">
            <span class="muted">{{ c.cat }}</span>
            <button type="button" class="ui-btn ui-btn--link" @click.stop="openDetail(c)">查看详情</button>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="ui-card empty-card">
      <div class="pv-empty-cell">没有找到匹配的已发布课程视频</div>
    </div>

    <UiModal v-model="detailVisible" title="课程详情" size="lg">
      <template v-if="current">
        <div class="detail-cover" :class="`cover--${coverTone(current.cat)}`">
          <span class="cover-initial big">{{ current.name.slice(0, 2) }}</span>
          <button type="button" class="play big-play" @click="playChapter(0, true)">▶</button>
        </div>
        <div class="detail-head">
          <div>
            <div class="detail-name">{{ current.name }}</div>
            <div class="muted" style="margin-top: 4px">{{ current.cat }} · {{ current.lecturer }} · {{ current.chapters.length }} 章</div>
          </div>
          <UiTag :text="record && record.done ? '已完成' : '学习中'" :type="record && record.done ? 'success' : 'primary'" />
        </div>
        <div class="detail-progress">
          <div class="ui-progress"><div class="ui-progress__bar" :style="{ width: progressOf(current.id) + '%' }"></div></div>
          <span class="muted">学习进度 {{ progressOf(current.id) }}%</span>
        </div>
        <div class="rule-line">
          {{ current.certRule ? '完成课程后自动颁发电子证书' : '本课程不颁发证书' }}
        </div>
        <div class="sec-title">课程简介</div>
        <div class="desc-text">{{ current.desc || '—' }}</div>
        <div class="sec-title">课程章节</div>
        <div class="chapter-list">
          <div
            v-for="(ch, i) in uploadedChapters"
            :key="i"
            class="chapter-row"
            @click="playChapter(ch.index, false)"
          >
            <span class="chapter-no">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="chapter-title">{{ ch.title }}</span>
            <span class="ui-tag ui-tag--success">已上传</span>
            <button type="button" class="ui-btn ui-btn--link" @click.stop="playChapter(ch.index, false)">播放</button>
          </div>
          <div v-if="!uploadedChapters.length" class="pv-empty-cell">该课程尚未上传可学习的视频章节</div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailVisible = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="markComplete">标记完成本课程</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastInfo } from '@/utils/toast'
import { useLearnStore } from '@/stores/learn'

const store = useLearnStore()
const draft = reactive({ kw: '' })
const applied = reactive({ kw: '' })
const activeCat = ref('全部')

const categories = computed(() => ['全部', ...store.categories.map((c) => c.name)])
const published = computed(() => store.courses.filter((c) => c.status === '已发布'))

const list = computed(() =>
  published.value.filter((c) => {
    if (activeCat.value !== '全部' && c.cat !== activeCat.value) return false
    const kw = applied.kw.trim().toLowerCase()
    if (kw && !c.name.toLowerCase().includes(kw) && !c.lecturer.toLowerCase().includes(kw)) return false
    return true
  })
)

function chooseCat(c) {
  activeCat.value = c
}

function apply() {
  applied.kw = draft.kw
}

function resetFilters() {
  draft.kw = ''
  applied.kw = ''
  activeCat.value = '全部'
}

function progressOf(id) {
  return store.myLearning.find((r) => r.courseId === id)?.progress || 0
}

const TONES = { 人力资源三级: 'blue', 电工: 'orange', 办公技能: 'green', 安全管理: 'red', 合规培训: 'purple' }
function coverTone(cat) {
  return TONES[cat] || 'blue'
}

const detailVisible = ref(false)
const current = ref(null)

const record = computed(() => (current.value ? store.myLearning.find((r) => r.courseId === current.value.id) : null))

const uploadedChapters = computed(() =>
  current.value
    ? current.value.chapters.map((c, i) => ({ ...c, index: i })).filter((c) => c.uploaded)
    : []
)

function openDetail(c) {
  current.value = c
  store.startLearning(c.id)
  detailVisible.value = true
}

function playFromCard(c) {
  current.value = c
  store.startLearning(c.id)
  detailVisible.value = true
  toastInfo(`正在播放《${c.name}》片头`)
}

function playChapter(index, first) {
  if (!current.value) return
  const ch = current.value.chapters[index]
  store.bumpProgress(current.value.id, first ? 10 : 20)
  toastInfo(`正在播放《${current.value.name}》${ch.title}`)
}

function markComplete() {
  if (!current.value) return
  const cert = store.completeCourse(current.value.id)
  if (cert) {
    toastOk(`课程已完成，已自动颁发「${cert.title}」，可在「我的学习 · 我的证书」查看`)
  } else {
    toastOk('课程已标记完成')
  }
}
</script>

<style scoped>
.filter-card {
  margin-bottom: 12px;
}
.cat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.cat-chip {
  padding: 5px 14px;
  border: 1px solid var(--border);
  border-radius: 9999px;
  background: #fff;
  color: rgba(0, 0, 0, 0.65);
  font-size: 13px;
  cursor: pointer;
}
.cat-chip.is-on {
  background: var(--palette-primary-1);
  border-color: var(--palette-primary-4);
  color: var(--palette-primary-7);
  font-weight: 500;
}
.course-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.course-card {
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.2s;
}
.course-card:hover {
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
}
.cover {
  position: relative;
  height: 132px;
  display: grid;
  place-items: center;
}
.cover--blue { background: linear-gradient(135deg, #1746a2, #4b7ed6); }
.cover--orange { background: linear-gradient(135deg, #ad6800, #e2a13e); }
.cover--green { background: linear-gradient(135deg, #0f6b4f, #4aa585); }
.cover--red { background: linear-gradient(135deg, #9c2a2a, #d46b5f); }
.cover--purple { background: linear-gradient(135deg, #5b2d8e, #9271c4); }
.cover-cat {
  position: absolute;
  left: 10px;
  top: 10px;
  padding: 1px 8px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
  font-size: 11px;
}
.cover-initial {
  color: rgba(255, 255, 255, 0.28);
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 2px;
}
.cover-initial.big {
  font-size: 56px;
}
.play {
  position: absolute;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.92);
  color: #1746a2;
  font-size: 13px;
  padding-left: 3px;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
}
.play:hover {
  background: #fff;
}
.cover-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.25);
}
.cover-bar i {
  display: block;
  height: 100%;
  background: #ffd666;
}
.course-body {
  padding: 12px 14px 10px;
}
.course-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--foreground);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.course-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.mini-avatar {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  display: inline-grid;
  place-items: center;
  font-size: 11px;
}
.course-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--divider-color);
  font-size: 12px;
}
.empty-card {
  padding: 20px;
}
.detail-cover {
  position: relative;
  height: 110px;
  border-radius: 8px;
  display: grid;
  place-items: center;
}
.big-play {
  width: 46px;
  height: 46px;
  font-size: 16px;
}
.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-top: 14px;
}
.detail-name {
  font-size: 16px;
  font-weight: 600;
}
.detail-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}
.detail-progress .ui-progress {
  flex: 1;
}
.rule-line {
  margin-top: 10px;
  padding: 8px 10px;
  background: var(--palette-primary-1);
  border-radius: 6px;
  font-size: 12px;
  color: var(--palette-primary-7);
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.desc-text {
  font-size: 12.5px;
  color: rgba(0, 0, 0, 0.65);
  line-height: 1.7;
}
.chapter-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  margin-bottom: 8px;
  cursor: pointer;
}
.chapter-row:hover {
  border-color: var(--palette-primary-4);
  background: var(--palette-primary-1);
}
.chapter-no {
  color: rgba(0, 0, 0, 0.35);
  font-family: var(--font-number);
  font-size: 12px;
}
.chapter-title {
  flex: 1;
  font-size: 13px;
}
@media (max-width: 1200px) {
  .course-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
