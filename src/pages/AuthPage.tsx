import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Lock } from 'lucide-react';
import { useAuth, validateStrongPassword } from '../context/AuthContext';
import { getMissingFirebaseEnvVars } from '../lib/firebase';

type AuthMode = 'login' | 'register' | 'reset';

export const AuthPage: React.FC<{ initialMode?: 'login' | 'register' }> = ({
  initialMode = 'login',
}) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    user,
    login,
    loginWithGoogle,
    register,
    sendPasswordReset,
    authBusy,
    error,
    clearError,
    isConfigured,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const rawRedirect = searchParams.get('redirect') || '/activity';
  // Prevent open redirect: only allow local relative paths
  const redirectTo =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : '/activity';

  const missingVars = getMissingFirebaseEnvVars();
  const passwordStrength = validateStrongPassword(password);

  useEffect(() => {
    setMode(initialMode);
    setResetSent(false);
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setValidationError(null);
    setResetSent(false);
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setResetSent(false);
    clearError();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setValidationError('Enter a valid student or campus email address.');
      return;
    }

    if (mode === 'reset') {
      try {
        await sendPasswordReset(email);
        setResetSent(true);
      } catch {
        // Validation/rate-limit error populated in AuthContext
      }
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setValidationError('Enter your full name.');
        return;
      }
      if (studentId.trim().length < 4) {
        setValidationError('Enter your campus Student ID (at least 4 characters).');
        return;
      }
      if (!passwordStrength.valid) {
        setValidationError(passwordStrength.error!);
        return;
      }
      if (password !== confirmPassword) {
        setValidationError('Passwords do not match.');
        return;
      }

      try {
        await register({ fullName, studentId, email, password });
        navigate(redirectTo, { replace: true });
      } catch {
        // Error state already populated in AuthContext
      }
    } else {
      if (!password) {
        setValidationError('Enter your password.');
        return;
      }
      try {
        await login({ email, password });
        navigate(redirectTo, { replace: true });
      } catch {
        // Error state already populated in AuthContext
      }
    }
  };

  const activeError = validationError || error;

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Campus Student Authentication</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
            {mode === 'login'
              ? 'Sign In to Portal'
              : mode === 'register'
                ? 'Student Registration'
                : 'Reset Password'}
          </h1>
          <p className="text-sm text-[#44474E] dark:text-[#C4C6CF]">
            {mode === 'login'
              ? 'Sign in to file reports, claim found property, and manage your listings.'
              : mode === 'register'
                ? 'Create a verified student account to report lost items and verify ownership.'
                : 'Enter your campus email address to receive a password reset link.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 rounded-lg border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#E8EEF7] dark:bg-[#0F141D] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login' || mode === 'reset'}
            onClick={() => switchMode('login')}
            className={`rounded-md py-2 text-xs font-semibold transition-colors ${
              mode === 'login' || mode === 'reset'
                ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#00183A] dark:text-[#B0C7F7]'
                : 'text-[#44474E] dark:text-[#C4C6CF]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`rounded-md py-2 text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#00183A] dark:text-[#B0C7F7]'
                : 'text-[#44474E] dark:text-[#C4C6CF]'
            }`}
          >
            Register
          </button>
        </div>

        {!isConfigured && (
          <div className="rounded-lg border border-[#9A5B00]/40 dark:border-[#FBBF24]/40 bg-[#FFE8C2]/40 dark:bg-[#5C3600]/25 p-4 text-xs space-y-1.5 text-[#5C3600] dark:text-[#FBBF24]">
            <p className="font-semibold">Firebase is not connected yet</p>
            <p>
              Missing environment variables:{' '}
              <span className="font-mono">{missingVars.join(', ')}</span>. Add your Firebase project credentials to <span className="font-mono">.env</span> and restart the dev server.
            </p>
          </div>
        )}

        {resetSent && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-[#157347]/40 dark:border-[#6DD58C]/40 bg-[#D1F2E0]/50 dark:bg-[#0A4227]/40 p-3.5 text-xs text-[#0A4227] dark:text-[#6DD58C]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              If an account exists for that email address, a password reset link has been sent. Please check your inbox and spam folder.
            </span>
          </div>
        )}

        {activeError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 p-3.5 text-xs text-[#93000A] dark:text-[#FFB4AB]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{activeError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
                >
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-student-id"
                  className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
                >
                  Student ID
                </label>
                <input
                  id="auth-student-id"
                  type="text"
                  maxLength={40}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="STU-202648"
                  className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm font-mono text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
            >
              Campus Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@campus.edu"
              className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
                >
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-medium text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'register'
                    ? '10+ chars, upper, lower, number, symbol'
                    : 'Enter your password'
                }
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />

              {mode === 'register' && (
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  {[
                    { ok: passwordStrength.checks.minLength, label: '10+ characters' },
                    { ok: passwordStrength.checks.uppercase, label: 'Uppercase letter' },
                    { ok: passwordStrength.checks.lowercase, label: 'Lowercase letter' },
                    { ok: passwordStrength.checks.number, label: 'Number (0-9)' },
                    { ok: passwordStrength.checks.special, label: 'Special character' },
                  ].map((item) => (
                    <li
                      key={item.label}
                      className={
                        item.ok
                          ? 'text-[#157347] dark:text-[#6DD58C] font-medium'
                          : 'text-[#74777F] dark:text-[#8E9099]'
                      }
                    >
                      {item.ok ? '✓ ' : '• '}
                      {item.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]"
              >
                Confirm Password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3.5 py-2.5 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={authBusy || !isConfigured}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {authBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : mode === 'reset' ? (
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            ) : null}
            <span>
              {mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Student Account'
                  : 'Send Password Reset Link'}
            </span>
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-medium text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
            >
              Back to Sign In
            </button>
          )}
        </form>

        {mode !== 'reset' && (
          <>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#C4C6CF]/60 dark:border-[#2C384F]" />
              <span className="mx-3 text-[11px] font-medium text-[#74777F] dark:text-[#8E9099]">
                or
              </span>
              <div className="flex-grow border-t border-[#C4C6CF]/60 dark:border-[#2C384F]" />
            </div>

            <button
              type="button"
              disabled={authBusy || !isConfigured}
              onClick={() => {
                setValidationError(null);
                clearError();
                void loginWithGoogle()
                  .then(() => navigate(redirectTo, { replace: true }))
                  .catch(() => {
                    // Error populated in AuthContext
                  });
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-4 py-2.5 text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#1C2434] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span>Continue with Google</span>
            </button>
          </>
        )}

        <div className="pt-4 border-t border-[#C4C6CF]/50 dark:border-[#2C384F] text-center text-xs text-[#44474E] dark:text-[#C4C6CF]">
          <Link to="/browse" className="text-[#1960A3] dark:text-[#B0C7F7] hover:underline">
            Return to public campus directory
          </Link>
        </div>
      </div>
    </div>
  );
};
