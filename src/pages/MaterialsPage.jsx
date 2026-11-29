/**
 * 素材库：按主方向筛选人物实例与金句。
 *
 * 结构分两层：
 * - 主方向（5 个）用于筛选条，只显示有素材的，并带数量
 * - 旧细分标签保留为次要标签，在卡片底部以小号展示
 *
 * 每条素材的 fitFor / thesis / demo 只在 reviewed === true 时显示；
 * 未审定的条目只呈现原有的事实与来源。
 */

import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import characters from '../data/composition/characters.json'
import quotes from '../data/composition/quotes.json'
import {
  MAIN_TOPICS,
  MAIN_TOPIC_MAP,
  TOPIC_MAP,
  mainTopicOf,
} from '../data/composition/topics'
import './MaterialsPage.css'

function Sources({ sources }) {
  if (!sources?.length) return null
  return (
    <p className="mat-sources">
      来源：
      {sources.map((s, i) => (
        <span key={s.url}>
          {i > 0 && ' · '}
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.publisher}
          </a>
        </span>
      ))}
    </p>
  )
}

/** 主标签突出，次要标签缩小；与主方向同名的旧标签不重复渲染 */
function TopicTags({ item }) {
  const secondary = (item.topics || []).filter((id) => id !== item.mainTopic)
  return (
    <div className="mat-tags">
      {item.mainTopic && (
        <Link
          to={`/materials?topic=${item.mainTopic}`}
          className="mat-chip mat-chip--main"
        >
          {MAIN_TOPIC_MAP[item.mainTopic]?.label || item.mainTopic}
        </Link>
      )}
      {secondary.length > 0 && (
        <div className="mat-tags-secondary">
          {secondary.map((id) => (
            <Link key={id} to={`/materials?topic=${id}`} className="mat-chip mat-chip--minor">
              {TOPIC_MAP[id]?.label || id}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function CharacterCard({ item }) {
  const reviewed = item.reviewed === true
  return (
    <article className="mat-card">
      <div className="mat-card-top">
        <h2 className="mat-card-name">{item.name}</h2>
        <span className="mat-card-meta">
          {item.era} · {item.field}
        </span>
      </div>

      {reviewed && item.fitFor && <p className="mat-fitfor">{item.fitFor}</p>}
      {reviewed && item.thesis && <p className="mat-thesis">{item.thesis}</p>}
      {reviewed && item.demo && <p className="mat-demo">{item.demo}</p>}

      {!reviewed && <p className="mat-card-summary">{item.summary}</p>}

      <details className="mat-details">
        <summary>事实与来源</summary>
        <ul className="mat-card-facts">
          {item.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <Sources sources={item.sources} />
      </details>

      <TopicTags item={item} />
    </article>
  )
}

function QuoteCard({ item }) {
  return (
    <article className="mat-card mat-card--quote">
      <blockquote className="mat-quote">「{item.text}」</blockquote>
      <p className="mat-quote-author">—— {item.author}</p>
      <p className="mat-quote-source">{item.source}</p>
      <p className="mat-card-usable">{item.usableAs}</p>
      <TopicTags item={item} />
    </article>
  )
}

export default function MaterialsPage() {
  const [params, setParams] = useSearchParams()
  const [showAllTopics, setShowAllTopics] = useState(false)

  const rawActive = params.get('topic') || ''
  // 兼容旧链接（?topic=persistence），统一折算成主方向
  const active = rawActive ? mainTopicOf(rawActive) : ''

  const verifiedCharacters = useMemo(
    () => characters.filter((c) => c.verified),
    []
  )
  const verifiedQuotes = useMemo(() => quotes.filter((q) => q.verified), [])

  const counts = useMemo(() => {
    const map = {}
    for (const item of [...verifiedCharacters, ...verifiedQuotes]) {
      if (!item.mainTopic) continue
      map[item.mainTopic] = (map[item.mainTopic] || 0) + 1
    }
    return map
  }, [verifiedCharacters, verifiedQuotes])

  const availableTopics = MAIN_TOPICS.filter((t) => (counts[t.id] || 0) > 0)
  const collapsed = availableTopics.slice(0, 4)
  const visibleTopics = showAllTopics ? availableTopics : collapsed
  const hiddenCount = availableTopics.length - collapsed.length

  const filteredCharacters = active
    ? verifiedCharacters.filter((c) => c.mainTopic === active)
    : verifiedCharacters
  const filteredQuotes = active
    ? verifiedQuotes.filter((q) => q.mainTopic === active)
    : verifiedQuotes

  const total = filteredCharacters.length + filteredQuotes.length

  return (
    <div className="mat-page">
      <header className="mat-head">
        <div>
          <p className="mat-kicker">作文素材</p>
          <h1 className="mat-title">
            {active ? MAIN_TOPIC_MAP[active]?.label || '素材' : '全部素材'}
          </h1>
          <p className="mat-count">
            人物 {filteredCharacters.length} 条 · 金句 {filteredQuotes.length} 条
          </p>
        </div>
        <Link to="/" className="mat-back">
          返回首页
        </Link>
      </header>

      <div className="mat-filters">
        <button
          type="button"
          className={`mat-filter ${!active ? 'is-active' : ''}`}
          onClick={() => setParams({})}
        >
          全部
        </button>
        {visibleTopics.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`mat-filter ${active === t.id ? 'is-active' : ''}`}
            onClick={() => setParams({ topic: t.id })}
          >
            {t.label}
            <span className="mat-filter-count">{counts[t.id]}</span>
          </button>
        ))}
        {hiddenCount > 0 && (
          <button
            type="button"
            className="mat-filter mat-filter--more"
            onClick={() => setShowAllTopics((v) => !v)}
          >
            {showAllTopics ? '收起' : `更多方向（${hiddenCount}）`}
          </button>
        )}
      </div>

      {total === 0 ? (
        <p className="mat-empty">
          这个方向还没有已核实的素材。素材必须查到权威来源才入库，宁缺毋滥。
        </p>
      ) : (
        <>
          {filteredCharacters.length > 0 && (
            <section className="mat-section">
              <h2 className="mat-section-title">人物实例</h2>
              {filteredCharacters.map((c) => (
                <CharacterCard key={c.id} item={c} />
              ))}
            </section>
          )}

          {filteredQuotes.length > 0 && (
            <section className="mat-section">
              <h2 className="mat-section-title">金句名言</h2>
              {filteredQuotes.map((q) => (
                <QuoteCard key={q.id} item={q} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  )
}
