'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { apiClient } from '@/lib/api-client';
import { authAPI } from '@/lib/auth-client';
import {
  ArrowLeft,
  Lock,
  User,
  Mail,
  Save,
  Loader,
  Camera,
  Shield,
  Briefcase,
  Phone,
  MapPin,
} from 'lucide-react';

interface ProfileFormData {
  name: string;
  email: string;
  phone: string;
  position: string;
  about: string;
}

interface PasswordFormData {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  const [profileData, setProfileData] = useState<ProfileFormData>({
    name: '',
    email: '',
    phone: '',
    position: '',
    about: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isPhotoOverlayOpen, setIsPhotoOverlayOpen] = useState(false);

  const [passwordData, setPasswordData] = useState<PasswordFormData>({
    current_password: '',
    password: '',
    password_confirmation: '',
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [profileSuccess, setProfileSuccess] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/auth/signin');
      return;
    }

    if (user) {
      setProfileData({
        name: user.name,
        email: user.email,
        phone: (user as any).phone || '',
        position: (user as any).position || '',
        about: (user as any).about || '',
      });
      setPhotoPreview((user as any).photo_url || null);
    }
  }, [user, isAuthenticated, isLoading, router]);

  const initials = (profileData.name || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

  const handleProfileChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPhotoFile(file);
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleOpenPhotoOverlay = () => {
    if (photoPreview) {
      setIsPhotoOverlayOpen(true);
    }
  };

  const handleClosePhotoOverlay = () => {
    setIsPhotoOverlayOpen(false);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErrors({});
    setProfileSuccess('');
    setProfileLoading(true);

    try {
      const formData = new FormData();
      formData.append('name', profileData.name);
      formData.append('phone', profileData.phone);
      formData.append('position', profileData.position);
      formData.append('about', profileData.about);
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const response = await apiClient.put('/user/profile', formData);
      const updatedUser = response.data?.data || response.data?.user || response.data || {};
      const currentUser = authAPI.getUser() || {};
      const mergedUser = {
        ...currentUser,
        ...updatedUser,
        id: currentUser.id || updatedUser.id,
        name: profileData.name,
        email: currentUser.email || updatedUser.email || profileData.email,
        phone: profileData.phone,
        position: profileData.position,
        about: profileData.about,
        photo_url: updatedUser?.photo_url || updatedUser?.photo || photoPreview || currentUser.photo_url || null,
        photo_path: updatedUser?.photo_path || currentUser.photo_path || null,
        account_type: currentUser.account_type || updatedUser.account_type,
        agency_id: currentUser.agency_id ?? updatedUser.agency_id ?? null,
      };

      authAPI.setUser(mergedUser);
      setProfileSuccess('Profile updated successfully');
      setTimeout(() => setProfileSuccess(''), 3000);
      setPhotoFile(null);
      setPhotoPreview(mergedUser.photo_url || photoPreview);
    } catch (error: any) {
      const errorData = error.response?.data?.errors || error.response?.data;
      if (typeof errorData === 'object' && errorData !== null) {
        setProfileErrors(errorData);
      } else {
        setProfileErrors({ general: 'Failed to update profile' });
      }
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrors({});
    setPasswordSuccess('');
    setPasswordLoading(true);

    if (passwordData.password !== passwordData.password_confirmation) {
      setPasswordErrors({ password_confirmation: 'Passwords do not match' });
      setPasswordLoading(false);
      return;
    }

    try {
      await apiClient.post('/user/change-password', {
        current_password: passwordData.current_password,
        password: passwordData.password,
        password_confirmation: passwordData.password_confirmation,
      });
      setPasswordSuccess('Password changed successfully');
      setPasswordData({ current_password: '', password: '', password_confirmation: '' });
      setTimeout(() => setPasswordSuccess(''), 3000);
    } catch (error: any) {
      const errorData = error.response?.data?.errors || error.response?.data;
      if (typeof errorData === 'object' && errorData !== null) {
        setPasswordErrors(errorData);
      } else {
        setPasswordErrors({ general: error.response?.data?.message || 'Failed to change password' });
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-border border-t-cyan-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.14),_transparent_22%),radial-gradient(circle_at_top_right,_rgba(139,92,246,0.12),_transparent_25%)] bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition hover:border-cyan-400/50 hover:text-cyan-400"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
            Profile
          </div>
        </div>

        <div className="overflow-hidden rounded-[32px] border border-border bg-card shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
          <div className="relative h-40 overflow-hidden bg-[linear-gradient(135deg,_rgba(34,211,238,0.22),_rgba(59,130,246,0.4),_rgba(168,85,247,0.22))] md:h-56">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,_rgba(255,255,255,0.35),_transparent_24%)]" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card to-transparent" />
          </div>

