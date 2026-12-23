import {track} from '../lib/traffic'
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { AUTHORIZED_ADMIN_EMAILS } from '../lib/constants';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { clampText, LIMITS } from '../lib/validation';
import type { NotificationPrefs, UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOut: () => Promise<void>;
  saveUserProfile: (updates: {
    displayName: string;
    phone?: string;
    preferredContact: 'email' | 'sms' | 'phone';
    dietaryNotes?: string;
    notifications: NotificationPrefs;
  }) => Promise<void>;
  toggleFavoriteMenuItem: (menuItemId: string) => Promise<void>;
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  weeklyMenu: true,
  popupEvents: true,
  mealPrepUpdates: false,
  promotions: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Please allow pop-ups in your browser to sign in with Google.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/operation-not-allowed':
      return 'Email & password sign-in needs to be enabled in Firebase Console (Authentication → Sign-in method). You can use Google Sign-In right now.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return 'Authentication could not be completed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isEmailAdmin = useMemo(() => {
    if (!user?.email || !user.emailVerified) return false;
    return (AUTHORIZED_ADMIN_EMAILS as readonly string[]).includes(
      user.email.toLowerCase()
    );
  }, [user]);

  const isAdmin = isEmailAdmin || isAdminDoc;

  const ensureProfileLoaded = useCallback(async (firebaseUser: User) => {
    const profilePath = `users/${firebaseUser.uid}`;
    try {
      const ref = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const newProfile = {
          uid: firebaseUser.uid,
          displayName: clampText(
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Guest',
            LIMITS.displayName
          ),
          email: clampText(firebaseUser.email || '', LIMITS.email),
          phone: '',
          preferredContact: 'email' as const,
          dietaryNotes: '',
          notifications: DEFAULT_NOTIFICATIONS,
          memberSince: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, newProfile); track('signup');
        const created = await getDoc(ref);
        if (created.exists()) {
          setProfile(created.data() as UserProfile);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    // Optional explicit UID admin registry check
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      setIsAdminDoc(adminSnap.exists());
    } catch {
      setIsAdminDoc(false);
    }
  }, []);

  useEffect(() => {
    testConnection().catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await ensureProfileLoaded(firebaseUser);
        } catch (err) {
          console.error('Profile sync notice:', err);
        }
      } else {
        setProfile(null);
        setIsAdminDoc(false);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [ensureProfileLoaded]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider); track('login');
    } catch (err) {
      const msg = friendlyAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password); track('login');
      } catch (err) {
        const msg = friendlyAuthError(err);
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        if (name.trim()) {
          await updateProfile(cred.user, {
            displayName: clampText(name, LIMITS.displayName),
          });
        }
        sendEmailVerification(cred.user).catch(() => {});
      } catch (err) {
        const msg = friendlyAuthError(err);
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const msg = friendlyAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      const msg = friendlyAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  }, []);

  const saveUserProfile = useCallback(
    async (updates: {
      displayName: string;
      phone?: string;
      preferredContact: 'email' | 'sms' | 'phone';
      dietaryNotes?: string;
      notifications: NotificationPrefs;
    }) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to save your profile.');
      }
      const uid = auth.currentUser.uid;
      const ref = doc(db, 'users', uid);
      try {
        await updateDoc(ref, {
          displayName: clampText(updates.displayName, LIMITS.displayName),
          email: clampText(auth.currentUser.email || '', LIMITS.email),
          phone: clampText(updates.phone, LIMITS.phone),
          preferredContact: updates.preferredContact,
          dietaryNotes: clampText(updates.dietaryNotes, LIMITS.dietaryNotes),
          notifications: {
            weeklyMenu: Boolean(updates.notifications.weeklyMenu),
            popupEvents: Boolean(updates.notifications.popupEvents),
            mealPrepUpdates: Boolean(updates.notifications.mealPrepUpdates),
            promotions: Boolean(updates.notifications.promotions),
          },
          updatedAt: serverTimestamp(),
        });
        const refreshed = await getDoc(ref);
        if (refreshed.exists()) {
          setProfile(refreshed.data() as UserProfile);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    []
  );

  const toggleFavoriteMenuItem = useCallback(
    async (menuItemId: string) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to save favorite menu items.');
      }
      const uid = auth.currentUser.uid;
      const currentList = Array.isArray(profile?.favoriteMenuIds)
        ? profile.favoriteMenuIds.filter((id): id is string => typeof id === 'string')
        : [];
      const exists = currentList.includes(menuItemId);
      const nextList = exists
        ? currentList.filter((id) => id !== menuItemId)
        : [menuItemId, ...currentList].slice(0, 50);

      // Optimistic local update
      setProfile((prev) =>
        prev ? { ...prev, favoriteMenuIds: nextList } : prev
      );

      const ref = doc(db, 'users', uid);
      try {
        await updateDoc(ref, {
          favoriteMenuIds: nextList,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        // Revert optimistic update on failure
        setProfile((prev) =>
          prev ? { ...prev, favoriteMenuIds: currentList } : prev
        );
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [profile?.favoriteMenuIds]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isAdmin,
      authError,
      clearAuthError,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      signOut,
      saveUserProfile,
      toggleFavoriteMenuItem,
    }),
    [
      user,
      profile,
      authReady,
      isAdmin,
      authError,
      clearAuthError,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      signOut,
      saveUserProfile,
      toggleFavoriteMenuItem,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
