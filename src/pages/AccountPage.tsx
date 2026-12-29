import {Invites} from '../components/Invites'
import {PickupCalendar} from '../components/OrderUpdates'
import {NutritionPlanner} from '../components/Nutrition'
import {AccountShortcuts,Loyalty,Repeat,GiftCode} from '../components/CustomerTools'
import { PaymentOptions } from '../components/PaymentOptions';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Award,
  Bell,
  CalendarCheck,
  Camera,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  Heart,
  LogOut,
  Mail,
  Pencil,
  RotateCcw,
  Shield,
  ShoppingBag,
  Smartphone,
  Star,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { useCart } from '../context/CartContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import {
  formatCurrencyCents,
  formatEventDate,
  formatPrice,
  getRewardsTier,
  normalizeUsername,
  validateUsername,
} from '../lib/validation';
import { compressAvatarFile } from '../lib/imageUpload';
import { SmartImage } from '../components/SmartImage';
import { UserAvatar } from '../components/UserAvatar';
import { KitchenPassport } from '../components/KitchenPassport';
import { DeviceAlerts } from '../components/DeviceAlerts';
import { SavedAddressesSection } from '../components/SavedAddressesSection';
import { AccountMembershipsSection } from '../components/AccountMembershipsSection';
import {
  formatAddressSingleLine,
  getDeliveryLabelText,
} from '../lib/delivery';
import {
  AppUpdateCheckerButton,
  PWAInstallButton,
} from '../components/PWAControls';
import type {
  CateringPaymentStatus,
  NotificationPrefs,
  ReviewCategory,
  RoutePath,
} from '../types';

const CATERING_PAYMENT_LABELS: Record<CateringPaymentStatus, string> = {
  unpaid: 'Balance Due',
  deposit_paid: 'Deposit Paid',
  paid_square: 'Paid (Square)',
  paid_stripe: 'Paid (Card)',
  paid_venmo: 'Paid (Venmo)',
  paid_cash: 'Paid (Cash)',
};

interface AccountPageProps {
  navigate: (route: RoutePath) => void;
}

type AuthMode = 'signin' | 'register' | 'reset';

