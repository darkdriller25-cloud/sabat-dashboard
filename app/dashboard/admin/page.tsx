'use client';

import { usePermissions } from '@/hooks/use-permissions';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import TourDetailsView from '@/components/dashboard/tour-details-view';
import ThemeSelector from '@/components/theme-selector';
import {
  Building2,
  Users,
  MapPin,
  AlertCircle,
  Plus,
  DollarSign,
  Bell,
  Loader,
  Mail,
  Phone,
  Briefcase,
  MessageSquare,
  ChevronRight,
} from 'lucide-react';
import ActivityLogWidget from '@/components/dashboard/activity-log-widget';
import ProfileQuickAccess from '@/components/dashboard/profile-quick-access';

export default function AdminDashboard() {
  const { isSabatAdmin } = usePermissions();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [tours, setTours] = useState<any[]>([]);
  const [agencies, setAgencies] = useState<any[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<number | null>(null);
  const [selectedAgencyId, setSelectedAgencyId] = useState<number | null>(null);
  const [agencyEmployees, setAgencyEmployees] = useState<any[]>([]);
  const [selectedAgencyEmployeeId, setSelectedAgencyEmployeeId] = useState<number | null>(null);
  const [agencyEmployeeProfile, setAgencyEmployeeProfile] = useState<any>(null);
  const [agencyEmployeeProfileLoading, setAgencyEmployeeProfileLoading] = useState(false);
  const [agencyEmployeeMessage, setAgencyEmployeeMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [supportCount, setSupportCount] = useState<number | null>(0);
  const [supportLoading, setSupportLoading] = useState<boolean>(false);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [consultationRequests, setConsultationRequests] = useState<any[]>([]);
  const [consultationsLoading, setConsultationsLoading] = useState<boolean>(false);
  const [consultationsError, setConsultationsError] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState<boolean>(false);
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [staffCount, setStaffCount] = useState<number | null>(null);
  const [hotelsCount, setHotelsCount] = useState<number | null>(null);

  useEffect(() => {
    void fetchTours();
    void fetchAgencies();
    void fetchSupportCount();
    void fetchApprovals();
    void fetchConsultationRequests();
    void fetchUnreadNotifications();
    void fetchNotifications();
    void fetchEmployeeCount();
    void fetchHotelsCount();
  }, []);

  useEffect(() => {
    if (!selectedAgencyId) {
      setAgencyEmployees([]);
      setSelectedAgencyEmployeeId(null);
      setAgencyEmployeeProfile(null);
      return;
    }

    void fetchAgencyEmployees(selectedAgencyId);
  }, [selectedAgencyId]);

  const fetchAgencies = async () => {
    try {
      const response = await apiClient.get('/admin/agencies');
      setAgencies(response.data || []);
    } catch (err: any) {
      console.error('Error fetching agencies:', err);
      setAgencies([]);
    }
  };

  const fetchUnreadNotifications = async () => {
    try {
      const res = await apiClient.get('/notifications');
      const list = res.data || [];
      const unread = (list || []).filter((n: any) => !n.read).length;
      setUnreadNotifications(unread);
    } catch (err) {
      setUnreadNotifications(0);
    }
  };

  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true);
      const res = await apiClient.get('/notifications?per_page=5');
      const list = res.data || res.data?.data || [];
      const items = Array.isArray(list) ? list : list.data || list.items || [];
      setNotifications(Array.isArray(items) ? items : []);
    } catch (err) {
      setNotifications([]);
    } finally {
      setNotificationsLoading(false);
    }
  };

  const fetchTours = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get('/tours');
      const toursPayload = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
        ? response.data.data
        : [];
      setTours(toursPayload);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load tours');
      console.error('Error fetching tours:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAgencyEmployees = async (agencyId: number) => {
    try {
      const response = await apiClient.get(`/employees?agency_id=${agencyId}&per_page=100`);
      setAgencyEmployees(Array.isArray(response.data) ? response.data : response.data?.data || []);
    } catch (err) {
      console.error('Error fetching agency employees:', err);
      setAgencyEmployees([]);
    }
  };

  const fetchEmployeeCount = async () => {
    try {
      const response = await apiClient.get('/employees?per_page=1');
      const total = Number(
        response.data?.pagination?.total ??
        response.pagination?.total ??
        response.data?.data?.pagination?.total ??
        response.data?.data?.length ??
        response.data?.length ??
        0
      );
      setStaffCount(Number.isNaN(total) ? null : total);
    } catch (err) {
      console.error('Error fetching staff count:', err);
      setStaffCount(null);
    }
  };

  const fetchSupportCount = async () => {
    try {
      setSupportLoading(true);
      // Attempt common support endpoint; backend may not have this yet.
      const response = await apiClient.get('/support/tickets');
      // Support API shape may be different; attempt to derive a length
      const data = response.data || response.data?.data || [];
      setSupportCount(Array.isArray(data) ? data.length : Number(data?.total || 0));
    } catch (err) {
      // If endpoint missing, mark as null to indicate stubbed/missing
      setSupportCount(null);
    } finally {
      setSupportLoading(false);
    }
  };

  const fetchHotelsCount = async () => {
    try {
      const response = await apiClient.get('/admin/hotels');
      const payload = response.data?.data ?? response.data ?? [];
      const hotelsList = Array.isArray(payload) ? payload : payload.items ?? [];
      setHotelsCount(hotelsList.length);
    } catch (err) {
      setHotelsCount(null);
    }
  };

  const fetchApprovals = async () => {
    try {
      const res = await apiClient.get('/admin/approvals?status=pending');
      const data = res.data || res.data?.data || [];
      // Try to resolve refs when backend returns nested data
      setApprovals(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      console.error('Error loading approvals', err);
      setApprovals([]);
    }
  };

  const fetchConsultationRequests = async () => {
    try {
      setConsultationsLoading(true);
      setConsultationsError(null);
      const res = await apiClient.get('/admin/consultation-requests');
      const responseData = Array.isArray(res) ? res : res.data || res.data?.data || [];
      setConsultationRequests(Array.isArray(responseData) ? responseData : responseData.items || []);
    } catch (err: any) {
      console.error('Error loading consultation requests', err);
      setConsultationsError(err?.response?.data?.message || err?.message || 'Failed to load consultation requests');
      setConsultationRequests([]);
    } finally {
      setConsultationsLoading(false);
    }
  };

  const loadAgencyEmployeeProfile = async (employeeId: number) => {
    try {
      setAgencyEmployeeProfileLoading(true);
      const response = await apiClient.get(`/employees/${employeeId}`);
      setAgencyEmployeeProfile(response.data || null);
      setSelectedAgencyEmployeeId(employeeId);
    } catch (err) {
      console.error('Error loading employee profile:', err);
    } finally {
      setAgencyEmployeeProfileLoading(false);
    }
  };

  const handleSendAgencyEmployeeMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!agencyEmployeeMessage.trim() || !selectedAgencyEmployeeId || !selectedTourId) return;

    try {
      await apiClient.post(`/tours/${selectedTourId}/messages`, {
        message: `Message for ${agencyEmployeeProfile?.name || 'employee'}: ${agencyEmployeeMessage}`,
      });
      setAgencyEmployeeMessage('');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not send message');
    }
  };

  const handleApproveTour = async (tourId: number) => {
    try {
      await apiClient.put(`/tours/${tourId}`, { status: 'approved' });
      await fetchTours();
      await fetchApprovals();
    } catch (err: any) {
      alert('Error approving tour: ' + err.response?.data?.message);
    }
  };

  const handleRejectTour = async (tourId: number) => {
    try {
      await apiClient.put(`/tours/${tourId}`, { status: 'cancelled' });
      await fetchTours();
    } catch (err: any) {
      alert('Error rejecting tour: ' + err.response?.data?.message);
    }
  };

  const pendingRequests = tours.filter((tour) => tour.status === 'pending_approval');
  const liveTourCount = tours.filter((tour) => tour.status === 'active' || tour.status === 'approved').length;
  const selectedAgency = useMemo(() => agencies.find((agency) => agency.id === selectedAgencyId) || null, [agencies, selectedAgencyId]);
  const agencyTours = useMemo(() => tours.filter((tour) => tour.agency_id === selectedAgencyId), [tours, selectedAgencyId]);
  const activeAgencyTourId = selectedTourId ?? agencyTours[0]?.id ?? null;

  // Card values used for the 8-card Overview grid
  const agenciesCount = agencies.length;
  const toursCount = liveTourCount;
  const staffCountDisplay = staffCount === null ? '…' : String(staffCount);
  const supportCountDisplay = supportLoading ? '…' : (supportCount === null ? 'N/A' : String(supportCount));
  const hotelsCountDisplay = hotelsCount === null ? '…' : String(hotelsCount);

  if (!isSabatAdmin()) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Unauthorized Access</h1>
          <p className="text-muted-foreground">You don&apos;t have permission to access this dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(167,139,250,0.16),_transparent_30%)] bg-background">
      <div className="border-b border-foreground/10 bg-background/70 backdrop-blur-xl sticky top-0 z-40">
        <div className="px-8 py-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">Operations Center</p>
            <h1 className="text-3xl font-bold text-foreground">Admin Workstation</h1>
            <p className="text-sm text-muted-foreground mt-1">Agency profiles, tour hubs, employee access, and approvals all in one place.</p>
          </div>
          <div className="flex items-center gap-4">
            <ProfileQuickAccess />
            <ThemeSelector />
            <div className="relative">
              <button
                onClick={() => setShowNotificationsPanel((prev) => !prev)}
                className="p-2 hover:bg-foreground/5 rounded-xl transition-colors relative border border-foreground/10"
              >
                <Bell className="w-5 h-5 text-foreground/70" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-4 text-xs leading-4 bg-red-500 text-white rounded-full flex items-center justify-center px-1">{unreadNotifications}</span>
                )}
              </button>

            {showNotificationsPanel && (
              <div className="absolute right-0 top-full mt-3 w-[320px] rounded-[1.5rem] border border-foreground/10 bg-background/95 shadow-2xl backdrop-blur-xl z-50 overflow-hidden">
                <div className="px-4 py-4 border-b border-foreground/10">
                  <p className="text-sm font-semibold text-foreground">Notifications</p>
                  <p className="text-xs text-muted-foreground mt-1">Latest updates from your admin workspace.</p>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notificationsLoading ? (
                    <div className="p-4 text-sm text-muted-foreground">Loading notifications…</div>
                  ) : notifications.length === 0 ? (
                    <div className="p-4 text-sm text-muted-foreground">No new notifications.</div>
                  ) : (
                    notifications.map((notification) => (
                      <div key={notification.id || notification.uuid || Math.random()} className="px-4 py-3 border-b border-foreground/10 last:border-b-0 hover:bg-foreground/5 transition">
                        <p className="text-sm font-medium text-foreground">{notification.title || notification.message || 'Notification'}</p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{notification.body || notification.details || notification.message || ''}</p>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400 mt-2">{new Date(notification.created_at || notification.createdAt || Date.now()).toLocaleString()}</p>
                      </div>
                    ))
                  )}
                </div>
                <a href="/dashboard/notifications" className="block px-4 py-3 text-sm text-cyan-500 hover:bg-foreground/5 text-right">View all notifications</a>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-foreground/10 bg-background/60 backdrop-blur-xl sticky top-20 z-30 px-8 flex items-center justify-between">
        <div className="flex gap-10 overflow-x-auto flex-1">
          {[
            { id: 'overview', label: 'Overview', action: () => setActiveTab('overview'), disabled: false },
            { id: 'consultations', label: 'Consultations', action: () => setActiveTab('consultations'), disabled: false },
            { id: 'hotels', label: 'Hotels', action: () => router.push('/dashboard/admin/hotels'), disabled: false },
            { id: 'metrics', label: 'Metrics (coming soon)', action: () => {}, disabled: true },
            { id: 'finances', label: 'Finances (coming soon)', action: () => {}, disabled: true },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={tab.disabled ? undefined : tab.action}
              disabled={tab.disabled}
              className={`py-4 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${activeTab === tab.id ? 'border-cyan-500 text-cyan-400' : tab.disabled ? 'border-transparent text-muted-foreground opacity-50 cursor-not-allowed' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 ml-auto">
          <a href="/dashboard/admin/create-tour">
            <button className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-xl hover:border-cyan-500/50 transition flex items-center gap-2 whitespace-nowrap">
              <Plus className="w-4 h-4" />
              New Tour
            </button>
          </a>
        </div>
      </div>

      <div className="p-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid xl:grid-cols-[1.2fr_0.8fr] gap-6">
              <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Command view</p>
                    <h2 className="text-2xl font-semibold text-foreground">Everything critical is now actionable.</h2>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">{liveTourCount} live journeys</div>
                </div>
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 mt-6">
                  <button
                    onClick={() => router.push('/dashboard/admin/agencies')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-500/10 text-cyan-600 transition duration-300 group-hover:bg-cyan-500/20">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-600">Agencies</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{agenciesCount}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Connected agency networks driving tour rollouts and partner growth.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-cyan-600">
                      <span>Open agency hub</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/admin/tours')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 transition duration-300 group-hover:bg-emerald-500/20">
                        <MapPin className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Tours</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{toursCount}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Live journeys and approved itineraries are easy to track from here.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-emerald-600">
                      <span>Open tour workspace</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/admin/hotels')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-500/10 text-sky-600 transition duration-300 group-hover:bg-sky-500/20">
                        <MapPin className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-600">Hotels</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{hotelsCount === null ? '—' : hotelsCount}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Accommodation partners and room options for tour stays.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-sky-600">
                      <span>Open hotel workspace</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab('consultations')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-500/10 text-sky-600 transition duration-300 group-hover:bg-sky-500/20">
                        <Mail className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-600">Consultations</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{consultationRequests.length}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">New inbound consultation requests submitted from the landing page.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-sky-600">
                      <span>Review requests</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/admin/employees')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-500/10 text-orange-600 transition duration-300 group-hover:bg-orange-500/20">
                        <Users className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">Staff</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{staffCountDisplay}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Team strength, access levels, and staff composition all in one card.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-orange-600">
                      <span>Review team</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/messages')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-purple-500/10 text-purple-600 transition duration-300 group-hover:bg-purple-500/20">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-purple-600">Support</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{supportCountDisplay}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Messages and ticket counts to keep support response fast.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-purple-600">
                      <span>Open support</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/events')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-500/10 text-sky-600 transition duration-300 group-hover:bg-sky-500/20">
                        <Bell className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-600">Events</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">—</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Scheduled and recent event activity for your admin operations.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-sky-600">
                      <span>View events</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
                <p className="text-sm text-muted-foreground">Approval queue</p>
                <div className="mt-4 space-y-3">
                  {approvals.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-foreground/15 p-4 text-sm text-muted-foreground">No approvals waiting.</div>
                  ) : approvals.slice(0, 3).map((req) => (
                    <div key={req.id} className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground">{req.type === 'tour' ? (req.ref?.name || `Tour #${req.ref_id}`) : `${req.type}`}</p>
                        <div className="flex gap-2">
                          <button onClick={async () => { try { await apiClient.post(`/admin/approvals/${req.id}/approve`); await fetchApprovals(); await fetchTours(); } catch (e: any) { alert('Approve failed: ' + (e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Unknown error')); } }} className="text-sm text-emerald-400">Approve</button>
                          <button onClick={async () => { try { await apiClient.post(`/admin/approvals/${req.id}/reject`); await fetchApprovals(); await fetchTours(); } catch (e: any) { alert('Reject failed: ' + (e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Unknown error')); } }} className="text-sm text-red-400">Reject</button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{req.requester?.name || 'Requester'} — {req.requester?.agency?.name || ''}</p>
                    </div>
                  ))}
                </div>
              </div>
              <ActivityLogWidget />
            </div>

          </div>
        )}

        {activeTab === 'consultations' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Consultation requests</p>
                <h2 className="text-2xl font-bold text-foreground">Landing page inquiries</h2>
              </div>
              <button
                onClick={fetchConsultationRequests}
                className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-xl hover:border-cyan-500/50 transition-all"
              >
                Refresh
              </button>
            </div>

            {consultationsLoading ? (
              <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-12 text-center">
                <Loader className="w-8 h-8 animate-spin mx-auto text-cyan-400 mb-2" />
                <p className="text-muted-foreground">Loading consultation requests...</p>
              </div>
            ) : consultationsError ? (
              <div className="rounded-3xl border border-foreground/10 bg-white/80 p-6 text-sm text-red-500">
                {consultationsError}
              </div>
            ) : consultationRequests.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-foreground/15 p-8 text-sm text-muted-foreground">No consultation requests have been received yet.</div>
            ) : (
              <div className="grid gap-4">
                {consultationRequests.map((request) => (
                  <div key={request.id} className="rounded-3xl border border-foreground/10 bg-background/80 p-6 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">{request.organization_name}</p>
                        <h3 className="text-lg font-semibold text-foreground">{request.contact_person} • {request.email}</h3>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${request.status === 'new' ? 'bg-cyan-500/10 text-cyan-500' : request.status === 'reviewed' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-500'}`}>
                          {request.status?.toUpperCase()}
                        </span>
                        <p className="text-xs text-muted-foreground mt-2">{new Date(request.created_at || request.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3 mt-5 text-sm text-muted-foreground">
                      <div>
                        <p className="font-medium text-foreground">Phone</p>
                        <p>{request.phone || '—'}</p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Service interest</p>
                        <p>{request.service_interest || '—'}</p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Message</p>
                        <p className="line-clamp-3">{request.message || 'No message provided.'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'tours' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Tour workspace</p>
                <h2 className="text-2xl font-bold text-foreground">All tours</h2>
              </div>
              <a href="/dashboard/admin/create-tour">
                <button className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-xl hover:border-cyan-500/50 transition-all flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  New Tour
                </button>
              </a>
            </div>

            {loading ? (
              <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-12 text-center">
                <Loader className="w-8 h-8 animate-spin mx-auto text-cyan-400 mb-2" />
                <p className="text-muted-foreground">Loading tours...</p>
              </div>
            ) : (
              <div className="grid xl:grid-cols-2 gap-6">
                {tours.map((tour) => (
                  <div key={tour.id} className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-foreground text-lg">{tour.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{tour.agency?.name || 'Unassigned agency'}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${tour.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : tour.status === 'pending_approval' ? 'bg-yellow-500/20 text-yellow-400' : tour.status === 'approved' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-500/20 text-gray-400'}`}>
                        {tour.status?.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                      <div className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
                        <p className="text-xs uppercase tracking-[0.2em]">Location</p>
                        <p className="mt-2 font-medium text-foreground">{tour.location}</p>
                      </div>
                      <div className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
                        <p className="text-xs uppercase tracking-[0.2em]">Staff</p>
                        <p className="mt-2 font-medium text-foreground">{tour.employees?.length || 0} assigned</p>
                      </div>
                    </div>
                    <div className="mt-6 flex justify-between items-center">
                      <p className="text-sm text-muted-foreground">Budget: ${(tour.budget || 0).toLocaleString()}</p>
                      <button onClick={() => router.push('/dashboard/admin/agencies')} className="px-3 py-2 rounded-xl border border-cyan-500/30 bg-cyan-500/20 text-cyan-400 text-sm">Open hub</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
