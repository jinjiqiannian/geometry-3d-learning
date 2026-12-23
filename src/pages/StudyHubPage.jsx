import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  EBBINGHAUS_INTERVALS,
  SUBJECTS,
  SUBJECT_MAP,
  addReviewItem,
  getDailyCommissions,
  getDueReviewItems,
  getReviewItems,
  getWeekendEvent,
  recordReviewResult,
  toggleCommission,
  toggleWeekendEventDone,
} from '../services/studyData'
import {
  exportStudyData,
  getConfig,
  importStudyData,
  pullBackupFromServer,
  pushBackupToServer,
  saveConfig,
} from '../services/storageService'
import FeynmanPanel from '../components/FeynmanPanel'
import './StudyHubPage.css'

const TABS = [
  { id: 'review', label: '艾宾浩斯复习' },
  { id: 'feynman', label: 'AI 费曼' },
  { id: 'commissions', label: '委托与活动' },
  { id: 'settings', label: 'AI 与服务器' },
]

export default function StudyHubPage() {
  const [params, setParams] = useSearchParams()
  const rawTab = params.get('tab') || 'review'
  const activeTab = TABS.some((t) => t.id === rawTab) ? rawTab : 'review'

  const [allReviews, setAllReviews] = useState(() => getReviewItems())
  const [dueReviews, setDueReviews] = useState(() => getDueReviewItems())
  const [feynmanNote, setFeynmanNote] = useState('')
  const [revealed, setRevealed] = useState(false)

  // 新增知识点表单
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSubject, setNewSubject] = useState('general')
  const [newTitle, setNewTitle] = useState('')
  const [newAnswer, setNewAnswer] = useState('')

  // 委托与周末活动
  const [commissions, setCommissions] = useState(() => getDailyCommissions())
  const [weekend, setWeekend] = useState(() => getWeekendEvent())
  const [weekendNote, setWeekendNote] = useState(() => getWeekendEvent().note || '')

  // AI 与服务器配置
  const [config, setConfig] = useState(() => getConfig())
  const [statusMsg, setStatusMsg] = useState('')
  const [syncing, setSyncing] = useState(false)

  const currentCard = dueReviews[0] || null
  const completedCommissions = commissions.items.filter((i) => i.done).length

  const refreshReviewState = () => {
    setAllReviews(getReviewItems())
    setDueReviews(getDueReviewItems())
    setCommissions(getDailyCommissions())
  }

  const handleRate = (rating) => {
    if (!currentCard) return
    recordReviewResult(currentCard.id, rating, feynmanNote)
    setFeynmanNote('')
    setRevealed(false)
    refreshReviewState()
  }

  const handleAddCard = (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    addReviewItem({
      subject: newSubject,
      title: newTitle,
      answer: newAnswer,
    })
    setNewTitle('')
    setNewAnswer('')
    setShowAddForm(false)
    refreshReviewState()
  }

  const handleToggleCommission = (id) => {
    setCommissions(toggleCommission(id))
  }

  const handleToggleWeekend = () => {
    setWeekend(toggleWeekendEventDone(weekendNote))
  }

  const handleSaveConfig = (e) => {
    e.preventDefault()
    const next = saveConfig(config)
    setConfig(next)
    setStatusMsg('配置已保存到本地。')
  }

  const handleExport = () => {
    try {
      const text = exportStudyData()
      const blob = new Blob([text], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `jidong-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setStatusMsg('已导出学习数据备份（JSON）。')
    } catch {
      setStatusMsg('导出失败，请重试。')
    }
  }

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const count = importStudyData(text)
      refreshReviewState()
      setWeekend(getWeekendEvent())
      setStatusMsg(`已恢复 ${count} 组学习记录。`)
    } catch (err) {
      setStatusMsg(err.message || '导入失败，请检查文件格式。')
    } finally {
      e.target.value = ''
    }
  }

  const handleServerPush = async () => {
    setSyncing(true)
    setStatusMsg('')
    try {
      saveConfig(config)
      await pushBackupToServer()
      setStatusMsg('已上传备份到个人服务器。')
    } catch (err) {
      setStatusMsg(err.message || '上传同步失败，请检查服务器地址与接口。')
    } finally {
      setSyncing(false)
    }
  }

  const handleServerPull = async () => {
    setSyncing(true)
    setStatusMsg('')
    try {
      saveConfig(config)
      const count = await pullBackupFromServer()
      refreshReviewState()
      setWeekend(getWeekendEvent())
      setStatusMsg(`已从个人服务器拉取并恢复 ${count} 组学习记录。`)
    } catch (err) {
      setStatusMsg(err.message || '拉取同步失败，请检查服务器地址与接口。')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="study-page">
      <header className="study-head">
        <div>
          <p className="study-kicker">多学科学习中枢</p>
          <h1 className="study-title">学习与复习</h1>
        </div>
        <span className="study-badge">
          今日待复习 {dueReviews.length} 条
        </span>
      </header>

      <div className="study-tabs" role="tablist" aria-label="学习功能切换">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`study-tab ${activeTab === tab.id ? 'is-active' : ''}`}
            onClick={() => setParams(tab.id === 'review' ? {} : { tab: tab.id })}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'review' && (
        <section className="study-panel" aria-label="艾宾浩斯复习">
          <div className="study-toolbar">
            <span className="study-meta">
              复习库共 {allReviews.length} 条 · 间隔 {EBBINGHAUS_INTERVALS.join('/')} 天
            </span>
            <button
              type="button"
              className="study-btn-outline"
              onClick={() => setShowAddForm((v) => !v)}
            >
              {showAddForm ? '收起' : '+ 新增知识点'}
            </button>
          </div>

          {showAddForm && (
            <form className="study-card study-form" onSubmit={handleAddCard}>
              <div className="study-field">
                <label htmlFor="new-subject">学科</label>
                <select
                  id="new-subject"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="study-field">
                <label htmlFor="new-title">知识点 / 生词 / 卡壳题</label>
                <input
                  id="new-title"
                  type="text"
                  placeholder="例如：定语从句非限制性用法 / 导数极值点偏移"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>
              <div className="study-field">
                <label htmlFor="new-answer">对照要点（可选）</label>
                <textarea
                  id="new-answer"
                  rows={3}
                  placeholder="写下核心结论或易错点，复习时先隐藏、自述后再展开核对"
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                />
              </div>
              <button type="submit" className="study-btn-primary">
                加入艾宾浩斯复习
              </button>
            </form>
          )}

          {currentCard ? (
            <article className="study-card">
              <div className="study-card-top">
                <span className="study-tag">
                  {SUBJECT_MAP[currentCard.subject] || '通用'}
                </span>
                <span className="study-card-stage">
                  第 {currentCard.stage + 1} 轮 · 记忆巩固
                </span>
              </div>

              <h2 className="study-card-title">{currentCard.title}</h2>
              <p className="study-card-prompt">{currentCard.prompt}</p>

              <div className="study-field">
                <label htmlFor="feynman-note">费曼自述（用自己的话讲一遍）</label>
                <textarea
                  id="feynman-note"
                  rows={4}
                  placeholder="先不看答案，尝试讲清核心思路或作文用法，看看哪里会卡壳…"
                  value={feynmanNote}
                  onChange={(e) => setFeynmanNote(e.target.value)}
                />
              </div>

              {!revealed ? (
                <button
                  type="button"
                  className="study-btn-primary"
                  onClick={() => setRevealed(true)}
                >
                  展开参考要点对照
                </button>
              ) : (
                <div className="study-answer-box">
                  <p className="study-answer-label">参考要点</p>
                  <p className="study-answer-text">{currentCard.answer}</p>

                  <div className="study-rate-row">
                    <button
                      type="button"
                      className="study-rate study-rate--forgot"
                      onClick={() => handleRate('forgot')}
                    >
                      忘了（明天重练）
                    </button>
                    <button
                      type="button"
                      className="study-rate study-rate--fuzzy"
                      onClick={() => handleRate('fuzzy')}
                    >
                      模糊（明天巩固）
                    </button>
                    <button
                      type="button"
                      className="study-rate study-rate--good"
                      onClick={() => handleRate('good')}
                    >
                      记住了（拉长间隔）
                    </button>
                  </div>
                </div>
              )}
            </article>
          ) : (
            <div className="study-card study-empty">
              <p className="study-empty-title">今日艾宾浩斯待复习已全部清空</p>
              <p className="study-empty-desc">
                你可以点击右上角「+ 新增知识点」录入新的卡壳点，或前往其他专区继续学习。
              </p>
            </div>
          )}
        </section>
      )}

      {activeTab === 'feynman' && (
        <FeynmanPanel
          onReviewAdded={refreshReviewState}
          onOpenSettings={() => setParams({ tab: 'settings' })}
        />
      )}

      {activeTab === 'commissions' && (
        <section className="study-panel" aria-label="每日委托与周末大活动">
          <article className="study-card">
            <div className="study-card-top">
              <h2 className="study-card-title">每日委托</h2>
              <span className="study-card-stage">
                {completedCommissions} / {commissions.items.length}
              </span>
            </div>
            <div className="study-progress" aria-hidden="true">
              <div
                className="study-progress-fill"
                style={{
                  width: `${(completedCommissions / Math.max(commissions.items.length, 1)) * 100}%`,
                }}
              />
            </div>

            <ul className="study-commission-list">
              {commissions.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`study-commission ${item.done ? 'is-done' : ''}`}
                    onClick={() => handleToggleCommission(item.id)}
                  >
                    <span className="study-check" aria-hidden="true">
                      {item.done ? '✓' : ''}
                    </span>
                    <span className="study-commission-body">
                      <span className="study-commission-title">{item.title}</span>
                      <span className="study-commission-meta">
                        {SUBJECT_MAP[item.subject] || '通用'} · {item.reward}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </article>

          <article className="study-card study-card--event">
            <div className="study-card-top">
              <span className="study-tag">
                {weekend.isWeekend ? '周末活动进行中' : '本周挑战预告'}
              </span>
              <span className="study-card-stage">
                {weekend.done ? '已完成' : '未完成'}
              </span>
            </div>
            <h2 className="study-card-title">{weekend.title}</h2>
            <p className="study-card-prompt">{weekend.desc}</p>

            <div className="study-field">
              <label htmlFor="weekend-note">本次挑战复盘记录</label>
              <textarea
                id="weekend-note"
                rows={3}
                placeholder="记下本次检测的得分或最卡壳的 3 个知识点…"
                value={weekendNote}
                onChange={(e) => setWeekendNote(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="study-btn-primary"
              onClick={handleToggleWeekend}
            >
              {weekend.done ? '取消完成标记' : '完成本周大活动'}
            </button>
          </article>
        </section>
      )}

      {activeTab === 'settings' && (
        <section className="study-panel" aria-label="AI 与个人服务器设置">
          <form className="study-card study-form" onSubmit={handleSaveConfig}>
            <h2 className="study-card-title">AI 接口与服务器模式</h2>
            <p className="study-card-prompt">
              当前默认纯本地保存；填写 API Key 后可供二期费曼打分与三期英语精析使用，未来搭好个人服务器后可直接切至服务端代理。
            </p>

            <div className="study-field">
              <label htmlFor="ai-mode">连接模式</label>
              <select
                id="ai-mode"
                value={config.aiProviderMode}
                onChange={(e) =>
                  setConfig({ ...config, aiProviderMode: e.target.value })
                }
              >
                <option value="direct">本地直连大模型 API（填写自己的 Key）</option>
                <option value="server-proxy">个人服务器代理（未来迁服模式）</option>
              </select>
            </div>

            {config.aiProviderMode === 'direct' ? (
              <>
                <div className="study-field">
                  <label htmlFor="ai-base-url">API Base URL（OpenAI 兼容）</label>
                  <input
                    id="ai-base-url"
                    type="url"
                    value={config.aiBaseUrl}
                    onChange={(e) =>
                      setConfig({ ...config, aiBaseUrl: e.target.value })
                    }
                    placeholder="https://api.deepseek.com/v1"
                  />
                </div>
                <div className="study-field">
                  <label htmlFor="ai-model">模型名称</label>
                  <input
                    id="ai-model"
                    type="text"
                    value={config.aiModel}
                    onChange={(e) =>
                      setConfig({ ...config, aiModel: e.target.value })
                    }
                    placeholder="deepseek-chat"
                  />
                </div>
                <div className="study-field">
                  <label htmlFor="ai-key">API Key（仅保存在本机）</label>
                  <input
                    id="ai-key"
                    type="password"
                    value={config.aiApiKey}
                    onChange={(e) =>
                      setConfig({ ...config, aiApiKey: e.target.value })
                    }
                    placeholder="sk-..."
                  />
                </div>
              </>
            ) : (
              <>
                <div className="study-field">
                  <label htmlFor="server-url">个人服务器地址</label>
                  <input
                    id="server-url"
                    type="url"
                    value={config.serverUrl}
                    onChange={(e) =>
                      setConfig({ ...config, serverUrl: e.target.value })
                    }
                    placeholder="https://your-server.example.com"
                  />
                </div>
                <div className="study-field">
                  <label htmlFor="server-token">访问令牌（可选）</label>
                  <input
                    id="server-token"
                    type="password"
                    value={config.serverToken}
                    onChange={(e) =>
                      setConfig({ ...config, serverToken: e.target.value })
                    }
                  />
                </div>
              </>
            )}

            <button type="submit" className="study-btn-primary">
              保存配置
            </button>
          </form>

          <article className="study-card">
            <h2 className="study-card-title">学习数据备份与个人服务器同步</h2>
            <p className="study-card-prompt">
              支持导出标准 JSON 本地备份；配置个人服务器地址后，可直接通过 PUT / GET /api/study/backup 实现双向同步。
            </p>
            <div className="study-backup-row">
              <button
                type="button"
                className="study-btn-outline"
                onClick={handleExport}
              >
                导出 JSON 备份
              </button>
              <label className="study-btn-outline study-import-label">
                导入 JSON 恢复
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImport}
                  hidden
                />
              </label>
              <button
                type="button"
                className="study-btn-outline"
                disabled={syncing}
                onClick={handleServerPush}
              >
                {syncing ? '同步中…' : '上传到个人服务器'}
              </button>
              <button
                type="button"
                className="study-btn-outline"
                disabled={syncing}
                onClick={handleServerPull}
              >
                从个人服务器拉取
              </button>
            </div>
            {statusMsg && <p className="study-status">{statusMsg}</p>}
          </article>
        </section>
      )}
    </div>
  )
}
