import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BUILDING_PICKUP_MAP, SAMPLE_ITEMS } from '../data/sampleItems';
import { CampusItem, ClaimSubmission, NewReportInput } from '../types/portal';

const STORAGE_KEY_ITEMS = 'campus_lf_items_v1';
const STORAGE_KEY_THEME = 'campus_lf_theme';

export type ThemeMode = 'dark' | 'light';

interface PortalContextValue {
  items: CampusItem[];
  theme: ThemeMode;
  toggleTheme: () => void;
  addReport: (input: NewReportInput) => CampusItem;
  submitClaim: (
    itemId: string,
    claim: Omit<ClaimSubmission, 'id' | 'submittedAt'>
  ) => void;
  addSightingNote: (itemId: string, actor: string, message: string) => void;
  markAsReturned: (itemId: string, actorName?: string) => void;
  reopenItem: (itemId: string) => void;
  deleteItem: (itemId: string) => void;
  resetDemoData: () => void;
  stats: {
    lostCount: number;
    foundCount: number;
    pendingClaimsCount: number;
    returnedCount: number;
    totalCount: number;
  };
}

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

function loadInitialItems(): CampusItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ITEMS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly to sample items if localStorage is malformed
  }
  return SAMPLE_ITEMS;
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'dark';
}

function generateNextReportId(existingItems: CampusItem[]): string {
  let maxNum = 2048;
  for (const item of existingItems) {
    const match = /^LF-(\d+)$/.exec(item.id);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `LF-${maxNum + 1}`;
}

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CampusItem[]>(loadInitialItems);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [items]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const addReport = (input: NewReportInput): CampusItem => {
    const nowIso = new Date().toISOString();
    const id = generateNextReportId(items);
    const newItem: CampusItem = {
      id,
      type: input.type,
      status: 'open',
      title: input.title.trim(),
      category: input.category,
      building: input.building,
      locationDetail: input.locationDetail.trim(),
      dateEvent: input.dateEvent,
      reportedAt: nowIso,
      description: input.description.trim(),
      distinguishingFeatures: input.distinguishingFeatures.trim(),
      reporterName: input.reporterName.trim(),
      reporterEmail: input.reporterEmail.trim(),
      pickupDesk: BUILDING_PICKUP_MAP[input.building],
      imageUrl: input.imageUrl,
      isUserCreated: true,
      timeline: [
        {
          id: `evt-${Date.now()}`,
          timestamp: nowIso,
          actor: input.reporterName.trim(),
          message:
            input.type === 'lost'
              ? `Submitted lost report for ${input.building} (${input.locationDetail.trim()}).`
              : `Logged found item from ${input.building} (${input.locationDetail.trim()}).`,
          kind: 'reported',
        },
      ],
    };
    setItems((prev) => [newItem, ...prev]);
    return newItem;
  };

  const submitClaim = (
    itemId: string,
    claimData: Omit<ClaimSubmission, 'id' | 'submittedAt'>
  ) => {
    const nowIso = new Date().toISOString();
    const claimId = `CLM-${Math.floor(100 + Math.random() * 900)}`;
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          status: 'pending_claim',
          claim: {
            ...claimData,
            id: claimId,
            submittedAt: nowIso,
          },
          timeline: [
            ...item.timeline,
            {
              id: `evt-${Date.now()}`,
              timestamp: nowIso,
              actor: claimData.claimantName.trim(),
              message: `Ownership claim (${claimId}) submitted for verification.`,
              kind: 'claim',
            },
          ],
        };
      })
    );
  };

  const addSightingNote = (itemId: string, actor: string, message: string) => {
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          timeline: [
            ...item.timeline,
            {
              id: `evt-${Date.now()}`,
              timestamp: nowIso,
              actor: actor.trim() || 'Campus Member',
              message: message.trim(),
              kind: 'sighting',
            },
          ],
        };
      })
    );
  };

  const markAsReturned = (itemId: string, actorName = 'Campus Recovery Desk') => {
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          status: 'returned',
          timeline: [
            ...item.timeline,
            {
              id: `evt-${Date.now()}`,
              timestamp: nowIso,
              actor: actorName,
              message: 'Verified handoff complete. Item marked as returned to owner.',
              kind: 'returned',
            },
          ],
        };
      })
    );
  };

  const reopenItem = (itemId: string) => {
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          status: 'open',
          claim: undefined,
          timeline: [
            ...item.timeline,
            {
              id: `evt-${Date.now()}`,
              timestamp: nowIso,
              actor: 'Campus Recovery Desk',
              message: 'Listing reopened for active campus search.',
              kind: 'reopened',
            },
          ],
        };
      })
    );
  };

  const deleteItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const resetDemoData = () => {
    setItems(SAMPLE_ITEMS);
    try {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(SAMPLE_ITEMS));
    } catch {
      // ignore
    }
  };

  const stats = useMemo(() => {
    let lostCount = 0;
    let foundCount = 0;
    let pendingClaimsCount = 0;
    let returnedCount = 0;

    for (const item of items) {
      if (item.status === 'returned') {
        returnedCount += 1;
      } else if (item.status === 'pending_claim') {
        pendingClaimsCount += 1;
      } else if (item.type === 'lost') {
        lostCount += 1;
      } else {
        foundCount += 1;
      }
    }

    return {
      lostCount,
      foundCount,
      pendingClaimsCount,
      returnedCount,
      totalCount: items.length,
    };
  }, [items]);

  const value: PortalContextValue = {
    items,
    theme,
    toggleTheme,
    addReport,
    submitClaim,
    addSightingNote,
    markAsReturned,
    reopenItem,
    deleteItem,
    resetDemoData,
    stats,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
};

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used inside a PortalProvider');
  }
  return ctx;
}
