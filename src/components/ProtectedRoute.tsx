import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, MailCheck, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireVerified?: boolean;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireVerified = true,
  requireAdmin = false,
}) => {
  const {
    user,
    emailVerified,
    isAdmin,
    loading,
    authBusy,
    resendVerificationEmail,
    refreshSession,
    logout,
  } = useAuth();
  const location = useLocation();
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeError, setNoticeError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-[#44474E] dark:text-[#C4C6CF]">
          <Loader2 className="h-4 w-4 animate-spin text-[#1960A3] dark:text-[#B0C7F7]" />
          <span>Checking campus session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    const redirectTarget = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(redirectTarget)}`}
        replace
      />
    );
  }

  if (requireVerified && !emailVerified) {
    const handleResend = async () => {
      setNotice(null);
      setNoticeError(null);
      try {
        await resendVerificationEmail();
        setNotice(
          `Verification email sent to ${user.email}. Click the link in your inbox, then select "I've Verified".`
        );
      } catch (err) {
        setNoticeError(
          err instanceof Error ? err.message : 'Unable to resend verification email right now.'
        );
      }
    };

    const handleRefresh = async () => {
      setNotice(null);
      setNoticeError(null);
      const verified = await refreshSession();
      if (!verified) {
        setNoticeError(
          'Your email is not marked as verified yet. Open the link in your email inbox and try refreshing again.'
        );
      }
    };

    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
            <MailCheck className="h-4 w-4" aria-hidden="true" />
            <span>Email Verification Required</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#00183A] dark:text-[#E3E2E6]">
            Verify your campus email
          </h1>
          <p className="text-sm leading-relaxed text-[#44474E] dark:text-[#C4C6CF]">
            To prevent spam and protect campus property claims, please verify{' '}
            <span className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              {user.email}
            </span>{' '}
            before submitting reports, uploading photos, or managing your account.
          </p>

          {notice && (
            <p className="rounded-lg border border-[#157347]/40 bg-[#D1F2E0]/40 dark:bg-[#0A4227]/40 px-3.5 py-2.5 text-xs text-[#0A4227] dark:text-[#6DD58C]">
              {notice}
            </p>
          )}
          {noticeError && (
            <p className="rounded-lg border border-[#BA1A1A]/40 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 px-3.5 py-2.5 text-xs text-[#93000A] dark:text-[#FFB4AB]">
              {noticeError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleRefresh()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-xs font-semibold text-[#FFFFFF] dark:text-[#173057] disabled:opacity-50"
            >
              {authBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>I&apos;ve Verified — Refresh Session</span>
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleResend()}
              className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-3.5 py-2 text-xs font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] disabled:opacity-50"
            >
              Resend Email
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void logout()}
              className="text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:underline ml-auto"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-4 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#FFDAD6]/50 dark:bg-[#93000A]/30 text-[#BA1A1A] dark:text-[#FFB4AB]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#00183A] dark:text-[#E3E2E6]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Your account does not hold administrator privileges for campus moderation.
          </p>
          <Link
            to="/activity"
            className="inline-flex items-center justify-center rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-xs font-semibold text-[#FFFFFF] dark:text-[#173057]"
          >
            Return to My Activity
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
