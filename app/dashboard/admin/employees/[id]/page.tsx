'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import {
  ArrowLeft,
  Mail,
  Phone,
  Briefcase,
  Building2,
  Loader,
  ClipboardList,
  Edit2,
  MessageCircle,
  MapPin,
  Calendar,
  CheckCircle,
  ShieldCheck,
  Camera,
  Lock,
} from 'lucide-react';
import MessageThread from '@/components/dashboard/message-thread';
import TaskPanel from '@/components/dashboard/tasks/TaskPanel';

interface Agency {
  id: number;
  name: string;
}

interface TourAssignment {
  id: number;
  tour?: {
    id: number;
    name: string;
    slug?: string;
    status?: string;
  };
}

interface Employee {
  id: number;
  name: string;
  email: string;
  photo_url?: string | null;
  phone?: string;
  position?: string;
  about?: string;
  status?: string;
  status_color?: string;
  agency_id?: number;
  agency?: Agency;
  tourAssignments?: TourAssignment[];
  created_at?: string;
}

interface Task {
  id: number;
  title: string;
  status: string;
  priority?: string;
  due_date?: string;
  assigned_to_id?: number;
}

export default function AdminEmployeePage() {
  const router = useRouter();
  const params = useParams();
  const employeeId = Number(params.id);
  const { canAccess, isLoading: permissionsLoading, userContext } = usePermissions();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTour, setActiveTour] = useState<TourAssignment['tour'] | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    phone: '',
    position: '',
    about: '',
    status: 'active',
    status_color: '#14b8a6',
    agency_id: '',
    password: '',
    password_confirmation: '',
  });
  const predefinedStatuses = [
    { value: 'active', label: 'Active', color: '#10b981' },
    { value: 'inactive', label: 'Inactive', color: '#ef4444' },
    { value: 'pending', label: 'Pending', color: '#f59e0b' },
  ];
  const isCustomStatus = editFormData.status !== 'active' && editFormData.status !== 'inactive' && editFormData.status !== 'pending';
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isPhotoOverlayOpen, setIsPhotoOverlayOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (permissionsLoading) return;
    if (!canAccess(['sabat_admin', 'agency_admin'])) {
      router.push('/dashboard');
      return;
    }

    void fetchEmployee();
    if (userContext?.account_type === 'sabat_admin') {
      void fetchAgencies();
    }
  }, [permissionsLoading, employeeId, userContext]);

  useEffect(() => {
    if (activeTour?.id && employee?.id) {
      void fetchTasks(activeTour.id, employee.id);
    }
  }, [activeTour, employee]);

  const normalizeTourAssignments = (data: any) => data.tourAssignments ?? data.tour_assignments ?? [];

  const fetchEmployee = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/employees/${employeeId}`);
      const data = response.data?.data ?? response.data;
      const tourAssignments = normalizeTourAssignments(data);
      const normalizedEmployee = { ...data, tourAssignments };
      setEmployee(normalizedEmployee);
      setEditFormData({
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        position: data.position || '',
        about: data.about || '',
        status: data.status || 'active',
        status_color: data.status_color || '#14b8a6',
        agency_id: data.agency?.id?.toString() || '',
        password: '',
        password_confirmation: '',
      });
      setPhotoPreview(data.photo_url || null);
      const currentTour = tourAssignments.find((assignment: TourAssignment) => assignment.tour?.status !== 'completed')?.tour || tourAssignments[0]?.tour || null;
      setActiveTour(currentTour);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load employee details.');
      setEmployee(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async (tourId: number, userId: number) => {
    try {
      const response = await apiClient.get(`/tours/${tourId}/tasks`);
      const taskData = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setTasks(taskData.filter((task: Task) =>
        task.assigned_to_id === userId
        || (Array.isArray((task as any).assignedUsers) && (task as any).assignedUsers.some((user: any) => user.id === userId))
        || (Array.isArray((task as any).assigned_users) && (task as any).assigned_users.some((user: any) => user.id === userId))
      ));
    } catch (err) {
      console.error('Failed to load tasks', err);
      setTasks([]);
    }
  };

  const fetchAgencies = async () => {
    try {
      const response = await apiClient.get('/admin/agencies');
      setAgencies(response.data || []);
    } catch (err) {
      console.error('Failed to load agencies', err);
      setAgencies([]);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!employee) return;

    setSaving(true);
    setSaveError(null);

    try {
      const formData = new FormData();
      formData.append('name', editFormData.name);
      formData.append('email', editFormData.email);
      formData.append('phone', editFormData.phone);
      formData.append('position', editFormData.position);
      formData.append('about', editFormData.about);
      formData.append('status', editFormData.status);

      if (userContext?.account_type === 'sabat_admin') {
        formData.append('agency_id', editFormData.agency_id || employee.agency_id?.toString() || '');
      }

      if (editFormData.password) {
        formData.append('password', editFormData.password);
        formData.append('password_confirmation', editFormData.password_confirmation);
      }

      formData.append('status_color', editFormData.status_color);

      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const response = await apiClient.put(`/employees/${employee.id}`, formData);
      const updated = response.data?.data ?? response.data;
      setEmployee({
        ...employee,
        ...updated,
        agency: agencies.find((agency) => agency.id === updated.agency_id) || updated.agency || employee.agency,
      });
      setEditMode(false);
      setPhotoFile(null);
      setPhotoPreview(updated.photo_url || null);
    } catch (err: any) {
      console.error(err);
      setSaveError(err.response?.data?.message || err.message || 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  const statusLabel = useMemo(() => {
    if (!employee?.status) return 'Unknown';
    return employee.status.charAt(0).toUpperCase() + employee.status.slice(1);
  }, [employee?.status]);

  const openTourRoom = () => {
    if (activeTour?.slug) {
      router.push(`/dashboard/admin/tours/${activeTour.slug}`);
    }
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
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

  if (permissionsLoading || loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.12),_transparent_25%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.1),_transparent_30%)] p-8 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-10 w-10 animate-spin text-cyan-500 mx-auto" />
          <p className="mt-4 text-slate-600">Loading employee profile…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-3xl mx-auto rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          <p>{error}</p>
          <button onClick={() => router.push('/dashboard/admin/employees')} className="mt-6 px-4 py-2 rounded-lg bg-white border border-red-200 text-red-700">
            Back to employees
          </button>
        </div>
      </div>
    );
  }

  if (!employee) {
    return null;
  }

  const initials = employee.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.12),_transparent_25%),radial-gradient(circle_at_top_right,_rgba(99,102,241,0.1),_transparent_30%)] p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4 rounded-[2rem] border border-slate-200/70 bg-white/95 p-6 shadow-xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => router.push('/dashboard/admin/employees')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to employees
          </button>
        </div>

        <div className="rounded-[2rem] border border-slate-200/70 bg-white/95 p-8 shadow-xl backdrop-blur-xl">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={handleOpenPhotoOverlay}
                className="relative h-28 w-28 rounded-[2rem] bg-cyan-500 text-white shadow-xl shadow-cyan-500/10 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                aria-label="Open full profile image"
              >
                {photoPreview ? (
                  <img src={photoPreview} alt={`${employee.name} photo`} className="h-full w-full rounded-[2rem] object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-3xl font-semibold">{initials}</div>
                )}
              </button>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-600">Employee profile</p>
                <h1 className="mt-3 text-5xl font-semibold tracking-tight text-slate-900">{employee.name}</h1>
                <p className="mt-3 text-base text-slate-600">{employee.position || 'Tour specialist'}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold" style={{ backgroundColor: employee.status_color || (employee.status === 'active' ? '#d1fae5' : employee.status === 'inactive' ? '#fecaca' : '#fde68a'), color: employee.status_color ? '#111827' : undefined }}>
                {statusLabel}
              </span>
              <button onClick={() => setEditMode(true)} className="inline-flex items-center gap-2 rounded-full border border-cyan-500 bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500">
                <Edit2 className="h-4 w-4" /> Edit profile
              </button>
              <button onClick={() => router.push('/dashboard/messages')} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300">
                <MessageCircle className="h-4 w-4 text-cyan-500" /> Message
              </button>
              <button
                onClick={() => {
                  if (!window.confirm('Are you sure you want to delete this employee?')) return;
                  // schedule pending delete and navigate back to list
                  const pending = { id: employee.id, expiresAt: Date.now() + 6000 };
                  sessionStorage.setItem('pendingEmployeeDelete', JSON.stringify(pending));
                  router.push('/dashboard/admin/employees');
                }}
                className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-200"
              >
                Delete
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <div className="space-y-6">
              <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Assigned tours</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{employee.tourAssignments?.length || 0}</p>
                  </div>
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Open tasks</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{tasks.filter((task) => task.status !== 'completed').length}</p>
                  </div>
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Active tour</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{activeTour?.name || 'None'}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3 text-slate-700">
                    <Mail className="h-5 w-5 text-cyan-500" />
                    <h2 className="text-base font-semibold">Email</h2>
                  </div>
                  <p className="mt-4 text-slate-800">{employee.email}</p>
                </div>
                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3 text-slate-700">
                    <Phone className="h-5 w-5 text-cyan-500" />
                    <h2 className="text-base font-semibold">Phone</h2>
                  </div>
                  <p className="mt-4 text-slate-800">{employee.phone || 'N/A'}</p>
                </div>
                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3 text-slate-700">
                    <Building2 className="h-5 w-5 text-cyan-500" />
                    <h2 className="text-base font-semibold">Agency</h2>
                  </div>
                  <p className="mt-4 text-slate-800">{employee.agency?.name || 'Unassigned'}</p>
                </div>
                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3 text-slate-700">
                    <ShieldCheck className="h-5 w-5 text-cyan-500" />
                    <h2 className="text-base font-semibold">Status</h2>
                  </div>
                  <p className="mt-4 text-slate-800">{statusLabel}</p>
                </div>
              </div>

              {editMode && (
                <section className="rounded-[2rem] border border-cyan-200/70 bg-cyan-50 p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Edit employee profile</p>
                      <p className="text-sm text-slate-600">Update details in one place.</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-cyan-700 shadow-sm">
                      <Edit2 className="h-4 w-4" /> Edit mode
                    </span>
                  </div>
                  <form onSubmit={handleSave} className="mt-6 space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Name</span>
                        <input
                          value={editFormData.name}
                          onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Email</span>
                        <input
                          type="email"
                          value={editFormData.email}
                          onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </label>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Phone</span>
                        <input
                          value={editFormData.phone}
                          onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Position</span>
                        <input
                          value={editFormData.position}
                          onChange={(e) => setEditFormData({ ...editFormData, position: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </label>
                    </div>
                    <div className="grid gap-4 md:grid-cols-1">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">About</span>
                        <textarea
                          value={editFormData.about}
                          onChange={(e) => setEditFormData({ ...editFormData, about: e.target.value })}
                          rows={4}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          placeholder="Add a short bio or profile summary"
                        />
                      </label>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Status</span>
                        <select
                          value={isCustomStatus ? 'custom' : editFormData.status}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === 'custom') {
                              setEditFormData({ ...editFormData, status: '' });
                            } else {
                              const selected = predefinedStatuses.find((s) => s.value === value);
                              setEditFormData({
                                ...editFormData,
                                status: value,
                                status_color: selected?.color || editFormData.status_color,
                              });
                            }
                          }}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        >
                          {predefinedStatuses.map((status) => (
                            <option key={status.value} value={status.value}>{status.label}</option>
                          ))}
                          <option value="custom">Custom status</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Status color</span>
                        <div className="mt-2 flex items-center gap-3">
                          <input
                            type="color"
                            value={editFormData.status_color}
                            onChange={(e) => setEditFormData({ ...editFormData, status_color: e.target.value })}
                            className="h-12 w-12 rounded-lg border border-slate-200 bg-white p-1"
                          />
                          <input
                            type="text"
                            value={editFormData.status_color}
                            onChange={(e) => setEditFormData({ ...editFormData, status_color: e.target.value })}
                            className="flex-1 rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            placeholder="#14b8a6"
                          />
                        </div>
                      </label>
                    </div>
                    {isCustomStatus ? (
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Custom status label</span>
                        <input
                          type="text"
                          value={editFormData.status}
                          onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                          placeholder="e.g. On tour, Awaiting approval"
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </label>
                    ) : null}
                    {userContext?.account_type === 'sabat_admin' ? (
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Agency</span>
                        <select
                          value={editFormData.agency_id}
                          onChange={(e) => setEditFormData({ ...editFormData, agency_id: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        >
                          <option value="">Unassigned</option>
                          {agencies.map((agency) => (
                            <option key={agency.id} value={agency.id}>{agency.name}</option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">New password</span>
                        <input
                          type="password"
                          value={editFormData.password}
                          onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          placeholder="Leave blank to keep current"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Confirm password</span>
                        <input
                          type="password"
                          value={editFormData.password_confirmation}
                          onChange={(e) => setEditFormData({ ...editFormData, password_confirmation: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          placeholder="Confirm new password"
                        />
                      </label>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Profile photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm file:mr-2 file:rounded-full file:border-0 file:bg-cyan-600 file:px-3 file:py-2 file:text-white file:font-semibold"
                        />
                      </label>
                      <div className="flex items-end">
                        {photoPreview ? (
                          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-3">
                            <img src={photoPreview} alt="Selected photo preview" className="h-24 w-24 rounded-3xl object-cover" />
                          </div>
                        ) : null}
                      </div>
                    </div>
                    {saveError && <p className="text-sm text-red-600">{saveError}</p>}
                    <div className="flex flex-wrap gap-3 pt-4">
                      <button type="submit" disabled={saving} className="rounded-3xl bg-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:opacity-50">
                        {saving ? 'Saving…' : 'Save changes'}
                      </button>
                      <button type="button" onClick={() => setEditMode(false)} className="rounded-3xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                        Cancel
                      </button>
                    </div>
                  </form>
                </section>
              )}

              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Active tour</p>
                    <h2 className="mt-3 text-xl font-semibold text-slate-900">{activeTour?.name || 'No active tour'}</h2>
                    <p className="mt-2 text-sm text-slate-600">{activeTour ? `Assigned to ${activeTour.name}` : 'No active tour assigned yet.'}</p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700">
                    <Calendar className="h-4 w-4 text-cyan-500" />
                    {activeTour?.status ? activeTour.status.replace(/_/g, ' ') : 'None'}
                  </div>
                </div>
                {activeTour?.slug ? (
                  <button onClick={openTourRoom} className="mt-5 inline-flex items-center gap-2 rounded-3xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-700">
                    <MessageCircle className="h-4 w-4" /> Open tour room
                  </button>
                ) : null}
              </div>

            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3 text-slate-700">
                <MapPin className="h-5 w-5 text-cyan-500" />
                <h3 className="text-base font-semibold">About</h3>
              </div>
              <div className="mt-5 space-y-4 text-sm text-slate-600">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Contact</p>
                  <p className="mt-2 text-slate-700">{employee.email}</p>
                  <p className="text-slate-500">{employee.phone || 'No phone added'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Bio</p>
                  <p className="mt-2 text-slate-700">{employee.about || 'No profile bio available.'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Agency</p>
                  <p className="mt-2 text-slate-700">{employee.agency?.name || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Joined</p>
                  <p className="mt-2 text-slate-700">{employee.created_at ? new Date(employee.created_at).toLocaleDateString() : 'Unknown'}</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <TaskPanel tasks={tasks} employeeId={employee.id} tourId={activeTour?.id} onTasksUpdated={(updated) => setTasks(updated)} />

              {activeTour?.id ? (
                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <MessageThread tourId={activeTour.id} />
                </div>
              ) : (
                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm text-slate-600">
                  <p className="font-semibold text-slate-900">Tour room</p>
                  <p className="mt-3 text-sm">There is no active tour yet. Assign the employee to a tour to use tour chat and collaboration tools.</p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
