import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(error: unknown, operationType: OperationType, _path: string | null): never {
  // Never serialize identity, record paths, tokens or provider responses into UI errors.
  const code = (error as {code?:unknown} | null)?.code;
  const reason = code === 'permission-denied' ? 'Permission denied. Check your account.'
    : code === 'unavailable' ? 'Service unavailable. Check your connection.'
    : code === 'resource-exhausted' ? 'Service capacity reached. Try again later.'
    : 'Request failed. Refresh and check the current record before retrying.';
  throw new Error(operationType + ': ' + reason);
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
    // Permission denied on the default-deny test doc confirms the backend is reachable.
  }
}

export { firebaseConfig };
