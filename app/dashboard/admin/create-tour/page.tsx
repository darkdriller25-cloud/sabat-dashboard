'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { apiClient } from '@/lib/api-client';
import { useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/use-permissions';
import { ArrowLeft, Search } from 'lucide-react';
import dynamic from 'next/dynamic';
const TourLocationOverlay = dynamic(() => import('@/components/dashboard/tour-location-overlay'), { ssr: false });
import { type SelectedLocation } from '@/components/dashboard/tour-location-overlay';

interface Agency {
  id: number;
  name: string;
}

interface Tour {
  id: number;
  name: string;
  status?: string;
  agency_id?: number;
  agency?: { name?: string };
}

interface Employee {
  id: number;
  name: string;
  email: string;
  position?: string;
  phone?: string;
  group_name?: string;
}

export default function CreateTourPage() {
  const router = useRouter();
  const { userContext, isSabatAdmin, isAgencyAdmin, isLoading } = usePermissions();
  const [step, setStep] = useState(1);
  const [tourForm, setTourForm] = useState({
    name: '',
    description: '',
    location: '',
    destination_country: '',
    start_date: '',
    end_date: '',
    budget: '',
    currency: 'USD',
    itinerary: '',
  });
  const [agencyId, setAgencyId] = useState<string>(userContext?.agency_id ? String(userContext.agency_id) : '');
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [tour, setTour] = useState<Tour | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [assignedEmployees, setAssignedEmployees] = useState<Employee[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    phone: '',
    position: '',
    group_name: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employeeError, setEmployeeError] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const geoLocationPresets = [
    { id: 'new_york', label: 'New York, USA', lat: 40.7128, lng: -74.0060 },
    { id: 'paris', label: 'Paris, France', lat: 48.8566, lng: 2.3522 },
    { id: 'london', label: 'London, UK', lat: 51.5074, lng: -0.1278 },
    { id: 'dubai', label: 'Dubai, UAE', lat: 25.2048, lng: 55.2708 },
    { id: 'tokyo', label: 'Tokyo, Japan', lat: 35.6762, lng: 139.6503 },
  ];
  const [tourLocationSelection, setTourLocationSelection] = useState<SelectedLocation | null>(null);

  const findGeoPreset = (text?: string) => {
    if (!text) return null;
    const normalized = text.toLowerCase();
    return geoLocationPresets.find((preset) => normalized.includes(preset.label.split(',')[0].toLowerCase())) ?? null;
  };

  const handleLocationChange = (value: string) => {
    setTourForm({ ...tourForm, location: value });
    setTourLocationSelection(findGeoPreset(value));
  };

  const canAccess = isSabatAdmin() || isAgencyAdmin();

  useEffect(() => {
    if (isLoading) return;
    if (!canAccess) return;

    if (isAgencyAdmin() && userContext?.agency_id) {
      setAgencyId(String(userContext.agency_id));
    }

    if (isSabatAdmin()) {
      void fetchAgencies();
    }
  }, [isLoading, canAccess, isSabatAdmin, isAgencyAdmin, userContext?.agency_id]);

  useEffect(() => {
    if (!tour || !agencyId) return;
    void fetchEmployees(employeeSearch);
    void fetchAssignedEmployees(tour.id);
  }, [tour, agencyId]);

  const selectedAgency = useMemo(() => {
    if (isAgencyAdmin()) {
      return {
        id: userContext?.agency_id ?? 0,
        name: 'Your agency',
      };
    }

    return agencies.find((agency) => String(agency.id) === agencyId) ?? null;
  }, [agencies, agencyId, isAgencyAdmin, userContext]);

  const fetchAgencies = async () => {
    try {
      const response = await apiClient.get('/admin/agencies');
      const payload = Array.isArray(response.data) ? response.data : response.data?.data ?? [];
      setAgencies(payload);
    } catch (err: any) {
      console.error('Failed to load agencies', err);
      setError('Unable to load agencies. Please try again later.');
    }
  };

  const fetchEmployees = async (query = '') => {
    if (!agencyId && !userContext?.agency_id) return;
    setSearchLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('per_page', '50');
      params.append('agency_id', String(isAgencyAdmin() ? userContext?.agency_id : agencyId));

      if (query) {
        params.append('search', query);
      }

      const response = await apiClient.get(`/employees?${params.toString()}`);
      const payload = Array.isArray(response.data) ? response.data : response.data?.data ?? [];
      setEmployees(payload);
    } catch (err) {
      console.error('Failed to load employees', err);
      setEmployees([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const fetchAssignedEmployees = async (tourId: number) => {
    try {
      const response = await apiClient.get(`/tours/${tourId}/employees`);
      const payload = Array.isArray(response.data) ? response.data : response.data?.data ?? [];
      setAssignedEmployees(payload.map((assignment: any) => assignment.user || assignment));
    } catch (err) {
      console.error('Failed to load assigned employees', err);
      setAssignedEmployees([]);
    }
  };

  const validateDetails = () => {
    if (
      !tourForm.name.trim() ||
      !tourForm.location.trim() ||
      !tourForm.destination_country.trim() ||
      !tourForm.start_date ||
      !tourForm.end_date ||
      !tourForm.budget.trim()
    ) {
      setError('Please complete the required tour details before continuing.');
      return false;
    }

    if (new Date(tourForm.start_date) > new Date(tourForm.end_date)) {
      setError('End date must come after the start date.');
      return false;
    }

    setError(null);
    return true;
  };

  const handleStepOneContinue = () => {
    if (!validateDetails()) return;
    setStep(2);
  };

  const handleCreateTour = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();

    if (!agencyId && !isAgencyAdmin()) {
      setError('Please choose an agency for this tour.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        ...tourForm,
        budget: Number(tourForm.budget),
        currency: tourForm.currency,
        agency_id: isAgencyAdmin() ? userContext?.agency_id : Number(agencyId),
        status: isAgencyAdmin() ? 'pending_approval' : 'active',
      };

      const response = tour?.id
        ? await apiClient.put(`/tours/${tour.id}`, payload)
        : await apiClient.post('/tours', payload);

      const createdTour = response.data?.data ?? response.data;
      setTour(createdTour);
      setStep(3);
      await fetchAssignedEmployees(createdTour.id);
      await fetchEmployees(employeeSearch);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to save tour. Please check the fields and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignEmployee = async (employeeId: number) => {
    if (!tour) return;
    setAssignmentLoading(true);
    setError(null);

    try {
      await apiClient.post(`/tours/${tour.id}/employees`, {
        user_id: employeeId,
        status: 'registered',
      });
      await fetchAssignedEmployees(tour.id);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to assign employee to tour.');
    } finally {
      setAssignmentLoading(false);
    }
  };

  const handleCreateEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmployeeError(null);

    if (!employeeForm.name.trim() || !employeeForm.email.trim() || !employeeForm.password.trim()) {
      setEmployeeError('Name, email, and password are required.');
      return;
    }

    try {
      setSavingEmployee(true);
      const payload = {
        name: employeeForm.name,
        email: employeeForm.email,
        phone: employeeForm.phone,
        position: employeeForm.position,
        group_name: employeeForm.group_name,
        agency_id: isAgencyAdmin() ? userContext?.agency_id : Number(agencyId),
        password: employeeForm.password,
      };

      const response = await apiClient.post('/employees', payload);
      const createdEmployee = response.data?.data ?? response.data;

      if (tour) {
        await apiClient.post(`/tours/${tour.id}/employees`, {
          user_id: createdEmployee.id,
          status: 'registered',
        });
        await fetchAssignedEmployees(tour.id);
      }

      setEmployeeForm({ name: '', email: '', phone: '', position: '', group_name: '', password: '' });
      await fetchEmployees(employeeSearch);
    } catch (err: any) {
      setEmployeeError(err.response?.data?.message || err.message || 'Unable to create employee.');
    } finally {
      setSavingEmployee(false);
    }
  };

  const assignedEmployeeIds = useMemo(
    () => new Set(assignedEmployees.map((employee) => employee.id)),
    [assignedEmployees]
  );

  if (isLoading) {
    return <div className="p-8">Loading…</div>;
  }

  if (!canAccess) {
    return (
      <div className="min-h-screen p-8">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
          <p className="text-lg font-semibold text-red-700">Unauthorized</p>
          <p className="mt-2 text-sm text-red-600">You do not have permission to create tours.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-sm">
          <button
            type="button"
            onClick={() => router.push('/dashboard/admin')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to admin
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-600">Tour setup</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">Create a new tour</h1>
            </div>
            <div className="flex items-center gap-3">
              {[1, 2, 3].map((current) => (
                <div
                  key={current}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold ${step === current ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600' : 'border-slate-200 bg-slate-100 text-slate-600'}`}
                >
                  Step {current}
                </div>
              ))}
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        ) : null}

        {step === 1 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Step 1</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Tour details</h2>
              <p className="mt-2 text-sm text-slate-600">Capture the journey name, dates, budget and itinerary information.</p>
            </div>

            <div className="grid gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Tour name</label>
                <input
                  value={tourForm.name}
                  onChange={(event) => setTourForm({ ...tourForm, name: event.target.value })}
                  placeholder="E.g. Summer Coastal Escape"
                  className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  required
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Location</label>
                  <input
                    value={tourForm.location}
                    onChange={(event) => handleLocationChange(event.target.value)}
                    placeholder="E.g. New York, USA"
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    required
                  />
                  <div className="mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <TourLocationOverlay
                      currentLocation={tourLocationSelection}
                      onSelect={(location) => {
                        setTourLocationSelection(location);
                        setTourForm({
                          ...tourForm,
                          location: location.label,
                        });
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Destination country</label>
                  <input
                    value={tourForm.destination_country}
                    onChange={(event) => setTourForm({ ...tourForm, destination_country: event.target.value })}
                    placeholder="E.g. Spain"
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Start date</label>
                  <input
                    type="date"
                    value={tourForm.start_date}
                    onChange={(event) => setTourForm({ ...tourForm, start_date: event.target.value })}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">End date</label>
                  <input
                    type="date"
                    value={tourForm.end_date}
                    onChange={(event) => setTourForm({ ...tourForm, end_date: event.target.value })}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Budget</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={tourForm.budget}
                    onChange={(event) => setTourForm({ ...tourForm, budget: event.target.value })}
                    placeholder="0.00"
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Currency</label>
                  <select
                    value={tourForm.currency}
                    onChange={(event) => setTourForm({ ...tourForm, currency: event.target.value })}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="AED">AED</option>
                    <option value="SAR">SAR</option>
                    <option value="IRR">IRR (Iranian Rial)</option>
                    <option value="TOM">TOM (Toman)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  value={tourForm.description}
                  onChange={(event) => setTourForm({ ...tourForm, description: event.target.value })}
                  placeholder="Summarize the tour, highlights, and experience."
                  className="mt-2 min-h-[120px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Itinerary notes</label>
                <textarea
                  value={tourForm.itinerary}
                  onChange={(event) => setTourForm({ ...tourForm, itinerary: event.target.value })}
                  placeholder="Add a brief itinerary or tour plan."
                  className="mt-2 min-h-[120px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleStepOneContinue}
                className="inline-flex items-center justify-center rounded-2xl bg-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
              >
                Continue to agency selection
              </button>
              <button
                type="button"
                onClick={() => router.push('/dashboard/admin')}
                className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Step 2</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Choose the tour agency</h2>
              <p className="mt-2 text-sm text-slate-600">Confirm which agency owns this tour before creating the assignment workspace.</p>
            </div>

            <div className="grid gap-6">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Tour name</p>
                    <p className="mt-1 text-slate-900">{tourForm.name || 'No title yet'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">Dates</p>
                    <p className="mt-1 text-slate-900">{tourForm.start_date} → {tourForm.end_date}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Agency</label>
                {isAgencyAdmin() ? (
                  <div className="mt-2 rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 text-slate-700">
                    {selectedAgency?.name || 'Your agency'}
                  </div>
                ) : (
                  <select
                    value={agencyId}
                    onChange={(event) => setAgencyId(event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    required
                  >
                    <option value="">Select agency</option>
                    {agencies.map((agency) => (
                      <option key={agency.id} value={agency.id}>
                        {agency.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Back to tour details
                </button>
                <button
                  type="button"
                  onClick={() => void handleCreateTour()}
                  disabled={loading}
                  className="inline-flex items-center justify-center rounded-2xl bg-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (tour ? 'Updating tour…' : 'Creating tour…') : tour ? 'Update tour and assign staff' : 'Create tour and assign staff'}
                </button>
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Step 3</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Create, search, and assign employees</h2>
              <p className="mt-2 text-sm text-slate-600">Build the team for this tour. New employees can be created and immediately added to the tour.</p>
            </div>

            <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-6">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Tour workspace</p>
                      <h3 className="mt-2 text-xl font-semibold text-slate-900">{tour?.name}</h3>
                      <p className="mt-1 text-sm text-slate-600">{selectedAgency?.name || 'Agency not selected'}</p>
                    </div>
                    <div className="rounded-3xl bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
                      {tour?.status?.replace(/_/g, ' ') || 'Active'}
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-700">Find employees</p>
                      <p className="mt-1 text-sm text-slate-500">Search existing staff for your agency.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchEmployees(employeeSearch)}
                      className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-700"
                    >
                      Refresh
                    </button>
                  </div>

                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <Search className="h-4 w-4 text-slate-400" />
                    <input
                      value={employeeSearch}
                      onChange={(event) => setEmployeeSearch(event.target.value)}
                      placeholder="Search by name or email"
                      className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm outline-none"
                    />
                  </div>

                  <div className="mt-6 space-y-3">
                    {searchLoading ? (
                      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Loading employees…</div>
                    ) : employees.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500">No employees currently available. Create one in the panel on the right.</div>
                    ) : (
                      <div className="space-y-3">
                        {employees.map((employee) => (
                          <div key={employee.id} className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <div className="flex flex-wrap gap-2 text-sm text-slate-600">
                                <span>{employee.email}</span>
                                {employee.group_name ? (
                                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{employee.group_name}</span>
                                ) : null}
                              </div>
                              <p className="mt-2 font-semibold text-slate-900">{employee.name}</p>
                              {employee.position ? <p className="text-sm text-slate-500">{employee.position}</p> : null}
                            </div>
                            <button
                              type="button"
                              disabled={assignmentLoading || assignedEmployeeIds.has(employee.id)}
                              onClick={() => void handleAssignEmployee(employee.id)}
                              className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${assignedEmployeeIds.has(employee.id) ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-800' : 'border border-cyan-500/30 bg-cyan-500/10 text-cyan-700 hover:bg-cyan-500/15'} ${assignmentLoading ? 'cursor-not-allowed opacity-70' : ''}`}
                            >
                              {assignedEmployeeIds.has(employee.id) ? 'Assigned' : 'Assign to tour'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-700">Assigned staff</p>
                      <p className="mt-1 text-sm text-slate-500">{assignedEmployees.length} staff assigned to this tour</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-700 border border-slate-200">{assignedEmployees.length}</span>
                  </div>

                  {assignedEmployees.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500">No employees assigned yet.</div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {assignedEmployees.map((employee) => (
                        <div key={employee.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                          <p className="font-semibold text-slate-900">{employee.name}</p>
                          <div className="mt-1 text-sm text-slate-500">
                            {employee.position ? <span>{employee.position}</span> : null}
                            {employee.group_name ? (
                              <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{employee.group_name}</span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-400">New employee</p>
                  <h3 className="mt-2 text-xl font-semibold text-slate-900">Create and assign staff</h3>
                </div>

                {employeeError ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{employeeError}</div>
                ) : null}

                <form onSubmit={handleCreateEmployee} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Full name *</label>
                    <input
                      type="text"
                      value={employeeForm.name}
                      onChange={(event) => setEmployeeForm({ ...employeeForm, name: event.target.value })}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Email *</label>
                    <input
                      type="email"
                      value={employeeForm.email}
                      onChange={(event) => setEmployeeForm({ ...employeeForm, email: event.target.value })}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                      required
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Position</label>
                      <input
                        type="text"
                        value={employeeForm.position}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, position: event.target.value })}
                        className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                        placeholder="Tour guide, driver, coordinator"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Group</label>
                      <input
                        type="text"
                        value={employeeForm.group_name}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, group_name: event.target.value })}
                        placeholder="Group (e.g. Management, Contractors, Support)"
                        className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Phone</label>
                    <input
                      type="tel"
                      value={employeeForm.phone}
                      onChange={(event) => setEmployeeForm({ ...employeeForm, phone: event.target.value })}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">Temporary password *</label>
                    <input
                      type="password"
                      value={employeeForm.password}
                      onChange={(event) => setEmployeeForm({ ...employeeForm, password: event.target.value })}
                      className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                      required
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 pt-4">
                    <button
                      type="submit"
                      disabled={savingEmployee}
                      className="inline-flex items-center justify-center rounded-2xl bg-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingEmployee ? 'Creating…' : 'Create employee and assign'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmployeeForm({ name: '', email: '', phone: '', position: '', group_name: '', password: '' })}
                      className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Clear form
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => router.push('/dashboard/admin/tours')}
                className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Finish and view tours
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-2xl bg-slate-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-900"
              >
                Edit tour details
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
