import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { MAIN_TOPICS, MAIN_TOPIC_MAP } from '../../data/composition/topics'
import HomePage from '../HomePage'
import MaterialsPage from '../MaterialsPage'
import characters from '../../data/composition/characters.json'
import quotes from '../../data/composition/quotes.json'

const verifiedNames = characters.filter((c) => c.verified).map((c) => c.name)

function renderWithRouter(ui, entries = ['/']) {
  return render(<MemoryRouter initialEntries={entries}>{ui}</MemoryRouter>)
}

describe('HomePage', () => {
  it('展示一条已核实的人物素材', () => {
    renderWithRouter(<HomePage />)
    const shown = verifiedNames.some(
      (name) => screen.queryAllByText(name).length > 0
    )
    expect(shown).toBe(true)
  })

  it('有「换一批」按钮且点击后仍能渲染', () => {
    renderWithRouter(<HomePage />)
    const btn = screen.getByRole('button', { name: '换一批' })
    fireEvent.click(btn)
    expect(btn).toBeTruthy()
    const shown = verifiedNames.some(
      (name) => screen.queryAllByText(name).length > 0
    )
    expect(shown).toBe(true)
  })

  it('方向入口只计已核实人物与金句，使用主方向链接并能筛到同样数量', () => {
    renderWithRouter(<Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/materials" element={<MaterialsPage />} />
    </Routes>)
    const section = screen.getByRole('region', { name: '作文方向' })
    const entries = [...characters, ...quotes].filter((item) => item.verified === true)
    const links = within(section).getAllByRole('link')
    const topics = MAIN_TOPICS.filter((t) => entries.some((i) => i.mainTopic === t.id))
    expect(links).toHaveLength(topics.length)
    topics.forEach(({ id, label }) => {
      const link = within(section).getByRole('link', { name: new RegExp(label) })
      expect(link).toHaveAttribute('href', `/materials?topic=${id}`)
      expect(within(link).getByText(`${entries.filter((i) => i.mainTopic === id).length} 条`)).toBeTruthy()
    })
    fireEvent.click(links[0])
    expect(screen.getByRole('heading', { level: 1, name: topics[0].label })).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(entries.filter((i) => i.mainTopic === topics[0].id).length)
  })

  it('首页两张卡各自只链接到这条素材的主方向', () => {
    renderWithRouter(<HomePage />)
    const [personCard, quoteCard] = screen.getAllByRole('article')
    const person = characters.find((c) => c.name === within(personCard).getByRole('heading').textContent)
    const quote = quotes.find((q) => within(quoteCard).queryByText(`「${q.text}」`))
    for (const [item, card] of [[person, personCard], [quote, quoteCard]]) {
      expect(item.verified).toBe(true)
      const link = within(card).getByRole('link')
      expect(link).toHaveAccessibleName(MAIN_TOPIC_MAP[item.mainTopic].label)
      expect(link).toHaveAttribute('href', `/materials?topic=${item.mainTopic}`)
    }
  })

  it('素材未审定时不显示 fitFor / thesis / demo', () => {
    const allUnreviewed = [...characters, ...quotes].every(
      (item) => item.reviewed !== true
    )
    const { container } = renderWithRouter(<HomePage />)
    if (allUnreviewed) {
      expect(container.querySelector('.home-fitfor')).toBeNull()
      expect(container.querySelector('.home-thesis')).toBeNull()
      expect(container.querySelector('.home-demo')).toBeNull()
    }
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
    // 「探索与想象」当前没有素材，不应出现在筛选条里
    expect(
      screen.queryByRole('button', { name: /探索与想象/ })
    ).toBeNull()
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
