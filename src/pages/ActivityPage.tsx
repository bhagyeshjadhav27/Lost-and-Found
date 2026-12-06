import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Plus, Sparkles, Trash2, User } from 'lucide-react';
import { MatchSuggestionsPanel } from '../components/MatchSuggestionsPanel';
import { StatusIndicator, formatShortDate } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import { formatReadableFirestoreError } from '../lib/firestoreErrors';

export const ActivityPage: React.FC = () => {
  const { user, profile, emailVerified, isAdmin, hasMfaEnrolled, logout } = useAuth();
  const {
    items,
    itemsLoading,
    matchSuggestions,
    stats,
    markAsReturned,
    reopenItem,
    deleteReport,
    confirmMatchSuggestion,
    dismissMatchSuggestion,
  } = usePortal();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const myReports = useMemo(() => {
    if (!user) return [];
    return items.filter((item) => item.userId === user.uid);
  }, [items, user]);

  const handleMarkReturned = async (itemId: string) => {
    setActionError(null);
    try {
      await markAsReturned(itemId);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    }
  };

  const handleReopen = async (itemId: string) => {
    setActionError(null);
    try {
      await reopenItem(itemId);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    }
  };

  const handleDelete = async (itemId: string) => {
    setActionError(null);
    try {
      await deleteReport(itemId);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
            My Activity &amp; Account
          </h1>
          <p className="mt-1.5 text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Manage your submitted campus lost and found reports and account details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>

          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Report</span>
          </Link>
        </div>
      </div>

      {/* Logged-in Student Information Card */}
      <section className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#E8EEF7] dark:bg-[#1C2434] text-[#1960A3] dark:text-[#B0C7F7]">
            <User className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              {profile?.displayName || user?.displayName || 'Campus Student'}
            </h2>
            <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
              {user?.email}
              {profile?.studentId && (
                <>
                  {' '}· Student ID{' '}
                  <span className="font-mono tabular-nums font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                    {profile.studentId}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="space-y-1 text-left sm:text-right">
          <p className="text-xs font-mono text-[#44474E] dark:text-[#8E9099] truncate">
            Account UID: {user?.uid}
          </p>
          <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
            Email: <span className="font-semibold text-[#157347] dark:text-[#6DD58C]">{emailVerified ? 'Verified' : 'Unverified'}</span>
            {' · '}MFA: <span className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">{hasMfaEnrolled ? 'Enabled' : isAdmin ? 'Recommended' : 'Not enrolled'}</span>
          </p>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 px-4 py-3 text-xs text-[#93000A] dark:text-[#FFB4AB]"
        >
          {actionError}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 divide-y divide-[#C4C6CF]/60 dark:divide-[#2C384F] rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
        <div className="p-5">
          <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
            Total Campus Records
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#00183A] dark:text-[#E3E2E6]">
            {stats.totalCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
            Your Submitted Reports
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#1960A3] dark:text-[#A2C9FF]">
            {myReports.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
            Pending Verification
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#9A5B00] dark:text-[#FBBF24]">
            {stats.pendingClaimsCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
            Completed Returns
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#157347] dark:text-[#6DD58C]">
            {stats.returnedCount}
          </p>
        </div>
      </div>

      {/* User Submitted Reports */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#00183A] dark:text-[#E3E2E6]">
          Your Submitted Reports
        </h2>

        {itemsLoading ? (
          <div className="rounded-xl border border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-8 text-center text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Loading your reports...
          </div>
        ) : myReports.length === 0 ? (
          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-8 text-center">
            <p className="font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              You have not submitted any reports yet
            </p>
            <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
              Reports you create while signed in will appear here so you can edit, mark returned, or delete them.
            </p>
            <Link
              to="/report"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057]"
            >
              Submit a Report
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myReports.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-medium tabular-nums text-[#44474E] dark:text-[#94ACDA]">
                      {item.id}
                    </span>
                    <StatusIndicator status={item.status} type={item.type} />
                  </div>
                  <Link
                    to={`/items/${item.id}`}
                    className="mt-2 block font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:text-[#1960A3] dark:hover:text-[#B0C7F7]"
                  >
                    {item.itemName}
                  </Link>
                  <p className="mt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    {item.location} · {item.locationDetail} · {formatShortDate(item.date)}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#C4C6CF]/40 dark:border-[#2C384F]/70 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={`/items/${item.id}`}
                    className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                  >
                    Open / Edit Case
                  </Link>

                  <div className="flex items-center gap-3">
                    {item.status !== 'returned' ? (
                      <button
                        type="button"
                        onClick={() => void handleMarkReturned(item.id)}
                        className="text-xs font-semibold text-[#157347] dark:text-[#6DD58C] hover:underline"
                      >
                        Mark as Returned
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleReopen(item.id)}
                        className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                      >
                        Reopen
                      </button>
                    )}

                    {confirmDeleteId === item.id ? (
                      <span className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:underline"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-xs text-[#44474E] dark:text-[#8E9099]"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.id}`}
                        className="inline-flex items-center text-[#74777F] hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Smart Match Suggestions for User Reports */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-[#00183A] dark:text-[#E3E2E6]">
              <Sparkles
                className="h-5 w-5 text-[#1960A3] dark:text-[#A2C9FF]"
                aria-hidden="true"
              />
              <span>AI Match Suggestions</span>
            </h2>
            <p className="mt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
              Possible lost and found pairings identified for your active reports. Confirming a match flags it for handoff without changing item status automatically.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-5 sm:p-6">
          <MatchSuggestionsPanel
            suggestions={matchSuggestions}
            items={items}
            emptyMessage="No AI match suggestions yet. Submit a report or click Find AI Matches on any item page."
            onConfirm={confirmMatchSuggestion}
            onDismiss={dismissMatchSuggestion}
          />
        </div>
      </section>

      {/* Complete Campus Desk Queue Table */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#00183A] dark:text-[#E3E2E6]">
          All Campus Records
        </h2>

        <div className="overflow-x-auto rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#F0F4FA] dark:bg-[#1C2434] text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                <th className="px-4 py-3 whitespace-nowrap">ID</th>
                <th className="px-4 py-3">Item &amp; Location</th>
                <th className="px-4 py-3 whitespace-nowrap">Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-xs text-[#44474E] dark:text-[#8E9099]"
                  >
                    No campus items recorded in Firestore yet.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const ownsItem = user?.uid === item.userId;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F5F7FB] dark:hover:bg-[#1C2434]/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#44474E] dark:text-[#94ACDA] whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/items/${item.id}`}
                          className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:text-[#1960A3] dark:hover:text-[#B0C7F7]"
                        >
                          {item.itemName}
                        </Link>
                        <p className="text-xs text-[#44474E] dark:text-[#8E9099]">
                          {item.location} · {item.locationDetail}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#44474E] dark:text-[#C4C6CF] whitespace-nowrap">
                        {formatShortDate(item.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusIndicator status={item.status} type={item.type} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            to={`/items/${item.id}`}
                            className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                          >
                            View
                          </Link>
                          {ownsItem && item.status !== 'returned' && (
                            <button
                              type="button"
                              onClick={() => void handleMarkReturned(item.id)}
                              className="text-xs font-semibold text-[#157347] dark:text-[#6DD58C] hover:underline"
                            >
                              Mark Returned
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
