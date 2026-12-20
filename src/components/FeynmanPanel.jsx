import { useEffect, useRef, useState } from 'react'
import { isAiConfigured } from '../services/aiService'
import {
  evaluateFeynman,
  generatePaperQuestions,
} from '../services/feynmanService'
import { compressComposeImage } from '../services/image'
import {
  SUBJECTS,
  addReviewItem,
  markCommissionDone,
} from '../services/studyData'

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export default function FeynmanPanel({ onReviewAdded, onOpenSettings }) {
  const [mode, setMode] = useState('teach') // 'teach' | 'quiz'
  const [subject, setSubject] = useState('general')

  // 共享的试卷/题目照片
  const [imageDataUrl, setImageDataUrl] = useState('')
  const [imageHint, setImageHint] = useState('')

  // 模式 1：讲给 AI 听
  const [topic, setTopic] = useState('')
  const [explanation, setExplanation] = useState('')
  const [evalResult, setEvalResult] = useState(null)
  const [addedPoints, setAddedPoints] = useState({})

  // 模式 2：拍卷子 AI 反考
  const [paperText, setPaperText] = useState('')
  const [quizResult, setQuizResult] = useState(null)

  // 状态与语音口述
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)

  const aiReady = isAiConfigured()
  const speechSupported = Boolean(getSpeechRecognitionCtor())

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.()
      } catch {
        // ignore
      }
    }
  }, [])

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setErrorMsg('')
    try {
      const compressed = await compressComposeImage(file, 1280, 0.82)
      setImageDataUrl(compressed)
      setImageHint(file.name || '已添加试卷图片')
    } catch (err) {
      setErrorMsg(err.message || '图片处理失败，请重试')
    } finally {
      e.target.value = ''
    }
  }

  const handleToggleVoice = () => {
    setErrorMsg('')
    if (listening) {
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      setErrorMsg('当前浏览器不支持原生语音识别，可直接使用手机输入法语音听写。')
      return
    }
    const rec = new Ctor()
    rec.lang = 'zh-CN'
    rec.continuous = true
    rec.interimResults = false
    rec.onresult = (event) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript || ''
      }
      if (transcript) {
        setExplanation((prev) => (prev ? `${prev} ${transcript}` : transcript))
      }
    }
    rec.onerror = () => {
      setListening(false)
      setErrorMsg('语音识别已中断，可继续打字或使用手机输入法听写。')
    }
    rec.onend = () => {
      setListening(false)
    }
    recognitionRef.current = rec
    rec.start()
    setListening(true)
  }

  const handleEvaluate = async (e) => {
    e.preventDefault()
    if (!explanation.trim()) {
      setErrorMsg('请先口述或输入你的讲解内容。')
      return
    }
    setLoading(true)
    setErrorMsg('')
    setAddedPoints({})
    try {
      const res = await evaluateFeynman({
        subject,
        topic,
        explanation,
        imageDataUrl,
      })
      setEvalResult(res)
      markCommissionDone('feynman-once', true)
      onReviewAdded?.()
    } catch (err) {
      setErrorMsg(err.message || 'AI 评估失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateQuiz = async (e) => {
    e.preventDefault()
    if (!imageDataUrl && !paperText.trim()) {
      setErrorMsg('请上传试卷/题目照片，或先粘贴题目文字。')
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await generatePaperQuestions({
        subject,
        paperText,
        imageDataUrl,
      })
      setQuizResult(res)
    } catch (err) {
      setErrorMsg(err.message || '生成反考问题失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const handleAddStuckToReview = (stuck, index) => {
    addReviewItem({
      subject,
      title: stuck.point,
      prompt: `请用费曼学习法重新讲清卡壳点：「${stuck.point}」`,
      answer: stuck.supplement || '结合错题与补充说明重新复述。',
    })
    setAddedPoints((prev) => ({ ...prev, [index]: true }))
    onReviewAdded?.()
  }

  const handleAnswerQuestion = (questionText) => {
    setTopic(questionText)
    setExplanation('')
    setEvalResult(null)
    setMode('teach')
  }

  return (
    <section className="study-panel" aria-label="AI 费曼专区">
      {!aiReady && (
        <div className="feynman-notice">
          <span>尚未配置 AI 接口，填写你自己的 API Key 或个人服务器后即可开始打分与反考。</span>
          <button
            type="button"
            className="study-btn-outline"
            onClick={onOpenSettings}
          >
            去配置
          </button>
        </div>
      )}

      <div className="feynman-mode-bar" role="group" aria-label="费曼模式切换">
        <button
          type="button"
          className={`feynman-mode-btn ${mode === 'teach' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('teach')
            setErrorMsg('')
          }}
        >
          讲给 AI 听（打分补漏）
        </button>
        <button
          type="button"
          className={`feynman-mode-btn ${mode === 'quiz' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('quiz')
            setErrorMsg('')
          }}
        >
          拍卷子 AI 反考
        </button>
      </div>

      {mode === 'teach' ? (
        <>
          <form className="study-card study-form" onSubmit={handleEvaluate}>
            <div className="study-field">
              <label htmlFor="feynman-subject">学科</label>
              <select
                id="feynman-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="study-field">
              <label htmlFor="feynman-topic">知识点 / 题目（可选）</label>
              <input
                id="feynman-topic"
                type="text"
                placeholder="例如：函数单调性与导数符号 / 这套卷子第 18 题"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>

            <div className="study-field">
              <label>附带试卷 / 题目照片（可选，讲卷子时可用）</label>
              <div className="feynman-upload-row">
                <label className="study-btn-outline study-import-label">
                  {imageDataUrl ? '更换试卷照片' : '拍照 / 选试卷图'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    hidden
                  />
                </label>
                {imageDataUrl && (
                  <button
                    type="button"
                    className="study-btn-outline"
                    onClick={() => {
                      setImageDataUrl('')
                      setImageHint('')
                    }}
                  >
                    移除图片
                  </button>
                )}
              </div>
              {imageDataUrl && (
                <div className="feynman-preview">
                  <img src={imageDataUrl} alt={imageHint || '已上传试卷预览'} />
                </div>
              )}
            </div>

            <div className="study-field">
              <div className="feynman-label-row">
                <label htmlFor="feynman-explain">你的讲解（试着把 AI 讲懂）</label>
                <button
                  type="button"
                  className={`feynman-voice-btn ${listening ? 'is-listening' : ''}`}
                  onClick={handleToggleVoice}
                >
                  {listening ? '停止口述' : speechSupported ? '语音口述' : '语音提示'}
                </button>
              </div>
              <textarea
                id="feynman-explain"
                rows={5}
                placeholder="用自己的话讲一遍核心原理、解题步骤或易错前提，AI 会标出你卡壳的地方…"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                required
              />
            </div>

            {errorMsg && <p className="feynman-error">{errorMsg}</p>}

            <button type="submit" className="study-btn-primary" disabled={loading}>
              {loading ? 'AI 正在听讲评估…' : '提交给 AI 打分与找卡壳点'}
            </button>
          </form>

          {evalResult && (
            <article className="study-card feynman-report" aria-label="AI 费曼评估报告">
              <div className="feynman-score-grid">
                <div className="feynman-score-box">
                  <span className="feynman-score-label">表达清晰度</span>
                  <strong className="feynman-score-val">{evalResult.expressionScore}</strong>
                </div>
                <div className="feynman-score-box">
                  <span className="feynman-score-label">知识掌握度</span>
                  <strong className="feynman-score-val">{evalResult.masteryScore}</strong>
                </div>
              </div>

              <p className="feynman-summary">{evalResult.summary}</p>

              {evalResult.stuckPoints.length > 0 && (
                <div className="feynman-stuck-list">
                  <h3 className="feynman-subhead">卡壳点与补充知识</h3>
                  {evalResult.stuckPoints.map((stuck, idx) => (
                    <div key={`${stuck.point}-${idx}`} className="feynman-stuck-item">
                      <p className="feynman-stuck-title">{stuck.point}</p>
                      {stuck.supplement && (
                        <p className="feynman-stuck-desc">{stuck.supplement}</p>
                      )}
                      <button
                        type="button"
                        className="study-btn-outline"
                        disabled={Boolean(addedPoints[idx])}
                        onClick={() => handleAddStuckToReview(stuck, idx)}
                      >
                        {addedPoints[idx] ? '已加入艾宾浩斯复习' : '+ 加入艾宾浩斯复习'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {evalResult.followUpQuestion && (
                <div className="feynman-followup">
                  <p className="feynman-subhead">AI 追问</p>
                  <p className="feynman-stuck-desc">{evalResult.followUpQuestion}</p>
                  <button
                    type="button"
                    className="study-btn-outline"
                    onClick={() => handleAnswerQuestion(evalResult.followUpQuestion)}
                  >
                    围绕追问继续讲
                  </button>
                </div>
              )}
            </article>
          )}
        </>
      ) : (
        <>
          <form className="study-card study-form" onSubmit={handleGenerateQuiz}>
            <div className="study-field">
              <label htmlFor="quiz-subject">学科</label>
              <select
                id="quiz-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="study-field">
              <label>拍照 / 上传试卷、题目或作业</label>
              <div className="feynman-upload-row">
                <label className="study-btn-outline study-import-label">
                  {imageDataUrl ? '更换试卷照片' : '拍照 / 选试卷图'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    hidden
                  />
                </label>
                {imageDataUrl && (
                  <button
                    type="button"
                    className="study-btn-outline"
                    onClick={() => {
                      setImageDataUrl('')
                      setImageHint('')
                    }}
                  >
                    移除图片
                  </button>
                )}
              </div>
              {imageDataUrl && (
                <div className="feynman-preview">
                  <img src={imageDataUrl} alt={imageHint || '已上传试卷预览'} />
                </div>
              )}
            </div>

            <div className="study-field">
              <label htmlFor="quiz-paper-text">或直接粘贴题目 / 卷子文字（可选）</label>
              <textarea
                id="quiz-paper-text"
                rows={4}
                placeholder="没拍照也可以直接粘贴错题或知识点，AI 会针对性出 3 道反考题…"
                value={paperText}
                onChange={(e) => setPaperText(e.target.value)}
              />
            </div>

            {errorMsg && <p className="feynman-error">{errorMsg}</p>}

            <button type="submit" className="study-btn-primary" disabled={loading}>
              {loading ? 'AI 正在审题出题…' : '让 AI 针对卷子反考我'}
            </button>
          </form>

          {quizResult && (
            <article className="study-card feynman-report" aria-label="AI 反考问题列表">
              <p className="feynman-summary">{quizResult.paperSummary}</p>
              <div className="feynman-stuck-list">
                {quizResult.questions.map((q, idx) => (
                  <div key={`${q.question}-${idx}`} className="feynman-stuck-item">
                    <p className="feynman-stuck-title">
                      第 {idx + 1} 问：{q.question}
                    </p>
                    <p className="feynman-stuck-desc">考察点：{q.focus}</p>
                    <button
                      type="button"
                      className="study-btn-outline"
                      onClick={() => handleAnswerQuestion(q.question)}
                    >
                      我来给 AI 讲这道题
                    </button>
                  </div>
                ))}
              </div>
            </article>
          )}
        </>
      )}
    </section>
  )
}
