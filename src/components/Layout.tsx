import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AlertTriangle, LogOut, Menu, Moon, Sun, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import { CampusAssistant } from './CampusAssistant';
import { NotificationBell } from './NotificationBell';

export const Layout: React.FC = () => {
  const { user, profile, isAdmin, logout } = useAuth();
  const { theme, toggleTheme, connectionState, connectionMessage, retryConnection } =
    usePortal();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isReportLost =
    location.pathname === '/report' &&
    new URLSearchParams(location.search).get('type') === 'lost';
  const isReportFound =
    location.pathname === '/report' &&
    new URLSearchParams(location.search).get('type') === 'found';

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      active
        ? 'text-[#00183A] dark:text-[#B0C7F7] border-[#1960A3] dark:border-[#B0C7F7]'
        : 'text-[#44474E] dark:text-[#C4C6CF] border-transparent hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6] hover:border-[#C4C6CF] dark:hover:border-[#44474E]'
    }`;

  const displayName = profile?.displayName || user?.displayName || user?.email || '';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] text-[#1B1B1E] dark:bg-[#0F141D] dark:text-[#E3E2E6] transition-colors duration-200">
      {/* Sticky Top Bar following strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF]/95 dark:bg-[#0F141D]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="font-display text-lg font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1960A3] dark:focus-visible:outline-[#B0C7F7]"
          >
            Lost &amp; Found
          </Link>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6"
          >
            <NavLink to="/" end className={({ isActive }) => navLinkClass(isActive)}>
              Home
            </NavLink>
            <NavLink to="/browse" className={({ isActive }) => navLinkClass(isActive)}>
              Browse Items
            </NavLink>
            <Link to="/report?type=lost" className={navLinkClass(isReportLost)}>
              Report Lost
            </Link>
            <Link to="/report?type=found" className={navLinkClass(isReportFound)}>
              Report Found
            </Link>
            <NavLink to="/activity" className={({ isActive }) => navLinkClass(isActive)}>
              My Activity
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => navLinkClass(isActive)}>
                Moderation
              </NavLink>
            )}
          </nav>

          {/* Zone 3: Auth info / notifications / primary action + mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <NotificationBell />
            {user ? (
              <div className="hidden lg:flex items-center gap-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                <Link
                  to="/activity"
                  className="inline-flex items-center gap-1.5 font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:text-[#1960A3] dark:hover:text-[#B0C7F7] max-w-[150px] truncate"
                  title={user.email || displayName}
                >
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{displayName}</span>
                </Link>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1 font-medium text-[#44474E] dark:text-[#C4C6CF] hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB] whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center text-sm font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}

            <Link
              to="/report"
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1960A3] dark:focus-visible:outline-[#B0C7F7]"
            >
              Report Item
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#1C2434] transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-4 py-4">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40]"
              >
                Home
              </Link>
              <Link
                to="/browse"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40]"
              >
                Browse Items
              </Link>
              <Link
                to="/report?type=lost"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40]"
              >
                Report Lost
              </Link>
              <Link
                to="/report?type=found"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40]"
              >
                Report Found
              </Link>
              <Link
                to="/activity"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40]"
              >
                My Activity
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1960A3] dark:text-[#A2C9FF] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40]"
                >
                  Moderation
                </Link>
              )}
              <div className="pt-2 mt-2 border-t border-[#C4C6CF]/50 dark:border-[#2C384F] space-y-2">
                {user ? (
                  <div className="flex items-center justify-between px-3 py-1.5 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    <span className="truncate font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                      {displayName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                        setMobileMenuOpen(false);
                      }}
                      className="font-semibold text-[#BA1A1A] dark:text-[#FFB4AB]"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-4 py-2 text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
                  >
                    Sign In / Register
                  </Link>
                )}
                <Link
                  to="/report"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057]"
                >
                  Report Item
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Honest Firebase Configuration / Connection Notice when not connected */}
      {(connectionState === 'unconfigured' ||
        connectionState === 'offline' ||
        connectionState === 'error') && (
        <div className="border-b border-[#9A5B00]/30 dark:border-[#FBBF24]/30 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs text-[#5C3600] dark:text-[#FBBF24] sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {connectionState === 'unconfigured'
                  ? 'Firebase is not configured yet. Copy .env.example to .env and add your Firebase Console credentials to enable authentication, Firestore, and image storage.'
                  : connectionMessage || 'Unable to connect to Cloud Firestore.'}
              </span>
            </div>
            {connectionState !== 'unconfigured' && (
              <button
                type="button"
                onClick={() => void retryConnection()}
                className="font-semibold underline whitespace-nowrap shrink-0"
              >
                Retry Connection
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Quiet Campus Footer */}
      <footer className="border-t border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#0A0E15] mt-16">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2 max-w-sm">
              <p className="font-display text-base font-bold text-[#00183A] dark:text-[#E3E2E6]">
                Lost &amp; Found
              </p>
              <p className="text-sm font-medium text-[#1960A3] dark:text-[#A2C9FF]">
                Lost Today, Found Tomorrow.
              </p>
              <p className="text-xs leading-relaxed text-[#44474E] dark:text-[#C4C6CF]">
                Centralized campus property recovery portal managed in coordination with Campus Safety and From Where It Lost Reception.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 text-sm">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  Portal
                </p>
                <ul className="space-y-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                  <li>
                    <Link to="/browse" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
                      Browse Items
                    </Link>
                  </li>
                  <li>
                    <Link to="/report?type=lost" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
                      Submit Lost Report
                    </Link>
                  </li>
                  <li>
                    <Link to="/report?type=found" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
                      Submit Found Report
                    </Link>
                  </li>
                  <li>
                    <Link to="/activity" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
                      My Activity
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  Account
                </p>
                <ul className="space-y-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                  {user ? (
                    <>
                      <li className="truncate font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                        {user.email}
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => void logout()}
                          className="hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB]"
                        >
                          Sign Out
                        </button>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <Link to="/login" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
                          Student Sign In
                        </Link>
                      </li>
                      <li>
                        <Link to="/register" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
                          Student Registration
                        </Link>
                      </li>
                    </>
                  )}
                </ul>
              </div>

              <div className="space-y-2.5 col-span-2 sm:col-span-1">
                <p className="text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  Appearance
                </p>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#161D2A] px-3 py-2 text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] transition-colors whitespace-nowrap shrink-0"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-[#FBBF24]" />
                      <span>Switch to Light Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-[#1960A3]" />
                      <span>Switch to Dark Mode</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#C4C6CF]/50 dark:border-[#2C384F]/70 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#44474E] dark:text-[#8E9099]">
            <p>© 2026 Lost &amp; Found Portal.</p>
            <p>Campus Safety Non-Emergency · (555) 204-8000</p>
          </div>
        </div>
      </footer>

      <CampusAssistant />
    </div>
  );
};
