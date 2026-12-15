import { Component } from 'react';
import { logApplicationError } from '@/core/logging/logger';

export class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    logApplicationError({
      code: error?.name,
      component: info?.componentStack ? 'React component tree' : 'Application',
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="status-page" role="alert">
          <h1>Application unavailable</h1>
          <p>The application encountered an unexpected error.</p>
          <button className="button" type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
