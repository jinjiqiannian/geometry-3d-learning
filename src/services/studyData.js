/**
 * 学习调度核心：多学科注册表 + 艾宾浩斯遗忘曲线 + 每日委托 + 周末大活动。
 * 所有读写均通过 storageService，后续切换个人服务器无需改动此模块逻辑。
 */

import characters from '../data/composition/characters.json'
import { getItem, setItem } from './storageService'

export const SUBJECTS = [
  { id: 'chinese', label: '语文' },
  { id: 'english', label: '英语' },
  { id: 'math', label: '数学' },
  { id: 'physics', label: '物理' },
  { id: 'chemistry', label: '化学' },
  { id: 'biology', label: '生物' },
  { id: 'history', label: '历史' },
  { id: 'politics', label: '政治' },
  { id: 'geography', label: '地理' },
  { id: 'general', label: '通用' },
]

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s.label]))

export const EBBINGHAUS_INTERVALS = [1, 2, 4, 7, 15, 30]

const REVIEW_KEY = 'review_items'
const COMMISSIONS_KEY = 'commissions_state'
const WEEKEND_KEY = 'weekend_events'
const PAPERS_KEY = 'paper_records'

export function todayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + days)
  return todayKey(dt)
}

function weekKey(date = new Date()) {
  const dt = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = dt.getDay() || 7
  dt.setDate(dt.getDate() - day + 1)
  return todayKey(dt)
}

/** 首次使用时从已核实的人物素材预置 3 条复习卡，避免空屏 */
function buildInitialReviewItems(today = todayKey()) {
  return characters
    .filter((c) => c.verified === true)
    .slice(0, 3)
    .map((c) => ({
      id: `char-${c.id}`,
      subject: 'chinese',
      title: c.name,
      prompt: `试着用自己的话复述「${c.name}」（${c.era} · ${c.field}）的核心事迹，以及能用在什么作文立意里？`,
      answer: `${c.summary}\n可用立意：${c.usableAs}`,
      stage: 0,
      nextReviewDate: today,
      lastNote: '',
      updatedAt: new Date().toISOString(),
    }))
}

export function getReviewItems() {
  const saved = getItem(REVIEW_KEY, null)
  if (Array.isArray(saved)) return saved
  const seed = buildInitialReviewItems()
  setItem(REVIEW_KEY, seed)
  return seed
}

export function getDueReviewItems(today = todayKey()) {
  return getReviewItems().filter((item) => item.nextReviewDate <= today)
}

export function addReviewItem({ subject = 'general', title, prompt = '', answer = '' }) {
  const cleanTitle = title.trim()
  if (!cleanTitle) return null
  const items = getReviewItems()
  const today = todayKey()
  const nextItem = {
    id: `custom-${Date.now()}`,
    subject,
    title: cleanTitle,
    prompt: prompt.trim() || `请用费曼学习法，把「${cleanTitle}」讲给零基础的人听。`,
    answer: answer.trim() || '（自定义知识点：对照课本、笔记或错题核对要点）',
    stage: 0,
    nextReviewDate: today,
    lastNote: '',
    updatedAt: new Date().toISOString(),
  }
  const updated = [nextItem, ...items]
  setItem(REVIEW_KEY, updated)
  return nextItem
}

/**
 * 艾宾浩斯复习评分：
 * - good: 记住了 -> stage + 1，按遗忘曲线拉长间隔
 * - fuzzy: 有点模糊 -> stage 归 0，明天再复习
 * - forgot: 忘了 -> stage 归 0，明天重练
 */
export function recordReviewResult(id, rating, feynmanNote = '', today = todayKey()) {
  const items = getReviewItems()
  const updated = items.map((item) => {
    if (item.id !== id) return item
    let nextStage = 0
    let intervalDays = EBBINGHAUS_INTERVALS[0]
    if (rating === 'good') {
      nextStage = Math.min(item.stage + 1, EBBINGHAUS_INTERVALS.length - 1)
      intervalDays = EBBINGHAUS_INTERVALS[item.stage] ?? EBBINGHAUS_INTERVALS[EBBINGHAUS_INTERVALS.length - 1]
    }
    return {
      ...item,
      stage: nextStage,
      nextReviewDate: addDays(today, intervalDays),
      lastNote: feynmanNote.trim() || item.lastNote,
      updatedAt: new Date().toISOString(),
    }
  })
  setItem(REVIEW_KEY, updated)

  // 自动联动勾选“完成 1 次费曼自述复盘”委托
  markCommissionDone('feynman-once', true, today)
  return updated
}

