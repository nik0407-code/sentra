import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { getDashboardPathByRole } from '../utils/helpers';

export default function Navbar({
  onToggleSidebar,
  showMenuButton = false,
  publicLinks = [],
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const profileRoute = user?.role ? `/${user.role}/profile` : '/login';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {showMenuButton && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar menu"
              className="rounded-lg p-2 text-[#1E293B] hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14243A] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-[#14243A]">
                SENTRA
              </span>
              <span className="hidden text-[11px] font-medium text-[#64748B] sm:block">
                Campus Safety Platform
              </span>
            </div>
          </Link>
        </div>

        {/* Public Section Links (Desktop) */}
        {publicLinks.length > 0 && (
          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
            {publicLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-[#1E293B] transition-colors hover:text-[#2563EB]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-sm font-medium text-[#14243A] transition-colors hover:bg-slate-100"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14243A] text-xs font-bold text-white">
                  {(user?.name || 'U').charAt(0).toUpperCase()}
                </span>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-none text-[#14243A]">
                    {user?.name || 'User'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-[#64748B]">
                    {user?.role}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-[#64748B]" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-xs font-semibold text-[#14243A] truncate">{user?.name}</p>
                    <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      to={getDashboardPathByRole(user?.role)}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#1E293B] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                    <Link
                      to={profileRoute}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#1E293B] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                    >
                      <User className="h-4 w-4" />
                      <span>Profile Settings</span>
                    </Link>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#DC2626] hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2.5 sm:flex">
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[#14243A] transition-colors hover:bg-slate-100"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
              >
                Register
              </Link>
            </div>
          )}

          {publicLinks.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle public menu"
              className="rounded-lg p-2 text-[#14243A] hover:bg-slate-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Public Mobile Menu */}
      {publicLinks.length > 0 && mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            {publicLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[#1E293B] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                {item.label}
              </a>
            ))}
            {!isAuthenticated && (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-center text-sm font-semibold text-[#14243A]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[#2563EB] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
