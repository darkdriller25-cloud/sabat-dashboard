'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { statusColor, statusLabel } from '@/lib/status-utils';
import { usePermissions } from '@/hooks/use-permissions';
import { ArrowLeft, Plus, Edit2, Trash2, Search, X, ChevronDown, Users, Tag } from 'lucide-react';

interface Employee {
  id: number;
  name: string;
  email: string;
  phone?: string;
  position?: string;
  group_name?: string;
  status?: string;
  agency_id?: number;
  agency?: { name: string };
  tour_assignments_count?: number;
  tasks_assigned_count?: number;
  active_tasks_assigned_count?: number;
  status_color?: string;
}

interface Agency {
  id: number;
  name: string;
}

interface EmployeeManagementProps {
  agencyId?: number | null;
  isAgencyPage?: boolean;
  backHref?: string;
}

export function EmployeeManagement({
  agencyId = null,
  isAgencyPage = false,
  backHref,
}: EmployeeManagementProps) {
  const router = useRouter();
  const { canAccess, isLoading, userContext } = usePermissions();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterAgency, setFilterAgency] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterAssignment, setFilterAssignment] = useState<string>('all');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    position: '',
    group_name: '',
    status: 'active',
    agency_id: userContext?.account_type === 'agency_admin' && userContext.agency_id ? userContext.agency_id.toString() : '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const predefinedStatuses = [
    { value: 'active', label: 'Active', color: '#10b981' },
    { value: 'inactive', label: 'Inactive', color: '#ef4444' },
    { value: 'pending', label: 'Pending', color: '#f59e0b' },
  ];
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusModalEmployee, setStatusModalEmployee] = useState<Employee | null>(null);
  const [statusModalSelection, setStatusModalSelection] = useState('active');
  const [statusModalCustom, setStatusModalCustom] = useState('');
  const [statusModalColor, setStatusModalColor] = useState('#10b981');
  const [statusModalSaving, setStatusModalSaving] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    
    if (!canAccess(['sabat_admin', 'agency_admin'])) {
      router.push('/dashboard');
      return;
    }
    fetchAgencies();
  }, [isLoading, canAccess, router]);

  useEffect(() => {
    if (isLoading) return;
    if (!canAccess(['sabat_admin', 'agency_admin'])) return;

    fetchEmployees();
  }, [isLoading, canAccess, userContext?.agency_id, agencyId, filterAgency, filterStatus, filterAssignment, searchTerm]);

  useEffect(() => {
    const agencyIdString = agencyId ? String(agencyId) : userContext?.account_type === 'agency_admin' && userContext.agency_id ? String(userContext.agency_id) : '';
    if (agencyIdString) {
      setFormData((prev) => ({
        ...prev,
        agency_id: agencyIdString,
      }));
    }
  }, [agencyId, userContext]);

  useEffect(() => {
    const password = formData.password;
    const lengthScore = Math.min(password.length, 8) * 10;
    const varietyScore = ['[0-9]', '[a-z]', '[A-Z]', '[^a-zA-Z0-9]'].reduce((score, pattern) => (
      score + (new RegExp(pattern).test(password) ? 15 : 0)
    ), 0);
    setPasswordStrength(Math.min(100, lengthScore + varietyScore));
  }, [formData.password]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('per_page', '100');

      if (searchTerm) {
        params.append('search', searchTerm);
      }

      if (filterStatus) {
        params.append('status', filterStatus);
      }

      if (filterAssignment === 'assigned') {
        params.append('assigned', 'true');
      } else if (filterAssignment === 'unassigned') {
        params.append('assigned', 'false');
      }

      const agencyScope = agencyId ?? (userContext?.account_type === 'agency_admin' ? userContext.agency_id : null);
      if (agencyScope) {
        params.append('agency_id', String(agencyScope));
      } else if (filterAgency) {
        params.append('agency_id', filterAgency.toString());
      }

      const response = await apiClient.get(`/employees?${params.toString()}`);
      const empData = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setEmployees(empData);
    } catch (error: any) {
      console.error('Failed to fetch employees:', error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAgencies = async () => {
    if (agencyId) {
      return;
    }

    try {
      const response = await apiClient.get('/admin/agencies');
      setAgencies(response.data);
    } catch (error: any) {
      console.error('Failed to fetch agencies:', error);
    }
  };

  const normalizeApiErrors = (payload: any): Record<string, string> => {
    if (!payload || typeof payload !== 'object') {
      return { general: String(payload) };
    }

    const normalized: Record<string, string> = {};
    for (const key of Object.keys(payload)) {
      const value = payload[key];
      if (Array.isArray(value)) {
        normalized[key] = value.join(' ');
      } else if (typeof value === 'object' && value !== null) {
        normalized[key] = JSON.stringify(value);
      } else {
        normalized[key] = String(value);
      }
    }

    return normalized;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!editingId && formData.password !== formData.confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match' });
      return;
    }

    if (!editingId && passwordStrength < 40) {
      setErrors({ password: 'Password is too weak' });
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        position: formData.position,
        group_name: formData.group_name,
        status: formData.status,
        agency_id: formData.agency_id || (userContext?.account_type === 'agency_admin' ? userContext.agency_id?.toString() : ''),
      };

      if (editingId) {
        await apiClient.put(`/employees/${editingId}`, payload);
      } else {
        await apiClient.post('/employees', {
          ...payload,
          password: formData.password,
        });
      }

      resetForm();
      fetchEmployees();
    } catch (error: any) {
      const apiErrorData = error?.response?.data || error?.data || { message: error?.message || 'Failed to save employee' };
      const errorPayload = apiErrorData.errors || apiErrorData;
      setErrors(normalizeApiErrors(errorPayload));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;

    // Schedule a pending delete with undo capability
    const expiresAt = Date.now() + 6000; // 6s to undo
    const pending = { id, expiresAt };
    try {
      sessionStorage.setItem('pendingEmployeeDelete', JSON.stringify(pending));
      setPendingDelete(pending);
      // Start a timeout to finalize the deletion
      setTimeout(async () => {
        const stored = sessionStorage.getItem('pendingEmployeeDelete');
        if (!stored) return; // user undid
        const parsed = JSON.parse(stored);
        if (parsed.id !== id) return;
        try {
          await apiClient.delete(`/employees/${id}`);
        } catch (err) {
          console.error('Failed to delete employee:', err);
        } finally {
          sessionStorage.removeItem('pendingEmployeeDelete');
          setPendingDelete(null);
          fetchEmployees();
        }
      }, 6000);
    } catch (error: any) {
      console.error('Failed to schedule delete:', error);
    }
  };

  const [pendingDelete, setPendingDelete] = useState<{ id: number; expiresAt: number } | null>(null);

  // When component mounts, read pending delete (if any) and if present start refresh/countdown
  useEffect(() => {
    const stored = sessionStorage.getItem('pendingEmployeeDelete');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed?.id && parsed?.expiresAt) {
          setPendingDelete(parsed);
          // ensure finalization will happen in this instance if it's still pending
          const msLeft = parsed.expiresAt - Date.now();
          if (msLeft > 0) {
            setTimeout(async () => {
              const check = sessionStorage.getItem('pendingEmployeeDelete');
              if (!check) return;
              const p = JSON.parse(check);
              if (p.id !== parsed.id) return;
              try {
                await apiClient.delete(`/employees/${p.id}`);
              } catch (err) {
                console.error('Failed to delete employee (from mount):', err);
              } finally {
                sessionStorage.removeItem('pendingEmployeeDelete');
                setPendingDelete(null);
                fetchEmployees();
              }
            }, msLeft);
          } else {
            // Already expired — finalize now
            (async () => {
              try {
                await apiClient.delete(`/employees/${parsed.id}`);
              } catch (err) {
                console.error('Failed to delete employee (expired):', err);
              } finally {
                sessionStorage.removeItem('pendingEmployeeDelete');
                setPendingDelete(null);
                fetchEmployees();
              }
            })();
          }
        }
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const undoPendingDelete = () => {
    sessionStorage.removeItem('pendingEmployeeDelete');
    setPendingDelete(null);
  };

  const openStatusModal = (employee: Employee) => {
    const isPredefined = predefinedStatuses.some((status) => status.value === employee.status);
    setStatusModalEmployee(employee);
    setStatusModalSelection(isPredefined ? employee.status || 'active' : 'custom');
    setStatusModalCustom(isPredefined ? '' : employee.status || '');
    setStatusModalColor(employee.status_color || (employee.status === 'inactive' ? '#ef4444' : employee.status === 'pending' ? '#f59e0b' : '#10b981'));
    setStatusModalOpen(true);
  };

  const saveStatusModal = async () => {
    if (!statusModalEmployee) return;
    const updatedStatus = statusModalSelection === 'custom'
      ? statusModalCustom.trim() || statusModalEmployee.status || 'active'
      : statusModalSelection;

    setStatusModalSaving(true);
    try {
      await apiClient.put(`/employees/${statusModalEmployee.id}`, {
        status: updatedStatus,
        status_color: statusModalColor,
      });
      setStatusModalOpen(false);
      setStatusModalEmployee(null);
      fetchEmployees();
    } catch (error: any) {
      console.error('Failed to update employee status:', error);
    } finally {
      setStatusModalSaving(false);
    }
  };

  const handleEdit = (employee: Employee) => {
    setFormData({
      name: employee.name,
      email: employee.email,
      phone: employee.phone || '',
      position: employee.position || '',
      group_name: employee.group_name || '',
      status: employee.status || 'active',
      agency_id: employee.agency_id?.toString() || '',
      password: '',
      confirmPassword: '',
    });
    setEditingId(employee.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      position: '',
      group_name: '',
      status: 'active',
      agency_id: userContext?.account_type === 'agency_admin' && userContext.agency_id ? userContext.agency_id.toString() : '',
      password: '',
      confirmPassword: '',
    });
    setEditingId(null);
    setShowForm(false);
    setErrors({});
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         emp.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="employee-management-page min-h-screen p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!canAccess(['sabat_admin', 'agency_admin'])) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">You don't have permission to manage employees.</p>
      </div>
    );
  }

  return (
    <div className="employee-management-page min-h-screen p-8 bg-background text-foreground">
      <div className="max-w-6xl mx-auto">
        {backHref ? (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-3xl border border-border bg-card/90 p-4 shadow-sm">
            <button
              onClick={() => router.push(backHref)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm transition hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          </div>
        ) : null}
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">{isAgencyPage ? 'Agency employee management' : 'Employee Management'}</h1>
          <p className="text-muted-foreground">{isAgencyPage ? 'Search and review employees for your agency only.' : 'Create, manage, and assign employees to your organization'}</p>
        </div>

        {/* Controls */}
        <div className="rounded-lg shadow-sm p-6 mb-6 border border-border bg-card">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-muted-foreground w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {!agencyId && (
            <select
              value={filterAgency || ''}
              onChange={(e) => setFilterAgency(e.target.value ? parseInt(e.target.value) : null)}
              disabled={userContext?.account_type === 'agency_admin'}
              className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">All Agencies</option>
              {agencies.map(agency => (
                <option key={agency.id} value={agency.id}>{agency.name}</option>
              ))}
            </select>
          )}
          <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
            </select>
            <select
              value={filterAssignment}
              onChange={(e) => setFilterAssignment(e.target.value)}
              className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Assignments</option>
              <option value="assigned">Assigned to tour</option>
              <option value="unassigned">Not assigned</option>
            </select>

            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition"
            >
              <Plus className="w-5 h-5" />
              {isAgencyPage ? 'Add employee' : 'New Employee'}
            </button>
          </div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card rounded-lg shadow-xl max-w-md w-full border border-border text-foreground">
              <div className="flex justify-between items-center p-6 border-b border-border">
                <h2 className="text-xl font-bold text-foreground">
                  {editingId ? 'Edit Employee' : 'New Employee'}
                </h2>
                <button
                  onClick={resetForm}
                  className="p-1 hover:bg-muted rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {errors.general && (
                  <div className="p-3 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-sm">
                    {errors.general}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                  {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                  {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Agency *
                  </label>
                  {userContext?.account_type === 'agency_admin' ? (
                    <div>
                      <input
                        type="text"
                        readOnly
                        value={agencies.find((agency) => agency.id.toString() === formData.agency_id)?.name || 'Your agency'}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-muted text-foreground"
                      />
                      <input type="hidden" value={formData.agency_id} />
                    </div>
                  ) : (
                    <select
                      value={formData.agency_id}
                      onChange={(e) => setFormData({ ...formData, agency_id: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    >
                      <option value="">Select Agency</option>
                      {agencies.map(agency => (
                        <option key={agency.id} value={agency.id}>{agency.name}</option>
                      ))}
                    </select>
                  )}
                  {errors.agency_id && <p className="text-red-500 text-sm mt-1">{errors.agency_id}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Position
                  </label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="e.g., Tour Guide, Driver"
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Group
                  </label>
                  <input
                    type="text"
                    value={formData.group_name}
                    onChange={(e) => setFormData({ ...formData, group_name: e.target.value })}
                    placeholder="e.g., Management, Contractors"
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {!editingId && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Password *
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                      />
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${passwordStrength > 70 ? 'bg-emerald-500' : passwordStrength > 40 ? 'bg-amber-400' : 'bg-red-500'}`}
                          style={{ width: `${passwordStrength}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">Password strength: {passwordStrength}%</p>
                      {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Confirm password *
                      </label>
                      <input
                        type="password"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                      />
                      {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
                    </div>
                  </>
                )}
                <div className="flex flex-wrap gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center px-5 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : editingId ? 'Update Employee' : 'Create Employee'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center justify-center px-5 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Status modal */}
        {statusModalOpen && statusModalEmployee ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-xl rounded-3xl bg-card p-6 shadow-2xl border border-border text-foreground">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Update status</p>
                  <h2 className="mt-2 text-2xl font-semibold text-foreground">{statusModalEmployee.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStatusModalOpen(false);
                    setStatusModalEmployee(null);
                  }}
                  className="rounded-full p-2 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <label className="block sm:col-span-1">
                  <span className="text-sm font-medium text-foreground">Status</span>
                  <select
                    value={statusModalSelection}
                    onChange={(e) => {
                      const value = e.target.value;
                      setStatusModalSelection(value);
                      if (value !== 'custom') {
                        const selected = predefinedStatuses.find((status) => status.value === value);
                        if (selected) setStatusModalColor(selected.color);
                      }
                    }}
                    className="mt-2 w-full rounded-3xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {predefinedStatuses.map((status) => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                    <option value="custom">Custom status</option>
                  </select>
                </label>

                {statusModalSelection === 'custom' ? (
                  <label className="block sm:col-span-2">
                    <span className="text-sm font-medium text-foreground">Custom status label</span>
                    <input
                      type="text"
                      value={statusModalCustom}
                      onChange={(e) => setStatusModalCustom(e.target.value)}
                      placeholder="e.g. At Lunch, In transit"
                      className="mt-2 w-full rounded-3xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </label>
                ) : null}

                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-foreground">Status color</span>
                  <div className="mt-2 flex items-center gap-3 rounded-3xl border border-border bg-background px-4 py-3">
                    <input
                      type="color"
                      value={statusModalColor}
                      onChange={(e) => setStatusModalColor(e.target.value)}
                      className="h-12 w-12 rounded-lg border border-border"
                    />
                    <input
                      type="text"
                      value={statusModalColor}
                      onChange={(e) => setStatusModalColor(e.target.value)}
                      className="w-full rounded-3xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="#10b981"
                    />
                  </div>
                </label>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={saveStatusModal}
                  disabled={statusModalSaving}
                  className="rounded-3xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
                >
                  {statusModalSaving ? 'Saving…' : 'Save status'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusModalOpen(false);
                    setStatusModalEmployee(null);
                  }}
                  className="rounded-3xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-muted-foreground mt-2">Loading employees...</p>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-muted-foreground">No employees found. Create one to get started!</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredEmployees.map(employee => (
                <article
                  key={employee.id}
                  onClick={() => router.push(`/dashboard/admin/employees/${employee.id}/tasks`)}
                  className="relative group cursor-pointer rounded-3xl border border-border bg-card p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Employee ID</p>
                      <p className="mt-2 text-lg font-semibold text-slate-900">#{employee.id}</p>
                    </div>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-wrap gap-2 items-center">
                          <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">{employee.position || 'Staff'}</span>
                          <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: statusColor(employee.status, employee.status_color), color: employee.status_color ? '#111827' : undefined }}>{statusLabel(employee.status)}</span>
                          {employee.agency?.name ? (
                            <span className="rounded-full bg-background/70 px-2 py-0.5 text-xs font-medium text-foreground border border-border">{employee.agency.name}</span>
                          ) : null}
                        </div>
                        {/* action icons moved to top-right */}
                      </div>
                      <div className="absolute top-4 right-4 flex items-center gap-2">
                        <button type="button" onClick={(e) => { e.stopPropagation(); openStatusModal(employee); }} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-foreground hover:bg-border" title="Change status">
                          <Tag className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); handleDelete(employee.id); }} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-rose-600 hover:bg-rose-200" title="Delete employee">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                  </div>
                  <div className="mt-6 space-y-3">
                    <div>
                      <p className="text-sm text-slate-500">Name</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{employee.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Email</p>
                      <p className="mt-1 text-sm text-slate-700">{employee.email}</p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <p className="text-sm text-slate-500">Assigned tours</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{employee.tour_assignments_count ?? 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Open tasks</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{employee.active_tasks_assigned_count ?? 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto text-sm">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        router.push(`/dashboard/admin/employees/${employee.id}`);
                      }}
                      className="rounded-full bg-primary px-3 py-2 text-primary-foreground transition hover:opacity-90"
                    >
                      View profile
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        router.push(`/dashboard/admin/employees/${employee.id}/tasks`);
                      }}
                      className="rounded-full border border-primary bg-background px-3 py-2 text-primary transition hover:bg-muted"
                    >
                      View tasks
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        {/* Undo snackbar for pending delete */}
        {pendingDelete ? (
          <div className="fixed bottom-6 right-6 z-50 w-[320px] rounded-2xl bg-primary px-4 py-3 text-primary-foreground shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Employee scheduled for deletion</p>
                <p className="text-xs text-primary-foreground/80">Undo within a few seconds to cancel</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={undoPendingDelete} className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">Undo</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default EmployeeManagement;
