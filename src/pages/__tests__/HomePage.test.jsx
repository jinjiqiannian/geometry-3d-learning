import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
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
