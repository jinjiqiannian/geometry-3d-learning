import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  SUBJECTS,
  SUBJECT_MAP,
  addPaperRecord,
  deletePaperRecord,
  getPaperRecords,
  getWeekendEvent,
  toggleWeekendEventDone,
} from '../services/studyData'
import './PapersPage.css'

export default function PapersPage() {
  const [records, setRecords] = useState(() => getPaperRecords())
  const [weekend, setWeekend] = useState(() => getWeekendEvent())
  const [filterSubject, setFilterSubject] = useState('all')

  // 录入新试卷表单
  const [subject, setSubject] = useState('math')
  const [title, setTitle] = useState('')
  const [score, setScore] = useState('')
  const [totalScore, setTotalScore] = useState('150')
  const [durationMin, setDurationMin] = useState('')
  const [stuckNotes, setStuckNotes] = useState('')
  const [syncToReview, setSyncToReview] = useState(true)
  const [savedTip, setSavedTip] = useState('')

  const visibleRecords = useMemo(() => {
    if (filterSubject === 'all') return records
    return records.filter((r) => r.subject === filterSubject)
  }, [records, filterSubject])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    addPaperRecord({
      subject,
      title,
      score,
      totalScore,
      durationMin,
      stuckNotes,
      syncToReview,
    })
    setRecords(getPaperRecords())
    setTitle('')
    setScore('')
    setDurationMin('')
    setStuckNotes('')
    setSavedTip(
      syncToReview && stuckNotes.trim()
        ? '试卷已存档，卡壳点已自动加入艾宾浩斯复习队列。'
        : '试卷已存档。'
    )
  }

  const handleDelete = (id) => {
    setRecords(deletePaperRecord(id))
  }

  const handleToggleWeekend = () => {
    setWeekend(toggleWeekendEventDone())
  }

  return (
    <div className="papers-page">
      <header className="papers-head">
        <div>
          <p className="papers-kicker">多学科实战检测</p>
          <h1 className="papers-title">试卷与挑战</h1>
        </div>
        <Link to="/study?tab=feynman" className="papers-ai-link">
          拍卷子 AI 反考
        </Link>
      </header>

      <article className="papers-card papers-card--event">
        <div className="papers-card-top">
          <span className="papers-tag">
            {weekend.isWeekend ? '周末大活动进行中' : '本周大活动预告'}
          </span>
          <span className="papers-meta">{weekend.done ? '已完成' : '待挑战'}</span>
        </div>
        <h2 className="papers-card-title">{weekend.title}</h2>
        <p className="papers-desc">{weekend.desc}</p>
        <div className="papers-event-actions">
          <button
            type="button"
            className="papers-btn-primary"
            onClick={handleToggleWeekend}
          >
            {weekend.done ? '取消完成标记' : '打卡完成本周大活动'}
          </button>
          <Link to="/study?tab=feynman" className="papers-btn-outline">
            让 AI 听我讲卷子
          </Link>
        </div>
      </article>

      <form className="papers-card papers-form" onSubmit={handleSubmit}>
        <h2 className="papers-card-title">记录一套试卷检测</h2>

        <div className="papers-row-2">
          <div className="papers-field">
            <label htmlFor="paper-subject">学科</label>
            <select
              id="paper-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="papers-field">
            <label htmlFor="paper-duration">用时（分钟，可选）</label>
            <input
              id="paper-duration"
              type="number"
              min="1"
              max="300"
              placeholder="例如 120"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
            />
          </div>
        </div>

        <div className="papers-field">
          <label htmlFor="paper-title">试卷名称</label>
          <input
            id="paper-title"
            type="text"
            placeholder="例如：2025 全国新高考 I 卷数学 / 高三一模物理"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="papers-row-2">
          <div className="papers-field">
            <label htmlFor="paper-score">得分（可选）</label>
            <input
              id="paper-score"
              type="number"
              step="0.5"
              placeholder="例如 118"
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </div>

          <div className="papers-field">
            <label htmlFor="paper-total">满分</label>
            <input
              id="paper-total"
              type="number"
              min="1"
              value={totalScore}
              onChange={(e) => setTotalScore(e.target.value)}
            />
          </div>
        </div>

        <div className="papers-field">
          <label htmlFor="paper-stuck">卡壳点 / 错题复盘（可选）</label>
          <textarea
            id="paper-stuck"
            rows={3}
            placeholder="记下最耗时的题型、漏掉的条件或思路卡壳处…"
            value={stuckNotes}
            onChange={(e) => setStuckNotes(e.target.value)}
          />
        </div>

        <label className="papers-checkbox">
          <input
            type="checkbox"
            checked={syncToReview}
            onChange={(e) => setSyncToReview(e.target.checked)}
          />
          <span>同时把卡壳点加入艾宾浩斯复习队列</span>
        </label>

        {savedTip && <p className="papers-tip">{savedTip}</p>}

        <button type="submit" className="papers-btn-primary">
          保存本次试卷记录
        </button>
      </form>

      <section className="papers-section" aria-label="历史试卷档案">
        <div className="papers-section-head">
          <h2 className="papers-section-title">历史试卷档案（{visibleRecords.length}）</h2>
        </div>

        <div className="papers-filters" role="group" aria-label="按学科筛选试卷">
          <button
            type="button"
            className={`papers-filter ${filterSubject === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilterSubject('all')}
          >
            全部
          </button>
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`papers-filter ${filterSubject === s.id ? 'is-active' : ''}`}
              onClick={() => setFilterSubject(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {visibleRecords.length === 0 ? (
          <div className="papers-card papers-empty">
            还没有该学科的试卷检测记录，做完一套卷子后可以在上方录入成绩与卡壳点。
          </div>
        ) : (
          <div className="papers-list">
            {visibleRecords.map((item) => {
              const rate =
                item.score !== null && item.totalScore > 0
                  ? Math.round((item.score / item.totalScore) * 100)
                  : null
              return (
                <article key={item.id} className="papers-card papers-item">
                  <div className="papers-card-top">
                    <span className="papers-tag">
                      {SUBJECT_MAP[item.subject] || '通用'}
                    </span>
                    <span className="papers-meta">
                      {item.date}
                      {item.durationMin ? ` · ${item.durationMin} 分钟` : ''}
                    </span>
                  </div>
                  <h3 className="papers-item-title">{item.title}</h3>
                  {item.score !== null && (
                    <p className="papers-score">
                      得分 <strong>{item.score}</strong> / {item.totalScore}
                      {rate !== null ? `（得分率 ${rate}%）` : ''}
                    </p>
                  )}
                  {item.stuckNotes && (
                    <p className="papers-stuck">{item.stuckNotes}</p>
                  )}
                  <div className="papers-item-actions">
                    <Link to="/study?tab=feynman" className="papers-btn-outline">
                      去 AI 复盘讲题
                    </Link>
                    <button
                      type="button"
                      className="papers-btn-danger"
                      onClick={() => handleDelete(item.id)}
                    >
                      删除
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
