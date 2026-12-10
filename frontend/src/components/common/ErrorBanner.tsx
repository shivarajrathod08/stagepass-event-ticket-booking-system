import { CloudOff, RefreshCw } from 'lucide-react';
import { ApiClientError } from '../../types/api.types';

interface ErrorBannerProps {
  title?: string;
  error: unknown;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function ErrorBanner({
  title = 'Unable to load data',
  error,
  onRetry,
  isRetrying = false,
}: ErrorBannerProps) {
  const message =
    error instanceof ApiClientError
      ? error.message
      : error instanceof Error
        ? error.message
        : 'An unexpected error occurred while contacting StagePass services.';

  const badgeLabel =
    error instanceof ApiClientError && error.isTimeout
      ? 'Cold Start / Timeout'
      : error instanceof ApiClientError && error.statusCode > 0
        ? `HTTP ${error.statusCode}`
        : 'Connection Error';

  return (
    <div
      role="alert"
      className="bg-surface-container-lowest border border-error/30 rounded-xl p-5"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-error-container text-on-error-container flex items-center justify-center shrink-0">
          <CloudOff className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-headline font-bold text-on-surface">
              {title}
            </h3>
            <span className="px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide rounded-full bg-error-container text-on-error-container">
              {badgeLabel}
            </span>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant leading-relaxed">
            {message}
          </p>
          {onRetry && (
            <div className="mt-3">
              <button
                type="button"
                onClick={onRetry}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-error text-on-error text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
