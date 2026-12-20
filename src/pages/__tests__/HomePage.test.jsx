import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { vi } from 'vitest'
import { MAIN_TOPIC_MAP } from '../../data/composition/topics'
import HomePage from '../HomePage'
import MaterialsPage from '../MaterialsPage'
import StudyHubPage from '../StudyHubPage'
import characters from '../../data/composition/characters.json'
import * as aiService from '../../services/aiService'

const verifiedNames = characters.filter((c) => c.verified).map((c) => c.name)

function renderWithRouter(ui, entries = ['/']) {
  return render(<MemoryRouter initialEntries={entries}>{ui}</MemoryRouter>)
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('HomePage（全局学习中枢）', () => {
  it('展示今日行动引导与全部学习专区入口', () => {
    renderWithRouter(<HomePage />)
    expect(screen.getByText('艾宾浩斯待复习')).toBeTruthy()
    expect(screen.getByText('每日委托')).toBeTruthy()

    const hub = screen.getByRole('region', { name: '学习专区' })
    expect(within(hub).getByRole('link', { name: /学习与复习/ })).toHaveAttribute('href', '/study')
    expect(within(hub).getByRole('link', { name: /语文素材库/ })).toHaveAttribute('href', '/materials')
    expect(within(hub).getByRole('link', { name: /英语精析/ })).toHaveAttribute('href', '/english')
    expect(within(hub).getByRole('link', { name: /试卷与挑战/ })).toHaveAttribute('href', '/papers')
  })

  it('保留紧凑版已核实今日人物卡片且支持换一批', () => {
    renderWithRouter(<HomePage />)
    const articles = screen.getAllByRole('article')
    expect(articles).toHaveLength(1)

    const shown = verifiedNames.some((name) => screen.queryAllByText(name).length > 0)
    expect(shown).toBe(true)

    const btn = screen.getByRole('button', { name: '换一批' })
    fireEvent.click(btn)
    const stillShown = verifiedNames.some((name) => screen.queryAllByText(name).length > 0)
    expect(stillShown).toBe(true)
  })

  it('首页人物卡只链接到该人物的主方向', () => {
    renderWithRouter(<HomePage />)
    const personCard = screen.getByRole('article')
    const person = characters.find(
      (c) => c.name === within(personCard).getByRole('heading').textContent
    )
    expect(person.verified).toBe(true)
    const link = within(personCard).getByRole('link')
    expect(link).toHaveAccessibleName(MAIN_TOPIC_MAP[person.mainTopic].label)
    expect(link).toHaveAttribute('href', `/materials?topic=${person.mainTopic}`)
  })
})

describe('StudyHubPage（艾宾浩斯复习与每日委托）', () => {
  it('默认展示待复习卡片，展开参考要点并评分后推进复习进度', () => {
    renderWithRouter(<StudyHubPage />)
    expect(screen.getByText(/今日待复习 3 条/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '展开参考要点对照' }))
    fireEvent.click(screen.getByRole('button', { name: /记住了/ }))
    expect(screen.getByText(/今日待复习 2 条/)).toBeTruthy()
  })

  it('支持切换每日委托标签并打卡更新进度', () => {
    renderWithRouter(
      <Routes>
        <Route path="/study" element={<StudyHubPage />} />
      </Routes>,
      ['/study?tab=commissions']
    )
    expect(screen.getByText('0 / 4')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /精读今日 1 条人物素材/ }))
    expect(screen.getByText('1 / 4')).toBeTruthy()
  })

  it('AI 费曼打分后展示分数与卡壳点，并可一键加入艾宾浩斯复习', async () => {
    const spy = vi.spyOn(aiService, 'chatCompletion').mockResolvedValueOnce(
      JSON.stringify({
        expressionScore: 86,
        masteryScore: 74,
        summary: '主干思路清楚，但漏掉了定义域边界检查。',
        stuckPoints: [
          {
            point: '极值点判定漏查端点',
            supplement: '求导找驻点后必须比较区间端点函数值。',
          },
        ],
        followUpQuestion: '若函数在闭区间端点处不可导怎么处理？',
      })
    )

    renderWithRouter(
      <Routes>
        <Route path="/study" element={<StudyHubPage />} />
      </Routes>,
      ['/study?tab=feynman']
    )

    expect(screen.getByText(/今日待复习 3 条/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/你的讲解/), {
      target: { value: '求导等于零的点就是函数的极值点。' },
    })
    fireEvent.click(screen.getByRole('button', { name: '提交给 AI 打分与找卡壳点' }))

    await waitFor(() => {
      expect(screen.getByText('86')).toBeTruthy()
      expect(screen.getByText('74')).toBeTruthy()
      expect(screen.getByText('极值点判定漏查端点')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: '+ 加入艾宾浩斯复习' }))
    expect(screen.getByText(/今日待复习 4 条/)).toBeTruthy()

    spy.mockRestore()
  })

  it('拍卷子 AI 反考生成问题后可一键带入讲给 AI 听', async () => {
    const spy = vi.spyOn(aiService, 'chatCompletion').mockResolvedValueOnce(
      JSON.stringify({
        paperSummary: '本题考查函数单调性与参数讨论。',
        questions: [
          {
            question: '为什么需要对参数 a 进行分类讨论？',
            focus: '导函数零点与定义域的相对位置关系',
          },
        ],
      })
    )

    renderWithRouter(
      <Routes>
        <Route path="/study" element={<StudyHubPage />} />
      </Routes>,
      ['/study?tab=feynman']
    )

    fireEvent.click(screen.getByRole('button', { name: '拍卷子 AI 反考' }))
    fireEvent.change(screen.getByLabelText(/粘贴题目/), {
      target: { value: '已知 f(x) = ax - ln x，讨论其单调性。' },
    })
    fireEvent.click(screen.getByRole('button', { name: '让 AI 针对卷子反考我' }))

    await waitFor(() => {
      expect(screen.getByText(/为什么需要对参数 a 进行分类讨论/)).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: '我来给 AI 讲这道题' }))
    expect(screen.getByLabelText(/知识点 \/ 题目/).value).toContain('参数 a')

    spy.mockRestore()
  })
})

describe('MaterialsPage', () => {
  it('按主方向筛选后只显示该方向的素材', () => {
    renderWithRouter(<MaterialsPage />, [
      '/materials?topic=adversity-persistence',
    ])
    expect(screen.getAllByText('困境与坚持').length).toBeGreaterThan(0)
    expect(screen.getByText('张桂梅')).toBeTruthy()
  })

  it('兼容旧标签参数（?topic=persistence）', () => {
    renderWithRouter(<MaterialsPage />, ['/materials?topic=persistence'])
    expect(screen.getByText('张桂梅')).toBeTruthy()
  })

  it('无素材的方向给出明确说明，而不是空白', () => {
    renderWithRouter(<MaterialsPage />, [
      '/materials?topic=exploration-imagination',
    ])
    expect(screen.getByText(/还没有已核实的素材/)).toBeTruthy()
  })

  it('筛选条只显示有素材的方向', () => {
    renderWithRouter(<MaterialsPage />)
    expect(screen.queryByRole('button', { name: /探索与想象/ })).toBeNull()
  })

  it('未审定的素材不渲染三段内容', () => {
    const { container } = renderWithRouter(<MaterialsPage />)
    const anyReviewed = characters.some((c) => c.reviewed === true)
    if (!anyReviewed) {
      expect(container.querySelector('.mat-fitfor')).toBeNull()
      expect(container.querySelector('.mat-thesis')).toBeNull()
      expect(container.querySelector('.mat-demo')).toBeNull()
    }
  })
})
