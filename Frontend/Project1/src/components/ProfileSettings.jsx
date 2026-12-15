import { useEffect, useState } from 'react';
import { Eye, EyeOff, Info, KeyRound, Loader2, Mail, Shield, UserCheck } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import userService from '../services/userService';
import { getErrorMessage, getUserId } from '../utils/helpers';
import { ROLES } from '../utils/constants';
import FormInput from './FormInput';

export default function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [fetchedProfile, setFetchedProfile] = useState(null);
  const [fetchNote, setFetchNote] = useState('');

  // Separate Email Form State
  const [email, setEmail] = useState(() => user?.email || '');
  const [emailError, setEmailError] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  // Separate Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user?.role !== ROLES.ADMIN) return undefined;
    let mounted = true;

    userService
      .getProfile()
      .then((res) => {
        if (mounted && res?.user) {
          setFetchedProfile(res.user);
          setEmail(res.user.email || '');
        }
      })
      .catch(() => {
        if (mounted) {
          setFetchNote('Displaying authenticated session profile details.');
        }
      });

    return () => {
      mounted = false;
    };
  }, [user?.role]);

  const profileData = fetchedProfile || user;
  const profileNote =
    user?.role !== ROLES.ADMIN
      ? 'Showing your authenticated session profile. (Note: backend GET /profile is currently restricted to Admin.)'
      : fetchNote;

  const userId = getUserId(profileData || user);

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
    if (trimmed === (profileData?.email || '').toLowerCase()) {
      setEmailError('Enter a different email address to update.');
      return;
    }

    setEmailError('');
    setSavingEmail(true);
    try {
      const data = await userService.updateProfile(userId, { email: trimmed });
      if (data?.user) {
        updateUser(data.user);
        setFetchedProfile(data.user);
      }
      toast.success(data?.message || 'Email updated successfully.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update email.'));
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
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#14243A] text-lg font-bold text-white">
              {(profileData?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#14243A]">{profileData?.name || 'User'}</h2>
              <p className="text-sm text-[#64748B]">{profileData?.email}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
            <Shield className="h-3.5 w-3.5" />
            {profileData?.role || 'user'}
          </span>
        </div>

        {profileNote && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-100 bg-[#EFF6FF] px-4 py-3 text-xs text-[#1E3555]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>{profileNote}</span>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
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
              value={profileData?.name || ''}
              disabled
              className="bg-slate-50 text-[#64748B]"
            />

            <FormInput
              id="profile-email"
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
