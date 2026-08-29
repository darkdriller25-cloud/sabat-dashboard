'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiClient } from '@/lib/api-client';
import {
  Loader,
  Send,
  Clock,
  Users,
  MapPin,
  DollarSign,
  Calendar,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import MessageThread from './message-thread';
import MediaGallery from './media-gallery';
import TasksKanban from './tasks-kanban';
import MetricsPanel from './metrics-panel';
import EmployeeStatus from './employee-status';

interface TourDetailsViewProps {
  tourId: number;
  onBack?: () => void;
}

export default function TourDetailsView({ tourId, onBack }: TourDetailsViewProps) {
  const [tour, setTour] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [activityLog, setActivityLog] = useState<any[]>([]);
  const [availableEmployees, setAvailableEmployees] = useState<any[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);
  const [employeeProfile, setEmployeeProfile] = useState<any>(null);
  const [employeeProfileLoading, setEmployeeProfileLoading] = useState(false);
  const [addEmployeeId, setAddEmployeeId] = useState('');
  const [messageToEmployee, setMessageToEmployee] = useState('');

  useEffect(() => {
    void fetchTourDetails();
  }, [tourId]);

  const fetchTourDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const tourRes = await apiClient.get(`/tours/${tourId}`);
      const tourData = tourRes.data;
      setTour(tourData);
      setEmployees(tourData.employees || []);
      setTasks(tourData.tasks || []);
      setActivityLog(tourData.activityLogs || []);

      if (tourData.agency_id) {
        const employeeRes = await apiClient.get(`/employees?agency_id=${tourData.agency_id}&per_page=100`);
        setAvailableEmployees(employeeRes.data || []);
      }

      try {
        const msgRes = await apiClient.get(`/tours/${tourId}/messages`);
        setMessages(msgRes.data || []);
      } catch {
        setMessages([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load tour details');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployeeProfile = async (employeeId: number) => {
    try {
      setEmployeeProfileLoading(true);
      const response = await apiClient.get(`/employees/${employeeId}`);
      setEmployeeProfile(response.data || null);
      setSelectedEmployeeId(employeeId);
    } catch (err) {
      console.error('Failed to load employee profile', err);
    } finally {
      setEmployeeProfileLoading(false);
    }
  };

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;

    try {
      await apiClient.post(`/tours/${tourId}/messages`, { message });
      setMessage('');
      await fetchTourDetails();
    } catch (err: any) {
      alert('Error sending message: ' + err.response?.data?.message);
    }
  };

  const handleSendEmployeeMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!messageToEmployee.trim() || !employeeProfile) return;

    try {
      await apiClient.post(`/tours/${tourId}/messages`, {
        message: `Message for ${employeeProfile.name}: ${messageToEmployee}`,
      });
      setMessageToEmployee('');
      await fetchTourDetails();
    } catch (err: any) {
      alert('Could not send message: ' + err.response?.data?.message);
    }
  };

  const handleUpdateTaskStatus = async (taskId: number, status: string) => {
    try {
      await apiClient.put(`/tours/${tourId}/tasks/${taskId}`, { status });
      await fetchTourDetails();
    } catch (err: any) {
      alert('Error updating task: ' + err.response?.data?.message);
    }
  };

  const handleUpdateEmployeeStatus = async (employeeId: number, status: string) => {
    try {
      await apiClient.put(`/tours/${tourId}/employees/${employeeId}`, { status });
      await fetchTourDetails();
    } catch (err: any) {
      alert('Error updating employee: ' + err.response?.data?.message);
    }
  };

  const handleAddEmployee = async (event: FormEvent) => {
    event.preventDefault();
    if (!addEmployeeId) return;

    try {
      await apiClient.post(`/tours/${tourId}/employees`, { user_id: Number(addEmployeeId), status: 'registered' });
      setAddEmployeeId('');
      await fetchTourDetails();
    } catch (err: any) {
      alert('Error adding employee: ' + err.response?.data?.message);
    }
  };

  const handleRemoveEmployee = async (tourEmployeeId: number) => {
    try {
      await apiClient.delete(`/tours/${tourId}/employees/${tourEmployeeId}`);
      await fetchTourDetails();
    } catch (err: any) {
      alert('Error removing employee: ' + err.response?.data?.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin mx-auto text-cyan-400 mb-2" />
          <p className="text-muted-foreground">Loading tour details...</p>
        </div>
      </div>
    );
  }

  if (error || !tour) {
    return (
      <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-lg">
        <p className="text-red-400">{error || 'Tour not found'}</p>
        {onBack && (
          <button onClick={onBack} className="mt-2 text-sm underline text-red-400">
            Go Back
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {onBack && (
        <button onClick={onBack} className="text-cyan-400 text-sm hover:text-cyan-300 mb-4">
          ← Back to tours
        </button>
      )}

      <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{tour.name}</h1>
            <p className="text-muted-foreground mt-2">{tour.description}</p>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
            tour.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' :
            tour.status === 'pending_approval' ? 'bg-yellow-500/20 text-yellow-400' :
            tour.status === 'approved' ? 'bg-blue-500/20 text-blue-400' :
            'bg-gray-500/20 text-gray-400'
          }`}>
            {tour.status?.replace('_', ' ').toUpperCase()}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
            <p className="text-xs text-muted-foreground">Location</p>
            <p className="text-foreground font-medium flex items-center gap-1 mt-1"><MapPin className="w-4 h-4" /> {tour.location}</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
            <p className="text-xs text-muted-foreground">Budget</p>
            <p className="text-foreground font-medium flex items-center gap-1 mt-1"><DollarSign className="w-4 h-4" /> ${(tour.budget || 0).toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
            <p className="text-xs text-muted-foreground">Dates</p>
            <p className="text-foreground font-medium flex items-center gap-1 mt-1"><Calendar className="w-4 h-4" /> {tour.start_date} to {tour.end_date}</p>
          </div>
          <div className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
            <p className="text-xs text-muted-foreground">Employees</p>
            <p className="text-foreground font-medium flex items-center gap-1 mt-1"><Users className="w-4 h-4" /> {employees.length}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-foreground/10 overflow-x-auto">
          {[
          { id: 'overview', label: 'Overview' },
          { id: 'employees', label: 'Employees' },
          { id: 'tasks', label: 'Tasks' },
          { id: 'media', label: 'Media' },
          { id: 'metrics', label: 'Metrics' },
          { id: 'activity', label: 'Activity' },
          { id: 'chat', label: 'Chat' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id)}
            className={`px-4 py-2 font-medium text-sm whitespace-nowrap transition-colors ${activeSection === tab.id ? 'text-cyan-400 border-b-2 border-cyan-500' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSection === 'overview' && (
        <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 space-y-4 shadow-sm">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Tour overview</h3>
            <div className="grid md:grid-cols-2 gap-4 mt-4 text-sm">
              <div className="rounded-2xl border border-foreground/10 bg-background/70 p-4">
                <p className="text-muted-foreground">Agency</p>
                <p className="mt-2 font-semibold text-foreground">{tour.agency?.name || 'Unassigned'}</p>
              </div>
              <div className="rounded-2xl border border-foreground/10 bg-background/70 p-4">
                <p className="text-muted-foreground">Budget</p>
                <p className="mt-2 font-semibold text-foreground">${(tour.budget || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'employees' && (
        <div className="grid xl:grid-cols-[1.2fr_0.8fr] gap-6">
          <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden shadow-sm">
            <div className="p-6 border-b border-foreground/10">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Assigned staff</h3>
                <span className="text-sm text-muted-foreground">{employees.length} members</span>
              </div>
            </div>
            <form onSubmit={handleAddEmployee} className="p-6 border-b border-foreground/10 bg-background/50">
              <label className="text-sm text-muted-foreground">Add someone to this tour</label>
              <div className="flex gap-2 mt-2">
                <select value={addEmployeeId} onChange={(event) => setAddEmployeeId(event.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-foreground/10 bg-background/80 text-foreground">
                  <option value="">Choose an employee</option>
                  {availableEmployees.filter((employee) => !employees.some((assigned) => String(assigned.user_id || assigned.user?.id || assigned.id) === String(employee.id))).map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.name} ({employee.email})</option>
                  ))}
                </select>
                <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-400">Add</button>
              </div>
            </form>
            {employees.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">No employees assigned yet.</div>
            ) : (
              <div className="divide-y divide-foreground/10">
                {employees.map((emp: any) => (
                  <div key={emp.id} className="p-6 flex items-start justify-between gap-3">
                    <button className="flex-1 text-left" onClick={() => void loadEmployeeProfile(emp.user_id || emp.user?.id || emp.id)}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center"><UserCircle2 className="w-5 h-5 text-cyan-400" /></div>
                        <div>
                          <h4 className="font-semibold text-foreground">{emp.user?.name || 'Unnamed employee'}</h4>
                          <p className="text-sm text-muted-foreground">{emp.user?.email || 'No email'}</p>
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      <select value={emp.status || 'registered'} onChange={(event) => void handleUpdateEmployeeStatus(emp.id, event.target.value)} className="px-3 py-1 bg-foreground/10 border border-foreground/20 rounded text-sm text-foreground">
                        <option value="registered">Registered</option>
                        <option value="in_transit">In Transit</option>
                        <option value="at_hotel">At Hotel</option>
                        <option value="at_venue">At Venue</option>
                        <option value="completed">Completed</option>
                      </select>
                      <button onClick={() => void handleRemoveEmployee(emp.id)} className="p-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground">Employee profile</h3>
            {employeeProfileLoading ? (
              <div className="mt-4 text-sm text-muted-foreground">Loading profile…</div>
            ) : employeeProfile ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-foreground/10 bg-background/70 p-4">
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="mt-1 font-semibold text-foreground">{employeeProfile.name}</p>
                </div>
                <div className="rounded-2xl border border-foreground/10 bg-background/70 p-4">
                  <p className="text-sm text-muted-foreground">Contact</p>
                  <p className="mt-1 text-foreground">{employeeProfile.email}</p>
                  <p className="text-foreground">{employeeProfile.phone || 'No phone provided'}</p>
                </div>
                <div className="rounded-2xl border border-foreground/10 bg-background/70 p-4">
                  <p className="text-sm text-muted-foreground">Role</p>
                  <p className="mt-1 text-foreground">{employeeProfile.position || 'Team member'}</p>
                </div>
                <form onSubmit={handleSendEmployeeMessage} className="space-y-2">
                  <label className="text-sm text-muted-foreground">Message this employee</label>
                  <textarea value={messageToEmployee} onChange={(event) => setMessageToEmployee(event.target.value)} placeholder="Send an update or instruction" className="w-full min-h-[90px] px-3 py-2 rounded-xl border border-foreground/10 bg-background/80 text-foreground" />
                  <button type="submit" className="w-full px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-400">Send message</button>
                </form>
              </div>
            ) : (
              <div className="mt-4 text-sm text-muted-foreground">Select an employee to inspect their profile and message them.</div>
            )}
          </div>
        </div>
      )}

      {activeSection === 'tasks' && (
        <div>
          <TasksKanban tourId={tourId} initialTasks={tasks} onChange={() => void fetchTourDetails()} />
        </div>
      )}

      {activeSection === 'media' && (
        <div>
          <MediaGallery tourId={tourId} />
        </div>
      )}

      {activeSection === 'metrics' && (
        <div>
          <MetricsPanel tourId={tourId} />
        </div>
      )}

      {activeSection === 'activity' && (
        <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden shadow-sm">
          <div className="p-6 border-b border-foreground/10">
            <h3 className="text-lg font-semibold text-foreground">Activity log</h3>
          </div>
          {activityLog.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">No activity yet.</div>
          ) : (
            <div className="divide-y divide-foreground/10">
              {activityLog.map((log: any, index: number) => (
                <div key={index} className="p-6 flex gap-3">
                  <Clock className="w-4 h-4 text-cyan-400 mt-1" />
                  <div>
                    <p className="text-foreground">{log.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(log.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeSection === 'chat' && (
        <div className="">
          {/* Reusable MessageThread component */}
          {/* @ts-ignore */}
          <MessageThread tourId={tourId} availableEmployees={availableEmployees} />
        </div>
      )}
    </div>
  );
}
