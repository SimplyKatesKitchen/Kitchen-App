import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Mail,
  Shield,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AppUpdateCheckerButton,
  PWAInstallButton,
} from '../components/PWAControls';
import type { NotificationPrefs, RoutePath } from '../types';

interface AccountPageProps {
  navigate: (route: RoutePath) => void;
}

type AuthMode = 'signin' | 'register' | 'reset';

export const AccountPage: React.FC<AccountPageProps> = ({ navigate }) => {
  const {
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
  } = useAuth();

  // Auth form state
  const [mode, setMode] = useState<AuthMode>('signin');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Profile form state
  const [displayName, setDisplayName] = useState('');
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

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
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
                <span>Continue with Google</span>
              </button>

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
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      await saveUserProfile({
        displayName,
        phone,
        preferredContact,
        dietaryNotes,
        notifications,
      });
      setSaveMessage('Profile and preferences saved.');
    } catch {
      setSaveError('Unable to save changes right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8DFE0]">
        <div>
          <p className="text-xs font-semibold text-[#C91852] mb-1">
            My Account
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#1F1D1E]">
            {profile?.displayName || user.displayName || 'Welcome'}
          </h1>
          <p className="mt-1 text-sm text-[#625A5C]">
            {user.email}
            {isAdmin && (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="text-[#C91852] font-semibold">
                  Administrator
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Profile &amp; Contact Settings
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Your contact information stays private and is never shared with other
            customers.
          </p>
        </div>

        {saveMessage && (
          <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-sm text-[#3C4D20] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}
        {saveError && (
          <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-sm text-[#A51141]">
            {saveError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
            >
              Customer Name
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

        <div className="pt-4 border-t border-[#E8DFE0]">
          <h3 className="font-sans text-sm font-semibold text-[#1F1D1E] mb-3">
            Notification Preferences
          </h3>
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

        <button
          type="submit"
          disabled={saving}
          className="min-h-[46px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save Preferences'}
        </button>
      </form>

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

      {/* Future account module placeholders */}
      <div className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
          Coming to your account
        </h3>
        <p className="text-sm text-[#625A5C] mb-4">
          Your profile structure is ready for upcoming Simply Kate&apos;s
          features:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-[#625A5C]">
          {[
            'Order History',
            'Rewards & Points',
            'Meal Prep Plans',
            'Digital Gift Cards',
          ].map((label) => (
            <div
              key={label}
              className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] px-4 py-3 font-medium text-[#1F1D1E]"
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
