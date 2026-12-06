import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import { fetchSignInMethodsForEmail, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';

interface AppletFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket: string;
  messagingSenderId: string;
}

async function main() {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error('firebase-applet-config.json not found in project root.');
  }

  const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8')) as AppletFirebaseConfig;
  const app = initializeApp({
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    messagingSenderId: cfg.messagingSenderId,
    appId: cfg.appId,
  });

  const auth = getAuth(app);
  const db = cfg.firestoreDatabaseId
    ? getFirestore(app, cfg.firestoreDatabaseId)
    : getFirestore(app);

  console.log('Firebase Initialized:', {
    projectId: app.options.projectId,
    firestoreDatabaseId: cfg.firestoreDatabaseId || '(default)',
    authDomain: app.options.authDomain,
    storageBucket: app.options.storageBucket,
  });

  // 1. Server ping against protected document (permission-denied proves endpoint & rules are active)
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firestore Server Ping: CONNECTED');
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied') {
      console.log('Firestore Server Ping: CONNECTED (default-deny rule verified)');
    } else {
      throw err;
    }
  }

  // 2. Live Browse Items query
  const itemsSnap = await getDocsFromServer(
    query(collection(db, 'items'), orderBy('createdAt', 'desc'), limit(20))
  );
  console.log(`Firestore items Query: OK (${itemsSnap.size} documents currently stored)`);

  // 3. Unauthenticated write guard check
  try {
    await setDoc(doc(db, 'items', 'connection-probe-unauth'), { probe: true });
    console.warn('Firestore Write Guard: WARNING - unauthenticated write succeeded');
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    console.log(`Firestore Write Guard: OK (${code})`);
  }

  // 4. Auth endpoint & Email/Password provider status
  await fetchSignInMethodsForEmail(auth, 'probe@example.com');
  console.log('Firebase Auth Endpoint: REACHABLE');
  try {
    await signInWithEmailAndPassword(auth, 'probe@example.com', 'ProbePassword123!');
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    console.log(
      code === 'auth/operation-not-allowed'
        ? 'Email/Password Provider: NOT ENABLED YET in Firebase Console (Google Sign-In is active)'
        : `Email/Password Provider: ENABLED (${code})`
    );
  }

  // 5. Storage bucket & upload endpoint check
  const candidateBuckets = Array.from(
    new Set([cfg.storageBucket, `${cfg.projectId}.firebasestorage.app`, `${cfg.projectId}.appspot.com`])
  );
  for (const bucket of candidateBuckets) {
    const listRes = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o`
    );
    const uploadRes = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=items/probe-uid/probe.jpg`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: 'probe',
      }
    );
    console.log(
      `Firebase Storage Bucket (${bucket}): list=HTTP ${listRes.status}, unauth-upload=HTTP ${uploadRes.status}`
    );
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Firebase connection test failed:', err);
    process.exit(1);
  });
