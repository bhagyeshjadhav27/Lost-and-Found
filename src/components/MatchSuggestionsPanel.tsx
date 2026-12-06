import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CampusItem, MatchSuggestion } from '../types/portal';
import { formatShortDate } from './StatusIndicator';

interface MatchSuggestionsPanelProps {
  suggestions: MatchSuggestion[];
  items: CampusItem[];
  focusItemId?: string;
  emptyMessage?: string;
  onConfirm: (suggestionId: string) => Promise<void>;
  onDismiss: (suggestionId: string) => Promise<void>;
}

export const MatchSuggestionsPanel: React.FC<MatchSuggestionsPanelProps> = ({
  suggestions,
  items,
  focusItemId,
  emptyMessage = 'No AI match suggestions found for active reports yet.',
  onConfirm,
  onDismiss,
}) => {
  const { user } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeSuggestions = suggestions.filter((s) => s.status !== 'dismissed');

  if (activeSuggestions.length === 0) {
    return (
      <p className="text-xs text-[#44474E] dark:text-[#8E9099] py-2">
        {emptyMessage}
      </p>
    );
  }

  const handleAction = async (
    suggestionId: string,
    fn: (id: string) => Promise<void>
  ) => {
    setBusyId(suggestionId);
    try {
      await fn(suggestionId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      {activeSuggestions.map((suggestion) => {
        const lostItem = items.find((i) => i.id === suggestion.lostItemId);
        const foundItem = items.find((i) => i.id === suggestion.foundItemId);

        const counterpartItem = focusItemId
          ? focusItemId === suggestion.lostItemId
            ? foundItem
            : lostItem
          : user?.uid === suggestion.lostUserId
          ? foundItem
          : lostItem;

        const ownItem = focusItemId
          ? focusItemId === suggestion.lostItemId
            ? lostItem
            : foundItem
          : user?.uid === suggestion.lostUserId
          ? lostItem
          : foundItem;

        const counterpartId =
          counterpartItem?.id ||
          (focusItemId === suggestion.lostItemId
            ? suggestion.foundItemId
            : suggestion.lostItemId);
        const counterpartName =
          counterpartItem?.itemName ||
          (focusItemId === suggestion.lostItemId
            ? suggestion.foundItemName
            : suggestion.lostItemName);
        const counterpartType =
          focusItemId === suggestion.lostItemId
            ? 'Found Report'
            : focusItemId === suggestion.foundItemId
            ? 'Lost Report'
            : counterpartItem?.type === 'found'
            ? 'Found Report'
            : 'Lost Report';

        const canReview = Boolean(
          user &&
            (user.uid === suggestion.lostUserId ||
              user.uid === suggestion.foundUserId)
        );
        const isConfirmed = suggestion.status === 'confirmed';

        return (
          <div
            key={suggestion.id}
            className={`rounded-lg border p-4 space-y-3 transition-colors ${
              isConfirmed
                ? 'border-[#157347]/45 dark:border-[#6DD58C]/45 bg-[#D1F2E0]/25 dark:bg-[#0A4227]/25'
                : 'border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
                    {counterpartType}
                  </span>
                  <span aria-hidden="true" className="text-[#74777F]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#44474E] dark:text-[#94ACDA]">
                    {counterpartId}
                  </span>
                  {isConfirmed && (
                    <>
                      <span aria-hidden="true" className="text-[#74777F]">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#157347] dark:text-[#6DD58C]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Match Confirmed for Review</span>
                      </span>
                    </>
                  )}
                </div>

                <Link
                  to={`/items/${counterpartId}`}
                  className="block font-display text-base font-semibold text-[#00183A] dark:text-[#E3E2E6] hover:text-[#1960A3] dark:hover:text-[#B0C7F7]"
                >
                  {counterpartName}
                </Link>

                {!focusItemId && ownItem && (
                  <p className="text-xs text-[#44474E] dark:text-[#8E9099]">
                    Matched against your {ownItem.type} item:{' '}
                    <Link
                      to={`/items/${ownItem.id}`}
                      className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6] hover:underline"
                    >
                      {ownItem.itemName} ({ownItem.id})
                    </Link>
                  </p>
                )}
              </div>

              <div className="text-right shrink-0">
                <span className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-[#00183A] dark:text-[#B0C7F7]">
                  <Sparkles className="h-3.5 w-3.5 text-[#1960A3] dark:text-[#A2C9FF]" aria-hidden="true" />
                  <span>{suggestion.confidenceScore}% match</span>
                </span>
              </div>
            </div>

            {counterpartItem && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {counterpartItem.location} · {counterpartItem.locationDetail}
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  {formatShortDate(counterpartItem.date)}
                </span>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#1B1B1E] dark:text-[#E3E2E6]">
              <span className="font-semibold text-[#44474E] dark:text-[#94ACDA]">
                Why it matches:{' '}
              </span>
              {suggestion.matchReason}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C4C6CF]/40 dark:border-[#2C384F]/70">
              <Link
                to={`/items/${counterpartId}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
              >
                <span>Inspect Item Record</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              {canReview && (
                <div className="flex items-center gap-2">
                  {!isConfirmed && (
                    <button
                      type="button"
                      disabled={busyId === suggestion.id}
                      onClick={() => void handleAction(suggestion.id, onConfirm)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#157347] dark:bg-[#6DD58C] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] dark:text-[#0A4227] hover:opacity-90 disabled:opacity-50 transition-opacity"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Confirm Match</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === suggestion.id}
                    onClick={() => void handleAction(suggestion.id, onDismiss)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#C4C6CF] dark:border-[#2C384F] px-2.5 py-1.5 text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB] disabled:opacity-50 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dismiss</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
