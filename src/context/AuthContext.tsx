import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  multiFactor,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';

export interface StudentProfile {
  uid: string;
  displayName: string;
  email: string;
  studentId: string;
}

export interface PasswordValidationResult {
  valid: boolean;
  checks: {
    minLength: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
  error?: string;
}

export function validateStrongPassword(password: string): PasswordValidationResult {
  const checks = {
    minLength: password.length >= 10,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const valid =
    checks.minLength &&
    checks.uppercase &&
    checks.lowercase &&
    checks.number &&
    checks.special;

  return {
    valid,
    checks,
    error: valid
      ? undefined
      : 'Password must be at least 10 characters and include uppercase, lowercase, a number, and a special character.',
  };
}

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  emailVerified: boolean;
  isAdmin: boolean;
  hasMfaEnrolled: boolean;
  loading: boolean;
  authBusy: boolean;
  error: string | null;
  isConfigured: boolean;
  clearError: () => void;
  register: (params: {
    fullName: string;
    studentId: string;
    email: string;
    password: string;
  }) => Promise<void>;
  login: (params: { email: string; password: string }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Unable to create an account with this email. If you already registered, try signing in or resetting your password.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please verify your credentials and try again.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Password does not meet security requirements. Use at least 10 characters with upper, lower, numeric, and special characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console Authentication.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact Campus Safety for assistance.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign in again before completing this action.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing Google sign-in.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    default:
      return 'Authentication could not be completed. Please try again.';
  }
}

async function resolveServerAndClaimsRole(fbUser: User): Promise<boolean> {
  if (!fbUser.emailVerified) return false;
  try {
    const tokenResult = await fbUser.getIdTokenResult();
    if (tokenResult.claims.admin === true || tokenResult.claims.role === 'admin') {
      return true;
    }

    const res = await fetch('/api/auth/role', {
      headers: {
        Authorization: `Bearer ${tokenResult.token}`,
      },
    });
    if (res.ok) {
      const data = (await res.json()) as { isAdmin?: boolean };
      if (data.isAdmin === true) return true;
    }
  } catch {
    // Fallback to read-only Firestore admins/{uid} document check
  }

  if (db) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
      if (adminSnap.exists()) return true;
    } catch {
      // Not an admin
    }
  }

  return false;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [emailVerified, setEmailVerified] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [hasMfaEnrolled, setHasMfaEnrolled] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const hydrateUserState = useCallback(async (firebaseUser: User | null) => {
    setUser(firebaseUser);
    if (!firebaseUser) {
      setProfile(null);
      setEmailVerified(false);
      setIsAdmin(false);
      setHasMfaEnrolled(false);
      return;
    }

    setEmailVerified(firebaseUser.emailVerified);
    try {
      setHasMfaEnrolled(multiFactor(firebaseUser).enrolledFactors.length > 0);
    } catch {
      setHasMfaEnrolled(false);
    }

    const [adminStatus] = await Promise.all([
      resolveServerAndClaimsRole(firebaseUser),
      (async () => {
        if (!db) return;
        try {
          const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            setProfile({
              uid: firebaseUser.uid,
              displayName:
                (typeof data.displayName === 'string' && data.displayName) ||
                firebaseUser.displayName ||
                'Campus Student',
              email: firebaseUser.email || '',
              studentId: typeof data.studentId === 'string' ? data.studentId : '',
            });
          } else {
            setProfile({
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || 'Campus Student',
              email: firebaseUser.email || '',
              studentId: '',
            });
          }
        } catch {
          setProfile({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'Campus Student',
            email: firebaseUser.email || '',
            studentId: '',
          });
        }
      })(),
    ]);

    setIsAdmin(adminStatus);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void hydrateUserState(firebaseUser).finally(() => {
        setLoading(false);
      });
    });

    return () => unsubscribe();
  }, [hydrateUserState]);

  const clearError = () => setError(null);

  const register = async ({
    fullName,
    studentId,
    email,
    password,
  }: {
    fullName: string;
    studentId: string;
    email: string;
    password: string;
  }) => {
    if (!isFirebaseConfigured || !auth || !db) {
      const msg = 'Firebase is not configured yet. Add your VITE_FIREBASE_* values to .env first.';
      setError(msg);
      throw new Error(msg);
    }

    const strength = validateStrongPassword(password);
    if (!strength.valid) {
      const msg = strength.error!;
      setError(msg);
      throw new Error(msg);
    }

    setAuthBusy(true);
    setError(null);
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      await updateProfile(credential.user, {
        displayName: fullName.trim(),
      });

      const userDoc = {
        uid: credential.user.uid,
        displayName: fullName.trim(),
        email: email.trim(),
        studentId: studentId.trim(),
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'users', credential.user.uid), userDoc);

      // Send email verification link immediately upon signup
      await sendEmailVerification(credential.user);

      setProfile({
        uid: credential.user.uid,
        displayName: fullName.trim(),
        email: email.trim(),
        studentId: studentId.trim(),
      });
      setEmailVerified(credential.user.emailVerified);
    } catch (err) {
      const friendly = mapAuthError(err);
      setError(friendly);
      throw new Error(friendly);
    } finally {
      setAuthBusy(false);
    }
  };

  const login = async ({ email, password }: { email: string; password: string }) => {
    if (!isFirebaseConfigured || !auth) {
      const msg = 'Firebase is not configured yet. Add your VITE_FIREBASE_* values to .env first.';
      setError(msg);
      throw new Error(msg);
    }

    setAuthBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const friendly = mapAuthError(err);
      setError(friendly);
      throw new Error(friendly);
    } finally {
      setAuthBusy(false);
    }
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !db) {
      const msg = 'Firebase is not configured yet.';
      setError(msg);
      throw new Error(msg);
    }

    setAuthBusy(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(auth, provider);
      const fbUser = credential.user;
      const userRef = doc(db, 'users', fbUser.uid);
      const snap = await getDoc(userRef);

      if (!snap.exists()) {
        const displayName = (fbUser.displayName || 'Campus Student').trim().slice(0, 100);
        const email = (fbUser.email || 'student@campus.edu').trim().slice(0, 254);
        const studentId = `STU-${fbUser.uid.slice(0, 6).toUpperCase()}`;
        await setDoc(userRef, {
          uid: fbUser.uid,
          displayName: displayName.length >= 2 ? displayName : 'Campus Student',
          email,
          studentId,
          createdAt: serverTimestamp(),
        });
        setProfile({
          uid: fbUser.uid,
          displayName: displayName.length >= 2 ? displayName : 'Campus Student',
          email,
          studentId,
        });
      }
    } catch (err) {
      const friendly = mapAuthError(err);
      setError(friendly);
      throw new Error(friendly);
    } finally {
      setAuthBusy(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured yet.');
    }
    setAuthBusy(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      // Avoid enumerating whether an email exists; only surface formatting/rate errors
      if (code === 'auth/invalid-email' || code === 'auth/too-many-requests') {
        const friendly = mapAuthError(err);
        setError(friendly);
        throw new Error(friendly);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth?.currentUser) {
      throw new Error('Sign in first to resend a verification email.');
    }
    setAuthBusy(true);
    setError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      const friendly = mapAuthError(err);
      setError(friendly);
      throw new Error(friendly);
    } finally {
      setAuthBusy(false);
    }
  };

  const refreshSession = async (): Promise<boolean> => {
    if (!auth?.currentUser) return false;
    setAuthBusy(true);
    setError(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      await hydrateUserState(auth.currentUser);
      return auth.currentUser.emailVerified;
    } catch (err) {
      const friendly = mapAuthError(err);
      setError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = async () => {
    if (!auth) return;
    setAuthBusy(true);
    setError(null);
    try {
      await signOut(auth);
      setProfile(null);
      setEmailVerified(false);
      setIsAdmin(false);
      setHasMfaEnrolled(false);
    } catch (err) {
      const friendly = mapAuthError(err);
      setError(friendly);
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        emailVerified,
        isAdmin,
        hasMfaEnrolled,
        loading,
        authBusy,
        error,
        isConfigured: isFirebaseConfigured,
        clearError,
        register,
        login,
        loginWithGoogle,
        sendPasswordReset,
        resendVerificationEmail,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
