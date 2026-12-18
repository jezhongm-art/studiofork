import { GitFork, HardDrive, Plus, Sliders } from 'lucide-react'
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom'
import { AppShell } from './components/AppShell.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { StudioPage } from './pages/StudioPage.tsx'
import { ProjectsProvider } from './state/ProjectsProvider.tsx'
import { useProjects } from './state/projectsContext.ts'

function PhaseAHomeRoute() {
  const { projects, hydrated, forkExistingProject } = useProjects()
  const navigate = useNavigate()

  const demos = Object.values(projects).filter((project) => project.isSeedDemo)

  return (
    <main style={{ maxWidth: '960px', margin: '0 auto', padding: '24px 16px' }}>
      <h1 style={{ margin: '0 0 8px', fontSize: 'var(--text-xl)', fontWeight: 600 }}>
        デモプロジェクト
      </h1>
      <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
        無音プレビュー（M0 / 音声エンジン未接続）。デモを Fork して Studio を開けます。
      </p>

      {!hydrated ? (
        <p style={{ color: 'var(--text-muted)' }}>読み込み中...</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          {demos.map((demo) => (
            <article
              key={demo.id}
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-default)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: 'var(--text-base)', fontWeight: 600 }}>
                  {demo.title}
                </h2>
                <p
                  className="tabular-nums"
                  style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
                >
                  {demo.bpm} BPM / {demo.tracks.length} トラック
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    const forked = forkExistingProject(demo.id)
                    if (forked) {
                      navigate(`/studio/${forked.id}`)
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    minHeight: '44px',
                    padding: '0 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--accent-primary-border)',
                    backgroundColor: 'var(--accent-primary-soft)',
                    color: 'var(--text-primary)',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 500,
                  }}
                >
                  <GitFork size={15} aria-hidden="true" />
                  <span>Fork</span>
                </button>
                <Link
                  to={`/studio/${demo.id}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    minHeight: '44px',
                    padding: '0 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  <Sliders size={15} aria-hidden="true" />
                  <span>開く</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

function PhaseAProjectsRoute() {
  const { projects, hydrated, createProject } = useProjects()
  const navigate = useNavigate()

  const list = Object.values(projects).sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <main style={{ maxWidth: '960px', margin: '0 auto', padding: '24px 16px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: 'var(--text-xl)', fontWeight: 600 }}>
            マイプロジェクト
          </h1>
          <p
            style={{
              margin: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-muted)',
              fontSize: 'var(--text-sm)',
            }}
          >
            <HardDrive size={14} aria-hidden="true" />
            <span>ローカル保存</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const created = createProject()
            navigate(`/studio/${created.id}`)
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: '44px',
            padding: '0 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--accent-primary-border)',
            backgroundColor: 'var(--accent-primary-soft)',
            color: 'var(--text-primary)',
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
          }}
        >
          <Plus size={16} aria-hidden="true" />
          <span>新規作成</span>
        </button>
      </div>

      {!hydrated ? (
        <p style={{ color: 'var(--text-muted)' }}>読み込み中...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {list.map((project) => (
            <Link
              key={project.id}
              to={`/studio/${project.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                minHeight: '56px',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-default)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>{project.title}</div>
                <div
                  className="tabular-nums"
                  style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
                >
                  {project.bpm} BPM / {project.tracks.length} トラック
                  {project.forkedFromTitle ? ` / Fork元: ${project.forkedFromTitle}` : ''}
                </div>
              </div>
              <span style={{ color: 'var(--accent-primary)', fontSize: 'var(--text-sm)', flexShrink: 0 }}>
                ローカル保存
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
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
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<PhaseAHomeRoute />} />
              <Route path="/projects" element={<PhaseAProjectsRoute />} />
              <Route path="/studio/:projectId" element={<StudioPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ProjectsProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
