import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import {
  Firestore,
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  limit,
  query,
} from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';
import appletFirebaseConfig from '../../firebase-applet-config.json';

function isValidEnvValue(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('YOUR_') || trimmed.startsWith('MY_')) return false;
  return true;
}

function pickValue(envVal: string | undefined, appletVal: string | undefined): string | undefined {
  if (isValidEnvValue(envVal)) return envVal.trim();
  if (isValidEnvValue(appletVal)) return appletVal.trim();
  return undefined;
}

const firebaseEnv = {
  apiKey: pickValue(
    import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
    appletFirebaseConfig.apiKey
  ),
  authDomain: pickValue(
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
    appletFirebaseConfig.authDomain
  ),
  projectId: pickValue(
    import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
    appletFirebaseConfig.projectId
  ),
  storageBucket: pickValue(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
    appletFirebaseConfig.storageBucket
  ),
  messagingSenderId: pickValue(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
    appletFirebaseConfig.messagingSenderId
  ),
  appId: pickValue(
    import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
    appletFirebaseConfig.appId
  ),
  firestoreDatabaseId: pickValue(
    import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID as string | undefined,
    appletFirebaseConfig.firestoreDatabaseId
  ),
};

const REQUIRED_ENV_ENTRIES: Array<[string, string | undefined]> = [
  ['VITE_FIREBASE_API_KEY', firebaseEnv.apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', firebaseEnv.authDomain],
  ['VITE_FIREBASE_PROJECT_ID', firebaseEnv.projectId],
  ['VITE_FIREBASE_STORAGE_BUCKET', firebaseEnv.storageBucket],
  ['VITE_FIREBASE_MESSAGING_SENDER_ID', firebaseEnv.messagingSenderId],
  ['VITE_FIREBASE_APP_ID', firebaseEnv.appId],
];

export function getMissingFirebaseEnvVars(): string[] {
  return REQUIRED_ENV_ENTRIES.filter(([, value]) => !isValidEnvValue(value)).map(
    ([key]) => key
  );
}

export const isFirebaseConfigured = getMissingFirebaseEnvVars().length === 0;

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firestoreDb: Firestore | null = null;
let firebaseStorage: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  const config = {
    apiKey: firebaseEnv.apiKey!,
    authDomain: firebaseEnv.authDomain!,
    projectId: firebaseEnv.projectId!,
    storageBucket: firebaseEnv.storageBucket!,
    messagingSenderId: firebaseEnv.messagingSenderId!,
    appId: firebaseEnv.appId!,
  };

  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(config);
  firebaseAuth = getAuth(firebaseApp);
  firestoreDb = firebaseEnv.firestoreDatabaseId
    ? getFirestore(firebaseApp, firebaseEnv.firestoreDatabaseId)
    : getFirestore(firebaseApp);
  const cleanBucket = firebaseEnv.storageBucket!.replace(/^gs:\/\//, '');
  firebaseStorage = getStorage(firebaseApp, `gs://${cleanBucket}`);
}

export const app = firebaseApp;
export const auth = firebaseAuth;
export const db = firestoreDb;
export const storage = firebaseStorage;

export type ConnectionState = 'unconfigured' | 'checking' | 'connected' | 'offline' | 'error';

export async function testFirestoreConnection(): Promise<{
  state: ConnectionState;
  message?: string;
}> {
  if (!isFirebaseConfigured || !firestoreDb) {
    return {
      state: 'unconfigured',
      message: 'Firebase environment variables are not configured yet.',
    };
  }

  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes('client is offline') ||
      msg.includes('the client is offline') ||
      msg.includes('Failed to get document because the client is offline')
    ) {
      return {
        state: 'offline',
        message: 'Unable to reach Cloud Firestore. Verify your Firebase project configuration and network connection.',
      };
    }
    if (
      !msg.includes('permission-denied') &&
      !msg.includes('Missing or insufficient permissions')
    ) {
      return {
        state: 'error',
        message: msg,
      };
    }
  }

  try {
    await getDocsFromServer(query(collection(firestoreDb, 'items'), limit(1)));
    return { state: 'connected' };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes('client is offline') ||
      msg.includes('the client is offline') ||
      msg.includes('Failed to get document because the client is offline')
    ) {
      return {
        state: 'offline',
        message: 'Unable to reach Cloud Firestore. Verify your Firebase project configuration and network connection.',
      };
    }
    return {
      state: 'error',
      message: msg,
    };
  }
}