export const AccountPage: React.FC<AccountPageProps> = ({ navigate }) => {
  const {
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
    updateUserPhoto,
    toggleFavoriteMenuItem,
  } = useAuth();
  const {
    siteConfig,
    menuItems,
    announcements,
    myOrders,
    mySubscriptions,
    myRewards,
    myGiftCards,
    myReviews,
    myInquiries,
    myEventRsvps,
    cancelMyOrder,
    updateMySubscription,
    submitReview,
    deleteReview,
    deleteEventRsvp,
  } = useAppData();
  const { addItem, openCart } = useCart();

  const savedFavoriteItems = useMemo(() => {
    const ids = new Set(
      Array.isArray(profile?.favoriteMenuIds) ? profile.favoriteMenuIds : []
    );
    if (ids.size === 0) return [];
    return menuItems.filter(
      (item) => item.status === 'published' && ids.has(item.id)
    );
  }, [menuItems, profile?.favoriteMenuIds]);

  const [orderTerm,searchOrders]=useState('')
  const historyRows=myOrders.filter(o=>[o.orderNumber,o.status,o.eventTitle,o.preferredDate,...o.items.map(i=>i.name)].join(' ').toLowerCase().includes(orderTerm.trim().toLowerCase()))
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewCategory, setReviewCategory] = useState<ReviewCategory>('Weekly Menu');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Auth form state
  const [mode, setMode] = useState<AuthMode>('signin');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Profile form state
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredContact, setPreferredContact] = useState<
    'email' | 'sms' | 'phone'
  >('email');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [notifications, setNotifications] = useState<NotificationPrefs>({
    weeklyMenu: true,
    popupEvents: true,
    mealPrepUpdates: false,
    promotions: false,
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setUsername(profile.username || '');
      setPhone(profile.phone || '');
      setPreferredContact(profile.preferredContact || 'email');
      setDietaryNotes(profile.dietaryNotes || '');
      setNotifications(
        profile.notifications || {
          weeklyMenu: true,
          popupEvents: true,
          mealPrepUpdates: false,
          promotions: false,
        }
      );
    } else if (user) {
      setDisplayName(user.displayName || '');
      setUsername('');
    }
  }, [profile, user]);

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="h-64 rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse" />
      </div>
    );
  }

  // Signed-out authentication experience
  if (!user) {
    const handleEmailSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthSuccess(null);
      clearAuthError();
      setAuthBusy(true);
      try {
        if (mode === 'signin') {
          await signInWithEmail(emailInput, passwordInput);
        } else if (mode === 'register') {
          await registerWithEmail(nameInput, emailInput, passwordInput);
          setAuthSuccess(
            'Account created! Please check your email to verify your address.'
          );
        } else {
          await sendPasswordReset(emailInput);
          setAuthSuccess(
            'Password reset instructions sent. Check your inbox (and spam folder).'
          );
        }
      } catch {
        // Error surfaced cleanly via authError
      } finally {
        setAuthBusy(false);
      }
    };

    const handleGoogle = async () => {
      setAuthSuccess(null);
      clearAuthError();
      setAuthBusy(true);
      try {
        await signInWithGoogle();
      } catch {
        // Error surfaced via authError
      } finally {
        setAuthBusy(false);
      }
    };

    const handleGoogleRedirect = async () => {
      setAuthSuccess(null);
      clearAuthError();
      setAuthBusy(true);
      try {
        await signInWithGoogleRedirect();
      } catch {
        setAuthBusy(false);
      }
    };

    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    return (
      <div className="max-w-md mx-auto px-4 py-12 md:py-20">
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-7 sm:p-9">
          <div className="text-center mb-7">
            <p className="text-xs font-semibold text-[#C91852] mb-2">
              My Account
            </p>
            <h1 className="font-display text-4xl font-semibold text-[#1F1D1E]">
              {mode === 'signin'
                ? 'Welcome back'
                : mode === 'register'
                ? 'Create your account'
                : 'Reset password'}
            </h1>
            <p className="mt-2 text-sm text-[#625A5C]">
              Save your contact preferences and stay ready for future ordering,
              rewards, and subscriptions.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-5 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141] leading-relaxed"
            >
              {authError}
            </div>
          )}

          {authSuccess && (
            <div
              role="status"
              className="mb-5 rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] leading-relaxed"
            >
              {authSuccess}
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={authBusy}
                className="w-full min-h-[46px] rounded-full border border-[#1F1D1E] bg-white text-[#1F1D1E] text-sm font-semibold hover:bg-[#FCF9F7] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>
                  {authBusy ? 'Connecting to Google…' : 'Continue with Google'}
                </span>
              </button>

              {!inIframe && (
                <button
                  type="button"
                  onClick={handleGoogleRedirect}
                  disabled={authBusy}
                  className="mt-2.5 w-full text-center text-xs text-[#625A5C] hover:text-[#C91852] underline underline-offset-2 transition-colors disabled:opacity-50"
                >
                  Pop-up blocked or installed app? Sign in with Google redirect
                </button>
              )}

              <div className="my-6 flex items-center gap-3 text-xs text-[#8F8588]">
                <span className="flex-1 h-px bg-[#E8DFE0]" />
                <span>or with email</span>
                <span className="flex-1 h-px bg-[#E8DFE0]" />
              </div>
            </>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  maxLength={120}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                  placeholder="Your name"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                placeholder="you@example.com"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                  placeholder="At least 6 characters"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full min-h-[46px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
            >
              {authBusy
                ? 'Please wait…'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E8DFE0] flex flex-col gap-2 text-center text-xs text-[#625A5C]">
            {mode === 'signin' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setAuthSuccess(null);
                    setMode('reset');
                  }}
                  className="hover:text-[#C91852] transition-colors"
                >
                  Forgot your password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setAuthSuccess(null);
                    setMode('register');
                  }}
                  className="font-semibold text-[#1F1D1E] hover:text-[#C91852] transition-colors"
                >
                  New here? Create a free account
                </button>
              </>
            )}
            {mode === 'register' && (
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setAuthSuccess(null);
                  setMode('signin');
                }}
                className="font-semibold text-[#1F1D1E] hover:text-[#C91852] transition-colors"
              >
                Already have an account? Sign in
              </button>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setAuthSuccess(null);
                  setMode('signin');
                }}
                className="font-semibold text-[#1F1D1E] hover:text-[#C91852] transition-colors"
              >
                Back to sign in
              </button>
            )}
          </div>
        </div>

        {/* App Installation & Updates card accessible before login too */}
        <div className="mt-6 bg-[#FDF3F5] border border-[#EBC8D3] rounded-3xl p-6 space-y-3 text-center">
          <p className="text-xs font-semibold text-[#1F1D1E]">
            Install Simply Kate&apos;s on your device
          </p>
          <p className="text-xs text-[#625A5C]">
            Available for Android, Windows, and iOS with automatic updates.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <PWAInstallButton />
            <AppUpdateCheckerButton />
          </div>
        </div>
      </div>
    );
  }

  // Signed-in customer profile experience
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);
    const usernameCheck = validateUsername(username);
    if (usernameCheck) {
      setSaveError(usernameCheck);
      return;
    }
    setSaving(true);
    try {
      const normalizedHandle = normalizeUsername(username);
      await saveUserProfile({
        displayName,
        username: normalizedHandle,
        phone,
        preferredContact,
        dietaryNotes,
        notifications,
      });
      setUsername(normalizedHandle);
      setSaveMessage('Profile, username, and preferences saved.');
      setEditingProfile(false);
    } catch (err) {
      setSaveError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to save changes right now. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUnsubscribeOptional = async () => {
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    const optedOut: NotificationPrefs = {
      weeklyMenu: false,
      popupEvents: false,
      mealPrepUpdates: false,
      promotions: false,
    };
    setNotifications(optedOut);
    try {
      await saveUserProfile({
        displayName: displayName || profile?.displayName || user.displayName || 'Guest',
        username: normalizeUsername(username || profile?.username),
        phone,
        preferredContact,
        dietaryNotes,
        notifications: optedOut,
      });
      setSaveMessage('Unsubscribed from all optional kitchen updates. Transactional order alerts remain active.');
    } catch {
      setSaveError('Unable to update preferences right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoFeedback(null);
    setPhotoError(null);
    try {
      const compressed = await compressAvatarFile(file);
      await updateUserPhoto(compressed.dataUrl);
      setPhotoFeedback(`Profile photo updated (${compressed.sizeKB} KB).`);
    } catch (err) {
      setPhotoError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not update profile photo. Please try a JPG, PNG, or WebP image.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoBusy(true);
    setPhotoFeedback(null);
    setPhotoError(null);
    try {
      await updateUserPhoto('');
      setPhotoFeedback('Profile photo removed.');
    } catch {
      setPhotoError('Unable to remove profile photo right now.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleUseGooglePhoto = async () => {
    setPhotoBusy(true);
    setPhotoFeedback(null);
    setPhotoError(null);
    try {
      await updateUserPhoto(null);
      setPhotoFeedback('Restored your Google account photo.');
    } catch {
      setPhotoError('Unable to restore your Google photo right now.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const roleBadgeLabel =
    adminTitle || (myRewards ? getRewardsTier(myRewards.lifetimePoints) : 'Member');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 space-y-8">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        onChange={handlePhotoFileChange}
        className="sr-only"
        aria-label="Upload profile photo"
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8DFE0]">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <UserAvatar
              photoUrl={resolvedPhotoUrl}
              displayName={profile?.displayName || user.displayName}
              email={user.email}
              size="lg"
            />
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => photoInputRef.current?.click()}
              aria-label="Change profile photo"
              title="Change profile photo"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#1F1D1E] text-white border-2 border-white flex items-center justify-center hover:bg-[#C91852] transition-colors shadow-sm disabled:opacity-60"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#C91852] mb-1">
              {adminTitle ? `My Account · ${adminTitle}` : 'My Account'}
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1D1E] truncate">
                {profile?.displayName || user.displayName || 'Welcome'}
              </h1>
              {profile?.username && (
                <span className="text-sm font-semibold text-[#982043] inline-flex items-center gap-0.5">
                  <AtSign className="w-3.5 h-3.5" aria-hidden="true" />
                  {profile.username}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#625A5C] truncate">
              {user.email}
              <span className="mx-2" aria-hidden="true">·</span>
              <span
                className={
                  adminTitle
                    ? 'text-[#C91852] font-semibold'
                    : 'text-[#4E632B] font-semibold'
                }
              >
                {roleBadgeLabel}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingProfile((prev) => !prev);
              setSaveError(null);
            }}
            className="min-h-[42px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#1F1D1E] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-2"
          >
            <Pencil className="w-3.5 h-3.5 text-[#C91852]" />
            <span>{editingProfile ? 'Close Editor' : 'Edit Profile'}</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>Admin Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => signOut()}
            className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] bg-white text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <NutritionPlanner />
      <AccountShortcuts />
      {!user.emailVerified && (
        <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#C91852] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-[#1F1D1E]">
                Verify your email address
              </p>
              <p className="text-xs text-[#625A5C] mt-0.5">
                Verification protects your account and enables administrator
                permissions for authorized emails.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resendVerificationEmail()}
            className="min-h-[40px] px-4 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] whitespace-nowrap shrink-0"
          >
            Resend Email
          </button>
        </div>
      )}

      {/* Profile Summary & Editable Form */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              Profile &amp; Contact Settings
            </h2>
            <p className="mt-1 text-sm text-[#625A5C]">
              Keep your display name, @username, contact method, and dietary notes up to date. Your contact information stays private.
            </p>
          </div>
          {!editingProfile && (
            <button
              type="button"
              onClick={() => {
                setEditingProfile(true);
                setSaveMessage(null);
                setSaveError(null);
              }}
              className="min-h-[42px] px-5 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-2 self-start sm:self-auto shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {(saveMessage || photoFeedback) && (
          <div
            role="status"
            className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-sm text-[#3C4D20] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{photoFeedback || saveMessage}</span>
          </div>
        )}
        {(saveError || photoError) && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-sm text-[#A51141]"
          >
            {photoError || saveError}
          </div>
        )}

        {!editingProfile ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4">
              <p className="text-xs font-semibold text-[#625A5C]">Display Name</p>
              <p className="mt-1 font-semibold text-[#1F1D1E]">
                {profile?.displayName || user.displayName || 'Not set'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4">
              <p className="text-xs font-semibold text-[#625A5C]">Username</p>
              <p className="mt-1 font-semibold text-[#1F1D1E]">
                {profile?.username ? `@${profile.username}` : 'Not set yet'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4">
              <p className="text-xs font-semibold text-[#625A5C]">Account Title</p>
              <p
                className={`mt-1 font-semibold ${
                  adminTitle ? 'text-[#C91852]' : 'text-[#4E632B]'
                }`}
              >
                {roleBadgeLabel}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4">
              <p className="text-xs font-semibold text-[#625A5C]">Phone &amp; Preferred Contact</p>
              <p className="mt-1 font-medium text-[#1F1D1E]">
                {profile?.phone || 'No phone on file'} · Prefers{' '}
                {(profile?.preferredContact || 'email').toUpperCase()}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 sm:col-span-2">
              <p className="text-xs font-semibold text-[#625A5C]">Dietary Notes &amp; Allergies</p>
              <p className="mt-1 text-[#1F1D1E]">
                {profile?.dietaryNotes || 'None listed. Tap Edit Profile to add allergies or preferences.'}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <UserAvatar
                  photoUrl={resolvedPhotoUrl}
                  displayName={displayName || profile?.displayName || user.displayName}
                  email={user.email}
                  size="lg"
                />
                <div>
                  <p className="text-xs font-semibold text-[#1F1D1E]">
                    Profile Photo
                  </p>
                  <p className="text-xs text-[#625A5C] mt-0.5">
                    Upload a JPG, PNG, or WebP photo. Automatically center-cropped and optimized.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => photoInputRef.current?.click()}
                  className="min-h-[38px] px-4 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {photoBusy
                      ? 'Optimizing…'
                      : resolvedPhotoUrl
                      ? 'Change Photo'
                      : 'Upload Photo'}
                  </span>
                </button>
                {user.photoURL && profile?.photoUrl !== null && profile?.photoUrl !== undefined && (
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={handleUseGooglePhoto}
                    className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold text-[#4E4649] hover:bg-[#FDF3F5] transition-colors disabled:opacity-60"
                  >
                    Use Google Photo
                  </button>
                )}
                {resolvedPhotoUrl && (
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={handleRemovePhoto}
                    className="min-h-[38px] px-3.5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#982043] hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-username"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Username (@handle)
                </label>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="absolute left-3.5 text-sm font-semibold text-[#982043]"
                  >
                    @
                  </span>
                  <input
                    id="profile-username"
                    type="text"
                    maxLength={30}
                    autoComplete="username"
                    value={username}
                    onChange={(e) =>
                      setUsername(
                        e.target.value
                          .replace(/^@+/, '')
                          .toLowerCase()
                          .replace(/[^a-z0-9._-]/g, '')
                          .slice(0, 30)
                      )
                    }
                    className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] pl-8 pr-3.5 text-sm"
                    placeholder="your_username"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#625A5C]">
                  3–30 characters: lowercase letters, numbers, periods, underscores, or hyphens.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={user.email || ''}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#F5F1F0] px-3.5 text-sm text-[#625A5C]"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-title"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Account Role Title
                </label>
                <input
                  id="profile-title"
                  type="text"
                  disabled
                  value={roleBadgeLabel}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#F5F1F0] px-3.5 text-sm font-semibold text-[#C91852]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                  placeholder="(555) 123-4567"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-contact-pref"
                  className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
                >
                  Preferred Contact Method
                </label>
                <select
                  id="profile-contact-pref"
                  value={preferredContact}
                  onChange={(e) =>
                    setPreferredContact(e.target.value as 'email' | 'sms' | 'phone')
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
                >
                  <option value="email">Email</option>
                  <option value="sms">Text Message (SMS)</option>
                  <option value="phone">Phone Call</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-dietary"
                className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
              >
                Dietary Notes &amp; Allergies (Optional)
              </label>
              <textarea
                id="profile-dietary"
                rows={3}
                maxLength={500}
                value={dietaryNotes}
                onChange={(e) => setDietaryNotes(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 text-sm"
                placeholder="Share any preferences or allergies for future ordering…"
              />
            </div>

            <div className="pt-4 border-t border-[#E8DFE0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#1F1D1E]">
                    Communication &amp; Notification Consent
                  </h3>
                  <p className="text-xs text-[#625A5C] mt-0.5">
                    Choose which optional updates show in your Notification Center. Order status updates stay active for open orders. Automated email and paid SMS broadcasts are not active yet.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleUnsubscribeOptional}
                  className="min-h-[38px] px-3.5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[11px] font-semibold text-[#982043] hover:bg-[#F9E5EB] whitespace-nowrap shrink-0 self-start"
                >
                  Unsubscribe Optional
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {(
                  [
                    ['weeklyMenu', 'Weekly menu drops'],
                    ['popupEvents', 'Pop-up event reminders'],
                    ['mealPrepUpdates', 'Meal prep availability updates'],
                    ['promotions', 'Seasonal notes & promotions'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-3 p-3 rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] cursor-pointer min-h-[48px]"
                  >
                    <input
                      type="checkbox"
                      checked={notifications[key]}
                      onChange={(e) =>
                        setNotifications((prev) => ({
                          ...prev,
                          [key]: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#C91852]"
                    />
                    <span className="text-[#1F1D1E]">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save Profile'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setEditingProfile(false);
                  setDisplayName(profile?.displayName || user.displayName || '');
                  setUsername(profile?.username || '');
                  setPhone(profile?.phone || '');
                  setPreferredContact(profile?.preferredContact || 'email');
                  setDietaryNotes(profile?.dietaryNotes || '');
                  setSaveError(null);
                }}
                className="min-h-[46px] px-5 rounded-full border border-[#E8DFE0] bg-white text-sm font-semibold text-[#4E4649] hover:bg-[#FDF3F5]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Privacy, Data Retention & Account Deletion Guidance (Batch 14) */}
        <details className="pt-4 border-t border-[#E8DFE0] text-xs text-[#625A5C]">
          <summary className="cursor-pointer font-semibold text-[#1F1D1E]">
            Privacy, data retention &amp; account deletion
          </summary>
          <div className="mt-2.5 space-y-2 leading-relaxed">
            <p>
              Your profile details (name, @username, contact info, dietary notes, and preferences) are private to you and Simply Kate&apos;s authorized administrators. You can edit or clear optional fields above at any time, or manage on-device alerts in{' '}
              <button
                type="button"
                onClick={() => navigate('notifications')}
                className="underline font-semibold text-[#C91852]"
              >
                Notification Center
              </button>
              .
            </p>
            <p>
              <strong>Account &amp; data removal:</strong> To request full account deletion, contact Simply Kate&apos;s directly
              {siteConfig.contactEmail ? ` at ${siteConfig.contactEmail}` : ' via Instagram @simplykates_'}. Completed order and payment accounting records may be retained as required for tax and business bookkeeping, while personal profile details are removed upon request.
            </p>
          </div>
        </details>
      </section>

      {/* Saved Home & Work Delivery Addresses */}
      <SavedAddressesSection />

      {/* Partner Gym Memberships (Private Account-Attached Discounts) */}
      <AccountMembershipsSection navigate={navigate} />

      {/* App Install & Updates */}
      <div className="bg-[#FDF3F5] border border-[#EBC8D3] rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-[#C91852] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-sans text-sm font-semibold text-[#1F1D1E]">
              App Installation &amp; Updates
            </h3>
            <p className="text-xs text-[#625A5C] mt-0.5">
              Install Simply Kate&apos;s on Android, Windows, or iOS. Version{' '}
              <span className="tabular-nums font-medium">
                {typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0'}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton />
          <AppUpdateCheckerButton />
        </div>
      </div>

      {/* Background Push Notifications Manager */}
      <DeviceAlerts uid={user.uid} />

      {actionError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
        >
          {actionError}
        </div>
      )}

      {/* Rewards & Loyalty Card */}
      <section id="loyalty" className="rounded-3xl bg-charcoal-editorial text-[#FAF5F3] p-6 sm:p-8 border border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7C7D6]">
              <Award className="w-4 h-4" />
              <span>Simply Kate&apos;s Rewards</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {getRewardsTier(myRewards?.lifetimePoints ?? 0)}
            </h2>
            {myRewards?.lastNote && (
              <p className="text-xs text-[#D6C9CD]">
                Latest update: {myRewards.lastNote}
              </p>
            )}
          </div>
          <div className="flex items-center gap-6 sm:text-right">
            <div>
              <p className="font-display text-4xl font-semibold text-[#F7C7D6] tabular-nums">
                {myRewards?.pointsBalance ?? 0}
              </p>
              <p className="text-[11px] text-[#D6C9CD]">Available pts</p>
            </div>
            <div className="pl-6 border-l border-white/15">
              <p className="font-display text-2xl font-semibold text-white tabular-nums">
                {myRewards?.lifetimePoints ?? 0}
              </p>
              <p className="text-[11px] text-[#D6C9CD]">Lifetime pts</p>
            </div>
          </div>
        </div>
      <KitchenPassport
        orders={myOrders}
        rewards={myRewards}
        profile={profile}
        rsvpCount={myEventRsvps.length}
        reviewCount={myReviews.length}
      />
      <Loyalty />
      {user&&<Invites key={user.uid} uid={user.uid}/>}
      </section>

      {/* Kitchen Updates & Alerts (matched to customer preferences) */}
      {(() => {
        const matchedUpdates = announcements.filter((a) => {
          if (a.status !== 'published') return false;
          if (a.category === 'weekly_menu') return notifications.weeklyMenu;
          if (a.category === 'popup_event') return notifications.popupEvents;
          if (a.category === 'meal_prep') return notifications.mealPrepUpdates;
          if (a.category === 'promotion') return notifications.promotions;
          return true;
        });
        if (matchedUpdates.length === 0) return null;
        return (
          <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 text-[#C91852]" />
              <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                Kitchen Updates for You
              </h2>
            </div>
            <div className="space-y-3">
              {matchedUpdates.slice(0, 5).map((ann) => (
                <article
                  key={ann.id}
                  className="rounded-2xl border border-[#EBC8D3] bg-[#FDF3F5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#C91852] capitalize">
                      {ann.category.replace('_', ' ')}
                    </p>
                    <h3 className="text-sm font-semibold text-[#1F1D1E] mt-0.5">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-[#5C5255] mt-1 leading-relaxed">
                      {ann.message}
                    </p>
                  </div>
                  {ann.actionRoute !== 'none' && (
                    <button
                      type="button"
                      onClick={() => navigate(ann.actionRoute as RoutePath)}
                      className="min-h-[36px] px-4 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      Open
                    </button>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })()}

      {/* My Orders & Preorders */}
      <section id="orders" className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C91852]" />
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              My Orders &amp; Preorders
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="text-xs font-semibold text-[#C91852] hover:underline"
          >
            Browse Menu
          </button>
        </div>

        <input type="search" value={orderTerm} onChange={e=>searchOrders(e.target.value)} aria-label="Search loaded orders" placeholder="Search orders by dish, number, date or status" className="w-full border rounded-xl p-3"/>
        {!!myOrders.length&&!historyRows.length&&<p>No matching orders in loaded history.</p>}
        {myOrders.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            You haven&apos;t submitted any order requests yet. Add items from the
            Weekly Menu or preorder for an upcoming pop-up event.
          </p>
        ) : (
          <div className="space-y-4">
            {historyRows.map((order) => (
              <article
                id={'order-'+order.id} key={order.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#1F1D1E] tabular-nums">
                      Order {order.orderNumber}
                      <span className="mx-2 text-[#8F8588]">·</span>
                      <span className="capitalize text-[#625A5C] font-normal">
                        {order.fulfillmentMethod === 'delivery'
                          ? 'Monday Delivery'
                          : order.orderType === 'popup_preorder'
                          ? 'Pop-Up Preorder'
                          : 'Monday Pickup'}
                      </span>
                    </p>
                    {order.eventTitle && (
                      <p className="text-xs text-[#4E632B] font-medium mt-0.5">
                        Event: {order.eventTitle}
                      </p>
                    )}
                    {(order.preferredDate || order.pickupWindow) && (
                      <p className="text-xs text-[#625A5C] mt-0.5">
                        {order.preferredDate
                          ? `${order.fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup'} date: ${formatEventDate(order.preferredDate)}`
                          : ''}
                        {order.preferredDate && order.pickupWindow ? ' · ' : ''}
                        {order.pickupWindow ? `Window: ${order.pickupWindow}` : ''}
                      </p>
                    )}
                    {order.fulfillmentMethod === 'delivery' && order.deliveryAddress && (
                      <p className="text-xs text-[#4E632B] font-medium mt-0.5">
                        {getDeliveryLabelText(order.deliveryAddressLabel)}:{' '}
                        {formatAddressSingleLine(order.deliveryAddress)}
                        {typeof order.deliveryFeeCents === 'number'
                          ? order.deliveryFeeCents === 0
                            ? ' · Free delivery'
                            : ` · Delivery fee ${formatCurrencyCents(order.deliveryFeeCents)}`
                          : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#E8DFE0] text-[#1F1D1E] capitalize">
                      {order.status}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full capitalize ${
                        order.paymentStatus.startsWith('paid_')
                          ? 'bg-[#EEF2E6] text-[#3C4D20]'
                          : 'bg-[#FDF3F5] text-[#C91852]'
                      }`}
                    >
                      {order.paymentStatus.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {order.status === 'pending' && order.paymentStatus === 'unpaid' && order.subtotalCents > 0 && !order.hasUnpricedItems &&
                  <details><summary>Payment options · {formatCurrencyCents(order.subtotalCents)}</summary><PaymentOptions /></details>}
                <ul className="text-xs text-[#5C5255] space-y-1 border-t border-[#E8DFE0] pt-3">
                  {order.items.map((item) => (
                    <li
                      key={`${order.id}-${item.menuItemId}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>
                        {item.quantity}× {item.name}
                      </span>
                      <span className="tabular-nums font-medium">
                        {typeof item.unitPriceCents === 'number'
                          ? formatCurrencyCents(item.unitPriceCents * item.quantity)
                          : item.priceLabel || 'TBD'}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8DFE0]">
                  <p className="text-xs font-semibold text-[#1F1D1E] tabular-nums">
                    Estimated Total: {formatCurrencyCents(order.subtotalCents)}
                    {order.hasUnpricedItems ? ' + TBD items' : ''}
                    {order.promoCode && (
                      <span className="ml-2 text-[#4E632B] font-mono">
                        ({order.promoCode})
                      </span>
                    )}
                    {typeof order.pointsAwarded === 'number' && order.pointsAwarded > 0 && (
                      <span className="ml-2 text-[#4E632B]">
                        (+{order.pointsAwarded} pts earned)
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <PickupCalendar order={order}/>
                    {siteConfig.orderingEnabled && order.items.length > 0 && (
                      <Repeat order={order} />
                    )}
                    {order.status === 'pending' && order.paymentStatus === 'unpaid' && (
                      <button
                        type="button"
                        disabled={actionBusyId === order.id}
                        onClick={async () => {
                          setActionError(null);
                          setActionBusyId(order.id);
                          try {
                            await cancelMyOrder(order.id);
                          } catch {
                            setActionError('Unable to cancel this order right now.');
                          } finally {
                            setActionBusyId(null);
                          }
                        }}
                        className="min-h-[34px] px-3.5 rounded-full border border-[#EBC8D3] bg-white text-[11px] font-semibold text-[#C91852] hover:bg-[#FDF3F5] disabled:opacity-50"
                      >
                        {actionBusyId === order.id ? 'Cancelling…' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* My Meal Prep Subscriptions */}
      <section id="plans" className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarCheck className="w-5 h-5 text-[#4E632B]" />
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              My Meal Prep Plans
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('meal-prep')}
            className="text-xs font-semibold text-[#4E632B] hover:underline"
          >
            View Plans
          </button>
        </div>

        {mySubscriptions.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            No active meal prep plans yet. Explore our recurring plans on the Meal
            Prep page to request a schedule.
          </p>
        ) : (
          <div className="space-y-3">
            {mySubscriptions.map((sub) => (
              <article
                key={sub.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#1F1D1E]">
                      {sub.planName}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8DFE0] text-[11px] font-semibold capitalize text-[#1F1D1E]">
                      {sub.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#625A5C] capitalize">
                    {sub.cadence} · {sub.mealsPerWeek} meals per cycle
                    {sub.startDate ? ` · Start: ${formatEventDate(sub.startDate)}` : ''}
                  </p>
                  {sub.dietaryNotes && (
                    <p className="text-xs text-[#5C5255]">
                      Notes: {sub.dietaryNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(sub.status === 'active' || sub.status === 'requested') && (
                    <button
                      type="button"
                      disabled={actionBusyId === sub.id}
                      onClick={async () => {
                        setActionError(null);
                        setActionBusyId(sub.id);
                        try {
                          await updateMySubscription(sub.id, { status: 'paused' });
                        } catch {
                          setActionError('Unable to pause plan right now.');
                        } finally {
                          setActionBusyId(null);
                        }
                      }}
                      className="min-h-[34px] px-3.5 rounded-full border border-[#E8DFE0] bg-white text-[11px] font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] disabled:opacity-50"
                    >
                      Pause
                    </button>
                  )}
                  {sub.status === 'paused' && (
                    <button
                      type="button"
                      disabled={actionBusyId === sub.id}
                      onClick={async () => {
                        setActionError(null);
                        setActionBusyId(sub.id);
                        try {
                          await updateMySubscription(sub.id, { status: 'requested' });
                        } catch {
                          setActionError('Unable to resume plan right now.');
                        } finally {
                          setActionBusyId(null);
                        }
                      }}
                      className="min-h-[34px] px-3.5 rounded-full bg-[#4E632B] text-white text-[11px] font-semibold hover:bg-[#3C4D20] disabled:opacity-50"
                    >
                      Request Resume
                    </button>
                  )}
                  {sub.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={actionBusyId === sub.id}
                      onClick={async () => {
                        setActionError(null);
                        setActionBusyId(sub.id);
                        try {
                          await updateMySubscription(sub.id, { status: 'cancelled' });
                        } catch {
                          setActionError('Unable to cancel plan right now.');
                        } finally {
                          setActionBusyId(null);
                        }
                      }}
                      className="min-h-[34px] px-3.5 rounded-full border border-[#EBC8D3] bg-white text-[11px] font-semibold text-[#C91852] hover:bg-[#FDF3F5] disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* My Gift Card Requests */}
      <section id="gifts" className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Gift className="w-5 h-5 text-[#C91852]" />
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              My Gift Cards
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('gift-cards')}
            className="text-xs font-semibold text-[#C91852] hover:underline"
          >
            Request Gift Card
          </button>
        </div>

        {myGiftCards.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            No gift card requests yet. Send a Simply Kate&apos;s digital gift card
            anytime.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {myGiftCards.map((gc) => (
              <article
                key={gc.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-2xl font-semibold text-[#1F1D1E] tabular-nums">
                    {formatCurrencyCents(gc.amountCents)}
                  </p>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                      gc.status === 'active'
                        ? 'bg-[#EEF2E6] text-[#3C4D20]'
                        : 'bg-white border border-[#E8DFE0] text-[#5C5255]'
                    }`}
                  >
                    {gc.status}
                  </span>
                </div>
                <p className="text-xs text-[#625A5C]">
                  For: <strong className="text-[#1F1D1E]">{gc.recipientName}</strong> (
                  {gc.recipientEmail})
                </p>
                {gc.code ? (
                  <p className="text-xs font-mono font-semibold text-[#C91852] bg-[#FDF3F5] border border-[#EBC8D3] rounded-lg px-3 py-1.5 inline-block">
                    {gc.code} {gc.status==='active' && <GiftCode code={gc.code} />}
                  </p>
                ) : (
                  <p className="text-[11px] text-[#8F8588]">
                    Code will appear once Kate confirms payment &amp; activates.
                  </p>
                )}
                <p className="text-[11px] text-[#5C5255] tabular-nums">
                  Remaining balance: {formatCurrencyCents(gc.balanceCents)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Saved Menu Favorites */}
      <section id="saved" className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-[#C91852] fill-[#C91852]" />
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              Saved Favorites
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="text-xs font-semibold text-[#C91852] hover:underline"
          >
            Browse Weekly Menu
          </button>
        </div>

        {savedFavoriteItems.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            Tap the heart icon on any Weekly Menu dish to save it here for quick
            one-tap ordering.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {savedFavoriteItems.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 flex items-center gap-3.5"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#FDF3F5] border border-[#E8DFE0] shrink-0">
                  <SmartImage
                    src={item.imageUrl || AUTHENTIC_MEDIA.loadedWaffleBowl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    fallbackLabel={item.name}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[#1F1D1E] truncate">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#625A5C] tabular-nums">
                    {formatPrice(item.priceCents, item.priceLabel)}
                    {item.availability === 'sold_out' ? ' · Sold Out' : ''}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    {siteConfig.orderingEnabled && !item.isDevelopmentSample && !!item.priceCents && item.availability !== 'sold_out' && (
                      <button
                        type="button"
                        onClick={() => {
                          addItem(item, 1);
                          openCart();
                        }}
                        className="min-h-[30px] px-3 rounded-full bg-[#C91852] text-white text-[11px] font-semibold hover:bg-[#A51141] inline-flex items-center gap-1"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Add to Bag</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFavoriteMenuItem(item.id)}
                      className="min-h-[30px] px-2.5 rounded-full border border-[#E8DFE0] bg-white text-[11px] font-medium text-[#625A5C] hover:text-[#C91852]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* My Catering Inquiries & Proposals */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#C91852]" />
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              My Catering Inquiries &amp; Proposals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('catering')}
            className="text-xs font-semibold text-[#C91852] hover:underline"
          >
            New Catering Request
          </button>
        </div>

        {myInquiries.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            No catering inquiries submitted under this account yet. Planning a
            brunch, bridal shower, or team gathering? Start a request anytime.
          </p>
        ) : (
          <div className="space-y-4">
            {myInquiries.map((inq) => {
              const hasProposal =
                (typeof inq.quotedAmountCents === 'number' &&
                  inq.quotedAmountCents > 0) ||
                Boolean(inq.proposalSummary?.trim());
              const isPaid =
                inq.paymentStatus === 'paid_square' || inq.paymentStatus === 'paid_stripe' ||
                inq.paymentStatus === 'paid_venmo' ||
                inq.paymentStatus === 'paid_cash';
              return (
                <article
                  key={inq.id}
                  className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1F1D1E]">
                        {inq.eventType} · {inq.guestCount} guests
                      </h3>
                      <p className="text-xs text-[#625A5C]">
                        {formatEventDate(inq.eventDate)} · {inq.eventLocation}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8DFE0] text-[11px] font-semibold capitalize text-[#1F1D1E]">
                        {inq.status}
                      </span>
                      {inq.paymentStatus && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isPaid
                              ? 'bg-[#EEF2E6] text-[#3C4D20]'
                              : 'bg-[#FDF3F5] text-[#C91852]'
                          }`}
                        >
                          {CATERING_PAYMENT_LABELS[inq.paymentStatus]}
                        </span>
                      )}
                    </div>
                  </div>

                  {hasProposal && (
                    <div className="rounded-2xl bg-white border border-[#EED9DF] p-4 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#C91852]">
                          Official Proposal from {siteConfig.businessName}
                        </p>
                        {typeof inq.quotedAmountCents === 'number' &&
                          inq.quotedAmountCents > 0 && (
                            <p className="font-display text-2xl font-semibold text-[#1F1D1E] tabular-nums">
                              {formatCurrencyCents(inq.quotedAmountCents)}
                            </p>
                          )}
                      </div>

                      {typeof inq.depositAmountCents === 'number' &&
                        inq.depositAmountCents > 0 && (
                          <p className="text-xs text-[#4E632B] font-medium tabular-nums">
                            Booking deposit requested:{' '}
                            {formatCurrencyCents(inq.depositAmountCents)}
                          </p>
                        )}

                      {inq.proposalSummary && (
                        <p className="text-xs text-[#5C5255] leading-relaxed whitespace-pre-line">
                          {inq.proposalSummary}
                        </p>
                      )}

                      {!isPaid && inq.paymentStatus !== 'deposit_paid' && inq.status !== 'archived' && ((inq.depositAmountCents || 0) > 0 || (inq.quotedAmountCents || 0) > 0) && <>
                        <p>Due now {formatCurrencyCents(inq.depositAmountCents || inq.quotedAmountCents || 0)}</p><PaymentOptions />
                      </>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* My Pop-Up Event RSVPs */}
      {myEventRsvps.length > 0 && (
        <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#4E632B]" />
              <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                My Pop-Up RSVPs
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="text-xs font-semibold text-[#C91852] hover:underline"
            >
              View All Events
            </button>
          </div>
          <div className="space-y-3">
            {myEventRsvps.map((rsvp) => (
              <article
                key={rsvp.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#1F1D1E]">
                    {rsvp.eventTitle}
                  </h3>
                  <p className="text-xs text-[#625A5C]">
                    {formatEventDate(rsvp.eventDate)} · Party of {rsvp.partySize}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={actionBusyId === rsvp.id}
                  onClick={async () => {
                    setActionBusyId(rsvp.id);
                    try {
                      await deleteEventRsvp(rsvp.id);
                    } finally {
                      setActionBusyId(null);
                    }
                  }}
                  className="min-h-[34px] px-3.5 rounded-full border border-[#EBC8D3] bg-white text-[11px] font-semibold text-[#C91852] hover:bg-[#FDF3F5] disabled:opacity-50"
                >
                  Cancel RSVP
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Share a Review & My Reviews */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Star className="w-5 h-5 text-[#C91852]" />
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
              Share a Review
            </h2>
            <p className="text-xs text-[#625A5C] mt-0.5">
              Loved a weekly drop, pop-up stop, or catering spread? Approved
              reviews appear on the Simply Kate&apos;s home page.
            </p>
          </div>
        </div>

        {reviewMessage && (
          <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{reviewMessage}</span>
          </div>
        )}
        {reviewError && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
          >
            {reviewError}
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setReviewError(null);
            setReviewMessage(null);
            if (reviewComment.trim().length < 5) {
              setReviewError('Please write at least a short sentence (5+ characters).');
              return;
            }
            setReviewBusy(true);
            try {
              await submitReview({
                customerName:
                  displayName.trim() ||
                  profile?.displayName ||
                  user.displayName ||
                  'Simply Kate’s Guest',
                rating: reviewRating,
                category: reviewCategory,
                comment: reviewComment.trim(),
              });
              setReviewComment('');
              setReviewRating(5);
              setReviewMessage(
                'Thank you! Your review has been sent to Kate for approval.'
              );
            } catch {
              setReviewError('Unable to submit your review right now.');
            } finally {
              setReviewBusy(false);
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1.5">
                Your Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] flex items-center justify-center hover:border-[#C91852]"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= reviewRating
                          ? 'fill-[#C91852] text-[#C91852]'
                          : 'text-[#C4B7BA]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label
                htmlFor="review-category"
                className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
              >
                What did you try?
              </label>
              <select
                id="review-category"
                value={reviewCategory}
                onChange={(e) =>
                  setReviewCategory(e.target.value as ReviewCategory)
                }
                className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
              >
                <option value="Weekly Menu">Weekly Menu</option>
                <option value="Meal Prep">Meal Prep</option>
                <option value="Pop-Up Event">Pop-Up Event</option>
                <option value="Catering">Catering</option>
                <option value="Overall">Overall Experience</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
            >
              Your Note
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={800}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Tell others what stood out—favorite dishes, flavors, or hospitality…"
              className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={reviewBusy}
            className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] disabled:opacity-60"
          >
            {reviewBusy ? 'Submitting…' : 'Submit Review'}
          </button>
        </form>

        {myReviews.length > 0 && (
          <div className="pt-4 border-t border-[#E8DFE0] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8F8588]">
              Your Submitted Reviews
            </h3>
            {myReviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 text-[#C91852]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#C91852]" />
                      ))}
                    </span>
                    <span className="text-xs font-semibold text-[#1F1D1E]">
                      {rev.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                        rev.status === 'approved'
                          ? 'bg-[#EEF2E6] text-[#3C4D20]'
                          : rev.status === 'rejected'
                          ? 'bg-[#FDF3F5] text-[#A51141]'
                          : 'bg-white border border-[#E8DFE0] text-[#5C5255]'
                      }`}
                    >
                      {rev.status === 'pending' ? 'Pending Approval' : rev.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteReview(rev.id)}
                    aria-label="Delete your review"
                    className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-full text-[#8F8588] hover:text-[#C91852]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#5C5255] leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                {rev.adminReply && (
                  <p className="text-xs text-[#3C4D20] bg-[#EEF2E6] border border-[#CBD6B6] rounded-xl px-3 py-2">
                    <strong>Kate replied:</strong> {rev.adminReply}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
