import React from 'react';
import { useTheme, cx, Button } from '@/ds';

/**
 * The safety net.
 *
 * Before this, nothing in the app caught a failed render: one thrown error in
 * one table unmounted the whole tree and left a white page (the Knowledge
 * reuse map did exactly that — audit 2026-11-27, fault 1). A screen that fails
 * now says so, keeps the sidebar, and can be retried or left.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
    this.retry = () => this.setState({ error: null });
  }

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error, info) {
    // Deliberately loud: the headless gates fail on a console error.
    console.error('RelayHQ screen failed to render:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.state.error, this.retry);
    return <ScreenFailed error={this.state.error} onRetry={this.retry} what={this.props.what} />;
  }
}

function ScreenFailed({ error, onRetry, what = 'This screen' }) {
  const { t } = useTheme();
  return (
    <div role="alert" className={cx('flex-1 flex items-center justify-center p-8 min-w-0', t.bg)}>
      <div className={cx('max-w-md w-full rounded-2xl border p-6', t.bgCard, t.border)}>
        <p className={cx('text-base font-semibold', t.text)}>{what} could not be shown</p>
        <p className={cx('text-sm mt-1.5', t.textSecondary)}>
          Something on it failed to draw. Nothing you entered elsewhere is lost.
        </p>
        <p className={cx('text-xs mt-3 font-mono break-words', t.textMuted)}>{String(error?.message || error)}</p>
        <div className="mt-4">
          <Button variant="soft" onClick={onRetry}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
