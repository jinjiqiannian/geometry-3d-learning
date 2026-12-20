/**
 * 全局学习中枢首页。
 *
 * 三层轻结构：
 * 1. 今日行动引导 —— 艾宾浩斯待复习 + 每日委托进度
 * 2. 各专区快捷入口 —— 连接学习复习 / 语文素材 / 英语精析 / 试卷挑战
 * 3. 紧凑版今日人物推送 —— 保留单张已核实人物卡（支持换一批），不再偏向单一板块
 */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import characters from '../data/composition/characters.json'
import { MAIN_TOPIC_MAP } from '../data/composition/topics'
import {
  getDailyCommissions,
  getDueReviewItems,
  getWeekendEvent,
} from '../services/studyData'
import './HomePage.css'

const DAY_MS = 86400000
const verifiedCharacters = characters.filter((item) => item.verified === true)

const HUB_ENTRIES = [
  {
    to: '/study',
    title: '学习与复习',
    desc: '费曼自述 · 艾宾浩斯遗忘曲线',
  },
  {
    to: '/materials',
    title: '语文素材库',
    desc: '按作文方向查人物与金句',
  },
  {
    to: '/english',
    title: '英语精析',
    desc: '3500 高频生词 · 长难句 · 翻译',
  },
  {
    to: '/papers',
    title: '试卷与挑战',
    desc: '多学科卷子检测 · 周末大活动',
  },
]

function pick(list, day, shift) {
  return list.length ? list[(day + shift) % list.length] : null
}

function todayLabel() {
  const d = new Date()
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

export default function HomePage() {
  const [shift, setShift] = useState(0)
  const day = useMemo(() => Math.floor(Date.now() / DAY_MS), [])

  const character = pick(verifiedCharacters, day, shift)
  const dueCount = useMemo(() => getDueReviewItems().length, [])
  const commissions = useMemo(() => getDailyCommissions(), [])
  const weekend = useMemo(() => getWeekendEvent(), [])

  const doneCount = commissions.items.filter((i) => i.done).length
  const totalCount = commissions.items.length
  const mainTopic = character ? MAIN_TOPIC_MAP[character.mainTopic] : null

  return (
    <div className="home-page">
      <header className="home-head">
        <div>
          <p className="home-kicker">今日学习中枢</p>
          <h1 className="home-title">{todayLabel()}</h1>
        </div>
        <Link to="/study?tab=settings" className="home-settings-link">
          AI / 备份
        </Link>
      </header>

      <section className="home-status-grid" aria-label="今日行动引导">
        <Link to="/study" className="home-status-card home-status-card--accent">
          <span className="home-status-label">艾宾浩斯待复习</span>
          <strong className="home-status-value">{dueCount} 条</strong>
          <span className="home-status-hint">
            {dueCount > 0 ? '点击开始费曼复盘' : '今日复习已清空'}
          </span>
        </Link>

        <Link to="/study?tab=commissions" className="home-status-card">
          <span className="home-status-label">每日委托</span>
          <strong className="home-status-value">
            {doneCount} / {totalCount}
          </strong>
          <span className="home-status-hint">
            {weekend.isWeekend
              ? weekend.done
                ? '周末大活动已完成'
                : '周末大活动进行中'
              : '查看今日必做与周末挑战'}
          </span>
        </Link>
      </section>

      <section className="home-section" aria-labelledby="home-hub-title">
        <h2 id="home-hub-title" className="home-section-title">学习专区</h2>
        <div className="home-entries">
          {HUB_ENTRIES.map((entry) => (
            <Link key={entry.to} to={entry.to} className="home-entry">
              <span className="home-entry-title">{entry.title}</span>
              <span className="home-entry-desc">{entry.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-daily-person-title">
        <div className="home-section-head">
          <h2 id="home-daily-person-title" className="home-section-title">
            今日人物推送
          </h2>
          <button
            type="button"
            className="home-shuffle"
            onClick={() => setShift((s) => s + 1)}
          >
            换一批
          </button>
        </div>

        {character ? (
          <article className="home-card">
            <div className="home-card-top">
              <span className="home-card-kind">人物</span>
              <span className="home-card-meta">
                {character.era} · {character.field}
              </span>
            </div>
            <h3 className="home-card-name">{character.name}</h3>
            {character.reviewed === true ? (
              <>
                {character.fitFor && <p className="home-fitfor">{character.fitFor}</p>}
                {character.thesis && <p className="home-thesis">{character.thesis}</p>}
              </>
            ) : (
              <p className="home-card-summary">{character.summary}</p>
            )}
            <p className="home-card-usable">{character.usableAs}</p>
            {mainTopic && (
              <div className="home-chips">
                <Link
                  to={`/materials?topic=${character.mainTopic}`}
                  className="home-chip"
                >
                  {mainTopic.label}
                </Link>
              </div>
            )}
          </article>
        ) : (
          <p className="home-empty">素材积累中。</p>
        )}
      </section>
    </div>
  )
}
