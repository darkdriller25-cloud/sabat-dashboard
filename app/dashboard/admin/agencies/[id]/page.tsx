'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import {
  ArrowLeft, ArrowRight, Building2, Mail, Phone, MapPin, Users, Briefcase, Calendar,
  Plus, Edit2, Trash2, X, Save, Loader, CheckCircle, AlertCircle, Search
} from 'lucide-react';
import TourCard from '@/components/dashboard/tour-card';

interface Agency {
  id: number;
  name: string;
  email: string;
  admin_email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  contact_person?: string;
  created_at: string;
  subscription_status?: string;
  logo_url?: string;
  users?: Array<{ id: number; name: string; email: string; account_type: string }>;
  users_count?: number;
}

interface Tour {
  id: number;
  slug?: string;
  name: string;
  location: string;
  status: string;
  budget: number;
  start_date: string;
  end_date: string;
  employees?: any[];
}

interface Employee {
  id: number;
  name: string;
  email: string;
  phone?: string;
  position?: string;
  agency_id?: number;
}

export default function AgencyDetailPage() {
  const router = useRouter();
  const params = useParams();
  const agencySlug = params.id as string;
  const { canAccess, isLoading: permissionsLoading, isSabatAdmin, isAgencyAdmin, userContext } = usePermissions();

  const [agency, setAgency] = useState<Agency | null>(null);
  const [tours, setTours] = useState<Tour[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [availableEmployees, setAvailableEmployees] = useState<Employee[]>([]);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirmation, setAdminPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'tours' | 'employees'>('overview');
  const [editMode, setEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState<Partial<Agency>>({});
  const [editLogo, setEditLogo] = useState<File | null>(null);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [logoPreviewOpen, setLogoPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployeesForTour, setSelectedEmployeesForTour] = useState<Record<number, number[]>>({});
  const passwordsMatch = !adminPassword || adminPassword === adminPasswordConfirmation;

  useEffect(() => {
    if (permissionsLoading) return;
    if (!canAccess(['sabat_admin', 'agency_admin'])) {
      router.push('/dashboard');
      return;
    }
    fetchAgencyDetails();
  }, [permissionsLoading, agencySlug]);

  const fetchAgencyDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch agency details
      const agencyRes = await apiClient.get(`/admin/agencies/${agencySlug}`);
      const agencyData = agencyRes.data?.data ?? agencyRes.data;
      const agencyAdminEmail = agencyData.admin_email || agencyData.users?.find((user: any) => user.account_type === 'agency_admin')?.email;
      setAgency(agencyData);
      setEditFormData({ ...(agencyData as Agency), admin_email: agencyAdminEmail });
      setEditLogo(null);
      setLogoLoadError(false);
      const agencyIdNumeric = agencyData.id;

      // Fetch agency tours
      try {
        const toursRes = await apiClient.get(`/tours?agency_id=${agencyIdNumeric}`);
        const toursData = Array.isArray(toursRes.data) ? toursRes.data : toursRes.data?.data || [];
        setTours(toursData);
      } catch (err) {
        console.log('No tours found for this agency');
        setTours([]);
      }

      // Fetch employees
      try {
        const empRes = await apiClient.get('/employees');
        const empData = Array.isArray(empRes.data) ? empRes.data : empRes.data?.data || [];
        setEmployees(empData.filter((e: any) => e.agency_id === agencyIdNumeric));
        setAvailableEmployees(empData);
      } catch (err) {
        console.log('No employees found');
      }
    } catch (err: any) {
        if (err?.status === 403 || err?.response?.status === 403) {
          router.push('/dashboard');
          return;
        }

      if (err instanceof Error) {
        console.error('Agency fetch error:', err.message, err);
      } else {
        console.error('Agency fetch error:', JSON.stringify(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (!passwordsMatch) {
      alert('Passwords do not match.');
      setSubmitting(false);
      return;
    }

    try {
      const payload = new FormData();
      if (editFormData.name) payload.append('name', editFormData.name);
      if (editFormData.email) payload.append('email', editFormData.email);
      if (editFormData.phone) payload.append('phone', editFormData.phone);
      if (editFormData.address) payload.append('address', editFormData.address);
      if (editFormData.city) payload.append('city', editFormData.city);
      if (editFormData.country) payload.append('country', editFormData.country);
      if (editFormData.contact_person) payload.append('contact_person', editFormData.contact_person);
      if (editFormData.admin_email) payload.append('admin_email', editFormData.admin_email);
      if (editFormData.subscription_status) payload.append('subscription_status', editFormData.subscription_status);
      if (editFormData.subscription_start) payload.append('subscription_start', editFormData.subscription_start);
      if (editFormData.subscription_end) payload.append('subscription_end', editFormData.subscription_end);
      if (adminPassword) payload.append('admin_password', adminPassword);
      if (adminPasswordConfirmation) payload.append('admin_password_confirmation', adminPasswordConfirmation);
      if (editLogo) payload.append('logo', editLogo);

      await apiClient.put(`/admin/agencies/${agencySlug}`, payload);
      setEditMode(false);
      setEditLogo(null);
      setAdminPassword('');
      setAdminPasswordConfirmation('');
      await fetchAgencyDetails();
    } catch (err: any) {
      alert('Failed to update agency: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setEditLogo(file);
  };

  const handleDeleteAgency = async () => {
    if (!window.confirm('Delete this agency and remove its data?')) return;

    try {
      await apiClient.delete(`/admin/agencies/${agencySlug}`);
      router.push('/dashboard/admin/agencies');
    } catch (err: any) {
      alert('Failed to delete agency: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAssignEmployeesToTour = async (tourId: number) => {
    const selectedEmps = selectedEmployeesForTour[tourId] || [];
    if (selectedEmps.length === 0) {
      alert('Please select employees to assign');
      return;
    }

    try {
      for (const empId of selectedEmps) {
        await apiClient.post(`/tours/${tourId}/employees`, { user_id: empId });
      }
      alert('Employees assigned to tour!');
      setSelectedEmployeesForTour({ ...selectedEmployeesForTour, [tourId]: [] });
      await fetchAgencyDetails();
    } catch (err: any) {
      alert('Failed to assign employees: ' + (err.response?.data?.message || err.message));
    }
  };

  if (permissionsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (loading || !agency) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading agency details...</p>
        </div>
      </div>
    );
  }

  const totalBudget = tours.reduce((sum, tour) => sum + (tour.budget || 0), 0);
  const tourCount = tours.length;
  const activeTourCount = tours.filter((tour) => tour.status !== 'cancelled').length;
  const employeeCount = employees.length;
  const agencyAdmin = agency.users?.find((user) => user.account_type === 'agency_admin');

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.12),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.12),_transparent_30%)] bg-slate-50">
      <div className="border-b border-slate-200/70 bg-white/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-600">Agency profile</p>
            <h1 className="mt-2 text-4xl font-semibold text-slate-900">{agency.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">Full agency overview with contact, employees, tours, and performance details.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.back()}
              className="inline-flex items-center justify-center rounded-3xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              onClick={() => {
                setActiveTab('overview');
                setEditMode(true);
              }}
              className="inline-flex items-center justify-center rounded-3xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700"
            >
              <Edit2 className="h-4 w-4" />
              Edit
            </button>
            <button
              onClick={handleDeleteAgency}
              className="inline-flex items-center justify-center rounded-3xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 shadow-sm transition hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
            <div className="grid gap-4 lg:grid-cols-[minmax(290px,1.2fr)_minmax(220px,0.8fr)]">
              <div className="flex flex-col gap-5 rounded-[2rem] border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center gap-4">
                  <div className="relative aspect-square w-44 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100 shadow-sm">
                    {agency.logo_url && !logoLoadError ? (
                      <button
                        type="button"
                        onClick={() => setLogoPreviewOpen(true)}
                        className="h-full w-full"
                      >
                        <img
                          src={agency.logo_url}
                          alt={`${agency.name} logo`}
                          className="h-full w-full object-contain bg-white"
                          onError={() => setLogoLoadError(true)}
                        />
                      </button>
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-cyan-500/10 text-cyan-700 text-3xl font-semibold">
                        {agency.name
                          .split(' ')
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Agency</p>
                    <h2 className="mt-2 text-3xl font-semibold text-slate-900 break-words">{agency.name}</h2>
                    <p className="mt-2 text-sm text-slate-600 break-words">{agency.email}</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-3xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400 whitespace-nowrap">Employees</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{employeeCount}</p>
                  </div>
                  <div className="rounded-3xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400 whitespace-nowrap">Tours</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{tourCount}</p>
                  </div>
                  <div className="rounded-3xl bg-white p-4 shadow-sm sm:col-span-2">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400 whitespace-nowrap">Active tours</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{activeTourCount}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4">
                <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Location</p>
                  <p className="mt-2 text-base font-medium text-slate-900">
                    {agency.address ? `${agency.address}${agency.city ? `, ${agency.city}` : ''}${agency.country ? `, ${agency.country}` : ''}` : 'No location provided'}
                  </p>
                </div>
                <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Subscription</p>
                  <p className="mt-2 text-base font-medium text-slate-900">{agency.subscription_status || 'Active'}</p>
                  <p className="mt-1 text-sm text-slate-500">Created {new Date(agency.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Location</p>
                <p className="mt-2 text-base font-medium text-slate-900">
                  {agency.address ? `${agency.address}${agency.city ? `, ${agency.city}` : ''}${agency.country ? `, ${agency.country}` : ''}` : 'No location provided'}
                </p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Subscription</p>
                <p className="mt-2 text-base font-medium text-slate-900">{agency.subscription_status || 'Active'}</p>
                <p className="mt-1 text-sm text-slate-500">Created {new Date(agency.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Contact</p>
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-cyan-500" />
                  <div>
                    <p className="text-sm text-slate-500">Email</p>
                    <p className="font-medium text-slate-900">{agency.email}</p>
                  </div>
                </div>
                {agencyAdmin && (
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-cyan-500" />
                    <div>
                      <p className="text-sm text-slate-500">Agency admin</p>
                      <p className="font-medium text-slate-900">{agencyAdmin.email}</p>
                    </div>
                  </div>
                )}
                {agency.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-cyan-500" />
                    <div>
                      <p className="text-sm text-slate-500">Phone</p>
                      <p className="font-medium text-slate-900">{agency.phone}</p>
                    </div>
                  </div>
                )}
                {agency.contact_person && (
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-cyan-500" />
                    <div>
                      <p className="text-sm text-slate-500">Contact Person</p>
                      <p className="font-medium text-slate-900">{agency.contact_person}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Agency status</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800">Active tours {activeTourCount}</span>
                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800">Employees {employeeCount}</span>
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Budget overview</p>
              <div className="mt-5 space-y-4">
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Total planned budget</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-900">${(totalBudget / 1000).toFixed(0)}K</p>
                </div>
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Tour count</p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{tourCount}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Profile sections</h2>
              <p className="mt-1 text-sm text-slate-500">Navigate between overview, tours, and employees.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['overview', 'tours', 'employees'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    activeTab === tab ? 'bg-cyan-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'overview' && (
            <div className="mt-8 space-y-6">
              {editMode ? (
                <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-8 shadow-sm">
                  <h3 className="text-2xl font-semibold text-slate-900">Edit agency details</h3>
                  <p className="mt-2 text-sm text-slate-500">Update profile, contact details, address, and subscription data.</p>
                  <p className="mt-2 rounded-3xl bg-cyan-50 px-4 py-3 text-sm text-cyan-700">Agency Email is editable in the field below. Change it and save to update the agency account email.</p>
                  <form onSubmit={handleEditSubmit} className="mt-8 space-y-6">
                    <div className="grid gap-4 lg:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Agency Name</span>
                        <input
                          type="text"
                          value={editFormData.name || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Agency Email</span>
                        <input
                          type="email"
                          value={editFormData.email || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                          placeholder="agency@example.com"
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Agency Admin Email</span>
                        <input
                          type="email"
                          value={editFormData.admin_email || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, admin_email: e.target.value })}
                          placeholder="admin@example.com"
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                        <p className="mt-2 text-sm text-slate-500">This updates the agency admin account email.</p>
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Phone</span>
                        <input
                          type="text"
                          value={editFormData.phone || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Contact Person</span>
                        <input
                          type="text"
                          value={editFormData.contact_person || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, contact_person: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Address</span>
                        <input
                          type="text"
                          value={editFormData.address || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">City</span>
                        <input
                          type="text"
                          value={editFormData.city || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Country</span>
                        <input
                          type="text"
                          value={editFormData.country || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Subscription Status</span>
                        <select
                          value={editFormData.subscription_status || 'active'}
                          onChange={(e) => setEditFormData({ ...editFormData, subscription_status: e.target.value })}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="suspended">Suspended</option>
                          <option value="expired">Expired</option>
                        </select>
                      </label>
                    </div>

                    {(isSabatAdmin() || (isAgencyAdmin() && userContext?.agency_id === agency?.id)) && (
                      <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-slate-900">Agency admin password</h3>
                        <p className="mt-2 text-sm text-slate-500">Only admins and the owning agency can update this password. Leave blank to keep the current password.</p>
                        <div className="mt-6 grid gap-4 lg:grid-cols-2">
                          <label className="block">
                            <span className="text-sm font-medium text-slate-700">New password</span>
                            <input
                              type="password"
                              value={adminPassword}
                              onChange={(e) => setAdminPassword(e.target.value)}
                              className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                              placeholder="Enter a new password"
                            />
                          </label>
                          <label className="block">
                            <span className="text-sm font-medium text-slate-700">Confirm password</span>
                            <input
                              type="password"
                              value={adminPasswordConfirmation}
                              onChange={(e) => setAdminPasswordConfirmation(e.target.value)}
                              className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                              placeholder="Confirm new password"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    <div className="grid gap-4 lg:grid-cols-2">
                      <label className="block">
                        <span className="text-sm font-medium text-slate-700">Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoChange}
                          className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500"
                        />
                        {editLogo && <p className="mt-2 text-sm text-slate-500">Selected file: {editLogo.name}</p>}
                      </label>
                      <div className="flex items-end justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setEditMode(false)}
                          className="rounded-3xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting || !passwordsMatch}
                          className="rounded-3xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:opacity-60"
                        >
                          {submitting ? 'Saving…' : 'Save changes'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-slate-900">Agency details</h3>
                    <div className="mt-6 space-y-4">
                      <div className="grid gap-1">
                        <span className="text-sm text-slate-500">Email</span>
                        <p className="font-medium text-slate-900">{agency.email}</p>
                      </div>
                      {agency.phone && (
                        <div className="grid gap-1">
                          <span className="text-sm text-slate-500">Phone</span>
                          <p className="font-medium text-slate-900">{agency.phone}</p>
                        </div>
                      )}
                      {agency.contact_person && (
                        <div className="grid gap-1">
                          <span className="text-sm text-slate-500">Contact Person</span>
                          <p className="font-medium text-slate-900">{agency.contact_person}</p>
                        </div>
                      )}
                      <div className="grid gap-1">
                        <span className="text-sm text-slate-500">Subscription status</span>
                        <p className="font-medium text-slate-900">{agency.subscription_status || 'Active'}</p>
                      </div>
                      <div className="grid gap-1">
                        <span className="text-sm text-slate-500">Joined</span>
                        <p className="font-medium text-slate-900">{new Date(agency.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-slate-900">Location</h3>
                    <div className="mt-6 space-y-4">
                      <div className="grid gap-1">
                        <span className="text-sm text-slate-500">Address</span>
                        <p className="font-medium text-slate-900">{agency.address ? `${agency.address}${agency.city ? `, ${agency.city}` : ''}${agency.country ? `, ${agency.country}` : ''}` : 'No address provided'}</p>
                      </div>
                      <div className="grid gap-1">
                        <span className="text-sm text-slate-500">City</span>
                        <p className="font-medium text-slate-900">{agency.city || '-'}</p>
                      </div>
                      <div className="grid gap-1">
                        <span className="text-sm text-slate-500">Country</span>
                        <p className="font-medium text-slate-900">{agency.country || '-'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'tours' && (
            <div className="mt-8 space-y-4">
              <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm">
                <h3 className="text-xl font-semibold text-slate-900">Tours</h3>
                <p className="mt-2 text-sm text-slate-500">Click a tour card to open that tour’s detail page.</p>
              </div>

              {tours.length === 0 ? (
                <div className="rounded-[2rem] border border-dashed border-slate-200 bg-white/80 p-8 text-center text-slate-600">No tours available for this agency yet.</div>
              ) : (
                <div className="grid gap-4 xl:grid-cols-2">
                  {tours.map((tour) => (
                    <TourCard
                      key={tour.id}
                      tour={tour}
                      onOpen={() => router.push(`/dashboard/admin/tours/${tour.slug ?? tour.id}`)}
                      footerActions={
                        <div className="space-y-4">
                          <div className="grid gap-3">
                            <label className="block text-sm text-slate-600">
                              <span className="text-sm font-medium text-slate-700">Assign employees</span>
                              <select
                                multiple
                                value={selectedEmployeesForTour[tour.id] ?? []}
                                onChange={(event) => {
                                  const selected = Array.from(event.target.selectedOptions, (option) => Number(option.value));
                                  setSelectedEmployeesForTour({ ...selectedEmployeesForTour, [tour.id]: selected });
                                }}
                                className="mt-2 min-h-[120px] w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-500"
                              >
                                {availableEmployees
                                  .filter((emp) => emp.agency_id === agency?.id)
                                  .map((employee) => (
                                    <option key={employee.id} value={employee.id}>
                                      {employee.name} — {employee.email}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            <button
                              type="button"
                              onClick={() => handleAssignEmployeesToTour(tour.id)}
                              className="rounded-3xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
                            >
                              Assign selected employees
                            </button>
                          </div>
                        </div>
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'employees' && (
            <div className="mt-8 space-y-4">
              <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm">
                <h3 className="text-xl font-semibold text-slate-900">Employees</h3>
                <p className="mt-2 text-sm text-slate-500">All employees assigned to this agency.</p>
              </div>

              {employees.length === 0 ? (
                <div className="rounded-[2rem] border border-dashed border-slate-200 bg-white/80 p-8 text-center text-slate-600">No employees assigned to this agency yet.</div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {employees.map((emp) => (
                    <article key={emp.id} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300/40 hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Employee ID</p>
                          <p className="mt-2 text-lg font-semibold text-slate-900">#{emp.id}</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {emp.position || 'Staff'}
                        </span>
                      </div>
                      <div className="mt-5 space-y-3 text-sm text-slate-600">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Name</p>
                          <p className="mt-1 font-medium text-slate-900">{emp.name}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Email</p>
                          <p className="mt-1 text-slate-900">{emp.email}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Phone</p>
                          <p className="mt-1 text-slate-900">{emp.phone || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Status</p>
                          <p className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${emp.status === 'active' ? 'bg-emerald-100 text-emerald-700' : emp.status === 'inactive' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                            {emp.status ? emp.status.charAt(0).toUpperCase() + emp.status.slice(1) : 'Unknown'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => router.push(`/dashboard/admin/employees/${emp.id}`)}
                        className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700"
                      >
                        View profile
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {logoPreviewOpen && agency?.logo_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-6">
          <div className="relative max-h-full w-full max-w-3xl overflow-hidden rounded-[2rem] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setLogoPreviewOpen(false)}
              className="absolute right-4 top-4 z-20 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm transition hover:bg-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={agency.logo_url}
              alt={`${agency.name} logo preview`}
              className="h-full w-full max-h-[80vh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>
  );
}
