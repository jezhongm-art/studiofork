import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { ProjectsPage } from './pages/ProjectsPage.tsx'
import { StudioPage } from './pages/StudioPage.tsx'
import { AuthSyncProvider } from './state/AuthSyncProvider.tsx'
import { ProjectsProvider } from './state/ProjectsProvider.tsx'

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
        URL を確認するか、ホームまたはマイプロジェクトから移動してください。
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
          ホームへ戻る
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
                <Route path="/" element={<HomePage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/studio/:projectId" element={<StudioPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </AuthSyncProvider>
        </ProjectsProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
