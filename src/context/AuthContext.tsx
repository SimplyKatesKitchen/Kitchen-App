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
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { AUTHORIZED_ADMIN_EMAILS, getAdminRoleTitle } from '../lib/constants';
import {
  OperationType,
  auth,
  db,
  firebaseConfig,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  clampText,
  isSafeAvatarUrl,
  LIMITS,
  normalizeUsername,
  validateUsername,
} from '../lib/validation';
import {
  normalizeSavedAddress,
  validateSavedAddress,
} from '../lib/delivery';
import type { NotificationPrefs, SavedAddress, UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  resolvedPhotoUrl: string | null;
  authReady: boolean;
  isAdmin: boolean;
  adminTitle: string | null;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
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
    username?: string;
    photoUrl?: string | null;
    phone?: string;
    preferredContact: 'email' | 'sms' | 'phone';
    dietaryNotes?: string;
    homeAddress?: SavedAddress | null;
    workAddress?: SavedAddress | null;
    notifications: NotificationPrefs;
  }) => Promise<void>;
  saveUserAddresses: (updates: {
    homeAddress?: SavedAddress | null;
    workAddress?: SavedAddress | null;
  }) => Promise<void>;
  updateUserPhoto: (photoUrl: string | null) => Promise<void>;
  toggleFavoriteMenuItem: (menuItemId: string) => Promise<void>;
}

const USERNAME_STORAGE_PREFIX = 'sk_profile_username_v1_';
const PHOTO_STORAGE_PREFIX = 'sk_profile_photo_v1_';
const PHOTO_REMOVED_SENTINEL = '__removed__';

function readCachedUsername(uid: string): string {
  try {
    return normalizeUsername(localStorage.getItem(`${USERNAME_STORAGE_PREFIX}${uid}`));
  } catch {
    return '';
  }
}

function writeCachedUsername(uid: string, username: string): void {
  try {
    const clean = normalizeUsername(username);
    if (clean) {
      localStorage.setItem(`${USERNAME_STORAGE_PREFIX}${uid}`, clean);
    } else {
      localStorage.removeItem(`${USERNAME_STORAGE_PREFIX}${uid}`);
    }
  } catch {
    // ignore storage limits
  }
}

function readCachedPhoto(uid: string): string | null | undefined {
  try {
    const raw = localStorage.getItem(`${PHOTO_STORAGE_PREFIX}${uid}`);
    if (raw === null) return undefined;
    if (raw === PHOTO_REMOVED_SENTINEL) return '';
    return isSafeAvatarUrl(raw) ? raw : undefined;
  } catch {
    return undefined;
  }
}

