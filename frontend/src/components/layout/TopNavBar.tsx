import { LogOut, Menu, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/format';

export function TopNavBar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'text-sm text-primary font-semibold border-b-2 border-primary pb-1 transition-colors duration-150'
      : 'text-sm text-on-surface-variant font-medium hover:text-primary transition-colors duration-150';

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'block px-3 py-2 rounded-lg text-sm font-semibold bg-primary-fixed text-on-primary-fixed'
      : 'block px-3 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:bg-surface-container-low';

  return (
    <header className="sticky top-0 w-full z-50 bg-surface-container-lowest border-b border-outline-variant">
      <div className="flex justify-between items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-xl font-headline font-extrabold tracking-tight text-on-surface"
          >
            <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
              <Ticket className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>StagePass</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Main">
            <NavLink to="/" end className={navLinkClass}>
              Discover Events
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Portal
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-surface-container-low border border-outline-variant">
                <span className="w-7 h-7 rounded-full bg-primary-container text-on-primary text-xs font-headline font-bold flex items-center justify-center">
                  {getInitials(user.name)}
                </span>
                <span className="text-sm font-medium text-on-surface">
                  {user.name}
                </span>
                {isAdmin && (
                  <span className="px-2 py-0.5 text-[11px] font-bold tracking-wide rounded-full bg-primary-fixed text-on-primary-fixed">
                    ADMIN
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-error px-3 py-2 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-on-surface-variant hover:text-primary px-3 py-2 rounded-lg transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold bg-primary-container text-on-primary px-4 py-2 rounded-lg hover:bg-primary transition-colors"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-outline-variant bg-surface-container-lowest px-4 py-4 space-y-3">
          <nav className="space-y-1" aria-label="Mobile">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={mobileLinkClass}
            >
              Discover Events
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/bookings"
                onClick={() => setMobileOpen(false)}
                className={mobileLinkClass}
              >
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={mobileLinkClass}
              >
                Admin Portal
              </NavLink>
            )}
          </nav>

          <div className="pt-3 border-t border-outline-variant flex flex-col gap-2">
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-container-low">
                  <span className="text-sm font-medium text-on-surface">
                    {user.name}
                  </span>
                  {isAdmin && (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-primary-fixed text-on-primary-fixed">
                      ADMIN
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-error hover:bg-error-container/30"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-medium border border-outline-variant text-on-surface"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-semibold bg-primary-container text-on-primary"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
