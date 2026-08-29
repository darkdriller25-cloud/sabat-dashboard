'use client';

import { usePermissions } from '@/hooks/use-permissions';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import TaskCard from '@/components/dashboard/tasks/TaskCard';
import TourCard from '@/components/dashboard/tour-card';
import ThemeSelector from '@/components/theme-selector';
import ProfileQuickAccess from '@/components/dashboard/profile-quick-access';
import {
  AlertCircle,
  Bell,
  Send,
  Users,
  MapPin,
  Building2,
  UserCircle,
  ClipboardList,
  ChevronRight,
} from 'lucide-react';

const normalizeList = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export default function EmployeeDashboard() {
  const { isEmployee, userContext } = usePermissions();
  const router = useRouter();
  const [tours, setTours] = useState<any[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [draftMessage, setDraftMessage] = useState('');
  const [statusValue, setStatusValue] = useState('at_venue');
  const [statusNote, setStatusNote] = useState('On tour');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userContext?.id) return;
    void fetchAssignedTours();
  }, [userContext?.id]);

  useEffect(() => {
    if (!selectedTourId) return;
    void fetchTourDetails(selectedTourId);
  }, [selectedTourId]);

  useEffect(() => {
    if (!selectedTourId && tours.length > 0) {
      setSelectedTourId(tours[0].id);
    }
  }, [selectedTourId, tours]);

  const fetchAssignedTours = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/tours?per_page=50');
      const allTours = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
        ? response.data.data
        : [];
      const assignedTours = allTours.filter((tour: any) =>
        Array.isArray(tour.employees)
          ? tour.employees.some((employee: any) => employee.user_id === userContext?.id || employee.user?.id === userContext?.id)
          : false
      );
      setTours(assignedTours);
      if (assignedTours.length > 0 && !selectedTourId) {
        setSelectedTourId(assignedTours[0].id);
      }
    } catch (error) {
      console.error('Failed to load assigned tours', error);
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
      setTasks(Array.isArray(tasksResponse.data) ? tasksResponse.data : tasksResponse.data?.data || []);
      setMessages(Array.isArray(messagesResponse.data) ? messagesResponse.data : messagesResponse.data?.data || []);
    } catch (error) {
      console.error('Failed to load tour details', error);
    }
  };

  const selectedTour = useMemo(() => tours.find((tour) => tour.id === selectedTourId) || tours[0] || null, [tours, selectedTourId]);
  const myAssignment = selectedTour?.employees?.find(
    (employee: any) => employee.user_id === userContext?.id || employee.user?.id === userContext?.id
  );
  const myTasks = tasks.filter((task) =>
    task.assigned_to_id === userContext?.id
    || (Array.isArray((task as any).assignedUsers) && (task as any).assignedUsers.some((user: any) => user.id === userContext?.id))
    || task.assigned_to_id === null
  );
  const teamMembers = selectedTour?.employees || [];

  const handleUpdateStatus = async () => {
    if (!selectedTour || !myAssignment) return;
    try {
      await apiClient.put(`/tours/${selectedTour.id}/employees/${myAssignment.id}`, { status: statusValue, current_location: statusNote });
    } catch (error) {
      alert('Could not update status');
    }
  };

  const handleTaskUpdate = async (taskId: number, status: string) => {
    if (!selectedTour) return;
    try {
      await apiClient.put(`/tours/${selectedTour.id}/tasks/${taskId}`, { status, progress_percentage: status === 'completed' ? 100 : 50 });
      await fetchTourDetails(selectedTour.id);
    } catch (error) {
      alert('Could not update task');
    }
  };

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTour || !draftMessage.trim()) return;
    try {
      const response = await apiClient.post(`/tours/${selectedTour.id}/messages`, { message: draftMessage });
      setMessages((current) => [response.data, ...current]);
      setDraftMessage('');
    } catch (error) {
      alert('Could not send message');
    }
  };

  if (!isEmployee()) {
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
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="px-8 py-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Crew Workspace</p>
            <h1 className="text-3xl font-bold text-foreground">Your tour command center</h1>
            <p className="text-sm text-muted-foreground mt-1">Instant access to your status, tasks, and team communication.</p>
          </div>
          <div className="flex items-center gap-4">
            <ProfileQuickAccess />
            <ThemeSelector />
            <button className="p-2 hover:bg-foreground/5 rounded-xl transition-colors relative border border-border bg-background/60">
              <Bell className="w-5 h-5 text-foreground/70" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            </button>
          </div>
        </div>
      </div>


      <div className="p-8">
        {loading && (
          <div className="mb-6 rounded-3xl border border-foreground/10 bg-white/80 p-4 text-sm text-muted-foreground shadow-sm">
            Refreshing your employee dashboard...
          </div>
        )}
        <div className="space-y-8">
            <div className="grid xl:grid-cols-[1.2fr_0.8fr] gap-6">
              <div className="rounded-3xl border border-border bg-card/90 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Command view</p>
                    <h2 className="text-2xl font-semibold text-foreground">Everything critical is now actionable.</h2>
                  </div>
                  <div className="rounded-2xl border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-primary">{tours.length} assigned tour{tours.length === 1 ? '' : 's'}</div>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 mt-6">
                  <button
                    type="button"
                    onClick={() => router.push('/dashboard/employee/agency-profile')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary transition duration-300 group-hover:bg-primary/15">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Agency</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{selectedTour?.agency?.name || userContext?.agency?.name || 'Unassigned'}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Your agency profile and details.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-primary">
                      <span>View agency</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectedTour && router.push(`/tours/${selectedTour.slug || selectedTour.id}`)}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary/10 text-secondary transition duration-300 group-hover:bg-secondary/15">
                        <MapPin className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-secondary/20 bg-secondary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Tour</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{selectedTour?.name || 'No tour assigned'}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">{selectedTour?.location || 'View tour details'}</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-secondary">
                      <span>Open tour</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push('/dashboard/employee/team')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-warning/15 text-warning transition duration-300 group-hover:bg-warning/20">
                        <Users className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-warning/20 bg-warning/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-warning">Team</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{teamMembers.length}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Your assigned crew and current coverage.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-warning">
                      <span>Review team</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push('/dashboard/employee/tasks')}
                    className="group overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-accent/10 text-accent transition duration-300 group-hover:bg-accent/15">
                        <ClipboardList className="w-6 h-6" />
                      </div>
                      <span className="rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Tasks</span>
                    </div>
                    <div className="mt-7">
                      <p className="text-6xl font-semibold text-foreground">{myTasks.length}</p>
                      <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Tasks assigned to you for this tour.</p>
                    </div>
                    <div className="mt-8 flex items-center justify-between text-sm font-semibold text-accent">
                      <span>Open tasks</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-card/90 p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Active tour snapshot</p>
                    <h3 className="text-xl font-semibold text-foreground">{selectedTour?.name || 'No active tour'}</h3>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">{selectedTour?.status?.replace('_', ' ') || 'Pending'}</span>
                </div>

                <div className="mt-6 grid gap-4">
                  <div className="rounded-3xl border border-border bg-muted/70 p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Current status</p>
                        <p className="mt-2 text-lg font-semibold text-foreground capitalize">{statusValue.replace('_', ' ')}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{statusNote || 'Use the quick buttons below or type a custom note for the team.'}</p>
                      </div>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary uppercase tracking-[0.18em]">{selectedTour?.status?.replace('_', ' ') || 'Pending'}</span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {['at_venue', 'in_transit', 'at_hotel', 'registered', 'completed'].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusValue(status)}
                        className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${statusValue === status ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-background text-foreground border-border hover:bg-muted'}`}
                      >
                        {status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-3xl border border-border bg-muted/70 p-4">
                    <p className="text-sm font-medium text-foreground">Custom status note</p>
                    <textarea
                      value={statusNote}
                      onChange={(event) => setStatusNote(event.target.value)}
                      rows={3}
                      placeholder="Write a short status update for your tour team"
                      className="mt-3 w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      onClick={handleUpdateStatus}
                      className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
                    >
                      Save status update
                    </button>
                    <button
                      type="button"
                      onClick={() => selectedTour && router.push(`/tours/${selectedTour.slug || selectedTour.id}`)}
                      className="rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                    >
                      View tour details
                    </button>
                  </div>

                  <div className="rounded-3xl border border-border bg-muted/70 p-4">
                    <p className="text-sm font-medium text-foreground">Quick actions</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => router.push('/dashboard/employee/team')}
                        className="rounded-2xl border border-border bg-background px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                      >
                        Team
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push('/dashboard/employee/tasks')}
                        className="rounded-2xl border border-border bg-background px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                      >
                        Tasks
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push('/dashboard/employee/agency-profile')}
                        className="rounded-2xl border border-border bg-background px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                      >
                        Agency
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusValue('at_venue')}
                        className="rounded-2xl border border-border bg-background px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                      >
                        Quick save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="rounded-3xl border border-border bg-card/90 p-6 shadow-sm">
                <p className="text-sm text-muted-foreground mb-2">My tasks</p>
                <p className="text-3xl font-bold text-primary">{myTasks.filter((task) => task.status !== 'completed').length}</p>
              </div>
              <div className="rounded-3xl border border-border bg-card/90 p-6 shadow-sm">
                <p className="text-sm text-muted-foreground mb-2">Current status</p>
                <p className="text-xl font-bold text-secondary capitalize">{statusValue.replace('_', ' ')}</p>
              </div>
              <div className="rounded-3xl border border-border bg-card/90 p-6 shadow-sm">
                <p className="text-sm text-muted-foreground mb-2">Team chat</p>
                <p className="text-3xl font-bold text-accent">{messages.length}</p>
              </div>
            </div>

          </div>




      </div>
    </div>
  );
}