          <div className="relative z-10 -mt-12 px-5 pb-0 md:-mt-14 md:px-8">
            <div className="flex items-end gap-4">
              <button
                type="button"
                onClick={handleOpenPhotoOverlay}
                className="group relative h-28 w-28 overflow-hidden rounded-full border-4 border-card bg-background shadow-lg md:h-32 md:w-32"
                aria-label="Open profile photo"
              >
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile avatar" className="h-full w-full object-cover object-center" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan-500/30 via-indigo-500/20 to-violet-500/30 text-3xl font-bold text-foreground">
                    {initials}
                  </div>
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-slate-950/20 opacity-0 transition group-hover:opacity-100">
                  <Camera className="h-7 w-7 text-white" />
                </span>
              </button>

              <div className="pb-3">
                <h1 className="text-2xl font-bold text-foreground md:text-3xl">{profileData.name || 'Your name'}</h1>
                <p className="text-sm text-muted-foreground md:text-base">{profileData.position || 'Team member'}</p>
              </div>
            </div>
          </div>

          <div className="px-5 pb-8 pt-5 md:px-8 md:pt-6">
            <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
              <div className="space-y-6">
                <div className="rounded-[28px] border border-border bg-background/80 p-5 shadow-sm md:p-6">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-500">Profile</p>
                      <h2 className="mt-2 text-xl font-semibold text-foreground">Account information</h2>
                    </div>
                    <div className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-500">
                      Active
                    </div>
                  </div>

                  {profileErrors.general && (
                    <div className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500">
                      {profileErrors.general}
                    </div>
                  )}

                  {profileSuccess && (
                    <div className="mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-500">
                      {profileSuccess}
                    </div>
                  )}

                  <form onSubmit={handleProfileSubmit} className="space-y-5">
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="space-y-2 md:col-span-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <User className="h-4 w-4 text-muted-foreground" /> Full name
                        </label>
                        <input
                          type="text"
                          name="name"
                          value={profileData.name}
                          onChange={handleProfileChange}
                          className={`w-full rounded-2xl border bg-background px-4 py-3 text-foreground outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 ${
                            profileErrors.name ? 'border-red-500/60' : 'border-border'
                          }`}
                        />
                        {profileErrors.name && <p className="text-sm text-red-500">{profileErrors.name}</p>}
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <Mail className="h-4 w-4 text-muted-foreground" /> Email address
                        </label>
                        <input
                          type="email"
                          value={profileData.email}
                          disabled
                          className="w-full cursor-not-allowed rounded-2xl border border-border bg-muted/50 px-4 py-3 text-muted-foreground"
                        />
                        <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                      </div>

