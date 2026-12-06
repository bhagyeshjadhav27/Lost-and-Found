import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ItemMedia } from '../components/ItemMedia';
import {
  StatusIndicator,
  formatDateTime,
  formatShortDate,
} from '../components/StatusIndicator';
import { usePortal } from '../context/PortalContext';

export const ItemDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { items, submitClaim, addSightingNote, markAsReturned, reopenItem } =
    usePortal();

  const item = items.find((entry) => entry.id === id);
  const justCreated = searchParams.get('created') === '1';

  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [verificationDetails, setVerificationDetails] = useState('');
  const [claimError, setClaimError] = useState('');

  const [sightingActor, setSightingActor] = useState('');
  const [sightingMessage, setSightingMessage] = useState('');
  const [sightingFeedback, setSightingFeedback] = useState('');

  const [confirmReturn, setConfirmReturn] = useState(false);

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 text-center">
        <h1 className="font-display text-2xl font-bold text-[#00183A] dark:text-[#E3E2E6]">
          Report Not Found
        </h1>
        <p className="mt-2 text-sm text-[#44474E] dark:text-[#C4C6CF]">
          The report ID <span className="font-mono">{id}</span> does not exist or has been removed from local storage.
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

  const handleClaimSubmit = (e: React.FormEvent) => {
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
    submitClaim(item.id, {
      claimantName: claimName.trim(),
      claimantEmail: claimEmail.trim(),
      studentId: studentId.trim(),
      verificationDetails: verificationDetails.trim(),
    });
    setShowClaimForm(false);
    setClaimName('');
    setClaimEmail('');
    setStudentId('');
    setVerificationDetails('');
  };

  const handleSightingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sightingMessage.trim().length < 5) return;
    addSightingNote(item.id, sightingActor || 'Campus Member', sightingMessage);
    setSightingActor('');
    setSightingMessage('');
    setSightingFeedback('Update added to the recovery timeline.');
  };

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
            Report <span className="font-mono font-semibold">{item.id}</span> has been saved locally and published to the campus directory.
          </span>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Item Media & Structured Spec Table */}
        <div className="lg:col-span-5 space-y-6">
          <div className="overflow-hidden rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
            <ItemMedia
              imageUrl={item.imageUrl}
              title={item.title}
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
                  {item.building}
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
                  {formatShortDate(item.dateEvent)}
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

        {/* Right: Details, Claim Workflow & Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusIndicator status={item.status} type={item.type} />
              <div className="flex items-center gap-2 text-xs text-[#44474E] dark:text-[#C4C6CF] font-mono tabular-nums">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logged {formatDateTime(item.reportedAt)}</span>
              </div>
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6] text-balance">
                {item.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#1960A3] dark:text-[#A2C9FF]" aria-hidden="true" />
                  {item.building} · {item.locationDetail}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  Reported by {item.reporterName}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.reporterEmail}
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

            {/* Active Claim Information */}
            {item.claim && (
              <div className="rounded-lg border border-[#9A5B00]/40 dark:border-[#FBBF24]/40 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B00] dark:text-[#FBBF24]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Ownership Claim Submitted ({item.claim.id})</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#44474E] dark:text-[#C4C6CF]">
                    {formatDateTime(item.claim.submittedAt)}
                  </span>
                </div>
                <p className="text-sm text-[#1B1B1E] dark:text-[#E3E2E6]">
                  Claimant: <span className="font-semibold">{item.claim.claimantName}</span> (ID{' '}
                  <span className="font-mono tabular-nums">{item.claim.studentId}</span>)
                </p>
                <p className="text-xs text-[#44474E] dark:text-[#C4C6CF]">
                  Verification note: {item.claim.verificationDetails}
                </p>
                <p className="text-xs font-medium text-[#1960A3] dark:text-[#A2C9FF] pt-1">
                  Bring your campus ID card to {item.pickupDesk} to finalize handoff.
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-4 border-t border-[#C4C6CF]/50 dark:border-[#2C384F] flex flex-wrap items-center gap-3">
              {item.type === 'found' && item.status === 'open' && !showClaimForm && (
                <button
                  type="button"
                  onClick={() => setShowClaimForm(true)}
                  className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
                >
                  Claim This Item
                </button>
              )}

              {item.status !== 'returned' && !confirmReturn && (
                <button
                  type="button"
                  onClick={() => setConfirmReturn(true)}
                  className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-4 py-2.5 text-sm font-semibold text-[#157347] dark:text-[#6DD58C] hover:bg-[#D1F2E0]/40 dark:hover:bg-[#0A4227]/30 transition-colors whitespace-nowrap shrink-0"
                >
                  Mark as Returned
                </button>
              )}

              {confirmReturn && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#157347]/40 dark:border-[#6DD58C]/40 bg-[#D1F2E0]/30 dark:bg-[#0A4227]/30 px-3 py-2">
                  <span className="text-xs font-medium text-[#1B1B1E] dark:text-[#E3E2E6]">
                    Confirm item was returned to owner?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      markAsReturned(item.id);
                      setConfirmReturn(false);
                    }}
                    className="rounded-md bg-[#157347] dark:bg-[#6DD58C] px-3 py-1 text-xs font-semibold text-[#FFFFFF] dark:text-[#0A4227]"
                  >
                    Confirm Return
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

              {(item.status === 'returned' || item.status === 'pending_claim') && (
                <button
                  type="button"
                  onClick={() => reopenItem(item.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reopen Listing</span>
                </button>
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
                    className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF]"
                  >
                    Submit Claim Request
                  </button>
                </div>
              </form>
            )}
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

            <ol className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70 border-t border-b border-[#C4C6CF]/40 dark:border-[#2C384F]/70">
              {item.timeline.map((evt) => (
                <li key={evt.id} className="py-3.5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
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

            {item.status !== 'returned' && (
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
                    placeholder="e.g., Turned in to Main Library Desk B at 4:15 PM"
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] transition-colors"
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
