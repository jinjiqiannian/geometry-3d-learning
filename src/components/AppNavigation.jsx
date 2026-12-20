import { Link, useLocation } from 'react-router-dom'
import BrandLogo from './BrandLogo'
import './AppNavigation.css'

const NAV_ITEMS = [
  { path: '/', label: '首页' },
  { path: '/study', label: '学习' },
  { path: '/materials', label: '素材' },
  { path: '/english', label: '英语' },
  { path: '/papers', label: '试卷' },
]

export default function AppNavigation() {
  const location = useLocation()

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  return (
    <nav className="app-nav" aria-label="主导航">
      <div className="app-nav-left">
        <Link to="/" className="app-nav-logo">
          <BrandLogo className="app-nav-logo-icon" size={22} />
          <span className="app-nav-brand">即懂</span>
        </Link>

        <div className="app-nav-links">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path)
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`app-nav-link ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

    </nav>
  )
}
