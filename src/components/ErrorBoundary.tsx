import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  readonly children: ReactNode
}

interface ErrorBoundaryState {
  readonly hasError: boolean
  readonly message: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '予期せぬ描画エラーが発生しました。',
    }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[error-boundary]', {
      message: error.message,
      componentStack: info.componentStack,
    })
  }

  private handleReload = () => {
    window.location.reload()
  }

  private handleGoProjects = () => {
    window.location.assign('/projects')
  }

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div
        role="alert"
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          backgroundColor: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            backgroundColor: 'var(--bg-panel)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <h1 style={{ margin: 0, fontSize: 'var(--text-lg)', fontWeight: 600 }}>
            画面の表示中に問題が発生しました
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
            {this.state.message}
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={this.handleGoProjects}
              style={{
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--accent-primary-border)',
                backgroundColor: 'var(--accent-primary-soft)',
                color: 'var(--text-primary)',
                fontWeight: 500,
              }}
            >
              マイプロジェクトへ戻る
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              ページを再読み込み
            </button>
          </div>
        </div>
      </div>
    )
  }
}
