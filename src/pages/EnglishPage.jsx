import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { isAiConfigured } from '../services/aiService'
import {
  analyzeEnglishPaper,
  evaluateOralTranslation,
} from '../services/englishService'
import { compressComposeImage } from '../services/image'
import { addReviewItem, markCommissionDone } from '../services/studyData'
import './EnglishPage.css'

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export default function EnglishPage() {
  const [mode, setMode] = useState('paper') // 'paper' | 'translate'
  const [imageDataUrl, setImageDataUrl] = useState('')
  const [paperText, setPaperText] = useState('')
  const [userTranslation, setUserTranslation] = useState('')

  const [paperResult, setPaperResult] = useState(null)
  const [translateResult, setTranslateResult] = useState(null)
  const [savedKeys, setSavedKeys] = useState({})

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
        setUserTranslation((prev) => (prev ? `${prev} ${transcript}` : transcript))
      }
    }
    rec.onerror = () => {
      setListening(false)
      setErrorMsg('语音识别已中断，可继续打字或使用输入法听写。')
    }
    rec.onend = () => {
      setListening(false)
    }
    recognitionRef.current = rec
    rec.start()
    setListening(true)
  }

  const handleAnalyzePaper = async (e) => {
    e.preventDefault()
    if (!imageDataUrl && !paperText.trim()) {
      setErrorMsg('请拍一张英语试卷照片，或先粘贴英文段落。')
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await analyzeEnglishPaper({ paperText, imageDataUrl })
      setPaperResult(res)
    } catch (err) {
      setErrorMsg(err.message || '试卷精析失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleEvaluateTranslation = async (e) => {
    e.preventDefault()
    if (!imageDataUrl && !paperText.trim()) {
      setErrorMsg('请先上传英文文章图片或粘贴英文原文。')
      return
    }
    if (!userTranslation.trim()) {
      setErrorMsg('请先口述或输入你的中文翻译。')
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await evaluateOralTranslation({
        sourceText: paperText,
        userTranslation,
        imageDataUrl,
      })
      setTranslateResult(res)
    } catch (err) {
      setErrorMsg(err.message || '翻译诊断失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const saveToEbbinghaus = (key, title, prompt, answer) => {
    addReviewItem({
      subject: 'english',
      title,
      prompt,
      answer,
    })
    markCommissionDone('collect-weak-point', true)
    setSavedKeys((prev) => ({ ...prev, [key]: true }))
  }

  return (
    <div className="eng-page">
      <header className="eng-head">
        <div>
          <p className="eng-kicker">高考英语精析</p>
          <h1 className="eng-title">英语专区</h1>
        </div>
        <Link to="/study" className="eng-review-link">
          去复习库
        </Link>
      </header>

      {!aiReady && (
        <div className="eng-notice">
          <span>尚未配置 AI 接口，填写 API Key 或个人服务器地址后即可拍卷子析词、拆长难句和评翻译。</span>
          <Link to="/study?tab=settings" className="eng-btn-outline">
            去配置
          </Link>
        </div>
      )}

      <div className="eng-mode-bar" role="tablist" aria-label="英语精析模式">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'paper'}
          className={`eng-mode-btn ${mode === 'paper' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('paper')
            setErrorMsg('')
          }}
        >
          生词与长难句
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'translate'}
          className={`eng-mode-btn ${mode === 'translate' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('translate')
            setErrorMsg('')
          }}
        >
          口述翻译纠错
        </button>
      </div>

      <form
        className="eng-card eng-form"
        onSubmit={mode === 'paper' ? handleAnalyzePaper : handleEvaluateTranslation}
      >
        <div className="eng-field">
          <label>拍照 / 上传英语试卷或阅读文章</label>
          <div className="eng-upload-row">
            <label className="eng-btn-outline eng-file-label">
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
                className="eng-btn-outline"
                onClick={() => setImageDataUrl('')}
              >
                移除图片
              </button>
            )}
          </div>
          {imageDataUrl && (
            <div className="eng-preview">
              <img src={imageDataUrl} alt="已上传英语试卷预览" />
            </div>
          )}
        </div>

        <div className="eng-field">
          <label htmlFor="eng-source-text">
            {mode === 'paper' ? '或粘贴英文段落 / 题目（可选）' : '英文原文（没传图时必填）'}
          </label>
          <textarea
            id="eng-source-text"
            rows={4}
            placeholder="粘贴英语阅读理解或完形填空段落…"
            value={paperText}
            onChange={(e) => setPaperText(e.target.value)}
          />
        </div>

        {mode === 'translate' && (
          <div className="eng-field">
            <div className="eng-label-row">
              <label htmlFor="eng-user-trans">你的口述 / 文字翻译</label>
              <button
                type="button"
                className={`eng-voice-btn ${listening ? 'is-listening' : ''}`}
                onClick={handleToggleVoice}
              >
                {listening ? '停止口述' : speechSupported ? '语音口述翻译' : '语音提示'}
              </button>
            </div>
            <textarea
              id="eng-user-trans"
              rows={4}
              placeholder="把你读懂的意思口述或写出来，AI 会指出翻错的地方以及影响做题的关键偏差…"
              value={userTranslation}
              onChange={(e) => setUserTranslation(e.target.value)}
              required
            />
          </div>
        )}

        {errorMsg && <p className="eng-error">{errorMsg}</p>}

        <button type="submit" className="eng-btn-primary" disabled={loading}>
          {loading
            ? 'AI 正在分析…'
            : mode === 'paper'
              ? '提取高考 3500 高频词与长难句'
              : '诊断翻译并定位做题误区'}
        </button>
      </form>

      {mode === 'paper' && paperResult && (
        <div className="eng-results">
          <article className="eng-card">
            <p className="eng-summary">{paperResult.summary}</p>
          </article>

          {paperResult.vocabulary.length > 0 && (
            <section className="eng-section" aria-label="高考高频生词">
              <h2 className="eng-section-title">值得背的高考高频词</h2>
              {paperResult.vocabulary.map((v, idx) => {
                const key = `vocab-${idx}-${v.word}`
                return (
                  <article key={key} className="eng-card eng-item">
                    <div className="eng-item-top">
                      <strong className="eng-word">
                        {v.word} {v.partOfSpeech && <span>{v.partOfSpeech}</span>}
                      </strong>
                      <span className="eng-tag">{v.level}</span>
                    </div>
                    {v.phonetic && <p className="eng-phonetic">{v.phonetic}</p>}
                    <p className="eng-meaning">{v.meaning}</p>
                    {v.reason && <p className="eng-note">考点：{v.reason}</p>}
                    {v.example && <p className="eng-example">{v.example}</p>}
                    <button
                      type="button"
                      className="eng-btn-outline"
                      disabled={Boolean(savedKeys[key])}
                      onClick={() =>
                        saveToEbbinghaus(
                          key,
                          `${v.word}（${v.partOfSpeech || '高频词'}）`,
                          `回忆「${v.word}」在高考阅读中的核心释义与用法，并尝试造一个短句。`,
                          `${v.meaning}${v.reason ? `\n考点：${v.reason}` : ''}${v.example ? `\n例句：${v.example}` : ''}`
                        )
                      }
                    >
                      {savedKeys[key] ? '已加入艾宾浩斯复习' : '+ 加入艾宾浩斯复习'}
                    </button>
                  </article>
                )
              })}
            </section>
          )}

          {paperResult.sentences.length > 0 && (
            <section className="eng-section" aria-label="长难句拆解">
              <h2 className="eng-section-title">长难句拆解</h2>
              {paperResult.sentences.map((s, idx) => {
                const key = `sent-${idx}`
                return (
                  <article key={key} className="eng-card eng-item">
                    <p className="eng-original">{s.original}</p>
                    {s.structure && <p className="eng-note">结构：{s.structure}</p>}
                    {s.translation && <p className="eng-meaning">译文：{s.translation}</p>}
                    {s.grammarNote && <p className="eng-example">难点：{s.grammarNote}</p>}
                    <button
                      type="button"
                      className="eng-btn-outline"
                      disabled={Boolean(savedKeys[key])}
                      onClick={() =>
                        saveToEbbinghaus(
                          key,
                          `长难句：${s.original.slice(0, 36)}…`,
                          `划出主干并口头翻译：\n${s.original}`,
                          `结构：${s.structure}\n译文：${s.translation}`
                        )
                      }
                    >
                      {savedKeys[key] ? '已加入艾宾浩斯复习' : '+ 加入艾宾浩斯复习'}
                    </button>
                  </article>
                )
              })}
            </section>
          )}
        </div>
      )}

      {mode === 'translate' && translateResult && (
        <div className="eng-results">
          <article className="eng-card">
            <div className="eng-score-row">
              <span className="eng-score-label">翻译理解准确度</span>
              <strong className="eng-score-val">{translateResult.accuracyScore}</strong>
            </div>
            <p className="eng-summary">{translateResult.summary}</p>
          </article>

          {translateResult.mistakes.length > 0 && (
            <section className="eng-section" aria-label="翻译误区与做题关键点">
              <h2 className="eng-section-title">影响做题的理解偏差</h2>
              {translateResult.mistakes.map((m, idx) => {
                const key = `mistake-${idx}`
                return (
                  <article key={key} className="eng-card eng-item">
                    {m.originalSnippet && (
                      <p className="eng-original">{m.originalSnippet}</p>
                    )}
                    {m.userVersion && (
                      <p className="eng-note">你的理解：{m.userVersion}</p>
                    )}
                    {m.correctVersion && (
                      <p className="eng-meaning">准确理解：{m.correctVersion}</p>
                    )}
                    {m.examImpact && (
                      <p className="eng-impact">做题影响：{m.examImpact}</p>
                    )}
                    <button
                      type="button"
                      className="eng-btn-outline"
                      disabled={Boolean(savedKeys[key])}
                      onClick={() =>
                        saveToEbbinghaus(
                          key,
                          `易错理解：${(m.originalSnippet || m.correctVersion).slice(0, 34)}`,
                          `重新准确翻译并解释做题陷阱：\n${m.originalSnippet}`,
                          `准确理解：${m.correctVersion}\n做题影响：${m.examImpact}`
                        )
                      }
                    >
                      {savedKeys[key] ? '已加入艾宾浩斯复习' : '+ 加入艾宾浩斯复习'}
                    </button>
                  </article>
                )
              })}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
