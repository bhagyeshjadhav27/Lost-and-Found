import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { ItemMedia } from '../components/ItemMedia';
import { MatchSuggestionsPanel } from '../components/MatchSuggestionsPanel';
import {
  StatusIndicator,
  formatDateTime,
  formatShortDate,
} from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import { CAMPUS_BUILDINGS, ITEM_CATEGORIES } from '../data/sampleItems';
import { formatReadableFirestoreError } from '../lib/firestoreErrors';
import { uploadItemImage, validateItemImageFile } from '../lib/storage';
import {
  CampusBuilding,
  ClaimSubmission,
  ItemCategory,
  ItemTimelineEvent,
  MatchSuggestion,
} from '../types/portal';

export const ItemDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, emailVerified, resendVerificationEmail, refreshSession } = useAuth();
  const {
    items,
    itemsLoading,
    matchSuggestions,
    submitClaim,
    addSightingNote,
    markAsReturned,
    reopenItem,
    updateReport,
    deleteReport,
    fetchItemUpdates,
    fetchItemClaims,
    runSmartMatchingForItem,
    confirmMatchSuggestion,
    dismissMatchSuggestion,
  } = usePortal();

  const item = items.find((entry) => entry.id === id);
  const justCreated = searchParams.get('created') === '1';
  const isOwner = Boolean(user && item && user.uid === item.userId);

  const [updates, setUpdates] = useState<ItemTimelineEvent[]>([]);
  const [claims, setClaims] = useState<ClaimSubmission[]>([]);
  const [transientMatches, setTransientMatches] = useState<MatchSuggestion[]>([]);
  const [matchingBusy, setMatchingBusy] = useState(false);
  const [matchingError, setMatchingError] = useState<string | null>(null);
  const [hasCheckedMatches, setHasCheckedMatches] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  // Claim form state
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimName, setClaimName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [claimEmail, setClaimEmail] = useState(user?.email || '');
  const [studentId, setStudentId] = useState(profile?.studentId || '');
  const [verificationDetails, setVerificationDetails] = useState('');
  const [claimError, setClaimError] = useState('');

  // Sighting form state
  const [sightingActor, setSightingActor] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [sightingMessage, setSightingMessage] = useState('');
  const [sightingFeedback, setSightingFeedback] = useState('');

  // Confirm return / delete states
  const [confirmReturn, setConfirmReturn] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Owner edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<ItemCategory>('Electronics');
  const [editLocation, setEditLocation] = useState<CampusBuilding>('Library');
  const [editLocationDetail, setEditLocationDetail] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editFeatures, setEditFeatures] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editUploadProgress, setEditUploadProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!item) return;
    setEditName(item.itemName);
    setEditCategory(item.category);
    setEditLocation(CAMPUS_BUILDINGS.includes(item.location) ? item.location : 'Library');
    setEditLocationDetail(item.locationDetail);
    setEditDate(item.date);
    setEditDescription(item.description);
    setEditFeatures(item.distinguishingFeatures);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    let active = true;

    void fetchItemUpdates(item.id)
      .then((list) => {
        if (active) setUpdates(list);
      })
      .catch(() => {
        // Handled cleanly
      });

    if (user) {
      void fetchItemClaims(item.id, item.userId)
        .then((list) => {
          if (active) setClaims(list);
        })
        .catch(() => {
          // Handled cleanly
        });
    } else {
      setClaims([]);
    }

    return () => {
      active = false;
    };
  }, [item, user, fetchItemUpdates, fetchItemClaims]);

  if (itemsLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 text-sm text-[#44474E] dark:text-[#C4C6CF]">
          <Loader2 className="h-4 w-4 animate-spin text-[#1960A3] dark:text-[#B0C7F7]" />
          <span>Loading item record...</span>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 text-center">
        <h1 className="font-display text-2xl font-bold text-[#00183A] dark:text-[#E3E2E6]">
          Report Not Found
        </h1>
        <p className="mt-2 text-sm text-[#44474E] dark:text-[#C4C6CF]">
          The report ID <span className="font-mono">{id}</span> does not exist or has been removed.
        </p>
        <Link
          to="/browse"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Directory</span>
        </Link>
      </div>
    );
  }

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (claimName.trim().length < 2) {
      setClaimError('Please enter your full name.');
      return;
    }
    if (!emailPattern.test(claimEmail.trim())) {
      setClaimError('Please enter a valid campus email address.');
      return;
    }
    if (studentId.trim().length < 4) {
      setClaimError('Please enter your campus student or staff ID.');
      return;
    }
    if (verificationDetails.trim().length < 10) {
      setClaimError(
        'Please describe a unique detail (serial number, contents, or sticker) to verify ownership.'
      );
      return;
    }

    setClaimError('');
    setActionBusy(true);
    try {
      await submitClaim(item.id, {
        claimantName: claimName.trim(),
        claimantEmail: claimEmail.trim(),
        studentId: studentId.trim(),
        verificationDetails: verificationDetails.trim(),
      });
      setShowClaimForm(false);
      setVerificationDetails('');
      const [refreshedClaims, refreshedUpdates] = await Promise.all([
        fetchItemClaims(item.id, item.userId),
        fetchItemUpdates(item.id),
      ]);
      setClaims(refreshedClaims);
      setUpdates(refreshedUpdates);
    } catch (err) {
      setClaimError(formatReadableFirestoreError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleSightingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sightingMessage.trim().length < 5) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await addSightingNote(item.id, sightingActor || 'Campus Member', sightingMessage);
      setSightingMessage('');
      setSightingFeedback('Update added to the recovery timeline.');
      const refreshed = await fetchItemUpdates(item.id);
      setUpdates(refreshed);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isOwner) return;
    if (
      editName.trim().length < 3 ||
      editLocationDetail.trim().length < 3 ||
      editDescription.trim().length < 10
    ) {
      setActionError(
        'Item name (3+ chars), specific area (3+ chars), and description (10+ chars) are required.'
      );
      return;
    }

    setActionBusy(true);
    setActionError(null);
    try {
      let nextImageUrl: string | undefined = undefined;
      if (editFile) {
        setEditUploadProgress(0);
        nextImageUrl = await uploadItemImage(editFile, user.uid, setEditUploadProgress);
      }
      await updateReport(item.id, {
        itemName: editName,
        category: editCategory,
        location: editLocation,
        locationDetail: editLocationDetail,
        date: editDate,
        description: editDescription,
        distinguishingFeatures: editFeatures,
        imageUrl: nextImageUrl,
      });
      setIsEditing(false);
      setEditFile(null);
      setEditUploadProgress(null);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleOwnerReturn = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await markAsReturned(item.id);
      setConfirmReturn(false);
      const refreshed = await fetchItemUpdates(item.id);
      setUpdates(refreshed);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleOwnerReopen = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await reopenItem(item.id);
      const refreshed = await fetchItemUpdates(item.id);
      setUpdates(refreshed);
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleOwnerDelete = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await deleteReport(item.id);
      navigate('/browse');
    } catch (err) {
      setActionError(formatReadableFirestoreError(err));
      setActionBusy(false);
    }
  };

  const handleRunSmartMatching = async () => {
    setMatchingBusy(true);
    setMatchingError(null);
    try {
      const results = await runSmartMatchingForItem(item);
      setTransientMatches(results);
      setHasCheckedMatches(true);
    } catch (err) {
      setMatchingError(
        err instanceof Error
          ? err.message
          : 'Unable to run AI smart matching right now.'
      );
    } finally {
      setMatchingBusy(false);
    }
  };

  const combinedItemMatches = (() => {
    const map = new Map<string, MatchSuggestion>();
    for (const s of matchSuggestions) {
      if (s.lostItemId === item.id || s.foundItemId === item.id) {
        map.set(s.id, s);
      }
    }
    for (const t of transientMatches) {
      if (!map.has(t.id)) {
        map.set(t.id, t);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.confidenceScore - a.confidenceScore
    );
  })();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Contextual Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]"
      >
        <Link to="/browse" className="hover:text-[#1960A3] dark:hover:text-[#B0C7F7]">
          Browse Items
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono tabular-nums text-[#1B1B1E] dark:text-[#E3E2E6]">
          {item.id}
        </span>
      </nav>

      {justCreated && (
        <div
          role="status"
          className="mt-5 flex items-center gap-3 rounded-xl border border-[#157347]/40 dark:border-[#6DD58C]/40 bg-[#D1F2E0]/50 dark:bg-[#0A4227]/40 px-4 py-3 text-sm text-[#0A4227] dark:text-[#6DD58C]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Report <span className="font-mono font-semibold">{item.id}</span> has been saved to Cloud Firestore.
          </span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 px-4 py-3 text-xs text-[#93000A] dark:text-[#FFB4AB]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {user && !emailVerified && (
        <div
          role="status"
          className="mt-5 flex flex-col gap-3 rounded-xl border border-[#9A5B00]/40 dark:border-[#FBBF24]/40 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25 px-4 py-3 text-xs text-[#9A5B00] dark:text-[#FBBF24] sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-semibold">
              Verify your campus email ({user.email}) to claim items, edit listings, post sightings, or run AI match scans.
            </p>
            {verifyNotice && <p className="mt-1 opacity-90">{verifyNotice}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                void refreshSession().then((ok) => {
                  setVerifyNotice(
                    ok ? 'Email verified.' : 'Not verified yet — click the link in your inbox first.'
                  );
                });
              }}
              className="rounded-md bg-[#00183A] dark:bg-[#B0C7F7] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] dark:text-[#173057]"
            >
              I&apos;ve Verified
            </button>
            <button
              type="button"
              onClick={() => {
                void resendVerificationEmail()
                  .then(() => setVerifyNotice('Verification link sent to your email.'))
                  .catch((err) => setVerifyNotice(formatReadableFirestoreError(err)));
              }}
              className="rounded-md border border-[#9A5B00]/50 dark:border-[#FBBF24]/50 px-3 py-1.5 text-xs font-semibold"
            >
              Resend Link
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Item Media & Structured Spec Table */}
        <div className="lg:col-span-5 space-y-6">
          <div className="overflow-hidden rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
            <ItemMedia
              imageUrl={item.imageUrl || undefined}
              title={item.itemName}
              category={item.category}
              className="aspect-[4/3] w-full"
            />
          </div>

          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              Property Record Summary
            </h2>

            <dl className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70 text-sm">
              <div className="flex items-center justify-between py-2.5 gap-4">
                <dt className="text-[#44474E] dark:text-[#C4C6CF]">Report Code</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#1B1B1E] dark:text-[#E3E2E6]">
                  {item.id}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5 gap-4">
                <dt className="text-[#44474E] dark:text-[#C4C6CF]">Category</dt>
                <dd className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                  {item.category}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5 gap-4">
                <dt className="text-[#44474E] dark:text-[#C4C6CF]">Building</dt>
                <dd className="font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                  {item.location}
                </dd>
              </div>
              <div className="flex items-start justify-between py-2.5 gap-4">
                <dt className="text-[#44474E] dark:text-[#C4C6CF] shrink-0">Exact Area</dt>
                <dd className="text-right font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                  {item.locationDetail}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5 gap-4">
                <dt className="text-[#44474E] dark:text-[#C4C6CF]">Event Date</dt>
                <dd className="font-mono text-xs tabular-nums text-[#1B1B1E] dark:text-[#E3E2E6]">
                  {formatShortDate(item.date)}
                </dd>
              </div>
              <div className="flex items-start justify-between py-2.5 gap-4">
                <dt className="text-[#44474E] dark:text-[#C4C6CF] shrink-0">Pickup Desk</dt>
                <dd className="text-right text-xs font-medium text-[#1960A3] dark:text-[#A2C9FF]">
                  {item.pickupDesk}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Right: Details, Edit / Claim Workflows & Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusIndicator status={item.status} type={item.type} />
              <div className="flex items-center gap-2 text-xs text-[#44474E] dark:text-[#C4C6CF] font-mono tabular-nums">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logged {formatDateTime(item.createdAt)}</span>
              </div>
            </div>

            {!isEditing ? (
              <>
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6] text-balance">
                    {item.itemName}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin
                        className="h-3.5 w-3.5 text-[#1960A3] dark:text-[#A2C9FF]"
                        aria-hidden="true"
                      />
                      {item.location} · {item.locationDetail}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      Reported by {item.reporterDisplayName}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#C4C6CF]/50 dark:border-[#2C384F]">
                  <div>
                    <h2 className="text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                      Description
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#1B1B1E] dark:text-[#E3E2E6]">
                      {item.description}
                    </p>
                  </div>

                  {item.distinguishingFeatures && (
                    <div>
                      <h2 className="text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                        Distinguishing Details
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#1B1B1E] dark:text-[#E3E2E6]">
                        {item.distinguishingFeatures}
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Owner Edit Form */
              <form onSubmit={handleSaveEdit} className="space-y-4 pt-2 border-t border-[#C4C6CF]/50 dark:border-[#2C384F]">
                <h2 className="font-display text-lg font-semibold text-[#00183A] dark:text-[#E3E2E6]">
                  Edit Report Details
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Item Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                      Category
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as ItemCategory)}
                      className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                    >
                      {ITEM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                      Building
                    </label>
                    <select
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value as CampusBuilding)}
                      className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                    >
                      {CAMPUS_BUILDINGS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                      Date
                    </label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm font-mono text-[#1B1B1E] dark:text-[#E3E2E6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Specific Area / Room
                  </label>
                  <input
                    type="text"
                    value={editLocationDetail}
                    onChange={(e) => setEditLocationDetail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Distinguishing Details
                  </label>
                  <input
                    type="text"
                    value={editFeatures}
                    onChange={(e) => setEditFeatures(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                </div>

                <div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#74777F] dark:border-[#44474E] px-3 py-2 text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7]">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>{editFile ? editFile.name : 'Replace Photo (Optional, Max 5 MB)'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const check = validateItemImageFile(file);
                        if (!check.valid) {
                          setActionError(check.error || 'Invalid image file.');
                          return;
                        }
                        setActionError(null);
                        setEditFile(file);
                      }}
                      className="sr-only"
                    />
                  </label>
                  {editUploadProgress !== null && (
                    <p className="mt-1 text-xs font-mono text-[#44474E] dark:text-[#C4C6CF]">
                      Uploading photo: {editUploadProgress}%
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-xs font-semibold text-[#FFFFFF] dark:text-[#173057] disabled:opacity-50"
                  >
                    {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            )}

            {/* Protected Claims (visible ONLY to owner or claimant who submitted it) */}
            {claims.length > 0 && (
              <div className="space-y-3">
                {claims.map((claim) => (
                  <div
                    key={claim.id}
                    className="rounded-lg border border-[#9A5B00]/40 dark:border-[#FBBF24]/40 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B00] dark:text-[#FBBF24]">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Ownership Claim</span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#44474E] dark:text-[#C4C6CF]">
                        {formatDateTime(claim.submittedAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#1B1B1E] dark:text-[#E3E2E6]">
                      Claimant: <span className="font-semibold">{claim.claimantName}</span> (ID{' '}
                      <span className="font-mono tabular-nums">{claim.studentId}</span> · {claim.claimantEmail})
                    </p>
                    <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      Verification proof: {claim.verificationDetails}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Action Bar */}
            <div className="pt-4 border-t border-[#C4C6CF]/50 dark:border-[#2C384F] flex flex-wrap items-center gap-3">
              {!user && (
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/items/${item.id}`)}`}
                  className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In to Claim or Update
                </Link>
              )}

              {user && emailVerified && !isOwner && item.type === 'found' && item.status === 'open' && !showClaimForm && (
                <button
                  type="button"
                  onClick={() => setShowClaimForm(true)}
                  className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
                >
                  Claim This Item
                </button>
              )}

              {isOwner && emailVerified && !isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] transition-colors whitespace-nowrap shrink-0"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Report</span>
                </button>
              )}

              {isOwner && emailVerified && item.status !== 'returned' && !confirmReturn && (
                <button
                  type="button"
                  onClick={() => setConfirmReturn(true)}
                  className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-4 py-2 text-xs font-semibold text-[#157347] dark:text-[#6DD58C] hover:bg-[#D1F2E0]/40 dark:hover:bg-[#0A4227]/30 transition-colors whitespace-nowrap shrink-0"
                >
                  Mark as Returned
                </button>
              )}

              {isOwner && emailVerified && confirmReturn && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#157347]/40 dark:border-[#6DD58C]/40 bg-[#D1F2E0]/30 dark:bg-[#0A4227]/30 px-3 py-2">
                  <span className="text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Confirm item returned?
                  </span>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleOwnerReturn()}
                    className="rounded-md bg-[#157347] dark:bg-[#6DD58C] px-3 py-1 text-xs font-semibold text-[#FFFFFF] dark:text-[#0A4227]"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReturn(false)}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {isOwner && emailVerified && item.status === 'returned' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleOwnerReopen()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reopen Listing</span>
                </button>
              )}

              {isOwner && emailVerified && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/30 dark:hover:bg-[#93000A]/30 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}

              {isOwner && emailVerified && confirmDelete && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFDAD6]/30 dark:bg-[#93000A]/25 px-3 py-2">
                  <span className="text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Delete permanently?
                  </span>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleOwnerDelete()}
                    className="rounded-md bg-[#BA1A1A] dark:bg-[#FFB4AB] px-3 py-1 text-xs font-semibold text-[#FFFFFF] dark:text-[#690005]"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Inline Claim Verification Form */}
            {showClaimForm && (
              <form
                onSubmit={handleClaimSubmit}
                className="rounded-xl border border-[#1960A3]/40 dark:border-[#94ACDA]/40 bg-[#F5F7FB] dark:bg-[#0F141D] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-[#00183A] dark:text-[#E3E2E6]">
                    Verify Ownership to Claim
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowClaimForm(false)}
                    className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF] hover:underline"
                  >
                    Cancel
                  </button>
                </div>

                {claimError && (
                  <p className="text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                    {claimError}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={claimName}
                    onChange={(e) => setClaimName(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Claimant full name"
                    className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                  <input
                    type="email"
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    placeholder="Campus Email"
                    aria-label="Claimant email"
                    className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="Student / Staff ID"
                    aria-label="Campus ID number"
                    className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-3 py-2 text-sm font-mono text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                </div>

                <textarea
                  rows={3}
                  value={verificationDetails}
                  onChange={(e) => setVerificationDetails(e.target.value)}
                  placeholder="Describe identifying details not listed publicly (e.g. contents inside, wallpaper, serial digits)..."
                  aria-label="Ownership verification proof"
                  className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] disabled:opacity-50"
                  >
                    {actionBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Submit Claim Request</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* AI Smart Match Suggestions */}
          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  <Sparkles
                    className="h-4 w-4 text-[#1960A3] dark:text-[#A2C9FF]"
                    aria-hidden="true"
                  />
                  <span>AI Smart Match Suggestions</span>
                </h2>
                <p className="mt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                  Compares this {item.type} report against opposite-type listings for semantic matches. Confirmed matches still require manual verification and never auto-close listings.
                </p>
              </div>

              {user && emailVerified && item.status !== 'returned' && (
                <button
                  type="button"
                  disabled={matchingBusy}
                  onClick={() => void handleRunSmartMatching()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {matchingBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{matchingBusy ? 'Scanning Reports...' : 'Find AI Matches'}</span>
                </button>
              )}
            </div>

            {matchingError && (
              <p className="text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                {matchingError}
              </p>
            )}

            {!user && (
              <p className="text-xs text-[#44474E] dark:text-[#8E9099]">
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/items/${item.id}`)}`}
                  className="font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                >
                  Sign in
                </Link>{' '}
                to scan active campus reports for semantic matches.
              </p>
            )}

            <MatchSuggestionsPanel
              suggestions={combinedItemMatches}
              items={items}
              focusItemId={item.id}
              emptyMessage={
                hasCheckedMatches
                  ? 'No strong semantic matches were identified among active opposite-type reports.'
                  : 'Run an AI match scan to compare this item against opposite-type campus reports.'
              }
              onConfirm={confirmMatchSuggestion}
              onDismiss={dismissMatchSuggestion}
            />
          </div>

          {/* Sighting / Recovery Note + Timeline */}
          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                Recovery Activity Log
              </h2>
              <p className="mt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                Chronological history of sightings, claims, and desk handoffs.
              </p>
            </div>

            {updates.length === 0 ? (
              <p className="text-xs text-[#44474E] dark:text-[#8E9099] py-2">
                No activity notes logged yet.
              </p>
            ) : (
              <ol className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70 border-t border-b border-[#C4C6CF]/40 dark:border-[#2C384F]/70">
                {updates.map((evt) => (
                  <li
                    key={evt.id}
                    className="py-3.5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm text-[#1B1B1E] dark:text-[#E3E2E6]">
                        {evt.message}
                      </p>
                      <p className="text-xs text-[#44474E] dark:text-[#8E9099]">
                        Logged by {evt.actor}
                      </p>
                    </div>
                    <time className="font-mono text-xs tabular-nums text-[#44474E] dark:text-[#94ACDA] whitespace-nowrap shrink-0">
                      {formatDateTime(evt.timestamp)}
                    </time>
                  </li>
                ))}
              </ol>
            )}

            {user && emailVerified && item.status !== 'returned' && (
              <form onSubmit={handleSightingSubmit} className="space-y-3">
                <p className="text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  {item.type === 'lost'
                    ? 'Spotted or turned in this item? Add a sighting update'
                    : 'Add a desk or handoff note'}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={sightingActor}
                    onChange={(e) => setSightingActor(e.target.value)}
                    placeholder="Your Name"
                    aria-label="Your name for sighting note"
                    className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                  <input
                    type="text"
                    value={sightingMessage}
                    onChange={(e) => setSightingMessage(e.target.value)}
                    placeholder="e.g., Turned in to From Where It Lost Reception at 4:15 PM"
                    aria-label="Sighting or handoff note"
                    className="sm:col-span-2 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[#157347] dark:text-[#6DD58C]">
                    {sightingFeedback}
                  </span>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] transition-colors disabled:opacity-50"
                  >
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Post Update</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
