import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { AuthSyncProvider } from './state/AuthSyncProvider.tsx'
import { ProjectsProvider } from './state/ProjectsProvider.tsx'

const HomePage = lazy(() =>
  import('./pages/HomePage.tsx').then((m) => ({ default: m.HomePage })),
)
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage.tsx').then((m) => ({ default: m.ProjectsPage })),
)
const StudioPage = lazy(() =>
  import('./pages/StudioPage.tsx').then((m) => ({ default: m.StudioPage })),
)
const InvitePage = lazy(() =>
  import('./pages/InvitePage.tsx').then((m) => ({ default: m.InvitePage })),
)
const BandInvitePage = lazy(() =>
  import('./pages/BandInvitePage.tsx').then((m) => ({ default: m.BandInvitePage })),
)

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        flex: 1,
        minHeight: '60vh',
        display: 'grid',
        placeItems: 'center',
        backgroundColor: 'var(--bg-canvas, #111318)',
        color: 'var(--text-secondary)',
        fontSize: 'var(--text-sm)',
      }}
    >
      読み込み中…
    </div>
  )
}

function NotFoundPage() {
  return (
    <main
      style={{
        maxWidth: '480px',
        margin: '48px auto',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <h1 style={{ margin: 0, fontSize: 'var(--text-lg)', fontWeight: 600 }}>
        ページが見つかりません
      </h1>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
        URL を確認するか、バンド管理またはマイプロジェクトから移動してください。
      </p>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '44px',
            padding: '0 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--accent-primary-border)',
            backgroundColor: 'var(--accent-primary-soft)',
            fontSize: 'var(--text-sm)',
          }}
        >
          バンド管理へ戻る
        </Link>
        <Link
          to="/projects"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '44px',
            padding: '0 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-surface)',
            fontSize: 'var(--text-sm)',
          }}
        >
          マイプロジェクト
        </Link>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ProjectsProvider>
          <AuthSyncProvider>
            <Routes>
              <Route element={<AppShell />}>
                <Route
                  path="/"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <HomePage />
                    </Suspense>
                  }
                />
                <Route
                  path="/projects"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ProjectsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/studio/:projectId"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <StudioPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/invite/:token"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <InvitePage />
                    </Suspense>
                  }
                />
                <Route
                  path="/band-invite/:token"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <BandInvitePage />
                    </Suspense>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </AuthSyncProvider>
        </ProjectsProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
