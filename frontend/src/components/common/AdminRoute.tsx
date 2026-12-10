import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-fixed border-t-primary-container rounded-full animate-spin" />
        <p className="mt-3 text-sm text-on-surface-variant">
          Verifying administrator permissions...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div
          role="alert"
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center"
        >
          <div className="w-12 h-12 rounded-full bg-error-container text-on-error-container flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-on-surface-variant">
            You are signed in with a standard user account and do not have
            permission to access event administration.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
          >
            Back to Discover Events
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
