'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Mail,
  Phone,
  MapPin,
  Plus,
  Edit2,
  Search,
  Loader,
  Trash2,
  X,
} from 'lucide-react';

interface Agency {
  id: number;
  slug?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  contact_person?: string;
  users_count?: number;
  tours_count?: number;
  logo_url?: string;
}

interface AgencyForm {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  contact_person: string;
  admin_name: string;
  admin_email: string;
  admin_password: string;
  admin_password_confirmation: string;
  logo: File | null;
}

const emptyAgencyForm: AgencyForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: '',
  contact_person: '',
  admin_name: '',
  admin_email: '',
  admin_password: '',
  admin_password_confirmation: '',
  logo: null,
};

export default function AgenciesPage() {
  const router = useRouter();
  const { canAccess, isLoading: permissionsLoading } = usePermissions();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [formData, setFormData] = useState<AgencyForm>(emptyAgencyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [passwordCreated, setPasswordCreated] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = canAccess(['sabat_admin']);

  const fetchAgencies = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get('/admin/agencies');
      const payload = response.data?.data ?? response.data ?? [];
      const list = Array.isArray(payload) ? payload : payload.items ?? [];
      setAgencies(list);
    } catch (err: any) {
      console.error('Failed to load agencies', err);
      setError(err.response?.data?.error || err.message || 'Failed to load agencies');
      setAgencies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!isAdmin) {
      router.replace('/dashboard');
      return;
    }

    void fetchAgencies();
  }, [permissionsLoading, isAdmin, router, fetchAgencies]);

  const openNewAgency = () => {
    setEditingAgency(null);
    setFormData(emptyAgencyForm);
    setFormErrors({});
    setPasswordCreated(null);
    setIsModalOpen(true);
  };

  const openEditAgency = (agency: Agency) => {
    setEditingAgency(agency);
    setFormData({
      name: agency.name,
      email: agency.email,
      phone: agency.phone ?? '',
      address: agency.address ?? '',
      city: agency.city ?? '',
      country: agency.country ?? '',
      contact_person: agency.contact_person ?? '',
      admin_name: '',
      admin_email: '',
      admin_password: '',
      admin_password_confirmation: '',
      logo: null,
    });
    setFormErrors({});
    setPasswordCreated(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAgency(null);
    setFormErrors({});
    setFormData(emptyAgencyForm);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDeleteAgency = async (agencyId: number, slug?: string) => {
    if (!window.confirm('Delete this agency? This action cannot be undone.')) return;

    const agencyIdentifier = slug ?? agencyId;

    try {
      await apiClient.delete(`/admin/agencies/${agencyIdentifier}`);
      await fetchAgencies();
    } catch (err: any) {
      alert('Failed to delete agency: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setFormData((prev) => ({ ...prev, logo: file }));
  };

  const saveAgency = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFormErrors({});
    setPasswordCreated(null);

    try {
      const formPayload = new FormData();
      formPayload.append('name', formData.name);
      formPayload.append('email', formData.email);
      formPayload.append('phone', formData.phone);
      formPayload.append('address', formData.address);
      formPayload.append('city', formData.city);
      formPayload.append('country', formData.country);
      formPayload.append('contact_person', formData.contact_person);

      if (!editingAgency) {
        formPayload.append('admin_name', formData.admin_name);
        formPayload.append('admin_email', formData.admin_email);
        if (formData.admin_password) {
          formPayload.append('admin_password', formData.admin_password);
          formPayload.append('admin_password_confirmation', formData.admin_password_confirmation);
        }
      }

      if (formData.logo) {
        formPayload.append('logo', formData.logo);
      }

      const response = editingAgency
        ? await apiClient.put(`/admin/agencies/${editingAgency.slug ?? editingAgency.id}`, formPayload)
        : await apiClient.post('/admin/agencies', formPayload);

      if (!editingAgency && response.data?.admin_password) {
        setPasswordCreated(response.data.admin_password);
      }

      await fetchAgencies();
      if (!editingAgency) {
        setFormData({ ...emptyAgencyForm, logo: null });
      }
      if (editingAgency) {
        closeModal();
      }
    } catch (err: any) {
      console.error('Failed to save agency', err);
      const backendErrors = err.response?.data?.errors;
      if (backendErrors && typeof backendErrors === 'object') {
        setFormErrors(
          Object.entries(backendErrors).reduce(
            (acc, [key, value]) => ({
              ...acc,
              [key]: Array.isArray(value) ? String(value[0]) : String(value),
            }),
            {} as Record<string, string>
          )
        );
      } else {
        setError(err.response?.data?.error || err.message || 'Unable to save agency');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAgencies = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return agencies;

    return agencies.filter((agency) => {
      return [
        agency.name,
        agency.email,
        agency.phone,
        agency.address,
        agency.city,
        agency.country,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(normalizedSearch)
        );
    });
  }, [agencies, search]);

  const displayAddress = (agency: Agency) => {
    return [agency.address, agency.city, agency.country]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-sm">
          <button
            onClick={() => router.push('/dashboard/admin')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to admin
          </button>
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-600">Agencies</p>
            <h1 className="mt-3 text-4xl font-bold text-slate-900">Agency management</h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Browse every agency, edit details, and open the agency profile page for deeper review.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search agencies"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
            <button
              onClick={openNewAgency}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700"
            >
              <Plus className="w-4 h-4" />
              Add Agency
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-8 rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <div className="flex items-center justify-between gap-4">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setError(null)}
                className="rounded-full border border-red-200 bg-white/90 p-2 text-red-500 hover:bg-red-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader className="mx-auto mb-4 h-10 w-10 animate-spin text-cyan-500" />
            <p className="text-sm text-slate-600">Loading agencies...</p>
          </div>
        ) : filteredAgencies.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center shadow-sm">
            <Building2 className="mx-auto h-12 w-12 text-slate-400" />
            <p className="mt-4 text-lg font-semibold text-slate-900">No agencies found</p>
            <p className="mt-2 text-sm text-slate-600">
              Try another search term, or add a new agency to get started.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {filteredAgencies.map((agency) => (
              <article
                key={agency.id}
                className="group cursor-pointer rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300/40 hover:shadow-md"
                onClick={() => router.push(`/dashboard/admin/agencies/${agency.slug ?? agency.id}`)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {agency.logo_url ? (
                      <img
                        src={agency.logo_url}
                        alt={`${agency.name} logo`}
                        className="h-28 w-28 rounded-2xl object-contain bg-white"
                      />
                    ) : (
                      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-700 shadow-sm">
                        <span className="text-lg font-semibold">
                          {agency.name
                            .split(' ')
                            .map((part) => part[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Agency</p>
                      <h2 className="text-2xl font-semibold text-slate-900">{agency.name}</h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openEditAgency(agency);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <Edit2 className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDeleteAgency(agency.id, agency.slug);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>

                <div className="mt-8 grid grid-cols-2 gap-4 rounded-3xl bg-slate-50 p-5 text-sm text-slate-600">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Employees</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{agency.users_count ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tours</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{agency.tours_count ?? 0}</p>
                  </div>
                </div>

                <div className="mt-7 space-y-4 text-sm text-slate-600">
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 text-cyan-500" />
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Email</p>
                      <p className="mt-1 text-base font-medium text-slate-900">{agency.email}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 text-cyan-500" />
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Phone</p>
                      <p className="mt-1 text-base font-medium text-slate-900">{agency.phone || 'No phone provided'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-cyan-500" />
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Location</p>
                      <p className="mt-1 text-base font-medium text-slate-900">{displayAddress(agency) || 'No address provided'}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-200 pt-5">
                  <div className="text-sm text-slate-500">Tap card to open the agency profile.</div>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      router.push(`/dashboard/admin/agencies/${agency.slug ?? agency.id}`);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700"
                  >
                    Open profile
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/40 px-4 py-10">
          <div className="w-full max-w-2xl rounded-[2rem] bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">
                  {editingAgency ? 'Edit Agency' : 'Add Agency'}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {editingAgency
                    ? 'Update agency details and save changes.'
                    : 'Create a new agency record for the platform.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full border border-slate-200 bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveAgency} className="mt-8 space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Name</span>
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className={`mt-2 w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none transition ${
                      formErrors.name ? 'border-red-500 ring-1 ring-red-200' : 'border-slate-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100'
                    }`}
                  />
                  {formErrors.name && <p className="mt-2 text-xs text-red-600">{formErrors.name}</p>}
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Email</span>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className={`mt-2 w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none transition ${
                      formErrors.email ? 'border-red-500 ring-1 ring-red-200' : 'border-slate-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100'
                    }`}
                  />
                  {formErrors.email && <p className="mt-2 text-xs text-red-600">{formErrors.email}</p>}
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Phone</span>
                  <input
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Contact person</span>
                  <input
                    name="contact_person"
                    value={formData.contact_person}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  />
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">City</span>
                  <input
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Country</span>
                  <input
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Address</span>
                  <input
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  />
                </label>
              </div>

              {!editingAgency && (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="block">
                      <span className="text-sm font-medium text-slate-700">Agency Admin Name</span>
                      <input
                        name="admin_name"
                        value={formData.admin_name}
                        onChange={handleChange}
                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                        placeholder="John Doe"
                      />
                    </label>

                    <label className="block">
                      <span className="text-sm font-medium text-slate-700">Agency Admin Email</span>
                      <input
                        type="email"
                        name="admin_email"
                        value={formData.admin_email}
                        onChange={handleChange}
                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                        placeholder="admin@example.com"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="block">
                      <span className="text-sm font-medium text-slate-700">Admin Password</span>
                      <input
                        type="password"
                        name="admin_password"
                        value={formData.admin_password}
                        onChange={handleChange}
                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                        placeholder="Choose a password"
                      />
                    </label>

                    <label className="block">
                      <span className="text-sm font-medium text-slate-700">Confirm Password</span>
                      <input
                        type="password"
                        name="admin_password_confirmation"
                        value={formData.admin_password_confirmation}
                        onChange={handleChange}
                        className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                        placeholder="Confirm password"
                      />
                    </label>
                  </div>
                </>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Agency Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="mt-2 w-full text-slate-900"
                  />
                  {formData.logo && (
                    <p className="mt-2 text-sm text-slate-500">Selected file: {formData.logo.name}</p>
                  )}
                </label>

                {!editingAgency && (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-700">Account</p>
                    <p className="mt-2 text-sm text-slate-500">An agency admin account will be created automatically. Enter a password here, or leave it blank to generate one. The password is shown once after creation.</p>
                  </div>
                )}
              </div>

              {passwordCreated && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                  <p className="text-sm font-semibold">Agency admin account created</p>
                  <p className="mt-2 text-sm">Email: {formData.admin_email || formData.email}</p>
                  <p className="mt-1 text-sm">Password: <span className="font-semibold">{passwordCreated}</span></p>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-2xl border border-slate-200 bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    <Loader className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {editingAgency ? 'Save changes' : 'Create agency'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
