import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { StatusIndicator, formatShortDate } from '../components/StatusIndicator';
import { usePortal } from '../context/PortalContext';

export const ActivityPage: React.FC = () => {
  const { items, stats, markAsReturned, reopenItem, deleteItem, resetDemoData } =
    usePortal();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const userReports = useMemo(
    () => items.filter((item) => item.isUserCreated || item.claim),
    [items]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
            My Activity &amp; Recovery Queue
          </h1>
          <p className="mt-1.5 text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Track your submitted reports, active claims, and manage local portal records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Sample Data</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#9A5B00]/40 dark:border-[#FBBF24]/40 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25 px-3 py-1.5">
              <span className="text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                Restore defaults?
              </span>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="rounded px-2.5 py-1 text-xs font-semibold bg-[#9A5B00] dark:bg-[#FBBF24] text-[#FFFFFF] dark:text-[#1B1B1E]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hover:underline"
              >
                Cancel
              </button>
            </div>
          )}

          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Report</span>
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 divide-y divide-[#C4C6CF]/60 dark:divide-[#2C384F] rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
        <div className="p-5">
          <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
            Total Tracked Items
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#00183A] dark:text-[#E3E2E6]">
            {stats.totalCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
            Your Reports &amp; Claims
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#1960A3] dark:text-[#A2C9FF]">
            {userReports.length}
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

      {/* User Submitted Reports & Claims */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#00183A] dark:text-[#E3E2E6]">
          Your Active Reports &amp; Claims
        </h2>

        {userReports.length === 0 ? (
          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-8 text-center">
            <p className="font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              No personal reports submitted in this session yet
            </p>
            <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
              Reports you submit or found items you claim will appear here automatically.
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
            {userReports.map((item) => (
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
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    {item.building} · {item.locationDetail} · {formatShortDate(item.dateEvent)}
                  </p>
                  {item.claim && (
                    <p className="mt-2 text-xs font-medium text-[#9A5B00] dark:text-[#FBBF24]">
                      Claim {item.claim.id} by {item.claim.claimantName} — Pickup at {item.pickupDesk}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#C4C6CF]/40 dark:border-[#2C384F]/70 flex items-center justify-between gap-3">
                  <Link
                    to={`/items/${item.id}`}
                    className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                  >
                    Open Case Details
                  </Link>
                  {item.status !== 'returned' && (
                    <button
                      type="button"
                      onClick={() => markAsReturned(item.id)}
                      className="text-xs font-semibold text-[#157347] dark:text-[#6DD58C] hover:underline"
                    >
                      Mark as Returned
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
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
                <th className="px-4 py-3 text-right whitespace-nowrap">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70">
              {items.map((item) => (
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
                      {item.title}
                    </Link>
                    <p className="text-xs text-[#44474E] dark:text-[#8E9099]">
                      {item.building} · {item.locationDetail}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#44474E] dark:text-[#C4C6CF] whitespace-nowrap">
                    {formatShortDate(item.dateEvent)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusIndicator status={item.status} type={item.type} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      {item.status !== 'returned' ? (
                        <button
                          type="button"
                          onClick={() => markAsReturned(item.id)}
                          className="text-xs font-semibold text-[#157347] dark:text-[#6DD58C] hover:underline"
                        >
                          Mark Returned
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => reopenItem(item.id)}
                          className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                        >
                          Reopen
                        </button>
                      )}

                      {confirmDeleteId === item.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              deleteItem(item.id);
                              setConfirmDeleteId(null);
                            }}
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
