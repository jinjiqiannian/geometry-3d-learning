import { lazy, Suspense, useEffect, useState } from 'react';
import { createHashRouter, RouterProvider, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import PageLayout from './layouts/PageLayout';
import ErrorBoundary from './components/ErrorBoundary';
import ChunkErrorBoundary from './components/ChunkErrorBoundary';

// ── Route-level code splitting ──
const HomePage = lazy(() => import('./pages/HomePage'));
const StudyHubPage = lazy(() => import('./pages/StudyHubPage'));
const MaterialsPage = lazy(() => import('./pages/MaterialsPage'));
const EnglishPage = lazy(() => import('./pages/EnglishPage'));
const PapersPage = lazy(() => import('./pages/PapersPage'));

// ── Suspense fallback ──
// 延迟 160ms 才现身：chunk 已在缓存里的快路由不会闪任何东西。
// 超时才显示转圈，转场因此是连续的而不是「文字一闪 → 页面」。
function PageLoader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 160);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={`page-loader ${visible ? 'page-loader--visible' : ''}`}
      role="status"
      aria-label="加载中"
    >
      <span className="page-loader-spinner" aria-hidden="true" />
    </div>
  );
}

function WrappedRoute({ children }) {
  return (
    <ErrorBoundary>
      <ChunkErrorBoundary>
        <Suspense fallback={<PageLoader />}>{children}</Suspense>
      </ChunkErrorBoundary>
    </ErrorBoundary>
  );
}

/**
 * 个人自用版的路由：
 *   /          首页（今日作文素材）
 *   /materials 素材库，按作文方向筛选
 *
 * 数理相关页面（搜题 / 教学 / 3D 探索）已移除，见 docs/DECISIONS.md D6。
 * 旧链接由通配路由兜底回首页。
 */
const router = createHashRouter([
  {
    path: '/',
    element: <PageLayout />,
    children: [
      {
        index: true,
        element: (
          <WrappedRoute>
            <HomePage />
          </WrappedRoute>
        ),
      },
      {
        path: 'study',
        element: (
          <WrappedRoute>
            <StudyHubPage />
          </WrappedRoute>
        ),
      },
      {
        path: 'materials',
        element: (
          <WrappedRoute>
            <MaterialsPage />
          </WrappedRoute>
        ),
      },
      {
        path: 'english',
        element: (
          <WrappedRoute>
            <EnglishPage />
          </WrappedRoute>
        ),
      },
      {
        path: 'papers',
        element: (
          <WrappedRoute>
            <PapersPage />
          </WrappedRoute>
        ),
      },
      // 旧链接兜底：/search、/teach、/explore 等历史路径统一回到首页
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
