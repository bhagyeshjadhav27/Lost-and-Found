import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { StatusIndicator, formatShortDate } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import { formatReadableFirestoreError } from '../lib/firestoreErrors';
import { AdminAuditLog } from '../types/portal';

export const AdminPage: React.FC = () => {
  const { user, hasMfaEnrolled } = useAuth();
  const { items, adminModerateItem, fetchAdminAuditLogs } = usePortal();

  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [reasonByItem, setReasonByItem] = useState<Record<string, string>>({});
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const logs = await fetchAdminAuditLogs();
      setAuditLogs(logs);
    } catch (err) {
      setError(formatReadableFirestoreError(err));
    } finally {
      setLogsLoading(false);
    }
  }, [fetchAdminAuditLogs]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleModeration = async (
    itemId: string,
    action: 'mark_returned' | 'reopen_item' | 'delete_item'
  ) => {
    const reason = (reasonByItem[itemId] || '').trim();
    if (reason.length < 5) {
      setError('Enter an audit reason (at least 5 characters) before taking a moderation action.');
      return;
    }

    setBusyItemId(itemId);
    setError(null);
    setFeedback(null);
    try {
      await adminModerateItem({ itemId, action, reason });
      setReasonByItem((prev) => ({ ...prev, [itemId]: '' }));
      setFeedback(`Action "${action}" logged to adminAuditLogs for ${itemId}.`);
      await loadLogs();
    } catch (err) {
      setError(formatReadableFirestoreError(err));
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Administrator Moderation Console</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
            Campus Moderation &amp; Audit Trail
          </h1>
          <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Signed in as verified administrator{' '}
            <span className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
              {user?.email}
            </span>
            . Every moderation action creates an immutable audit record.
          </p>
        </div>
      </div>

      {!hasMfaEnrolled && (
        <div className="rounded-xl border border-[#9A5B00]/40 dark:border-[#FBBF24]/40 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25 p-4 text-xs text-[#5C3600] dark:text-[#FBBF24] flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Multi-Factor Authentication (MFA) recommended for administrators</p>
            <p>
              Enable TOTP or SMS Multi-Factor Authentication in Firebase Console Authentication settings and enroll a second factor on your administrator account for stronger protection.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 px-4 py-3 text-xs text-[#93000A] dark:text-[#FFB4AB]"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#157347]/40 dark:border-[#6DD58C]/40 bg-[#D1F2E0]/40 dark:bg-[#0A4227]/40 px-4 py-3 text-xs text-[#0A4227] dark:text-[#6DD58C]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Moderation Queue */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#00183A] dark:text-[#E3E2E6]">
          Active Listings ({items.length})
        </h2>

        <div className="overflow-x-auto rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#F0F4FA] dark:bg-[#1C2434] text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                <th className="px-4 py-3 whitespace-nowrap">ID</th>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3">Audit Reason</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#44474E] dark:text-[#8E9099]">
                    No campus listings found.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const busy = busyItemId === item.id;
                  return (
                    <tr key={item.id}>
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
                          {item.location} · {item.locationDetail} · {formatShortDate(item.date)}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusIndicator status={item.status} type={item.type} />
                      </td>
                      <td className="px-4 py-3 min-w-[210px]">
                        <input
                          type="text"
                          value={reasonByItem[item.id] || ''}
                          onChange={(e) =>
                            setReasonByItem((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Reason for audit log (5+ chars)"
                          aria-label={`Audit reason for ${item.id}`}
                          className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-2.5 py-1.5 text-xs text-[#1B1B1E] dark:text-[#E3E2E6]"
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {item.status !== 'returned' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleModeration(item.id, 'mark_returned')}
                              className="rounded-md border border-[#157347]/40 px-2.5 py-1 text-xs font-semibold text-[#157347] dark:text-[#6DD58C] hover:bg-[#D1F2E0]/30 disabled:opacity-50"
                            >
                              Mark Returned
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleModeration(item.id, 'reopen_item')}
                              className="inline-flex items-center gap-1 rounded-md border border-[#1960A3]/40 px-2.5 py-1 text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:bg-[#D3E4FF]/20 disabled:opacity-50"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span>Reopen</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleModeration(item.id, 'delete_item')}
                            aria-label={`Delete listing ${item.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#BA1A1A]/40 px-2.5 py-1 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/30 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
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

      {/* Immutable Admin Audit Trail */}
      <section className="space-y-3">
        <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-[#00183A] dark:text-[#E3E2E6]">
          <ClipboardList className="h-5 w-5 text-[#1960A3] dark:text-[#A2C9FF]" aria-hidden="true" />
          <span>Immutable Admin Audit Logs</span>
        </h2>

        <div className="overflow-x-auto rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#F0F4FA] dark:bg-[#1C2434] text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                <th className="px-4 py-3 whitespace-nowrap">Timestamp</th>
                <th className="px-4 py-3 whitespace-nowrap">Administrator</th>
                <th className="px-4 py-3 whitespace-nowrap">Action</th>
                <th className="px-4 py-3 whitespace-nowrap">Target Item</th>
                <th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70 text-xs">
              {logsLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#44474E] dark:text-[#8E9099]">
                    Loading audit logs...
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#44474E] dark:text-[#8E9099]">
                    No administrative moderation actions have been logged yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono text-[#44474E] dark:text-[#94ACDA] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#1B1B1E] dark:text-[#E3E2E6] whitespace-nowrap">
                      {log.adminEmail}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#1960A3] dark:text-[#A2C9FF] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {log.targetItemId}
                    </td>
                    <td className="px-4 py-3 text-[#44474E] dark:text-[#C4C6CF]">
                      {log.reason}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