                      <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <Phone className="h-4 w-4 text-muted-foreground" /> Phone
                        </label>
                        <input
                          type="text"
                          name="phone"
                          value={profileData.phone}
                          onChange={handleProfileChange}
                          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                          placeholder="Add your phone number"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <Briefcase className="h-4 w-4 text-muted-foreground" /> Position
                        </label>
                        <input
                          type="text"
                          name="position"
                          value={profileData.position}
                          onChange={handleProfileChange}
                          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                          placeholder="Your current role"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <MapPin className="h-4 w-4 text-muted-foreground" /> About
                      </label>
                      <textarea
                        name="about"
                        value={profileData.about}
                        onChange={handleProfileChange}
                        rows={4}
                        className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                        placeholder="Tell people a little about yourself"
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Camera className="h-4 w-4 text-muted-foreground" /> Profile photo
                      </label>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <label className="inline-flex cursor-pointer items-center justify-center rounded-2xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-400">
                          Choose file
                          <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                        </label>
                        <span className="text-sm text-muted-foreground">{photoFile ? photoFile.name : 'No file chosen'}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={profileLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,_#0ea5e9,_#6366f1)] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {profileLoading ? <Loader className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      {profileLoading ? 'Saving...' : 'Save changes'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="space-y-6">
                <div className="rounded-[28px] border border-border bg-background/80 p-5 shadow-sm md:p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <div className="rounded-2xl bg-violet-500/10 p-2 text-violet-500">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-500">Security</p>
                      <h3 className="mt-1 text-lg font-semibold text-foreground">Password</h3>
                    </div>
                  </div>

                  {passwordErrors.general && (
                    <div className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500">
                      {passwordErrors.general}
                    </div>
                  )}

                  {passwordSuccess && (
                    <div className="mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-500">
                      {passwordSuccess}
                    </div>
                  )}

                  <form onSubmit={handlePasswordSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Current password</label>
                      <input
                        type="password"
                        name="current_password"
                        value={passwordData.current_password}
                        onChange={handlePasswordChange}
                        className={`w-full rounded-2xl border bg-background px-4 py-3 text-foreground outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 ${
                          passwordErrors.current_password ? 'border-red-500/60' : 'border-border'
                        }`}
                      />
                      {passwordErrors.current_password && <p className="text-sm text-red-500">{passwordErrors.current_password}</p>}
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">New password</label>
                      <input
                        type="password"
                        name="password"
                        value={passwordData.password}
                        onChange={handlePasswordChange}
                        className={`w-full rounded-2xl border bg-background px-4 py-3 text-foreground outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 ${
                          passwordErrors.password ? 'border-red-500/60' : 'border-border'
                        }`}
                      />
                      {passwordErrors.password && <p className="text-sm text-red-500">{passwordErrors.password}</p>}
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Confirm password</label>
                      <input
                        type="password"
                        name="password_confirmation"
                        value={passwordData.password_confirmation}
                        onChange={handlePasswordChange}
                        className={`w-full rounded-2xl border bg-background px-4 py-3 text-foreground outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 ${
                          passwordErrors.password_confirmation ? 'border-red-500/60' : 'border-border'
                        }`}
                      />
                      {passwordErrors.password_confirmation && <p className="text-sm text-red-500">{passwordErrors.password_confirmation}</p>}
                    </div>

                    <button
                      type="submit"
                      disabled={passwordLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-500 transition hover:bg-violet-500/15 disabled:opacity-70"
                    >
                      {passwordLoading ? <Loader className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                      {passwordLoading ? 'Updating...' : 'Change password'}
                    </button>
                  </form>
                </div>

                <div className="rounded-[28px] border border-border bg-background/80 p-5 shadow-sm md:p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-500">Overview</p>
                  <div className="mt-4 grid gap-3">
                    <div className="rounded-2xl border border-border bg-card/80 p-3">
                      <p className="text-xs text-muted-foreground">Role</p>
                      <p className="mt-1 font-semibold text-foreground">{user?.account_type || 'Member'}</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-card/80 p-3">
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="mt-1 font-semibold text-foreground">{profileData.email || 'No email available'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isPhotoOverlayOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-6 backdrop-blur-sm">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-[28px] border border-border bg-card shadow-2xl">
            <button
              type="button"
              onClick={handleClosePhotoOverlay}
              className="absolute right-4 top-4 z-10 rounded-full border border-border bg-background/80 px-3 py-2 text-lg text-foreground hover:bg-background"
              aria-label="Close image preview"
            >
              ×
            </button>
            <div className="flex h-[70vh] items-center justify-center bg-black">
              {photoPreview ? (
                <img src={photoPreview} alt="Profile full size" className="h-full w-full object-contain" />
              ) : (
                <div className="text-lg text-white">No photo available</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
