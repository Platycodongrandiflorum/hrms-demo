import { QUESTION_TYPES } from '@/stores/survey'

export const SURVEY_TYPE_OPTIONS = [
  '满意度调研',
  '培训反馈',
  '绩效评估',
  '投票评选',
  '意向征集',
  '离职面谈',
  '其他'
]

export const QUESTION_TYPE_OPTIONS = [
  { type: 'single', label: '单选题', desc: '选项单选 · 垂直排列', icon: 'radio' },
  { type: 'multi', label: '多选题', desc: '支持最多选择数量限制', icon: 'checkbox' },
  { type: 'dropdown', label: '下拉题', desc: '长选项列表收起展示', icon: 'chevron-down' },
  { type: 'fill', label: '填空题', desc: '单行输入 · 校验规则', icon: 'edit' },
  { type: 'textarea', label: '文本题', desc: '多行文本 · 字数限制', icon: 'file-text' },
  { type: 'rating', label: '评分题', desc: '星级评分 · 分值说明', icon: 'star' },
  { type: 'matrix', label: '矩阵量表', desc: '维度 × 评分等级', icon: 'grid' }
]

export const DEFAULT_OPTIONS = ['选项一', '选项二', '选项三', '选项四']
export const DEFAULT_MATRIX_ROWS = ['工作内容', '团队协作', '直属上级', '公司文化']
export const DEFAULT_MATRIX_COLS = ['1', '2', '3', '4', '5']

export function typeLabel(type) {
  return QUESTION_TYPES[type] || '题目'
}

export function createQuestion(type, id) {
  const base = {
    id,
    type,
    title: `新${typeLabel(type)}`,
    required: false
  }
  if (type === 'single' || type === 'multi') {
    base.options = [...DEFAULT_OPTIONS]
  } else if (type === 'dropdown') {
    base.options = ['选项一', '选项二', '选项三']
    base.placeholder = '请选择'
  } else if (type === 'fill') {
    base.placeholder = '请输入'
    base.charLimit = 50
    base.regex = 'none'
  } else if (type === 'textarea') {
    base.placeholder = '请输入您的意见与建议…'
    base.charLimit = 500
  } else if (type === 'rating') {
    base.ratingMax = 5
    base.lowLabel = '很不满意'
    base.highLabel = '很满意'
  } else if (type === 'matrix') {
    base.rows = [...DEFAULT_MATRIX_ROWS]
    base.cols = [...DEFAULT_MATRIX_COLS]
  }
  return base
}

/** 将已有题目切换为目标题型时，补齐该题型所需字段 */
export function ensureQuestionShape(q, targetType) {
  q.type = targetType
  if (targetType === 'single' || targetType === 'multi') {
    if (!Array.isArray(q.options) || q.options.length < 2) q.options = [...DEFAULT_OPTIONS]
    if (targetType === 'single') delete q.max
  } else if (targetType === 'dropdown') {
    if (!Array.isArray(q.options) || q.options.length < 2) q.options = ['选项一', '选项二', '选项三']
    if (!q.placeholder) q.placeholder = '请选择'
  } else if (targetType === 'fill') {
    if (q.charLimit === undefined) q.charLimit = 50
    if (!q.regex) q.regex = 'none'
    if (!q.placeholder) q.placeholder = '请输入'
  } else if (targetType === 'textarea') {
    if (!q.charLimit) q.charLimit = 500
    if (!q.placeholder) q.placeholder = '请输入您的意见与建议…'
  } else if (targetType === 'rating') {
    if (!q.ratingMax) q.ratingMax = 5
    if (!q.lowLabel) q.lowLabel = '很不满意'
    if (!q.highLabel) q.highLabel = '很满意'
  } else if (targetType === 'matrix') {
    if (!Array.isArray(q.rows) || !q.rows.length) q.rows = [...DEFAULT_MATRIX_ROWS]
    if (!Array.isArray(q.cols) || q.cols.length < 2) q.cols = [...DEFAULT_MATRIX_COLS]
  }
  return q
}

export function answerText(q, a) {
  if (a === undefined || a === null || a === '') return ''
  if (q.type === 'matrix') {
    const rows = q.rows || []
    return rows.map((r) => `${r} ${(a && a[r]) || '-'}`).join(' · ')
  }
  if (Array.isArray(a)) return a.join('、')
  if (q.type === 'rating') return `${a} 分`
  return String(a)
}

export function splitQNo(text) {
  const m = /^(\d+)[.、]\s*(.*)$/.exec(String(text || ''))
  if (m) return { no: m[1], text: m[2] }
  return { no: '', text: String(text || '') }
}

export function hasAnswer(q, a) {
  if (q.type === 'matrix') return Array.isArray(q.rows) && q.rows.length > 0 && q.rows.every((r) => a && a[r])
  if (q.type === 'multi') return Array.isArray(a) && a.length > 0
  return a !== undefined && a !== null && String(a).trim() !== ''
}

export function regexState(q, value) {
  const v = value === undefined || value === null ? '' : String(value).trim()
  if (!q.regex || q.regex === 'none') return { kind: 'none', empty: true, invalid: false, ok: false }
  if (!v) return { kind: q.regex, empty: true, invalid: false, ok: false }
  if (q.regex === 'phone') {
    const ok = /^1[3-9]\d{9}$/.test(v)
    return { kind: 'phone', empty: false, invalid: !ok, ok }
  }
  if (q.regex === 'email') {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
    return { kind: 'email', empty: false, invalid: !ok, ok }
  }
  return { kind: 'none', empty: false, invalid: false, ok: true }
}

export function answerValid(q, a) {
  if (!hasAnswer(q, a)) return true
  const rs = regexState(q, a)
  return !rs.invalid
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {}
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

function hashSeed(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function isFinder(x, y) {
  const spots = [[0, 0], [14, 0], [0, 14]]
  for (const [fx, fy] of spots) {
    if (x >= fx && x < fx + 7 && y >= fy && y < fy + 7) {
      const lx = x - fx
      const ly = y - fy
      return lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4)
    }
  }
  return null
}

function nearFinder(x, y) {
  const spots = [[0, 0], [14, 0], [0, 14]]
  return spots.some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7)
}

/** 生成用于展示与下载的二维码图案坐标（21×21 模块） */
export function qrModules(text) {
  const seed = hashSeed(String(text || 'survey'))
  let state = seed || 123456789
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const cells = []
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < 21; x += 1) {
      const finder = isFinder(x, y)
      if (finder !== null) {
        if (finder) cells.push({ x, y })
        continue
      }
      if (nearFinder(x, y)) continue
      if (rand() < 0.46) cells.push({ x, y })
    }
  }
  return cells
}