// ── 每日委托 ──────────────────────────────────────────

const DEFAULT_DAILY_COMMISSIONS = [
  { id: 'read-daily-material', subject: 'chinese', title: '精读今日 1 条人物素材', reward: '+15 专注' },
  { id: 'feynman-once', subject: 'general', title: '完成 1 次费曼自述复盘', reward: '+25 专注' },
  { id: 'ebbinghaus-clear', subject: 'general', title: '跟进今日艾宾浩斯复习', reward: '+20 专注' },
  { id: 'collect-weak-point', subject: 'english', title: '记录 1 个生词 / 长难句 / 错题卡壳点', reward: '+20 专注' },
]

export function getDailyCommissions(today = todayKey()) {
  const saved = getItem(COMMISSIONS_KEY, null)
  if (saved && saved.date === today && Array.isArray(saved.items)) {
    return saved
  }
  const fresh = {
    date: today,
    items: DEFAULT_DAILY_COMMISSIONS.map((c) => ({ ...c, done: false })),
    updatedAt: new Date().toISOString(),
  }
  setItem(COMMISSIONS_KEY, fresh)
  return fresh
}

export function markCommissionDone(commissionId, done, today = todayKey()) {
  const state = getDailyCommissions(today)
  const next = {
    ...state,
    items: state.items.map((item) => (item.id === commissionId ? { ...item, done } : item)),
    updatedAt: new Date().toISOString(),
  }
  setItem(COMMISSIONS_KEY, next)
  return next
}

export function toggleCommission(commissionId, today = todayKey()) {
  const state = getDailyCommissions(today)
  const target = state.items.find((i) => i.id === commissionId)
  if (!target) return state
  return markCommissionDone(commissionId, !target.done, today)
}

// ── 周末大活动 ────────────────────────────────────────

export function getWeekendEvent(now = new Date()) {
  const wk = weekKey(now)
  const day = now.getDay()
  const isWeekend = day === 0 || day === 6
  const saved = getItem(WEEKEND_KEY, null)

  if (saved && saved.week === wk) {
    return { ...saved, isWeekend }
  }

  const fresh = {
    week: wk,
    subject: 'math',
    title: '周末限时检测：一套综合卷 + 复盘 3 个卡壳点',
    desc: '选一套数学或英语真题定时完成，把做错或卡壳的 3 个知识点加入艾宾浩斯复习库。',
    done: false,
    note: '',
    updatedAt: new Date().toISOString(),
  }
  setItem(WEEKEND_KEY, fresh)
  return { ...fresh, isWeekend }
}

export function toggleWeekendEventDone(note = '', now = new Date()) {
  const current = getWeekendEvent(now)
  const next = {
    week: current.week,
    subject: current.subject,
    title: current.title,
    desc: current.desc,
    done: !current.done,
    note: note.trim() || current.note,
    updatedAt: new Date().toISOString(),
  }
  setItem(WEEKEND_KEY, next)
  return { ...next, isWeekend: current.isWeekend }
}

// ── 多学科试卷检测档案 ────────────────────────────────

export function getPaperRecords() {
  const saved = getItem(PAPERS_KEY, [])
  return Array.isArray(saved) ? saved : []
}

export function addPaperRecord({
  subject = 'math',
  title,
  score = '',
  totalScore = 150,
  durationMin = '',
  stuckNotes = '',
  syncToReview = true,
}) {
  const cleanTitle = title.trim()
  if (!cleanTitle) return null
  const numScore = score === '' ? null : Number(score)
  const numTotal = Number(totalScore) || 150
  const record = {
    id: `paper-${Date.now()}`,
    subject,
    title: cleanTitle,
    score: Number.isFinite(numScore) ? numScore : null,
    totalScore: numTotal,
    durationMin: durationMin === '' ? null : Number(durationMin),
    stuckNotes: stuckNotes.trim(),
    date: todayKey(),
    updatedAt: new Date().toISOString(),
  }
  const next = [record, ...getPaperRecords()]
  setItem(PAPERS_KEY, next)

  if (syncToReview && record.stuckNotes) {
    addReviewItem({
      subject,
      title: `${cleanTitle} · 复盘卡壳点`,
      prompt: `回顾「${cleanTitle}」，用自己的话讲清本次卡壳的题型与错因：`,
      answer: record.stuckNotes,
    })
  }
  return record
}

export function deletePaperRecord(id) {
  const next = getPaperRecords().filter((item) => item.id !== id)
  setItem(PAPERS_KEY, next)
  return next
}
