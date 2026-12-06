import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import { formatDateTime } from './StatusIndicator';

export const NotificationBell: React.FC = () => {
  const { user } = useAuth();
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePortal();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (!user) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Match notifications (${unreadNotificationsCount} unread)`}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#1C2434] transition-colors"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadNotificationsCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-md bg-[#1960A3] dark:bg-[#B0C7F7] px-1 font-mono text-[10px] font-bold tabular-nums text-[#FFFFFF] dark:text-[#173057]">
            {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Smart Match Notifications"
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] shadow-xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#1C2434] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#1960A3] dark:text-[#A2C9FF]"
                aria-hidden="true"
              />
              <h3 className="font-display text-sm font-semibold text-[#00183A] dark:text-[#E3E2E6]">
                Match Alerts
              </h3>
            </div>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                  No match alerts yet
                </p>
                <p className="mt-1 text-xs text-[#44474E] dark:text-[#8E9099]">
                  You will be notified here when a new report strongly matches one of your items.
                </p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-4 space-y-2 transition-colors ${
                    notif.isRead
                      ? 'bg-[#FFFFFF] dark:bg-[#161D2A]'
                      : 'bg-[#E8EEF7]/60 dark:bg-[#1C2434]/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#00183A] dark:text-[#E3E2E6]">
                      {notif.title}
                    </p>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#1960A3] dark:text-[#A2C9FF] whitespace-nowrap shrink-0">
                      {notif.confidenceScore}%
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#44474E] dark:text-[#C4C6CF]">
                    {notif.message}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <time className="font-mono text-[11px] tabular-nums text-[#74777F] dark:text-[#8E9099]">
                      {formatDateTime(notif.createdAt)}
                    </time>
                    <div className="flex items-center gap-3">
                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(notif.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6]"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Mark read</span>
                        </button>
                      )}
                      <Link
                        to={`/items/${notif.relatedItemId}`}
                        onClick={() => {
                          if (!notif.isRead) {
                            void markNotificationRead(notif.id);
                          }
                          setOpen(false);
                        }}
                        className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline whitespace-nowrap"
                      >
                        View Match
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
