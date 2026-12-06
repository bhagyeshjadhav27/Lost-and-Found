import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BUILDING_PICKUP_MAP } from '../data/sampleItems';
import { runAiItemMatchingApi } from '../lib/aiClient';
import {
  ConnectionState,
  db,
  isFirebaseConfigured,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  OperationType,
  formatReadableFirestoreError,
  handleFirestoreError,
} from '../lib/firestoreErrors';
import { isSafeMediaUrl, sanitizeTextInput } from '../lib/sanitize';
import { deleteUploadedImage } from '../lib/storage';
import {
  AdminAuditLog,
  AdminModerationAction,
  CampusBuilding,
  CampusItem,
  ClaimSubmission,
  ItemCategory,
  ItemStatus,
  ItemTimelineEvent,
  MatchNotification,
  MatchSuggestion,
  NewReportInput,
  ReportType,
  UpdateReportInput,
} from '../types/portal';
import { useAuth } from './AuthContext';

const STORAGE_KEY_THEME = 'campus_lf_theme';
const STRONG_MATCH_THRESHOLD = 60;

export type ThemeMode = 'dark' | 'light';

interface PortalContextValue {
  items: CampusItem[];
  itemsLoading: boolean;
  itemsError: string | null;
  matchSuggestions: MatchSuggestion[];
  notifications: MatchNotification[];
  unreadNotificationsCount: number;
  connectionState: ConnectionState;
  connectionMessage: string | null;
  theme: ThemeMode;
  toggleTheme: () => void;
  addReport: (input: NewReportInput) => Promise<CampusItem>;
  updateReport: (itemId: string, input: UpdateReportInput) => Promise<void>;
  deleteReport: (itemId: string) => Promise<void>;
  markAsReturned: (itemId: string) => Promise<void>;
  reopenItem: (itemId: string) => Promise<void>;
  submitClaim: (
    itemId: string,
    claim: {
      claimantName: string;
      claimantEmail: string;
      studentId: string;
      verificationDetails: string;
    }
  ) => Promise<void>;
  addSightingNote: (itemId: string, actor: string, message: string) => Promise<void>;
  fetchItemUpdates: (itemId: string) => Promise<ItemTimelineEvent[]>;
  fetchItemClaims: (itemId: string, ownerUid: string) => Promise<ClaimSubmission[]>;
  runSmartMatchingForItem: (item: CampusItem) => Promise<MatchSuggestion[]>;
  confirmMatchSuggestion: (suggestionId: string) => Promise<void>;
  dismissMatchSuggestion: (suggestionId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  adminModerateItem: (params: {
    itemId: string;
    action: Extract<AdminModerationAction, 'mark_returned' | 'reopen_item' | 'delete_item'>;
    reason: string;
  }) => Promise<void>;
  fetchAdminAuditLogs: () => Promise<AdminAuditLog[]>;
  retryConnection: () => Promise<void>;
  stats: {
    lostCount: number;
    foundCount: number;
    pendingClaimsCount: number;
    returnedCount: number;
    totalCount: number;
  };
}

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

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

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function mapDocToCampusItem(docId: string, data: Record<string, unknown>): CampusItem {
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    userId: typeof data.userId === 'string' ? data.userId : '',
    itemName: typeof data.itemName === 'string' ? data.itemName : 'Untitled Item',
    category: (data.category as ItemCategory) || 'Accessories',
    description: typeof data.description === 'string' ? data.description : '',
    type: (data.type as ReportType) === 'found' ? 'found' : 'lost',
    location: (data.location as CampusBuilding) || 'Library',
    locationDetail: typeof data.locationDetail === 'string' ? data.locationDetail : '',
    distinguishingFeatures:
      typeof data.distinguishingFeatures === 'string'
        ? data.distinguishingFeatures
        : '',
    date: typeof data.date === 'string' ? data.date : new Date().toISOString().slice(0, 10),
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    status: (data.status as ItemStatus) || 'open',
    pickupDesk:
      typeof data.pickupDesk === 'string'
        ? data.pickupDesk
        : BUILDING_PICKUP_MAP[(data.location as CampusBuilding) || 'Library'] ||
          'From Where It Lost · Reception',
    reporterDisplayName:
      typeof data.reporterDisplayName === 'string'
        ? data.reporterDisplayName
        : 'Campus Member',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapDocToMatchSuggestion(
  docId: string,
  data: Record<string, unknown>
): MatchSuggestion {
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    lostItemId: typeof data.lostItemId === 'string' ? data.lostItemId : '',
    foundItemId: typeof data.foundItemId === 'string' ? data.foundItemId : '',
    lostUserId: typeof data.lostUserId === 'string' ? data.lostUserId : '',
    foundUserId: typeof data.foundUserId === 'string' ? data.foundUserId : '',
    lostItemName: typeof data.lostItemName === 'string' ? data.lostItemName : '',
    foundItemName: typeof data.foundItemName === 'string' ? data.foundItemName : '',
    confidenceScore:
      typeof data.confidenceScore === 'number' ? data.confidenceScore : 0,
    matchReason: typeof data.matchReason === 'string' ? data.matchReason : '',
    status: (data.status as MatchSuggestion['status']) || 'suggested',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapDocToNotification(
  docId: string,
  data: Record<string, unknown>
): MatchNotification {
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    notificationUserId:
      typeof data.notificationUserId === 'string' ? data.notificationUserId : '',
    senderUserId: typeof data.senderUserId === 'string' ? data.senderUserId : '',
    lostItemId: typeof data.lostItemId === 'string' ? data.lostItemId : '',
    foundItemId: typeof data.foundItemId === 'string' ? data.foundItemId : '',
    relatedItemId: typeof data.relatedItemId === 'string' ? data.relatedItemId : '',
    title: typeof data.title === 'string' ? data.title : '',
    message: typeof data.message === 'string' ? data.message : '',
    confidenceScore:
      typeof data.confidenceScore === 'number' ? data.confidenceScore : 0,
    isRead: Boolean(data.isRead),
    createdAt: timestampToIso(data.createdAt),
  };
}

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, emailVerified, isAdmin } = useAuth();
  const recentSubmissionsRef = useRef<Map<string, number>>(new Map());
  const [items, setItems] = useState<CampusItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState<boolean>(isFirebaseConfigured);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [lostSuggestions, setLostSuggestions] = useState<MatchSuggestion[]>([]);
  const [foundSuggestions, setFoundSuggestions] = useState<MatchSuggestion[]>([]);
  const [notifications, setNotifications] = useState<MatchNotification[]>([]);
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    isFirebaseConfigured ? 'checking' : 'unconfigured'
  );
  const [connectionMessage, setConnectionMessage] = useState<string | null>(
    isFirebaseConfigured
      ? null
      : 'Firebase environment variables are not configured yet.'
  );
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);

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

  const checkConnection = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setConnectionState('unconfigured');
      setConnectionMessage('Firebase environment variables are not configured yet.');
      return;
    }
    setConnectionState('checking');
    const result = await testFirestoreConnection();
    setConnectionState(result.state);
    setConnectionMessage(result.message ?? null);
  }, []);

  useEffect(() => {
    void checkConnection();
  }, [checkConnection]);

  // Subscribe to public campus items collection
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setItems([]);
      setItemsLoading(false);
      return;
    }

    setItemsLoading(true);
    setItemsError(null);

    const itemsQuery = query(
      collection(db, 'items'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const loaded = snapshot.docs.map((docSnap) =>
          mapDocToCampusItem(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        setItems(loaded);
        setItemsLoading(false);
        setItemsError(null);
        setConnectionState('connected');
      },
      (error) => {
        setItemsLoading(false);
        setItemsError(formatReadableFirestoreError(error));
        try {
          handleFirestoreError(error, OperationType.LIST, 'items');
        } catch {
          // Structured error logged
        }
      }
    );

    return () => unsubscribe();
  }, []);

  // Subscribe to matchSuggestions belonging to current user's lost or found items
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) {
      setLostSuggestions([]);
      setFoundSuggestions([]);
      return;
    }

    const lostQ = query(
      collection(db, 'matchSuggestions'),
      where('lostUserId', '==', user.uid),
      limit(50)
    );
    const foundQ = query(
      collection(db, 'matchSuggestions'),
      where('foundUserId', '==', user.uid),
      limit(50)
    );

    const unsubLost = onSnapshot(
      lostQ,
      (snap) => {
        setLostSuggestions(
          snap.docs.map((d) =>
            mapDocToMatchSuggestion(d.id, d.data() as Record<string, unknown>)
          )
        );
      },
      () => {
        // Ignore if rules are not deployed yet
      }
    );

    const unsubFound = onSnapshot(
      foundQ,
      (snap) => {
        setFoundSuggestions(
          snap.docs.map((d) =>
            mapDocToMatchSuggestion(d.id, d.data() as Record<string, unknown>)
          )
        );
      },
      () => {
        // Ignore if rules are not deployed yet
      }
    );

    return () => {
      unsubLost();
      unsubFound();
    };
  }, [user]);

  // Subscribe to current user's smart match notifications
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) {
      setNotifications([]);
      return;
    }

    const notifQ = query(
      collection(db, 'notifications'),
      where('notificationUserId', '==', user.uid),
      limit(50)
    );

    const unsub = onSnapshot(
      notifQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapDocToNotification(d.id, d.data() as Record<string, unknown>))
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        setNotifications(list);
      },
      () => {
        // Ignore if rules are not deployed yet
      }
    );

    return () => unsub();
  }, [user]);

  const matchSuggestions = useMemo(() => {
    const merged = new Map<string, MatchSuggestion>();
    for (const s of lostSuggestions) merged.set(s.id, s);
    for (const s of foundSuggestions) merged.set(s.id, s);
    return Array.from(merged.values()).sort(
      (a, b) => b.confidenceScore - a.confidenceScore
    );
  }, [lostSuggestions, foundSuggestions]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const runSmartMatchingForItem = useCallback(
    async (targetItem: CampusItem): Promise<MatchSuggestion[]> => {
      if (!db || !user) return [];
      if (targetItem.status === 'returned') return [];

      const aiMatches = await runAiItemMatchingApi(targetItem, items);
      const savedSuggestions: MatchSuggestion[] = [];

      for (const match of aiMatches) {
        const candidate = items.find((i) => i.id === match.candidateId);
        if (!candidate || candidate.id === targetItem.id || candidate.type === targetItem.type) {
          continue;
        }

        const lostItem = targetItem.type === 'lost' ? targetItem : candidate;
        const foundItem = targetItem.type === 'found' ? targetItem : candidate;
        const suggestionId = `${lostItem.id}__${foundItem.id}`.slice(0, 128);
        const nowIso = new Date().toISOString();

        const isInvolvedOwner =
          user.uid === lostItem.userId || user.uid === foundItem.userId;

        if (!isInvolvedOwner) {
          savedSuggestions.push({
            id: suggestionId,
            lostItemId: lostItem.id,
            foundItemId: foundItem.id,
            lostUserId: lostItem.userId,
            foundUserId: foundItem.userId,
            lostItemName: lostItem.itemName,
            foundItemName: foundItem.itemName,
            confidenceScore: Math.round(match.confidenceScore),
            matchReason: match.matchReason,
            status: 'suggested',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          continue;
        }

        const suggestionRef = doc(db, 'matchSuggestions', suggestionId);
        let existingStatus: MatchSuggestion['status'] | null = null;

        try {
          const existingSnap = await getDoc(suggestionRef);
          if (existingSnap.exists()) {
            existingStatus = existingSnap.data().status as MatchSuggestion['status'];
          }
        } catch {
          // Proceed cleanly
        }

        if (!existingStatus) {
          const payload = {
            id: suggestionId,
            lostItemId: lostItem.id,
            foundItemId: foundItem.id,
            lostUserId: lostItem.userId,
            foundUserId: foundItem.userId,
            lostItemName: lostItem.itemName.slice(0, 160),
            foundItemName: foundItem.itemName.slice(0, 160),
            confidenceScore: Math.round(match.confidenceScore),
            matchReason: match.matchReason.slice(0, 600),
            status: 'suggested' as const,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(suggestionRef, payload);
          savedSuggestions.push({
            ...payload,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        } else {
          if (existingStatus === 'suggested') {
            await updateDoc(suggestionRef, {
              confidenceScore: Math.round(match.confidenceScore),
              matchReason: match.matchReason.slice(0, 600),
              updatedAt: serverTimestamp(),
            });
          }
          savedSuggestions.push({
            id: suggestionId,
            lostItemId: lostItem.id,
            foundItemId: foundItem.id,
            lostUserId: lostItem.userId,
            foundUserId: foundItem.userId,
            lostItemName: lostItem.itemName,
            foundItemName: foundItem.itemName,
            confidenceScore: Math.round(match.confidenceScore),
            matchReason: match.matchReason,
            status: existingStatus,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }

        // Notify the owner of the counterpart item on strong match (duplicate-safe deterministic ID)
        if (match.confidenceScore >= STRONG_MATCH_THRESHOLD) {
          const recipientUid =
            user.uid === lostItem.userId ? foundItem.userId : lostItem.userId;

          if (recipientUid && recipientUid !== user.uid) {
            const relatedItem = recipientUid === lostItem.userId ? foundItem : lostItem;
            const ownedItem = recipientUid === lostItem.userId ? lostItem : foundItem;

            const notifId = `${recipientUid}__${lostItem.id}__${foundItem.id}`.slice(0, 128);
            const notifPayload = {
              id: notifId,
              notificationUserId: recipientUid,
              senderUserId: user.uid,
              lostItemId: lostItem.id,
              foundItemId: foundItem.id,
              relatedItemId: relatedItem.id,
              title: `Possible ${Math.round(match.confidenceScore)}% match for ${ownedItem.itemName}`.slice(0, 200),
              message: `${relatedItem.type === 'found' ? 'Found' : 'Lost'} report ${relatedItem.id} (${relatedItem.location}): ${match.matchReason}`.slice(0, 600),
              confidenceScore: Math.round(match.confidenceScore),
              isRead: false,
              createdAt: serverTimestamp(),
            };

            try {
              // Deterministic doc ID prevents duplicates; if already created, rule rejects overwrite cleanly
              await setDoc(doc(db, 'notifications', notifId), notifPayload);
            } catch {
              // Duplicate notification already exists for this pair — skip silently
            }
          }
        }
      }

      return savedSuggestions;
    },
    [items, user]
  );

  const assertVerifiedUser = useCallback(() => {
    if (!db || !user) {
      throw new Error('You must be signed in to perform this action.');
    }
    if (!emailVerified) {
      throw new Error('Please verify your email address before performing this action.');
    }
  }, [user, emailVerified]);

  const assertNotDuplicate = useCallback((signature: string, label: string) => {
    const now = Date.now();
    const prev = recentSubmissionsRef.current.get(signature);
    if (prev && now - prev < 15_000) {
      throw new Error(`Duplicate ${label} detected. Please wait a moment before submitting again.`);
    }
    recentSubmissionsRef.current.set(signature, now);
  }, []);

  const addReport = async (input: NewReportInput): Promise<CampusItem> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to submit a report.');
    }

    const cleanName = sanitizeTextInput(input.itemName, 160);
    const cleanDetail = sanitizeTextInput(input.locationDetail, 200);
    const cleanDescription = sanitizeTextInput(input.description, 2000, true);
    const cleanFeatures = sanitizeTextInput(input.distinguishingFeatures, 500);
    const displayName =
      sanitizeTextInput(
        input.reporterDisplayName || user.displayName || 'Campus Student',
        100
      ) || 'Campus Student';

    assertNotDuplicate(
      `report:${user.uid}:${input.type}:${cleanName.toLowerCase()}:${cleanDetail.toLowerCase()}`,
      'report submission'
    );

    const reportId = `LF-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`;
    const pickupDesk = BUILDING_PICKUP_MAP[input.location] || 'From Where It Lost · Reception';
    const safeImageUrl =
      input.imageUrl && isSafeMediaUrl(input.imageUrl)
        ? input.imageUrl.trim().slice(0, 2048)
        : '';

    const payload = {
      id: reportId,
      userId: user.uid,
      itemName: cleanName,
      category: input.category,
      description: cleanDescription,
      type: input.type,
      location: input.location,
      locationDetail: cleanDetail,
      distinguishingFeatures: cleanFeatures,
      date: input.date,
      imageUrl: safeImageUrl,
      status: 'open' as ItemStatus,
      pickupDesk: pickupDesk.slice(0, 200),
      reporterDisplayName: displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'items', reportId), payload);
      await addDoc(collection(db, 'items', reportId, 'updates'), {
        authorId: user.uid,
        actor: displayName,
        message: (
          input.type === 'lost'
            ? `Submitted lost report for ${input.location} (${cleanDetail}).`
            : `Logged found item from ${input.location} (${cleanDetail}).`
        ).slice(0, 500),
        kind: 'reported',
        createdAt: serverTimestamp(),
      });

      const nowIso = new Date().toISOString();
      const createdItem: CampusItem = {
        ...payload,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // Run AI Smart Matching immediately against opposite-type reports (best-effort)
      try {
        await runSmartMatchingForItem(createdItem);
      } catch {
        // Do not block report creation if AI matching fails or is unavailable
      }

      return createdItem;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `items/${reportId}`);
    }
  };

  const updateReport = async (itemId: string, input: UpdateReportInput): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to update a report.');
    }

    const itemRef = doc(db, 'items', itemId);
    const updatePayload: Record<string, unknown> = {
      itemName: sanitizeTextInput(input.itemName, 160),
      category: input.category,
      location: input.location,
      locationDetail: sanitizeTextInput(input.locationDetail, 200),
      distinguishingFeatures: sanitizeTextInput(input.distinguishingFeatures, 500),
      date: input.date,
      description: sanitizeTextInput(input.description, 2000, true),
      pickupDesk: BUILDING_PICKUP_MAP[input.location] || 'From Where It Lost · Reception',
      updatedAt: serverTimestamp(),
    };

    if (input.imageUrl !== undefined) {
      updatePayload.imageUrl =
        input.imageUrl && isSafeMediaUrl(input.imageUrl)
          ? input.imageUrl.trim().slice(0, 2048)
          : '';
    }
    if (input.status !== undefined) {
      updatePayload.status = input.status;
    }

    try {
      await updateDoc(itemRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `items/${itemId}`);
    }
  };

  const deleteReport = async (itemId: string): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to delete a report.');
    }

    const existingItem = items.find((i) => i.id === itemId);
    try {
      await deleteDoc(doc(db, 'items', itemId));
      if (existingItem?.imageUrl) {
        await deleteUploadedImage(existingItem.imageUrl);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `items/${itemId}`);
    }
  };

  const markAsReturned = async (itemId: string): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to mark a report as returned.');
    }

    try {
      await updateDoc(doc(db, 'items', itemId), {
        status: 'returned',
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'items', itemId, 'updates'), {
        authorId: user.uid,
        actor: sanitizeTextInput(user.displayName || 'Report Owner', 100),
        message: 'Verified handoff complete. Item marked as returned.',
        kind: 'returned',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `items/${itemId}`);
    }
  };

  const reopenItem = async (itemId: string): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to reopen a report.');
    }

    try {
      await updateDoc(doc(db, 'items', itemId), {
        status: 'open',
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'items', itemId, 'updates'), {
        authorId: user.uid,
        actor: sanitizeTextInput(user.displayName || 'Report Owner', 100),
        message: 'Listing reopened for active campus search.',
        kind: 'reopened',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `items/${itemId}`);
    }
  };

  const submitClaim = async (
    itemId: string,
    claim: {
      claimantName: string;
      claimantEmail: string;
      studentId: string;
      verificationDetails: string;
    }
  ): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to submit an ownership claim.');
    }

    assertNotDuplicate(`claim:${user.uid}:${itemId}`, 'claim submission');

    try {
      await addDoc(collection(db, 'items', itemId, 'claims'), {
        claimantId: user.uid,
        claimantName: sanitizeTextInput(claim.claimantName, 100),
        claimantEmail: sanitizeTextInput(claim.claimantEmail, 254),
        studentId: sanitizeTextInput(claim.studentId, 40),
        verificationDetails: sanitizeTextInput(claim.verificationDetails, 1500, true),
        createdAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'items', itemId, 'updates'), {
        authorId: user.uid,
        actor: sanitizeTextInput(claim.claimantName, 100),
        message: 'Submitted private ownership claim for verification.',
        kind: 'claim',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `items/${itemId}/claims`);
    }
  };

  const addSightingNote = async (
    itemId: string,
    actor: string,
    message: string
  ): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user) {
      throw new Error('You must be signed in to post an update.');
    }

    const cleanMessage = sanitizeTextInput(message, 500);
    assertNotDuplicate(
      `sighting:${user.uid}:${itemId}:${cleanMessage.toLowerCase()}`,
      'update'
    );

    try {
      await addDoc(collection(db, 'items', itemId, 'updates'), {
        authorId: user.uid,
        actor: sanitizeTextInput(actor || user.displayName || 'Campus Member', 100),
        message: cleanMessage,
        kind: 'sighting',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `items/${itemId}/updates`);
    }
  };

  const fetchItemUpdates = useCallback(async (itemId: string): Promise<ItemTimelineEvent[]> => {
    if (!db) return [];
    const path = `items/${itemId}/updates`;
    try {
      const q = query(
        collection(db, 'items', itemId, 'updates'),
        orderBy('createdAt', 'asc'),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: typeof data.authorId === 'string' ? data.authorId : '',
          timestamp: timestampToIso(data.createdAt),
          actor: typeof data.actor === 'string' ? data.actor : 'Campus Member',
          message: typeof data.message === 'string' ? data.message : '',
          kind: (data.kind as ItemTimelineEvent['kind']) || 'sighting',
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const fetchItemClaims = useCallback(
    async (itemId: string, ownerUid: string): Promise<ClaimSubmission[]> => {
      if (!db || !user) return [];
      const path = `items/${itemId}/claims`;
      try {
        const claimsQuery =
          user.uid === ownerUid
            ? query(collection(db, 'items', itemId, 'claims'), limit(25))
            : query(
                collection(db, 'items', itemId, 'claims'),
                where('claimantId', '==', user.uid),
                limit(10)
              );

        const snap = await getDocs(claimsQuery);
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            claimantId: typeof data.claimantId === 'string' ? data.claimantId : '',
            claimantName: typeof data.claimantName === 'string' ? data.claimantName : '',
            claimantEmail: typeof data.claimantEmail === 'string' ? data.claimantEmail : '',
            studentId: typeof data.studentId === 'string' ? data.studentId : '',
            verificationDetails:
              typeof data.verificationDetails === 'string'
                ? data.verificationDetails
                : '',
            submittedAt: timestampToIso(data.createdAt),
          };
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    },
    [user]
  );

  const confirmMatchSuggestion = async (suggestionId: string): Promise<void> => {
    if (!db || !user) return;
    try {
      await updateDoc(doc(db, 'matchSuggestions', suggestionId), {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `matchSuggestions/${suggestionId}`
      );
    }
  };

  const dismissMatchSuggestion = async (suggestionId: string): Promise<void> => {
    if (!db || !user) return;
    try {
      await updateDoc(doc(db, 'matchSuggestions', suggestionId), {
        status: 'dismissed',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `matchSuggestions/${suggestionId}`
      );
    }
  };

  const markNotificationRead = async (notificationId: string): Promise<void> => {
    if (!db || !user) return;
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        isRead: true,
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `notifications/${notificationId}`
      );
    }
  };

  const markAllNotificationsRead = async (): Promise<void> => {
    if (!db || !user) return;
    const firestore = db;
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      await Promise.all(
        unread.map((n) =>
          updateDoc(doc(firestore, 'notifications', n.id), { isRead: true })
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  };

  const adminModerateItem = async ({
    itemId,
    action,
    reason,
  }: {
    itemId: string;
    action: Extract<AdminModerationAction, 'mark_returned' | 'reopen_item' | 'delete_item'>;
    reason: string;
  }): Promise<void> => {
    assertVerifiedUser();
    if (!db || !user || !isAdmin) {
      throw new Error('Administrator privileges are required for moderation actions.');
    }

    const cleanReason = sanitizeTextInput(reason, 500);
    if (cleanReason.length < 5) {
      throw new Error('Provide an audit reason of at least 5 characters.');
    }

    const existingItem = items.find((i) => i.id === itemId);

    try {
      if (action === 'delete_item') {
        await deleteDoc(doc(db, 'items', itemId));
        if (existingItem?.imageUrl) {
          await deleteUploadedImage(existingItem.imageUrl);
        }
      } else {
        const nextStatus: ItemStatus = action === 'mark_returned' ? 'returned' : 'open';
        await updateDoc(doc(db, 'items', itemId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'items', itemId, 'updates'), {
          authorId: user.uid,
          actor: 'Campus Administrator',
          message: `Admin moderation (${action === 'mark_returned' ? 'marked returned' : 'reopened'}): ${cleanReason}`.slice(
            0,
            500
          ),
          kind: action === 'mark_returned' ? 'returned' : 'reopened',
          createdAt: serverTimestamp(),
        });
      }

      const logId = `AL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      await setDoc(doc(db, 'adminAuditLogs', logId), {
        id: logId,
        adminUid: user.uid,
        adminEmail: (user.email || 'admin@campus.edu').slice(0, 254),
        action,
        targetItemId: itemId,
        reason: cleanReason,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `adminAuditLogs/${itemId}`);
    }
  };

  const fetchAdminAuditLogs = useCallback(async (): Promise<AdminAuditLog[]> => {
    if (!db || !user || !isAdmin) return [];
    try {
      const q = query(
        collection(db, 'adminAuditLogs'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: typeof data.id === 'string' && data.id ? data.id : d.id,
          adminUid: typeof data.adminUid === 'string' ? data.adminUid : '',
          adminEmail: typeof data.adminEmail === 'string' ? data.adminEmail : '',
          action: (data.action as AdminAuditLog['action']) || 'mark_returned',
          targetItemId: typeof data.targetItemId === 'string' ? data.targetItemId : '',
          reason: typeof data.reason === 'string' ? data.reason : '',
          createdAt: timestampToIso(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'adminAuditLogs');
    }
  }, [user, isAdmin]);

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

  return (
    <PortalContext.Provider
      value={{
        items,
        itemsLoading,
        itemsError,
        matchSuggestions,
        notifications,
        unreadNotificationsCount,
        connectionState,
        connectionMessage,
        theme,
        toggleTheme,
        addReport,
        updateReport,
        deleteReport,
        markAsReturned,
        reopenItem,
        submitClaim,
        addSightingNote,
        fetchItemUpdates,
        fetchItemClaims,
        runSmartMatchingForItem,
        confirmMatchSuggestion,
        dismissMatchSuggestion,
        markNotificationRead,
        markAllNotificationsRead,
        adminModerateItem,
        fetchAdminAuditLogs,
        retryConnection: checkConnection,
        stats,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
};

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used inside a PortalProvider');
  }
  return ctx;
}