function writeCachedPhoto(uid: string, photoUrl: string | null | undefined): void {
  try {
    if (photoUrl === undefined || photoUrl === null) {
      localStorage.removeItem(`${PHOTO_STORAGE_PREFIX}${uid}`);
    } else if (photoUrl === '') {
      localStorage.setItem(`${PHOTO_STORAGE_PREFIX}${uid}`, PHOTO_REMOVED_SENTINEL);
    } else if (isSafeAvatarUrl(photoUrl)) {
      localStorage.setItem(`${PHOTO_STORAGE_PREFIX}${uid}`, photoUrl);
    }
  } catch {
    // ignore storage quota errors
  }
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  weeklyMenu: true,
  popupEvents: true,
  mealPrepUpdates: false,
  promotions: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isEmbeddedInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function buildGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function friendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const hostname =
    typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google Sign-In is blocked on "${hostname}" because this domain is not listed in Firebase Authorized Domains yet. An administrator must add "${hostname}" in Firebase Console → Authentication → Settings → Authorized domains (project ${firebaseConfig.projectId}).`;
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before finishing. Try again or use the Google redirect option below.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window was already open. Please tap Continue with Google once more.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in pop-up. Please allow pop-ups or tap "Sign in with Google redirect" below.';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'This browser window restricts pop-up sign-in or storage. Please open the site in Chrome or Safari and try again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Google Sign-In. Check your internet connection and try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. If you use a Gmail address, tap "Continue with Google" above instead.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Try signing in with Google or resetting your password.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console (Authentication → Sign-in method). Try "Continue with Google" or enable Email/Password in Firebase Console.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Please sign in with the method you used originally.';
    default:
      return code
        ? `Authentication could not be completed (${code}). Please try again.`
        : 'Authentication could not be completed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminUid, setAdminUid] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const isEmailAdmin = useMemo(() => {
    if (!user?.email || !user.emailVerified) return false;
    return (AUTHORIZED_ADMIN_EMAILS as readonly string[]).includes(
      user.email.toLowerCase()
    );
  }, [user]);

  const isAdmin = authReady && (isEmailAdmin || (!!user && user.uid === adminUid));
  const adminTitle = useMemo(
    () => (isAdmin ? getAdminRoleTitle(user?.email, isAdmin) : null),
    [user?.email, isAdmin]
  );

  const ensureProfileLoaded = useCallback(
    async (
      firebaseUser: User,
      current: () => boolean
    ): Promise<{ profile: UserProfile | null; adminUid: string | null }> => {
      const profilePath = `users/${firebaseUser.uid}`;
      const emailIsAuthorizedAdmin =
        Boolean(firebaseUser.email && firebaseUser.emailVerified) &&
        (AUTHORIZED_ADMIN_EMAILS as readonly string[]).includes(
          firebaseUser.email!.toLowerCase()
        );

      const loadProfile = async (): Promise<UserProfile | null> => {
        try {
          const ref = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(ref);
          if (!current()) return null;
          const cachedUsername = readCachedUsername(firebaseUser.uid);
          const cachedPhoto = readCachedPhoto(firebaseUser.uid);
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            const resolvedUsername = normalizeUsername(data.username) || cachedUsername;
            if (resolvedUsername) writeCachedUsername(firebaseUser.uid, resolvedUsername);
            const resolvedPhoto =
              data.photoUrl !== undefined && data.photoUrl !== null
                ? data.photoUrl
                : cachedPhoto !== undefined
                ? cachedPhoto
                : null;
            if (data.photoUrl !== undefined && data.photoUrl !== null) {
              writeCachedPhoto(firebaseUser.uid, data.photoUrl);
            }
            return {
              ...data,
              username: resolvedUsername || null,
              photoUrl: resolvedPhoto,
            };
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
            await setDoc(ref, newProfile);
            track('signup');
            const created = await getDoc(ref);
            if (current() && created.exists()) {
              const data = created.data() as UserProfile;
              return {
                ...data,
                username: normalizeUsername(data.username) || cachedUsername || null,
                photoUrl:
                  data.photoUrl !== undefined && data.photoUrl !== null
                    ? data.photoUrl
                    : cachedPhoto !== undefined
                    ? cachedPhoto
                    : null,
              };
            }
            return null;
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, profilePath);
          return null;
        }
      };

      const loadAdminUid = async (): Promise<string | null> => {
        // Authorized verified admin emails are already recognized without waiting on a server-only roundtrip.
        if (emailIsAuthorizedAdmin) return firebaseUser.uid;
        try {
          const adminSnap = await getDocFromServer(doc(db, 'admins', firebaseUser.uid));
          return current() && adminSnap.exists() ? firebaseUser.uid : null;
        } catch {
          return null;
        }
      };

      const [loadedProfile, loadedAdminUid] = await Promise.all([
        loadProfile().catch(() => null),
        loadAdminUid(),
      ]);

      return { profile: loadedProfile, adminUid: loadedAdminUid };
    },
    []
  );

  useEffect(() => {
    testConnection().catch(() => {});

    // Complete any pending Google redirect sign-in (used on mobile/PWA/popup-blocked browsers)
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          track('login');
        }
      })
      .catch((err) => {
        setAuthError(friendlyAuthError(err));
      });

    let generation = 0;
    let hasResolvedOnce = false;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const id = ++generation;
      const current = () => generation === id && auth.currentUser?.uid === firebaseUser?.uid;

      if (!firebaseUser) {
        hasResolvedOnce = true;
        setUser(null);
        setProfile(null);
        setAdminUid(null);
        setAuthReady(true);
        return;
      }

      // On subsequent user switches after initial boot, immediately clear previous account's private state
      if (hasResolvedOnce) {
        setAuthReady(false);
        setProfile(null);
        setAdminUid(null);
        setUser(firebaseUser);
      }

      let resolved: { profile: UserProfile | null; adminUid: string | null } = {
        profile: null,
        adminUid: null,
      };
      try {
        resolved = await ensureProfileLoaded(firebaseUser, current);
      } catch {
        console.warn('Profile sync unavailable');
      }

      if (current()) {
        hasResolvedOnce = true;
        setUser(firebaseUser);
        setProfile(resolved.profile);
        setAdminUid(resolved.adminUid);
        setAuthReady(true);
      }
    });

    return () => {
      generation++;
      unsubscribe();
    };
  }, [ensureProfileLoaded]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogleRedirect = useCallback(async () => {
    setAuthError(null);
    try {
      const provider = buildGoogleProvider();
      await signInWithRedirect(auth, provider);
    } catch (err) {
      const msg = friendlyAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const provider = buildGoogleProvider();
    try {
      await signInWithPopup(auth, provider);
      track('login');
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      // Automatically fall back to redirect when pop-ups are blocked or unsupported outside an iframe
      if (
        !isEmbeddedInIframe() &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/web-storage-unsupported')
      ) {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          const msg = friendlyAuthError(redirectErr);
          setAuthError(msg);
          throw new Error(msg);
        }
      }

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
      username?: string;
      photoUrl?: string | null;
      phone?: string;
      preferredContact: 'email' | 'sms' | 'phone';
      dietaryNotes?: string;
      homeAddress?: SavedAddress | null;
      workAddress?: SavedAddress | null;
      notifications: NotificationPrefs;
    }) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to save your profile.');
      }
      const usernameError = validateUsername(updates.username);
      if (usernameError) {
        throw new Error(usernameError);
      }
      if (updates.homeAddress !== undefined) {
        const homeErr = validateSavedAddress(updates.homeAddress, 'Home address');
        if (homeErr) throw new Error(homeErr);
      }
      if (updates.workAddress !== undefined) {
        const workErr = validateSavedAddress(updates.workAddress, 'Work address');
        if (workErr) throw new Error(workErr);
      }
      const hasPhotoUpdate = updates.photoUrl !== undefined;
      const nextPhoto = hasPhotoUpdate ? updates.photoUrl : profile?.photoUrl;
      if (nextPhoto !== undefined && nextPhoto !== null && !isSafeAvatarUrl(nextPhoto)) {
        throw new Error('Invalid profile photo format. Please upload a JPG, PNG, or WebP image.');
      }
      const uid = auth.currentUser.uid;
      const cleanName = clampText(updates.displayName, LIMITS.displayName);
      const cleanUsername = normalizeUsername(updates.username);
      const ref = doc(db, 'users', uid);

      const basePayload = {
        displayName: cleanName,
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
      };

      const extendedPayload: Record<string, unknown> = {
        ...basePayload,
        username: cleanUsername || null,
      };
      if (hasPhotoUpdate) {
        extendedPayload.photoUrl = updates.photoUrl;
      }
      if (updates.homeAddress !== undefined) {
        extendedPayload.homeAddress = normalizeSavedAddress(updates.homeAddress);
      }
      if (updates.workAddress !== undefined) {
        extendedPayload.workAddress = normalizeSavedAddress(updates.workAddress);
      }

      try {
        try {
          await updateDoc(ref, extendedPayload);
        } catch (err) {
          const code =
            typeof err === 'object' && err && 'code' in err
              ? String((err as { code: unknown }).code)
              : '';
          // Graceful fallback if live Firestore rules have not been updated with optional `username`/`photoUrl` yet
          if (code === 'permission-denied') {
            await updateDoc(ref, basePayload);
          } else {
            throw err;
          }
        }

        writeCachedUsername(uid, cleanUsername);
        if (hasPhotoUpdate) {
          writeCachedPhoto(uid, updates.photoUrl);
        }

        const authUpdates: { displayName?: string; photoURL?: string } = {};
        if (cleanName && auth.currentUser.displayName !== cleanName) {
          authUpdates.displayName = cleanName;
        }
        if (
          hasPhotoUpdate &&
          typeof updates.photoUrl === 'string' &&
          updates.photoUrl.startsWith('https://') &&
          updates.photoUrl.length <= 500
        ) {
          authUpdates.photoURL = updates.photoUrl;
        }
        if (Object.keys(authUpdates).length > 0) {
          try {
            await updateProfile(auth.currentUser, authUpdates);
          } catch {
            // Firestore write succeeded; ignore non-blocking Auth sync issue
          }
        }

        const refreshed = await getDoc(ref);
        if (auth.currentUser?.uid === uid && refreshed.exists()) {
          const data = refreshed.data() as UserProfile;
          setProfile({
            ...data,
            username: normalizeUsername(data.username) || cleanUsername || null,
            photoUrl: hasPhotoUpdate
              ? updates.photoUrl ?? null
              : data.photoUrl !== undefined
              ? data.photoUrl
              : nextPhoto ?? null,
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [profile?.photoUrl]
  );

  const saveUserAddresses = useCallback(
    async (updates: {
      homeAddress?: SavedAddress | null;
      workAddress?: SavedAddress | null;
    }) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to save delivery addresses.');
      }
      if (updates.homeAddress !== undefined) {
        const homeErr = validateSavedAddress(updates.homeAddress, 'Home address');
        if (homeErr) throw new Error(homeErr);
      }
      if (updates.workAddress !== undefined) {
        const workErr = validateSavedAddress(updates.workAddress, 'Work address');
        if (workErr) throw new Error(workErr);
      }
      const uid = auth.currentUser.uid;
      const ref = doc(db, 'users', uid);
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      const cleanHome =
        updates.homeAddress !== undefined
          ? normalizeSavedAddress(updates.homeAddress)
          : undefined;
      const cleanWork =
        updates.workAddress !== undefined
          ? normalizeSavedAddress(updates.workAddress)
          : undefined;
      if (cleanHome !== undefined) payload.homeAddress = cleanHome;
      if (cleanWork !== undefined) payload.workAddress = cleanWork;

      try {
        await updateDoc(ref, payload);
        setProfile((prev) =>
          prev?.uid === uid
            ? {
                ...prev,
                ...(cleanHome !== undefined ? { homeAddress: cleanHome } : {}),
                ...(cleanWork !== undefined ? { workAddress: cleanWork } : {}),
              }
            : prev
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    []
  );

  const updateUserPhoto = useCallback(async (photoUrl: string | null) => {
    if (!auth.currentUser) {
      throw new Error('Please sign in to update your profile photo.');
    }
    if (photoUrl !== null && !isSafeAvatarUrl(photoUrl)) {
      throw new Error('Invalid profile photo format. Please choose a JPG, PNG, or WebP photo.');
    }
    const uid = auth.currentUser.uid;
    const ref = doc(db, 'users', uid);

    try {
      await updateDoc(ref, {
        photoUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      // Keep photo functional on device if live Firestore rules are pending owner deployment
      if (code !== 'permission-denied') {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }

    writeCachedPhoto(uid, photoUrl);
    if (
      typeof photoUrl === 'string' &&
      photoUrl.startsWith('https://') &&
      photoUrl.length <= 500
    ) {
      try {
        await updateProfile(auth.currentUser, { photoURL: photoUrl });
      } catch {
        // non-blocking
      }
    }
    setProfile((prev) =>
      prev?.uid === uid ? { ...prev, photoUrl } : prev
    );
  }, []);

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
        prev?.uid === uid ? { ...prev, favoriteMenuIds: nextList } : prev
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
          prev?.uid === uid ? { ...prev, favoriteMenuIds: currentList } : prev
        );
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [profile?.favoriteMenuIds]
  );

  const resolvedPhotoUrl = useMemo(() => {
    if (!user) return null;
    if (profile?.photoUrl === '') return null;
    if (profile?.photoUrl && isSafeAvatarUrl(profile.photoUrl)) {
      return profile.photoUrl;
    }
    if (user.photoURL && isSafeAvatarUrl(user.photoURL)) {
      return user.photoURL;
    }
    return null;
  }, [user, profile?.photoUrl]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      resolvedPhotoUrl,
      authReady,
      isAdmin,
      adminTitle,
      authError,
      clearAuthError,
      signInWithGoogle,
      signInWithGoogleRedirect,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      signOut,
      saveUserProfile,
      saveUserAddresses,
      updateUserPhoto,
      toggleFavoriteMenuItem,
    }),
    [
      user,
      profile,
      resolvedPhotoUrl,
      authReady,
      isAdmin,
      adminTitle,
      authError,
      clearAuthError,
      signInWithGoogle,
      signInWithGoogleRedirect,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      signOut,
      saveUserProfile,
      saveUserAddresses,
      updateUserPhoto,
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
