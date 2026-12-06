import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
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

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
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
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please verify your credentials and try again.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console Authentication.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing Google sign-in.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser && db) {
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
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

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

      setProfile({
        uid: credential.user.uid,
        displayName: fullName.trim(),
        email: email.trim(),
        studentId: studentId.trim(),
      });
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

  const logout = async () => {
    if (!auth) return;
    setAuthBusy(true);
    setError(null);
    try {
      await signOut(auth);
      setProfile(null);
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
        loading,
        authBusy,
        error,
        isConfigured: isFirebaseConfigured,
        clearError,
        register,
        login,
        loginWithGoogle,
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
