import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {}

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-on-surface flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center">
            <h1 className="font-headline text-2xl font-bold text-on-surface">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              StagePass encountered an unexpected rendering error. Reload the
              page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-6 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
            >
              Return to Discover Events
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
