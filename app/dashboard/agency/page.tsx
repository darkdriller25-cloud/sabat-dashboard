'use client';

import { usePermissions } from '@/hooks/use-permissions';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import ActivityLogWidget from '@/components/dashboard/activity-log-widget';
import ThemeSelector from '@/components/theme-selector';
import ProfileQuickAccess from '@/components/dashboard/profile-quick-access';
import {
  Building2,
  MapPin,
  Users,
  MessageSquare,
  Bell,
  Plus,
  Search,
  UserPlus,
  CheckCircle2,
  Send,
  Loader,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';

export default function AgencyDashboard() {
  const { isAgencyAdmin, userContext } = usePermissions();
  const router = useRouter();
  const [tours, setTours] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<number | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [supportCount, setSupportCount] = useState<number | null>(null);
  const [eventsCount, setEventsCount] = useState<number | null>(null);
  const [tourEmployees, setTourEmployees] = useState<any[]>([]);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', assigned_to_id: '' });
  const [employeeForm, setEmployeeForm] = useState({ name: '', email: '', phone: '', position: '', group_name: '', password: '' });
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeeSearchResults, setEmployeeSearchResults] = useState<any[]>([]);
  const [searchingEmployees, setSearchingEmployees] = useState(false);
  const [assigningEmployeeId, setAssigningEmployeeId] = useState<number | null>(null);
  const [assignmentMessage, setAssignmentMessage] = useState<string | null>(null);
  const [agency, setAgency] = useState<any | null>(null);

  const extractArray = (payload: any): any[] => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.items)) return payload.items;
    return [];
  };

  useEffect(() => {
    if (!userContext?.agency_id) return;
    void fetchAgencyData();
  }, [userContext?.agency_id]);

  useEffect(() => {
    if (!userContext?.agency_id) return;
    void fetchSupportCount();
  }, [userContext?.agency_id]);

  useEffect(() => {
    if (!selectedTourId) return;
    void Promise.all([fetchTourDetails(selectedTourId), fetchTourEmployees(selectedTourId)]);
  }, [selectedTourId]);

  const fetchAgencyData = async () => {
    try {
      setLoading(true);
      const [toursResponse, agencyResponse, employeesResponse] = await Promise.all([
        apiClient.get(`/tours?agency_id=${userContext?.agency_id}`),
        apiClient.get(`/admin/agencies/${userContext?.agency_id}`),
        apiClient.get(`/employees?agency_id=${userContext?.agency_id}&per_page=100`),
      ]);

      const agencyTours = extractArray(toursResponse.data);
      const agencyEmployees = extractArray(employeesResponse.data);
      const agencyDetails = agencyResponse.data?.data ?? agencyResponse.data;

      setTours(agencyTours);
      setEmployees(agencyEmployees);
      setAgency(agencyDetails);
      setEmployeeSearchResults(agencyEmployees);

      await fetchEventsCount(agencyTours);

      if (agencyTours.length > 0 && !selectedTourId) {
        setSelectedTourId(agencyTours[0].id);
      }
    } catch (error) {
      console.error('Failed to load agency dashboard data', error);
      setTours([]);
      setEmployees([]);
      setAgency(null);
      setEmployeeSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTourDetails = async (tourId: number) => {
    try {
      const [tasksResponse, messagesResponse] = await Promise.all([
        apiClient.get(`/tours/${tourId}/tasks`),
        apiClient.get(`/tours/${tourId}/messages`),
      ]);
      setTasks(extractArray(tasksResponse.data));
      setMessages(extractArray(messagesResponse.data));
    } catch (error) {
      console.error('Failed to load tour details', error);
      setTasks([]);
      setMessages([]);
    }
  };

  const fetchTourEmployees = async (tourId: number) => {
    try {
      const response = await apiClient.get(`/tours/${tourId}/employees`);
      setTourEmployees(extractArray(response.data));
    } catch (error) {
      console.error('Failed to load tour employees', error);
      setTourEmployees([]);
    }
  };

  const fetchSupportCount = async () => {
    if (!userContext?.agency_id) return;
    try {
      const response = await apiClient.get(`/support/tickets?agency_id=${userContext.agency_id}`);
      setSupportCount(extractArray(response.data).length);
    } catch (error) {
      setSupportCount(null);
    }
  };

  const fetchEventsCount = async (agencyTours: any[] = tours) => {
    if (!userContext?.agency_id) return;
    try {
      const response = await apiClient.get('/admin/events');
      const events = extractArray(response.data);
      const eventsForAgency = events.filter((event: any) => {
        return event.agency_id === userContext.agency_id || agencyTours.some((tour) => tour.id === event.tour_id);
      });
      setEventsCount(eventsForAgency.length);
    } catch (error) {
      setEventsCount(null);
    }
  };

  const handleSearchEmployees = async (query = employeeSearch) => {
    if (!userContext?.agency_id) return;
    try {
      setSearchingEmployees(true);
      const trimmedQuery = query.trim();
      const response = await apiClient.get(`/employees?agency_id=${userContext.agency_id}&per_page=50${trimmedQuery ? `&search=${encodeURIComponent(trimmedQuery)}` : ''}`);
      setEmployeeSearchResults(extractArray(response.data));
      setAssignmentMessage(null);
    } catch (error) {
      console.error('Failed to search employees', error);
      setEmployeeSearchResults([]);
    } finally {
      setSearchingEmployees(false);
    }
  };

  const isEmployeeAssignedToSelectedTour = (employee: any) => {
    if (!selectedTourId) return false;
    return tourEmployees.some((assignment) => (assignment.user_id ?? assignment.user?.id) === employee.id);
  };

  const handleAssignEmployeeToTour = async (employee: any) => {
    if (!selectedTourId) {
      setAssignmentMessage('Select a tour before assigning employees.');
      return;
    }
    if (isEmployeeAssignedToSelectedTour(employee)) {
      setAssignmentMessage(`${employee.name} is already assigned to ${selectedTour?.name || 'this tour'}.`);
      return;
    }
    try {
      setAssigningEmployeeId(employee.id);
      await apiClient.post(`/tours/${selectedTourId}/employees`, {
        user_id: employee.id,
        status: 'registered',
      });
      setAssignmentMessage(`${employee.name} was assigned to ${selectedTour?.name || 'the selected tour'}.`);
      await fetchTourEmployees(selectedTourId);
      await fetchAgencyData();
    } catch (error: any) {
      setAssignmentMessage(error.response?.data?.message || 'Could not assign employee to tour.');
    } finally {
      setAssigningEmployeeId(null);
    }
  };

  const handleCreateTask = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTourId) return;
    try {
      await apiClient.post(`/tours/${selectedTourId}/tasks`, {
        title: taskForm.title,
        description: taskForm.description,
        category: 'other',
        priority: taskForm.priority,
        assigned_to_id: taskForm.assigned_to_id || null,
        due_date: new Date().toISOString().slice(0, 10),
      });
      setTaskForm({ title: '', description: '', priority: 'medium', assigned_to_id: '' });
      await fetchTourDetails(selectedTourId);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Could not create task');
    }
  };

  const handleCreateEmployee = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await apiClient.post('/employees', {
        ...employeeForm,
        agency_id: userContext?.agency_id,
      });
      setEmployeeForm({ name: '', email: '', phone: '', position: '', group_name: '', password: '' });
      await fetchAgencyData();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Could not create employee');
    }
  };

  const handleTaskStatus = async (taskId: number, status: string) => {
    if (!selectedTourId) return;
    try {
      await apiClient.put(`/tours/${selectedTourId}/tasks/${taskId}`, { status });
      await fetchTourDetails(selectedTourId);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Could not update task');
    }
  };

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTourId || !draftMessage.trim()) return;
    try {
      const response = await apiClient.post(`/tours/${selectedTourId}/messages`, { message: draftMessage });
      setMessages((current) => [response.data, ...current]);
      setDraftMessage('');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Could not send message');
    }
  };

  const selectedTour = useMemo(() => tours.find((tour) => tour.id === selectedTourId) || tours[0] || null, [tours, selectedTourId]);
  const selectedAgency = useMemo(() => agency || null, [agency]);
  const pendingTasks = tasks.filter((task) => task.status !== 'completed').length;
  const supportCountDisplay = supportCount === null ? '—' : String(supportCount);
  const eventsCountDisplay = eventsCount === null ? '—' : String(eventsCount);
  const liveTourCount = tours.filter((tour) => tour.status === 'active' || tour.status === 'approved').length;

  if (!isAgencyAdmin()) {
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
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">Agency Workstation</p>
            <h1 className="text-3xl font-bold text-foreground">Manage the full tour experience</h1>
            <p className="text-sm text-muted-foreground mt-1">Your agency’s tours, team, tasks, and communications are shown here in admin style.</p>
          </div>
          <div className="flex items-center gap-4">
            <ProfileQuickAccess />
            <ThemeSelector />
            <div className="relative">
              <button className="p-2 hover:bg-foreground/5 rounded-xl transition-colors relative border border-foreground/10">
                <Bell className="w-5 h-5 text-foreground/70" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-foreground/10 bg-background/60 backdrop-blur-xl sticky top-20 z-30 px-8 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Overview</p>
        </div>

        <div className="flex gap-2 ml-auto">
          <button onClick={() => router.push('/dashboard/agency/create-tour')} className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-xl hover:border-cyan-500/50 transition flex items-center gap-2 whitespace-nowrap">
            <Plus className="w-4 h-4" />
            New Tour
          </button>
        </div>
      </div>

      <div className="p-8">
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
                    onClick={() => router.push('/dashboard/agency/profile')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary transition duration-300 group-hover:bg-primary/15">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Agency</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{agency?.name ?? 'Your agency'}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Your agency profile and details are available to manage from your agency dashboard.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-primary">
                      <span>Open agency</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/agency/tours')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 transition duration-300 group-hover:bg-emerald-500/15">
                        <MapPin className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Tours</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{tours.length}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Your active and approved tours are displayed with visibility limited to your agency.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-emerald-600">
                      <span>Open tour workspace</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/agency/staff')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-500/10 text-orange-600 transition duration-300 group-hover:bg-orange-500/15">
                        <Users className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">Staff</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{employees.length}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Your agency team members appear here, filtered per your agency only.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-orange-600">
                      <span>Review team</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/agency/support')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-500/10 text-violet-600 transition duration-300 group-hover:bg-violet-500/15">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Support</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{supportCountDisplay}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Support tickets and message counts scoped to your agency.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-violet-600">
                      <span>Open support</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/agency/events')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-500/10 text-sky-600 transition duration-300 group-hover:bg-sky-500/15">
                        <Bell className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-600">Events</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{eventsCountDisplay}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Event activity for your agency calendar.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-sky-600">
                      <span>View events</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    onClick={() => router.push('/dashboard/agency/chats')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-500/10 text-violet-600 transition duration-300 group-hover:bg-violet-500/15">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Chats</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{messages.length}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Chat conversations for the currently selected tour and agency collaboration.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-violet-600">
                      <span>Open chat</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
                <p className="text-sm text-muted-foreground">Activity stream</p>
                <ActivityLogWidget />
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}

