import { useCallback, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  Shield,
  UserCheck,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useFetchData from '../hooks/useFetchData';
import useToast from '../hooks/useToast';
import userService from '../services/userService';
import { formatDate, getErrorMessage, getUserId } from '../utils/helpers';
import FormInput from './FormInput';
import { SkeletonCard } from './Loading';

export default function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  // Separate Email Form State (emailOverride stays null until user edits)
  const [emailOverride, setEmailOverride] = useState(null);
  const [emailError, setEmailError] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  // Separate Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const fetcher = useCallback(async () => {
    const res = await userService.getProfile();
    return res?.user || null;
  }, []);

  const {
    data: profileData,
    setData: setProfileData,
    loading,
    error,
    reload,
  } = useFetchData(fetcher, {
    initialData: null,
    errorMessage: 'Failed to load profile from server.',
  });

  const activeUser = profileData || user;
  const email = emailOverride ?? profileData?.email ?? user?.email ?? '';
  const userId = getUserId(activeUser);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) {
      setEmailError('Email is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (trimmed === (activeUser?.email || '').toLowerCase()) {
      setEmailError('Enter a different email address to update.');
      return;
    }

    setEmailError('');
    setSavingEmail(true);
    try {
      const data = await userService.updateProfile(userId, { email: trimmed });
      if (data?.user) {
        updateUser(data.user);
        setProfileData((prev) => ({ ...(prev || {}), ...data.user }));
        setEmailOverride(null);
      }
      toast.success(data?.message || 'Email updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update email.'));
    } finally {
      setSavingEmail(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!currentPassword) {
      nextErrors.currentPassword = 'Current password is required.';
    }
    if (!newPassword) {
      nextErrors.newPassword = 'New password is required.';
    } else if (newPassword.length < 6) {
      nextErrors.newPassword = 'New password must be at least 6 characters.';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingPassword(true);
    try {
      const data = await userService.updateProfile(userId, {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(data?.message || 'Password updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <div className="grid gap-6 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
        <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
        <p className="mt-2 text-sm font-semibold text-[#14243A]">{error}</p>
        <button
          type="button"
          onClick={reload}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3555]"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* User Summary Card from GET /profile */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#14243A] text-lg font-bold text-white">
              {(activeUser?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#14243A]">{activeUser?.name || 'User'}</h2>
              <p className="text-sm text-[#64748B]">{activeUser?.email}</p>
              {activeUser?.createdAt && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#64748B]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Member since {formatDate(activeUser.createdAt)}</span>
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
            <Shield className="h-3.5 w-3.5" />
            {activeUser?.role || 'user'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Update Email Form */}
        <form
          onSubmit={handleEmailSubmit}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          noValidate
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="rounded-lg bg-[#EFF6FF] p-2 text-[#2563EB]">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#14243A]">Update Email Address</h3>
                <p className="text-xs text-[#64748B]">Change your primary login email.</p>
              </div>
            </div>

            <FormInput
              id="profile-name-readonly"
              label="Full Name"
              type="text"
              value={activeUser?.name || ''}
              disabled
              className="bg-slate-50 text-[#64748B]"
            />

            <FormInput
              id="profile-email"
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmailOverride(e.target.value);
                if (emailError) setEmailError('');
              }}
              error={emailError}
              placeholder="you@university.edu"
            />
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={savingEmail}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {savingEmail ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserCheck className="h-4 w-4" />
              )}
              <span>{savingEmail ? 'Saving...' : 'Save Email'}</span>
            </button>
          </div>
        </form>

        {/* Update Password Form */}
        <form
          onSubmit={handlePasswordSubmit}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          noValidate
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-100 p-2 text-[#14243A]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#14243A]">Change Password</h3>
                  <p className="text-xs text-[#64748B]">Use at least 6 characters.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#14243A]"
              >
                {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showPasswords ? 'Hide' : 'Show'}</span>
              </button>
            </div>

            <FormInput
              id="current-password"
              label="Current Password"
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={passwordErrors.currentPassword}
              placeholder="Enter current password"
            />

            <FormInput
              id="new-password"
              label="New Password"
              type={showPasswords ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={passwordErrors.newPassword}
              placeholder="Minimum 6 characters"
            />

            <FormInput
              id="confirm-password"
              label="Confirm New Password"
              type={showPasswords ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={passwordErrors.confirmPassword}
              placeholder="Re-enter new password"
            />
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3555] disabled:opacity-60"
            >
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
