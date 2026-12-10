import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <footer className="w-full bg-surface-container-lowest border-t border-outline-variant mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <span className="text-lg font-headline font-extrabold text-on-surface">
            StagePass
          </span>
          <span className="font-body text-sm text-on-surface-variant">
            © {new Date().getFullYear()} StagePass. Live Event Ticketing.
          </span>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-6 font-body text-sm"
        >
          <Link
            to="/"
            className="text-on-surface-variant hover:text-primary transition-colors"
          >
            Discover Events
          </Link>
          {isAuthenticated ? (
            <Link
              to="/bookings"
              className="text-on-surface-variant hover:text-primary transition-colors"
            >
              My Bookings
            </Link>
          ) : (
            <Link
              to="/login"
              className="text-on-surface-variant hover:text-primary transition-colors"
            >
              Sign In
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="text-on-surface-variant hover:text-primary transition-colors"
            >
              Admin Portal
            </Link>
          )}
        </nav>
      </div>
    </footer>
  );
}
