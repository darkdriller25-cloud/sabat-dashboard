'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { statusColor, statusLabel } from '@/lib/status-utils';
import { useAuth } from '@/hooks/use-auth';
import { Activity, Airplay, ArrowLeft, Bell, Calendar, ChevronRight, ClipboardList, Coffee, Dumbbell, Gamepad, GlassWater, Heart, Info, Loader, MapPin, MessageCircle, MessageSquare, ShieldCheck, Star, Users, UserPlus, Edit3, Globe2, GripHorizontal, Waves, Wifi, X, Tag } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import NodeRouteBuilder from './node-route-builder';
import TaskPanel from './tasks/TaskPanel';

interface TourHubProps {
  tourId: string | number;
  onBack?: () => void;
}

type TourActivityType =
  | 'employee_update'
  | 'task_created'
  | 'task_completed'
  | 'message_sent'
  | 'expense_added'
  | 'status_change'
  | 'other';

type RouteStop = {
  id: string;
  type: 'origin' | 'stop' | 'destination';
  label: string;
  location: string;
  lat: number;
  lng: number;
  icon?: string;
  color?: string;
  x?: number;
  y?: number;
  distanceKm?: number;
};

type RouteModule = {
  id: string;
  label: string;
  description: string;
};

type RouteConnection = {
  from: string;
  to: string;
};

type RouteTimelineEntry = {
  id: string;
  type: 'started' | 'arrived' | 'paused' | 'resumed' | 'completed';
  message: string;
  timestamp: string;
  stopLabel?: string;
};

type TourRoute = {
  id: string;
  name: string;
  stops: RouteStop[];
  connections: RouteConnection[];
  assignedEmployeeIds: number[];
  status?: 'draft' | 'live' | 'paused' | 'completed';
  currentStopId?: string | null;
  etaMinutes?: number;
  progressPercent?: number;
  startedAt?: string | null;
  currentLegStartedAt?: string | null;
  completedAt?: string | null;
  timeline?: RouteTimelineEntry[];
};

type Tour = {
  id?: string | number;
  routes?: TourRoute[];
} & Record<string, any>;

const eventOptions: { id: TourActivityType; label: string }[] = [
  { id: 'employee_update', label: 'Employee update' },
  { id: 'task_created', label: 'Task created' },
  { id: 'task_completed', label: 'Task completed' },
  { id: 'message_sent', label: 'Message sent' },
  { id: 'expense_added', label: 'Expense added' },
  { id: 'status_change', label: 'Status change' },
  { id: 'other', label: 'Other' },
];

const normalizeResponse = (payload: any) => payload?.data?.data ?? payload?.data ?? payload;

const getStatusVariant = (status?: string) => {
  switch (status) {
    case 'active':
      return 'bg-emerald-500/20 text-emerald-500';
    case 'pending_approval':
      return 'bg-yellow-500/20 text-yellow-500';
    case 'approved':
      return 'bg-sky-500/20 text-sky-500';
    case 'completed':
      return 'bg-cyan-500/20 text-cyan-500';
    case 'cancelled':
      return 'bg-rose-500/20 text-rose-500';
    default:
      return 'bg-slate-500/20 text-slate-500';
  }
};

const formatTourDate = (dateString?: string) => {
  if (!dateString) return { day: '--', month: '---', weekday: 'Unknown' };
  const date = new Date(dateString);
  return {
    day: String(date.getDate()).padStart(2, '0'),
    month: date.toLocaleString('default', { month: 'short' }).toUpperCase(),
    weekday: date.toLocaleString('default', { weekday: 'short' }),
    full: date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }),
  };
};

const getFeatureIcon = (feature: string) => {
  const normalized = feature.toLowerCase();
  if (normalized.includes('pool')) return Waves;
  if (normalized.includes('spa')) return Heart;
  if (normalized.includes('gym')) return Dumbbell;
  if (normalized.includes('game')) return Gamepad;
  if (normalized.includes('restaurant')) return Coffee;
  if (normalized.includes('bar')) return GlassWater;
  if (normalized.includes('airport') || normalized.includes('shuttle')) return Airplay;
  if (normalized.includes('wifi')) return Wifi;
  if (normalized.includes('conference')) return Users;
  return Info;
};

const renderStarRating = (rating?: number) => {
  const count = rating ?? 0;
  return [1, 2, 3, 4, 5].map((index) => (
    <Star
      key={index}
      className={`h-4 w-4 transition-colors duration-200 ${index <= count ? 'text-amber-400' : 'text-slate-300'}`}
    />
  ));
};

const normalizeHotelPhotoReference = (photo?: string | null) => {
  if (!photo) return null;
  const trimmed = String(photo).trim();
  if (!trimmed) return null;

  const normalizedPath = trimmed.replace(/\\/g, '/');
  if (/^[a-zA-Z]:\//.test(normalizedPath)) return null;
  if (/^https?:\/\//i.test(normalizedPath)) return normalizedPath;

  let rawPath = normalizedPath.replace(/^\/+/, '');
  if (rawPath.startsWith('storage/')) {
    rawPath = rawPath.slice('storage/'.length);
  }

  if (rawPath.startsWith('hotels/')) return rawPath;
  if (rawPath.startsWith('images/')) return rawPath;
  return null;
};

const normalizeHotelPhotoEntry = (photo?: any) => {
  if (!photo) return null;
  if (typeof photo === 'string') {
    const src = normalizeHotelPhotoReference(photo);
    return src ? { src } : null;
  }

  if (typeof photo === 'object') {
    const src = normalizeHotelPhotoReference(photo.src ?? photo.url ?? photo.path ?? photo.image ?? photo.image_url);
    if (!src) return null;
    return {
      src,
      caption: typeof photo.caption === 'string' ? photo.caption : '',
    };
  }

  return null;
};

const buildHotelImageUrl = (filePath?: any) => {
  const normalized = normalizeHotelPhotoEntry(filePath)?.src ?? normalizeHotelPhotoReference(typeof filePath === 'string' ? filePath : undefined);
  if (!normalized) return '';
  if (/^https?:\/\//i.test(normalized)) return normalized;

  const assetBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') || 'http://localhost:8000';
  return `${assetBaseUrl}/storage/${normalized}`;
};

const getMapGradient = (location?: string) => {
  if (!location) return 'bg-slate-200';
  if (location.toLowerCase().includes('beach')) return 'bg-gradient-to-br from-cyan-400 to-sky-600';
  if (location.toLowerCase().includes('mountain')) return 'bg-gradient-to-br from-emerald-500 to-cyan-600';
  if (location.toLowerCase().includes('city')) return 'bg-gradient-to-br from-slate-600 to-slate-900';
  return 'bg-gradient-to-br from-amber-400 via-orange-400 to-rose-500';
};

const geoLocationPresets = [
  { id: 'new_york', label: 'New York, USA', lat: 40.7128, lng: -74.0060, hint: 'Urban launch point' },
  { id: 'paris', label: 'Paris, France', lat: 48.8566, lng: 2.3522, hint: 'Historic city center' },
  { id: 'london', label: 'London, UK', lat: 51.5074, lng: -0.1278, hint: 'Major transit hub' },
  { id: 'dubai', label: 'Dubai, UAE', lat: 25.2048, lng: 55.2708, hint: 'International gateway' },
  { id: 'tokyo', label: 'Tokyo, Japan', lat: 35.6762, lng: 139.6503, hint: 'Asia-Pacific base' },
];

const findGeoPreset = (text?: string) => {
  if (!text) return null;
  const normalized = text.toLowerCase();
  return geoLocationPresets.find((preset) => normalized.includes(preset.label.split(',')[0].toLowerCase())) ?? null;
};

const normalizePosition = (lat: number, lng: number) => {
  const x = Math.max(8, Math.min(92, ((lng + 180) / 360) * 100));
  const y = Math.max(8, Math.min(92, ((90 - lat) / 180) * 100));
  return {
    left: `${x}%`,
    top: `${y}%`,
    x,
    y,
  };
};

const buildTimelineEntry = (type: RouteTimelineEntry['type'], message: string, stopLabel?: string): RouteTimelineEntry => ({
  id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  message,
  stopLabel,
  timestamp: new Date().toISOString(),
});

const calculateRouteEta = (route: TourRoute) => {
  const assignedCount = Math.max(1, route.assignedEmployeeIds.length || 1);
  const distanceTotal = route.stops.reduce((sum, stop) => sum + (stop.distanceKm ?? 12), 0);
  const stopCount = Math.max(1, route.stops.length);
  const minutes = Math.max(10, Math.round((distanceTotal * 5 + stopCount * 8) / assignedCount));
  return minutes;
};

const getRouteProgressPercent = (route: TourRoute) => {
  if (typeof route.progressPercent === 'number') return Math.max(0, Math.min(100, route.progressPercent));
  if (route.status === 'completed') return 100;
  if (!route.stops.length) return 0;
  const currentIndex = route.currentStopId ? route.stops.findIndex((stop) => stop.id === route.currentStopId) : -1;
  if (currentIndex < 0) return 0;
  return Math.round(((currentIndex + 1) / route.stops.length) * 100);
};

export default function TourHub({ tourId, onBack }: TourHubProps) {
  const { user } = useAuth();
  const isEmployeeRole = user?.account_type === 'employee';
  
  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [employees, setEmployees] = useState<any[]>([]);
  const [availableEmployees, setAvailableEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [hotels, setHotels] = useState<any[]>([]);
  const [tourHotelId, setTourHotelId] = useState<string>('');
  const [savingTourHotel, setSavingTourHotel] = useState(false);
  const [tourHotelSaveError, setTourHotelSaveError] = useState<string | null>(null);
  const [roomNumberDrafts, setRoomNumberDrafts] = useState<Record<string, string>>({});
  const [invoiceUploading, setInvoiceUploading] = useState<Record<string, boolean>>({});
  const [hotelTabErrors, setHotelTabErrors] = useState<Record<string, string>>({});
  const [employeeReservationDrafts, setEmployeeReservationDrafts] = useState<Record<string, {
    check_in_date?: string;
    check_out_date?: string;
    room_type?: string;
    reservation_status?: string;
  }>>({});
  const [reservationSaving, setReservationSaving] = useState<Record<string, boolean>>({});
  const [reservationErrors, setReservationErrors] = useState<Record<string, string>>({});
  const [bookingStartAt, setBookingStartAt] = useState('');
  const [bookingEndAt, setBookingEndAt] = useState('');
  const [bookingSaving, setBookingSaving] = useState(false);
  const [hotelAssignError, setHotelAssignError] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<string | number | null>(null);
  const [roomProfileOpen, setRoomProfileOpen] = useState(false);

  const selectedTourHotel = useMemo(
    () => hotels.find((hotel) => String(hotel.id) === String(tourHotelId)) ?? null,
    [hotels, tourHotelId]
  );

  const tourHotelEmployees = useMemo(
    () => employees.filter((employee) => String(employee.hotel?.id ?? employee.hotel_id ?? '') === String(tourHotelId)),
    [employees, tourHotelId]
  );
  const [roomEditName, setRoomEditName] = useState('');
  const [roomEditDescription, setRoomEditDescription] = useState('');
  const [roomEditPrivate, setRoomEditPrivate] = useState(false);
  const [roomMemberSelection, setRoomMemberSelection] = useState('');
  const [roomMembers, setRoomMembers] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [draftMessage, setDraftMessage] = useState('');
  const messageTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messageListRef = useRef<HTMLDivElement | null>(null);
  const [mentionSuggestions, setMentionSuggestions] = useState<any[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [attachedFileUrl, setAttachedFileUrl] = useState('');
  const [roomName, setRoomName] = useState('');

  const activeRoomDetails = useMemo(
    () => rooms.find((room) => String(room.id) === String(activeRoom)) || null,
    [rooms, activeRoom]
  );

  const activeRoomMessages = useMemo(() => {
    const filtered = activeRoom == null
      ? messages
      : messages.filter((message) => String(message.room_id) === String(activeRoom));
    return [...filtered].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [messages, activeRoom]);

  useEffect(() => {
    if (!activeRoomDetails) return;
    setRoomEditName(activeRoomDetails.name ?? '');
    setRoomEditDescription(activeRoomDetails.description ?? '');
    setRoomEditIcon(activeRoomDetails.icon ?? 'message-circle');
  }, [activeRoomDetails]);

  const refreshRooms = async () => {
    if (!effectiveTourId) return;
    try {
      const res = await apiClient.get(`/tours/${effectiveTourId}/rooms`);
      setRooms(normalizeResponse(res) ?? []);
    } catch (err) {
      console.error('Failed to refresh rooms', err);
    }
  };

  const handleSaveRoomEdit = async () => {
    if (!activeRoom || !effectiveTourId) return;
    try {
      await apiClient.put(`/tours/${effectiveTourId}/rooms/${activeRoom}`, {
        name: roomEditName.trim(),
        description: roomEditDescription.trim(),
        icon: roomEditIcon,
      });
      await refreshRooms();
      setRoomEditModalOpen(false);
    } catch (err) {
      console.error('Failed to update room', err);
    }
  };

  const handleAddRoomMembers = async () => {
    if (!activeRoom || !effectiveTourId || selectedRoomMemberIds.length === 0) return;
    try {
      await Promise.all(
        selectedRoomMemberIds.map((userId) =>
          apiClient.post(`/tours/${effectiveTourId}/rooms/${activeRoom}/members`, { user_id: userId })
        )
      );
      await refreshRooms();
      setSelectedRoomMemberIds([]);
      setRoomMemberModalOpen(false);
    } catch (err) {
      console.error('Failed to add members', err);
    }
  };

  const handleRemoveRoomMember = async (memberId: number) => {
    if (!activeRoom || !effectiveTourId) return;
    try {
      await apiClient.delete(`/tours/${effectiveTourId}/rooms/${activeRoom}/members/${memberId}`);
      await refreshRooms();
    } catch (err) {
      console.error('Failed to remove member', err);
    }
  };

  const activeRoomMembers = activeRoomDetails?.members ?? roomMembers;
  const activeRoomName = activeRoomDetails?.name ?? 'General chat';
  const activeRoomDescription = activeRoomDetails?.description || 'A tour-wide chat for the active plan.';
  const effectiveTourId = typeof tourId === 'number' ? tourId : (tour?.id ?? null);
  const [roomEditIcon, setRoomEditIcon] = useState('message-circle');
  const [roomEditModalOpen, setRoomEditModalOpen] = useState(false);
  const [roomMemberModalOpen, setRoomMemberModalOpen] = useState(false);
  const [selectedRoomMemberIds, setSelectedRoomMemberIds] = useState<number[]>([]);
  const [roomMemberSearch, setRoomMemberSearch] = useState('');
  const [newRoomIcon, setNewRoomIcon] = useState('message-circle');
  const [employeeSearch, setEmployeeSearch] = useState('');

  const roomIconOptions = [
    { id: 'message-circle', label: 'Chat', Icon: MessageCircle },
    { id: 'users', label: 'Team', Icon: Users },
    { id: 'shield', label: 'Secure', Icon: ShieldCheck },
    { id: 'globe-2', label: 'Global', Icon: Globe2 },
    { id: 'tag', label: 'Tag', Icon: Tag },
    { id: 'bell', label: 'Alerts', Icon: Bell },
  ];

  const getRoomIconComponent = (icon?: string) => {
    const option = roomIconOptions.find((item) => item.id === icon);
    return option?.Icon ?? MessageCircle;
  };
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [employeeFormData, setEmployeeFormData] = useState({
    name: '',
    email: '',
    phone: '',
    position: '',
    group_name: '',
    status: 'active',
    agency_id: '',
    password: '',
    confirmPassword: '',
  });
  const [employeeFormErrors, setEmployeeFormErrors] = useState<Record<string, string>>({});
  const [employeeSubmitting, setEmployeeSubmitting] = useState(false);
  const [newEvent, setNewEvent] = useState({
    type: 'other' as TourActivityType,
    description: '',
    metadata: '',
  });
  const [saving, setSaving] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [savingTour, setSavingTour] = useState(false);
  const [overviewDetail, setOverviewDetail] = useState<'timeline' | 'completion' | 'readiness'>('timeline');
  const [routes, setRoutes] = useState<TourRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusModalEmployee, setStatusModalEmployee] = useState<any | null>(null);
  const [statusModalSelection, setStatusModalSelection] = useState('registered');
  const [statusModalCustom, setStatusModalCustom] = useState('');
  const [statusModalColor, setStatusModalColor] = useState('#10b981');
  const [statusModalSaving, setStatusModalSaving] = useState(false);

  const predefinedStatuses = [
    { value: 'registered', label: 'Registered', color: '#10b981' },
    { value: 'in_transit', label: 'In Transit', color: '#60a5fa' },
    { value: 'at_hotel', label: 'At hotel', color: '#f59e0b' },
    { value: 'at_venue', label: 'At venue', color: '#a78bfa' },
    { value: 'completed', label: 'Completed', color: '#06b6d4' },
  ];
  const [newRouteName, setNewRouteName] = useState('');
  const [newStopLabel, setNewStopLabel] = useState('');
  const [newStopDistance, setNewStopDistance] = useState('');
  const [newStopPosition, setNewStopPosition] = useState('destination');
  const [editingStopId, setEditingStopId] = useState<string | null>(null);
  const [editingStopLabel, setEditingStopLabel] = useState('');
  const [pendingEdits, setPendingEdits] = useState<Record<string, string>>({});
  const [draggingStopId, setDraggingStopId] = useState<string | null>(null);
  const [draggingOverId, setDraggingOverId] = useState<string | null>(null);
  const [routeHistory, setRouteHistory] = useState<TourRoute[][]>([]);
  const [savingRoutes, setSavingRoutes] = useState(false);
  const [originPresetId, setOriginPresetId] = useState(geoLocationPresets[0].id);
  const [destinationPresetId, setDestinationPresetId] = useState(geoLocationPresets[1].id);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    location: '',
    destination_country: '',
    start_date: '',
    end_date: '',
    status: '',
  });
  const [now, setNow] = useState(Date.now());
  const router = useRouter();

  useEffect(() => {
    void fetchTourHub();
  }, [tourId]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!tour) return;
    setEditForm({
      name: tour.name || '',
      description: tour.description || '',
      location: tour.location || '',
      destination_country: tour.destination_country || '',
      start_date: tour.start_date ? String(tour.start_date).slice(0, 10) : '',
      end_date: tour.end_date ? String(tour.end_date).slice(0, 10) : '',
      status: tour.status || '',
    });
    const originPreset = findGeoPreset(tour.location) ?? geoLocationPresets[0];
    const destinationPreset = findGeoPreset(tour.destination_country) ?? geoLocationPresets[1];
    setOriginPresetId(originPreset.id);
    setDestinationPresetId(destinationPreset.id);
  }, [tour]);

  useEffect(() => {
    if (activeTab !== 'chat') return;
    if (!effectiveTourId) return;
    let mounted = true;
    const load = async () => {
      try {
        const rRes = await apiClient.get(`/tours/${effectiveTourId}/rooms`);
        const mRes = await apiClient.get(`/tours/${effectiveTourId}/messages`);
        const employeeEndpoint = tour?.agency_id
          ? `/employees?agency_id=${tour.agency_id}&per_page=100`
          : `/tours/${effectiveTourId}/employees`;
        const eRes = await apiClient.get(employeeEndpoint);
        if (!mounted) return;
        setRooms(normalizeResponse(rRes) ?? []);
        setMessages(normalizeResponse(mRes) ?? []);
        setAvailableEmployees((normalizeResponse(eRes) ?? []).map((item: any) => item.user || item));
        const firstRoom = (normalizeResponse(rRes) ?? [])[0];
        if (firstRoom && !activeRoom) {
          setActiveRoom(firstRoom.id);
          setRoomMembers(firstRoom.members ?? []);
        }
      } catch (err) {
        console.error('Failed to load chat data', err);
      }
    };

    void load();
    const iv = setInterval(async () => {
      try {
        const mRes = await apiClient.get(`/tours/${effectiveTourId}/messages`);
        if (!mounted) return;
        setMessages(normalizeResponse(mRes) ?? []);
      } catch (err) {
        // ignore
      }
    }, 5000);

    return () => {
      mounted = false;
      clearInterval(iv);
    };
  }, [activeTab, effectiveTourId, tour]);

  const fetchTourHub = async () => {
    setLoading(true);
    setError(null);

    try {
      const [tourRes, employeesRes, tasksRes, activityRes, notificationsRes, hotelsRes] = await Promise.all([
        apiClient.get(`/tours/${tourId}`),
        apiClient.get(`/tours/${tourId}/employees`),
        apiClient.get(`/tours/${tourId}/tasks`),
        apiClient.get(`/tours/${tourId}/activities`),
        apiClient.get('/notifications'),
        apiClient.get('/admin/hotels'),
      ]);

      const tourData = normalizeResponse(tourRes);
      setTour(tourData);
      setEmployees(normalizeResponse(employeesRes) ?? []);
      setTasks(normalizeResponse(tasksRes) ?? []);
      setActivity(normalizeResponse(activityRes) ?? []);
      setNotifications(normalizeResponse(notificationsRes) ?? []);
      setHotels(normalizeResponse(hotelsRes) ?? []);

      if (tourData?.hotel_id) {
        setTourHotelId(String(tourData.hotel_id));
      }

      if (tourData?.agency_id) {
        const available = await apiClient.get(`/employees?agency_id=${tourData.agency_id}&per_page=100`);
        setAvailableEmployees((normalizeResponse(available) ?? []).map((item: any) => item.user || item));
      }

      const originPreset = findGeoPreset(tourData.location) ?? geoLocationPresets[0];
      const destinationPreset = findGeoPreset(tourData.destination_country) ?? geoLocationPresets[1];

      const initialRoute: TourRoute = {
        id: `route-${Date.now()}`,
        name: 'Primary route',
        assignedEmployeeIds: [],
        connections: [],
        stops: [
          {
            id: 'origin',
            type: 'origin',
            label: tourData.location || originPreset.label,
            location: tourData.location || originPreset.label,
            lat: originPreset.lat,
            lng: originPreset.lng,
            icon: 'play',
            color: '#10b981',
            x: 120,
            y: 120,
          },
          {
            id: 'destination',
            type: 'destination',
            label: tourData.destination_country || destinationPreset.label,
            location: tourData.destination_country || destinationPreset.label,
            lat: destinationPreset.lat,
            lng: destinationPreset.lng,
            icon: 'flag',
            color: '#ef4444',
            x: 360,
            y: 120,
          },
        ],
      };

      const loadedRoutes: TourRoute[] = (tourData?.routes?.length ? tourData.routes : [initialRoute]).map((route: TourRoute) => ({
        ...route,
        etaMinutes: typeof route.etaMinutes === 'number' ? route.etaMinutes : calculateRouteEta(route),
        progressPercent: typeof route.progressPercent === 'number' ? route.progressPercent : getRouteProgressPercent(route),
        currentLegStartedAt: route.currentLegStartedAt ?? route.startedAt ?? null,
      }));
      setRoutes(loadedRoutes);
      setSelectedRouteId(loadedRoutes[0]?.id ?? initialRoute.id);
    } catch (err: any) {
      console.error('Tour hub load failed', err);
      setError(err?.message || err?.response?.data?.message || 'Unable to load tour hub');
    } finally {
      setLoading(false);
    }
  };

  const saveRoutesToTour = async (updatedRoutes: TourRoute[]) => {
    if (!tour && !tourId) return;
    setSavingRoutes(true);
    try {
      await apiClient.put(`/tours/${tour?.id ?? tourId}`, { routes: updatedRoutes });
      setRoutes(updatedRoutes);
      setTour((prev: any) => (prev ? { ...prev, routes: updatedRoutes } : prev));
      // Refresh activity and routes portion only to keep UI seamless
      await fetchActivity();
    } catch (err: any) {
      console.error('Failed to save routes', err);
      setError(err?.response?.data?.message || 'Unable to save routes');
    } finally {
      setSavingRoutes(false);
    }
  };

  const validateEmployeeForm = () => {
    const errors: Record<string, string> = {};
    if (!employeeFormData.name.trim()) {
      errors.name = 'Name is required';
    }
    if (!employeeFormData.email.trim()) {
      errors.email = 'Email is required';
    }
    if (!employeeFormData.password.trim()) {
      errors.password = 'Password is required';
    }
    if (employeeFormData.password !== employeeFormData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    return errors;
  };

  const handleCreateEmployee = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateEmployeeForm();
    if (Object.keys(errors).length > 0) {
      setEmployeeFormErrors(errors);
      return;
    }

    try {
      setEmployeeSubmitting(true);
      const payload = {
        name: employeeFormData.name,
        email: employeeFormData.email,
        phone: employeeFormData.phone,
        position: employeeFormData.position,
        group_name: employeeFormData.group_name,
        status: employeeFormData.status,
        // Ensure new employee is assigned to the tour's agency when created from a tour
        agency_id: tour?.agency_id ?? employeeFormData.agency_id ?? undefined,
        password: employeeFormData.password,
      };

      const createRes = await apiClient.post('/employees', payload);
      // Normalize backend response to get created user
      const created = normalizeResponse(createRes) ?? createRes;

      // If we have a tour and the created user id, attach the user to the tour as 'registered'
      const createdUserId = created?.id ?? created?.data?.id ?? created?.user?.id ?? null;
      if (tour?.id && createdUserId) {
        try {
          await apiClient.post(`/tours/${tour.id}/employees`, { user_id: Number(createdUserId), status: 'registered' });
        } catch (attachErr) {
          // Non-fatal: log and continue
          console.warn('Failed to attach created user to tour:', attachErr);
        }
      }
      setEmployeeFormData({
        name: '',
        email: '',
        phone: '',
        position: '',
        group_name: '',
        status: 'active',
        agency_id: '',
        password: '',
        confirmPassword: '',
      });
      setEmployeeFormErrors({});
      setShowEmployeeForm(false);
      // refresh only employees and activity to avoid full hub reload
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to create employee', err);
      const message = err?.response?.data?.message || err?.message || 'Unable to create employee';
      setEmployeeFormErrors({ general: String(message) });
    } finally {
      setEmployeeSubmitting(false);
    }
  };


  const refreshNotifications = async () => {
    try {
      const notificationsRes = await apiClient.get('/notifications');
      setNotifications(normalizeResponse(notificationsRes) ?? []);
    } catch (err) {
      console.error('Unable to refresh notifications', err);
    }
  };

  const fetchActivity = async () => {
    try {
      if (!effectiveTourId) return;
      const activityRes = await apiClient.get(`/tours/${effectiveTourId}/activities`);
      setActivity(normalizeResponse(activityRes) ?? []);
    } catch (err) {
      console.error('Failed to refresh activity', err);
    }
  };

  const fetchTourEmployees = async () => {
    try {
      if (!effectiveTourId) return;
      const res = await apiClient.get(`/tours/${effectiveTourId}/employees`);
      setEmployees(normalizeResponse(res) ?? []);
    } catch (err) {
      console.error('Failed to refresh tour employees', err);
    }
  };

  const progressValue = useMemo(() => {
    if (!tasks.length) return 0;
    const completed = tasks.filter((task) => task.status === 'completed').length;
    return Math.round((completed / tasks.length) * 100);
  }, [tasks]);

  const completedTasks = useMemo(() => tasks.filter((task) => task.status === 'completed').length, [tasks]);
  const openTasks = useMemo(() => tasks.filter((task) => task.status !== 'completed').length, [tasks]);

  const tourTimelineProgress = useMemo(() => {
    if (!tour?.start_date || !tour?.end_date) return 0;
    const start = new Date(tour.start_date).getTime();
    const end = new Date(tour.end_date).getTime();
    const now = Date.now();
    if (now <= start) return 0;
    if (now >= end) return 100;
    return Math.round(((now - start) / (end - start)) * 100);
  }, [tour?.start_date, tour?.end_date]);

  const startDateInfo = useMemo(() => formatTourDate(tour?.start_date), [tour?.start_date]);
  const endDateInfo = useMemo(() => formatTourDate(tour?.end_date), [tour?.end_date]);

  const tourDurationDays = useMemo(() => {
    if (!tour?.start_date || !tour?.end_date) return null;
    const start = new Date(tour.start_date);
    const end = new Date(tour.end_date);
    const diffMs = end.getTime() - start.getTime();
    return Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1);
  }, [tour?.start_date, tour?.end_date]);

  const selectedRoute = useMemo(
    () => routes.find((route) => route.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  const activeRouteStops = selectedRoute?.stops ?? [];

  const routeEmployees = useMemo(
    () => employees.filter((employee) => selectedRoute?.assignedEmployeeIds.includes(employee.id)),
    [employees, selectedRoute]
  );

  const getGeoForLabel = (label?: string) => findGeoPreset(label) ?? geoLocationPresets[0];

  const updateCurrentRouteStops = (updater: (stops: RouteStop[]) => RouteStop[]) => {
    if (!selectedRoute) return;
    // push current routes to history for undo
    setRouteHistory((h) => [...h, routes]);
    setRoutes((prev) =>
      prev.map((route) =>
        route.id === selectedRoute.id ? { ...route, stops: updater(route.stops) } : route
      )
    );
  };

  const applyPendingEdits = async () => {
    const entries = Object.entries(pendingEdits);
    if (entries.length === 0 || !selectedRoute) return;
    const updatedStops = selectedRoute.stops.map((stop) =>
      pendingEdits[stop.id] ? { ...stop, label: pendingEdits[stop.id], location: pendingEdits[stop.id] } : stop
    );

    // Optimistically update UI and save history
    updateCurrentRouteStops(() => updatedStops);
    setPendingEdits({});

    // Persist to backend
    try {
      setSavingRoutes(true);
      const payload = { routes: routes.map((r) => (r.id === selectedRoute.id ? { ...r, stops: updatedStops } : r)) };
      await apiClient.put(`/tours/${tour?.id ?? tourId}`, payload);
      await fetchActivity();
    } catch (err: any) {
      console.error('Failed to save route edits', err);
      setError(err?.response?.data?.message || 'Unable to save route edits');
    } finally {
      setSavingRoutes(false);
    }
  };

  const discardPendingEdits = () => setPendingEdits({});

  const handleUndo = () => {
    setRouteHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setRoutes(last);
      return h.slice(0, -1);
    });
  };

  const handleExportRoute = () => {
    if (!selectedRoute) return;
    const data = JSON.stringify(selectedRoute, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedRoute.name || 'route'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reorderStopsById = (dragId: string, dropId: string) => {
    if (!selectedRoute) return;
    const updatedStops = (() => {
      const previous = selectedRoute.stops;
      const from = previous.findIndex((s) => s.id === dragId);
      const to = previous.findIndex((s) => s.id === dropId);
      if (from === -1 || to === -1) return previous;
      const next = [...previous];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    })();

    // Update UI and history
    updateCurrentRouteStops(() => updatedStops);

    // Persist reorder
    (async () => {
      try {
        setSavingRoutes(true);
        const payload = { routes: routes.map((r) => (r.id === selectedRoute.id ? { ...r, stops: updatedStops } : r)) };
        await apiClient.put(`/tours/${tour?.id ?? tourId}`, payload);
        await fetchActivity();
      } catch (err: any) {
        console.error('Failed to save route reorder', err);
        setError(err?.response?.data?.message || 'Unable to save route reorder');
      } finally {
        setSavingRoutes(false);
      }
    })();
  };

  const handleCreateRoute = async () => {
    const trimmed = newRouteName.trim();
    if (!trimmed) return;
    const newRoute: TourRoute = {
      id: `route-${Date.now()}`,
      name: trimmed,
      assignedEmployeeIds: [],
      connections: [],
      stops: [],
      status: 'draft',
      currentStopId: null,
      etaMinutes: calculateRouteEta({
        id: `route-${Date.now()}`,
        name: trimmed,
        assignedEmployeeIds: [],
        connections: [],
        stops: [],
        status: 'draft',
        currentStopId: null,
      }),
      progressPercent: 0,
      timeline: [buildTimelineEntry('started', 'Route created and ready to launch')],
    };
    setRoutes((previous) => {
      const nextRoutes = [...previous, newRoute];
      void saveRoutesToTour(nextRoutes);
      return nextRoutes;
    });
    setSelectedRouteId(newRoute.id);
    setNewRouteName('');
  };

  const handleStartRoute = () => {
    if (!selectedRoute) return;
    const nextStop = selectedRoute.stops[0];
    const updated: TourRoute = {
      ...selectedRoute,
      status: 'live',
      startedAt: new Date().toISOString(),
      currentLegStartedAt: new Date().toISOString(),
      completedAt: null,
      currentStopId: nextStop?.id ?? null,
      etaMinutes: typeof selectedRoute.etaMinutes === 'number'
        ? selectedRoute.etaMinutes
        : calculateRouteEta({ ...selectedRoute, currentStopId: nextStop?.id ?? null }),
      progressPercent: nextStop ? 10 : 0,
      timeline: [
        ...(selectedRoute.timeline ?? []),
        buildTimelineEntry('started', nextStop ? `Route started. ${nextStop.label} is the current stop.` : 'Route started. Crew is on the move.', nextStop?.label),
      ],
    };
    const nextRoutes = routes.map((route) => (route.id === selectedRoute.id ? updated : route));
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const handlePauseRoute = () => {
    if (!selectedRoute) return;
    const updated: TourRoute = {
      ...selectedRoute,
      status: 'paused',
      progressPercent: getRouteProgressPercent(selectedRoute),
      timeline: [...(selectedRoute.timeline ?? []), buildTimelineEntry('paused', 'Route paused for a checkpoint or delay.')],
    };
    const nextRoutes = routes.map((route) => (route.id === selectedRoute.id ? updated : route));
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const handleResumeRoute = () => {
    if (!selectedRoute) return;
    const updated: TourRoute = {
      ...selectedRoute,
      status: 'live',
      progressPercent: getRouteProgressPercent(selectedRoute),
      timeline: [...(selectedRoute.timeline ?? []), buildTimelineEntry('resumed', 'Route resumed and crew is moving again.')],
    };
    const nextRoutes = routes.map((route) => (route.id === selectedRoute.id ? updated : route));
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const handleResetRoute = () => {
    if (!selectedRoute) return;
    const updated: TourRoute = {
      ...selectedRoute,
      status: 'draft',
      currentStopId: null,
      startedAt: null,
      currentLegStartedAt: null,
      completedAt: null,
      progressPercent: 0,
      etaMinutes: calculateRouteEta(selectedRoute),
      timeline: [...(selectedRoute.timeline ?? []), buildTimelineEntry('paused', 'Route has been reset to draft mode.')],
    };
    const nextRoutes = routes.map((route) => (route.id === selectedRoute.id ? updated : route));
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const handleAdvanceRoute = () => {
    if (!selectedRoute) return;
    const currentStop = selectedRoute.stops.find((stop) => stop.id === selectedRoute.currentStopId);
    const currentIndex = selectedRoute.stops.findIndex((stop) => stop.id === selectedRoute.currentStopId);
    const nextStop = selectedRoute.stops[currentIndex + 1];
    const currentEta = typeof selectedRoute.etaMinutes === 'number' && selectedRoute.etaMinutes >= 0
      ? selectedRoute.etaMinutes
      : calculateRouteEta(selectedRoute);

    const updated: TourRoute = (() => {
      if (selectedRoute.status !== 'live') {
        return {
          ...selectedRoute,
          status: 'live',
          currentStopId: selectedRoute.stops[0]?.id ?? null,
          etaMinutes: currentEta,
          progressPercent: Math.min(100, selectedRoute.stops.length ? 10 : 0),
          timeline: [...(selectedRoute.timeline ?? []), buildTimelineEntry('arrived', 'Crew is now moving toward the first stop.', selectedRoute.stops[0]?.label)],
        };
      }

      if (currentStop && currentIndex >= selectedRoute.stops.length - 1) {
        return {
          ...selectedRoute,
          status: 'completed',
          completedAt: new Date().toISOString(),
          currentStopId: selectedRoute.stops[selectedRoute.stops.length - 1]?.id ?? null,
          currentLegStartedAt: null,
          etaMinutes: 0,
          progressPercent: 100,
          timeline: [...(selectedRoute.timeline ?? []), buildTimelineEntry('completed', 'Crew reached the finish and the route is complete.', currentStop.label)],
        };
      }

      return {
        ...selectedRoute,
        status: 'live',
        currentStopId: nextStop?.id ?? null,
        currentLegStartedAt: nextStop ? new Date().toISOString() : null,
        etaMinutes: currentEta,
        progressPercent: selectedRoute.stops.length ? Math.min(100, Math.round(((currentIndex + 2) / selectedRoute.stops.length) * 100)) : 0,
        timeline: [...(selectedRoute.timeline ?? []), buildTimelineEntry('arrived', currentStop ? `Crew arrived at ${currentStop.label}.` : 'Crew started the route.', currentStop?.label)],
      };
    })();

    const nextRoutes = routes.map((route) => (route.id === selectedRoute.id ? updated : route));
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const handleUpdateRouteEta = (value: string) => {
    if (!selectedRoute) return;
    const parsed = Number(value);
    const nextEta = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const nextRoutes = routes.map((route) => (route.id === selectedRoute.id ? { ...route, etaMinutes: nextEta } : route));
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const handleToggleRouteEmployee = (employeeId: number) => {
    if (!selectedRoute) return;
    const nextRoutes = routes.map((route) =>
      route.id === selectedRoute.id
        ? {
            ...route,
            assignedEmployeeIds: route.assignedEmployeeIds.includes(employeeId)
              ? route.assignedEmployeeIds.filter((id) => id !== employeeId)
              : [...route.assignedEmployeeIds, employeeId],
          }
        : route
    );
    setRoutes(nextRoutes);
    void saveRoutesToTour(nextRoutes);
  };

  const employeeInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const handleAddRouteStop = () => {
    const trimmed = newStopLabel.trim();
    const distance = parseFloat(newStopDistance);
    if (!trimmed || !selectedRoute) return;
    const preset = getGeoForLabel(trimmed);
    const stop: RouteStop = {
      id: `stop-${Date.now()}`,
      type: 'stop',
      label: trimmed,
      location: trimmed,
      lat: preset.lat,
      lng: preset.lng,
      distanceKm: Number.isFinite(distance) && distance > 0 ? distance : undefined,
    };

    updateCurrentRouteStops((previous) => {
      const insertIndex = (() => {
        if (newStopPosition === 'destination') return Math.max(1, previous.length - 1);
        const positionIndex = previous.findIndex((stop) => stop.id === newStopPosition);
        return positionIndex >= 0 ? positionIndex + 1 : Math.max(1, previous.length - 1);
      })();

      return [
        ...previous.slice(0, insertIndex),
        stop,
        ...previous.slice(insertIndex),
      ];
    });

    setNewStopLabel('');
    setNewStopDistance('');
    setNewStopPosition('destination');
  };

  const handleUpdateRouteStop = (stopId: string, label: string) => {
    const preset = getGeoForLabel(label);
    updateCurrentRouteStops((previous) =>
      previous.map((stop) =>
        stop.id === stopId
          ? { ...stop, label, location: label, lat: preset.lat, lng: preset.lng }
          : stop
      )
    );
  };

  const handleRemoveRouteStop = (stopId: string) => {
    updateCurrentRouteStops((previous) => previous.filter((stop) => stop.id !== stopId));
  };

  const moveRouteStop = (stopId: string, direction: 'up' | 'down') => {
    if (!selectedRoute) return;
    updateCurrentRouteStops((previous) => {
      const index = previous.findIndex((stop) => stop.id === stopId);
      if (index === -1) return previous;

      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 1 || target >= previous.length - 1) return previous;

      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateRouteStopDistance = (stopId: string, value: string) => {
    const distance = parseFloat(value);
    updateCurrentRouteStops((previous) =>
      previous.map((stop) =>
        stop.id === stopId
          ? {
              ...stop,
              distanceKm: Number.isFinite(distance) && distance >= 0 ? distance : undefined,
            }
          : stop
      )
    );
  };

  const routeTotalDistance = useMemo(() => {
    return activeRouteStops.reduce((sum, stop) => sum + (stop.distanceKm ?? 0), 0);
  }, [activeRouteStops]);

  const routeEstimatedDuration = useMemo(() => {
    if (routeTotalDistance > 0) {
      const hours = Math.max(1, Math.round(routeTotalDistance / 40));
      return `${hours}h`;
    }
    return `${Math.max(1, activeRouteStops.length)}h`;
  }, [routeTotalDistance, activeRouteStops.length]);

  const readinessValue = useMemo(() => {
    const base = Math.round((progressValue + tourTimelineProgress) / 2);
    return Math.min(100, Math.max(25, base));
  }, [progressValue, tourTimelineProgress]);

  const handleAddEmployee = async (event: FormEvent) => {
    event.preventDefault();
    if (!newEmployeeId) return;

    try {
      setSaving(true);
      await apiClient.post(`/tours/${tourId}/employees`, { user_id: Number(newEmployeeId), status: 'registered' });
      setNewEmployeeId('');
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to add employee', err);
      setError(err?.response?.data?.message || 'Unable to add employee');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEmployeeStatus = async (tourEmployeeId: number, status: string) => {
    try {
      await apiClient.put(`/tours/${tourId}/employees/${tourEmployeeId}`, { status });
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to update employee status', err);
      setError(err?.response?.data?.message || 'Unable to update employee');
    }
  };

  const handleAssignEmployeeHotel = async (tourEmployeeId: number, hotelId: string) => {
    try {
      setHotelAssignError(null);
      await apiClient.put(`/tours/${tourId}/employees/${tourEmployeeId}`, { hotel_id: hotelId ? Number(hotelId) : null });
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to assign hotel to employee', err);
      setHotelAssignError(err?.response?.data?.message || 'Unable to assign hotel');
    }
  };

  const handleSaveTourHotel = async () => {
    try {
      setTourHotelSaveError(null);
      setSavingTourHotel(true);
      await apiClient.put(`/tours/${tourId}`, { hotel_id: tourHotelId ? Number(tourHotelId) : null });
      const updatedTour = await apiClient.get(`/tours/${tourId}`);
      const tourData = normalizeResponse(updatedTour);
      setTour(tourData);
      if (tourData?.hotel_id) {
        setTourHotelId(String(tourData.hotel_id));
      }
    } catch (err: any) {
      console.error('Failed to save tour hotel', err);
      setTourHotelSaveError(err?.response?.data?.message || 'Unable to save tour hotel');
    } finally {
      setSavingTourHotel(false);
    }
  };

  const handleRoomNumberChange = (tourEmployeeId: number, value: string) => {
    setRoomNumberDrafts((prev) => ({ ...prev, [tourEmployeeId]: value }));
  };

  const handleSaveRoomNumber = async (tourEmployeeId: number) => {
    const roomNumber = roomNumberDrafts[tourEmployeeId] ?? '';
    try {
      setHotelTabErrors((prev) => ({ ...prev, [tourEmployeeId]: '' }));
      await apiClient.put(`/tours/${tourId}/employees/${tourEmployeeId}`, { room_number: roomNumber || null });
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to save room number', err);
      setHotelTabErrors((prev) => ({ ...prev, [tourEmployeeId]: err?.response?.data?.message || 'Unable to save room number' }));
    }
  };

  const handleReservationDraftChange = (tourEmployeeId: number, field: string, value: string) => {
    setEmployeeReservationDrafts((prev) => ({
      ...prev,
      [tourEmployeeId]: {
        ...prev[tourEmployeeId],
        [field]: value,
      },
    }));
  };

  const handleSaveEmployeeReservation = async (tourEmployeeId: number) => {
    const draft = employeeReservationDrafts[tourEmployeeId] ?? {};
    const payload: Record<string, string | null> = {};
    if ('check_in_date' in draft) payload.check_in_date = draft.check_in_date || null;
    if ('check_out_date' in draft) payload.check_out_date = draft.check_out_date || null;
    if ('room_type' in draft) payload.room_type = draft.room_type || null;
    if ('reservation_status' in draft) payload.reservation_status = draft.reservation_status || null;

    try {
      setReservationErrors((prev) => ({ ...prev, [tourEmployeeId]: '' }));
      setReservationSaving((prev) => ({ ...prev, [tourEmployeeId]: true }));
      await apiClient.put(`/tours/${tourId}/employees/${tourEmployeeId}`, payload);
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
      setEmployeeReservationDrafts((prev) => ({ ...prev, [tourEmployeeId]: {} }));
    } catch (err: any) {
      console.error('Failed to save reservation details', err);
      setReservationErrors((prev) => ({ ...prev, [tourEmployeeId]: err?.response?.data?.message || 'Unable to save reservation details' }));
    } finally {
      setReservationSaving((prev) => ({ ...prev, [tourEmployeeId]: false }));
    }
  };

  const uploadInvoiceForEmployee = async (tourEmployeeId: number, file: File) => {
    if (!file) return;
    try {
      setInvoiceUploading((prev) => ({ ...prev, [tourEmployeeId]: true }));
      const form = new FormData();
      form.append('file', file);
      form.append('room_id', String(activeRoom ?? ''));
      const uploadRes = await apiClient.post('/uploads', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      const url = uploadRes.data?.data?.url ?? uploadRes.data?.url ?? uploadRes.data?.data?.path ?? null;
      if (!url) {
        throw new Error('Upload returned no URL');
      }
      await apiClient.put(`/tours/${tourId}/employees/${tourEmployeeId}`, { invoice_url: url });
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to upload invoice', err);
      setHotelTabErrors((prev) => ({ ...prev, [tourEmployeeId]: err?.response?.data?.message || 'Unable to upload invoice' }));
    } finally {
      setInvoiceUploading((prev) => ({ ...prev, [tourEmployeeId]: false }));
    }
  };

  const openStatusModal = (employee: any) => {
    const currentStatus = employee?.user?.status ?? employee?.status;
    const currentColor = employee?.user?.status_color ?? employee?.status_color;
    const isPredefined = predefinedStatuses.some((s) => s.value === currentStatus);
    setStatusModalEmployee(employee);
    setStatusModalSelection(isPredefined ? currentStatus || 'registered' : 'custom');
    setStatusModalCustom(isPredefined ? '' : currentStatus || '');
    setStatusModalColor(currentColor || (currentStatus === 'completed' ? '#06b6d4' : currentStatus === 'at_hotel' ? '#f59e0b' : currentStatus === 'in_transit' ? '#60a5fa' : '#10b981'));
    setStatusModalOpen(true);
  };

  const saveStatusModal = async () => {
    if (!statusModalEmployee) return;
    const updatedStatus = statusModalSelection === 'custom' ? (statusModalCustom.trim() || statusModalEmployee.status || 'registered') : statusModalSelection;
    setStatusModalSaving(true);
    try {
      // Prefer updating the global employee record (admin behavior) when possible
      const userId = statusModalEmployee?.user?.id ?? null;
      if (userId) {
        await apiClient.put(`/employees/${userId}`, { status: updatedStatus, status_color: statusModalColor });

        // If the updated status is one of the tour-employee allowed statuses, try to keep the tour record in sync.
        const allowedTourStatuses = ['registered', 'in_transit', 'at_hotel', 'at_venue', 'completed'];
        if (allowedTourStatuses.includes(updatedStatus)) {
          try {
            await apiClient.put(`/tours/${tourId}/employees/${statusModalEmployee.id}`, { status: updatedStatus });
          } catch (syncErr) {
            // Non-fatal: tour-level status may reject custom labels — ignore sync failures
            console.warn('Unable to sync tour-employee status, continuing', syncErr);
          }
        }
      } else {
        // fallback to tour-employee update when no user exists on the payload
        await apiClient.put(`/tours/${tourId}/employees/${statusModalEmployee.id}`, { status: updatedStatus });
      }

      setStatusModalOpen(false);
      setStatusModalEmployee(null);
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err) {
      console.error('Failed to save status from modal', err);
      setError((err as any)?.response?.data?.message || 'Unable to update status');
    } finally {
      setStatusModalSaving(false);
    }
  };

  const handleRemoveEmployee = async (tourEmployeeId: number) => {
    try {
      await apiClient.delete(`/tours/${tourId}/employees/${tourEmployeeId}`);
      await Promise.all([fetchTourEmployees(), fetchActivity()]);
    } catch (err: any) {
      console.error('Failed to remove employee', err);
      setError(err?.response?.data?.message || 'Unable to remove employee');
    }
  };

  const handleCreateEvent = async (event: FormEvent) => {
    event.preventDefault();
    if (!newEvent.description.trim()) return;

    try {
      setSaving(true);
      const metadata = newEvent.metadata.trim() ? { details: newEvent.metadata.trim() } : {};
      await apiClient.post(`/tours/${tourId}/activities/event`, {
        type: newEvent.type,
        description: newEvent.description.trim(),
        metadata,
      });
      setNewEvent({ type: 'other', description: '', metadata: '' });
      await fetchActivity();
    } catch (err: any) {
      console.error('Failed to create event', err);
      setError(err?.response?.data?.message || 'Unable to log event');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTour = async (event: FormEvent) => {
    event.preventDefault();
    if (!tour) return;
    setSavingTour(true);
    setError(null);

    try {
      const response = await apiClient.put(`/tours/${tour.id}`, {
        name: editForm.name,
        description: editForm.description,
        location: editForm.location,
        destination_country: editForm.destination_country,
        start_date: editForm.start_date,
        end_date: editForm.end_date,
        status: editForm.status,
      });
      setTour(normalizeResponse(response) ?? tour);
      setIsEditOpen(false);
      await fetchActivity();
    } catch (err: any) {
      console.error('Failed to save tour details', err);
      setError(err?.response?.data?.message || 'Unable to save tour details');
    } finally {
      setSavingTour(false);
    }
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => item.read === false).length,
    [notifications]
  );

  const tourCountdown = useMemo(() => {
    if (!tour?.start_date || !tour?.end_date) return 'No schedule available';

    const start = new Date(tour.start_date).getTime();
    const end = new Date(tour.end_date).getTime();
    const currentTime = now;

    if (currentTime < start) {
      const diff = start - currentTime;
      const totalHours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      return `${totalHours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s until start`;
    }

    if (currentTime > end) {
      return 'Tour ended';
    }

    const remaining = end - currentTime;
    const totalHours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
    return `${totalHours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s remaining`;
  }, [tour?.start_date, tour?.end_date, now]);

  const routeCountdown = useMemo(() => {
    if (!selectedRoute || selectedRoute.status !== 'live' || !selectedRoute.currentLegStartedAt || typeof selectedRoute.etaMinutes !== 'number') {
      return null;
    }

    const legStartTime = new Date(selectedRoute.currentLegStartedAt).getTime();
    const totalEtaMs = selectedRoute.etaMinutes * 60_000;
    const legCount = Math.max(1, selectedRoute.stops.length - 1);
    const currentLegDuration = totalEtaMs / legCount;
    const diff = currentLegDuration - Math.max(0, now - legStartTime);

    if (diff <= 0) return 'Due now';

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}m ${String(seconds).padStart(2, '0')}s until next arrival`;
  }, [now, selectedRoute]);

  const routeProgress = useMemo(() => {
    if (!selectedRoute) return 0;
    if (selectedRoute.status === 'completed') return 100;
    if (selectedRoute.status === 'live' && selectedRoute.currentLegStartedAt && typeof selectedRoute.etaMinutes === 'number') {
      const currentIndex = selectedRoute.currentStopId
        ? Math.max(0, selectedRoute.stops.findIndex((stop) => stop.id === selectedRoute.currentStopId))
        : 0;
      const totalLegs = Math.max(1, selectedRoute.stops.length - 1);
      const elapsed = Math.max(0, now - new Date(selectedRoute.currentLegStartedAt).getTime());
      const currentLegDuration = (selectedRoute.etaMinutes * 60_000) / totalLegs;
      const legProgress = Math.min(1, elapsed / currentLegDuration);
      return Math.min(100, Math.round(((currentIndex + legProgress) / totalLegs) * 100));
    }
    return getRouteProgressPercent(selectedRoute);
  }, [now, selectedRoute]);

  const routeCanArrive = useMemo(() => {
    if (!selectedRoute || selectedRoute.status !== 'live' || !selectedRoute.currentLegStartedAt || typeof selectedRoute.etaMinutes !== 'number') {
      return false;
    }

    const legStartTime = new Date(selectedRoute.currentLegStartedAt).getTime();
    const totalEtaMs = selectedRoute.etaMinutes * 60_000;
    const totalLegs = Math.max(1, selectedRoute.stops.length - 1);
    const currentLegDuration = totalEtaMs / totalLegs;
    return now - legStartTime >= currentLegDuration;
  }, [now, selectedRoute]);

  const activeRoutes = useMemo(() => routes.filter((route) => route.status === 'live' || route.status === 'paused'), [routes]);

  const selectedEmployeeProfile = selectedEmployee || employees[0] || null;
  const chatParticipants = useMemo(
    () => employees.map((employee) => employee.user || employee).filter(Boolean),
    [employees]
  );
  const filteredAvailableEmployees = useMemo(() => {
    const term = employeeSearch.trim().toLowerCase();
    return availableEmployees.filter((employee) => {
      if (!term) return true;
      return [employee.name, employee.email].some((value: string) =>
        String(value || '').toLowerCase().includes(term)
      );
    });
  }, [availableEmployees, employeeSearch]);

  if (loading) {
    return (
      <div className="min-h-[420px] flex items-center justify-center rounded-3xl border border-slate-200 bg-white/80 p-12 shadow-sm">
        <div className="text-center">
          <Loader className="mx-auto h-10 w-10 animate-spin text-cyan-500" />
          <p className="mt-4 text-slate-600">Loading tour hub…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-600 shadow-sm">
        <p>{error}</p>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm">
        <p>Tour not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-200 bg-slate-50/80 p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            {onBack && (
              <button onClick={onBack} className="inline-flex items-center gap-2 text-sm text-cyan-500 hover:text-cyan-400">
                <ArrowLeft className="h-4 w-4" /> Back to tours
              </button>
            )}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-600">Tour hub</p>
                <h1 className="mt-3 text-4xl font-semibold text-slate-900">{tour.name}</h1>
              </div>
              {!isEmployeeRole && (
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Edit tour
                </button>
              )}
            </div>
            <p className="max-w-2xl text-sm text-slate-600">Unified control center for this tour’s people, tasks, chat, activity, and progress.</p>
          </div>
          <Dialog open={showEmployeeForm} onOpenChange={setShowEmployeeForm}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>New Employee</DialogTitle>
                <DialogDescription>Create a new employee and assign them to the tour agency.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateEmployee} className="space-y-4">
                {employeeFormErrors.general && (
                  <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {employeeFormErrors.general}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">Full name</span>
                    <input
                      value={employeeFormData.name}
                      onChange={(event) => setEmployeeFormData({ ...employeeFormData, name: event.target.value })}
                      className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                    />
                    {employeeFormErrors.name ? <p className="mt-1 text-xs text-rose-600">{employeeFormErrors.name}</p> : null}
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">Email address</span>
                    <input
                      type="email"
                      value={employeeFormData.email}
                      onChange={(event) => setEmployeeFormData({ ...employeeFormData, email: event.target.value })}
                      className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                    />
                    {employeeFormErrors.email ? <p className="mt-1 text-xs text-rose-600">{employeeFormErrors.email}</p> : null}
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">Phone</span>
                    <input
                      value={employeeFormData.phone}
                      onChange={(event) => setEmployeeFormData({ ...employeeFormData, phone: event.target.value })}
                      className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">Position</span>
                    <input
                      value={employeeFormData.position}
                      onChange={(event) => setEmployeeFormData({ ...employeeFormData, position: event.target.value })}
                      className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                    />
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">Password</span>
                    <input
                      type="password"
                      value={employeeFormData.password}
                      onChange={(event) => setEmployeeFormData({ ...employeeFormData, password: event.target.value })}
                      className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                    />
                    {employeeFormErrors.password ? <p className="mt-1 text-xs text-rose-600">{employeeFormErrors.password}</p> : null}
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">Confirm password</span>
                    <input
                      type="password"
                      value={employeeFormData.confirmPassword}
                      onChange={(event) => setEmployeeFormData({ ...employeeFormData, confirmPassword: event.target.value })}
                      className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                    />
                    {employeeFormErrors.confirmPassword ? <p className="mt-1 text-xs text-rose-600">{employeeFormErrors.confirmPassword}</p> : null}
                  </label>
                </div>
                <div className="flex flex-wrap gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={employeeSubmitting}
                    className="inline-flex items-center justify-center rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {employeeSubmitting ? 'Creating...' : 'Create employee'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmployeeForm(false)}
                    className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <div className="grid w-full gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:w-auto">
            <div className="rounded-3xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Status</p>
              <div className={`mt-3 inline-flex items-center rounded-full px-3 py-2 text-sm font-semibold ${getStatusVariant(tour.status)}`}>
                {tour.status?.replace(/_/g, ' ') || 'Unknown'}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Agency</p>
              <p className="mt-3 text-lg font-semibold text-slate-900">{tour.agency?.name || 'Unassigned'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Progress</p>
                  <p className="mt-3 text-lg font-semibold text-slate-900">{progressValue}%</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{tourTimelineProgress}% timeline</span>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-cyan-500 transition-all duration-1000 ease-out animate-slow-pulse"
                  style={{ width: `${progressValue}%` }}
                />
              </div>
              <p className="mt-3 text-xs text-slate-500">{tourCountdown}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-4">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Location</p>
            <div className="mt-3 rounded-3xl bg-slate-50 p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-3xl bg-cyan-500 text-white shadow-sm">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{tour.location || 'Unknown city'}</p>
                </div>
              </div>
              <div className="mt-3 text-sm text-slate-700">
                {tour.destination_city ? (
                  <>
                    <div className="font-medium text-slate-900 truncate">{tour.destination_city}</div>
                    <div className="text-xs text-slate-500 mt-1">{tour.destination_country || ''}</div>
                  </>
                ) : (
                  <div className="text-xs text-slate-500">{tour.destination_country || 'Unknown destination'}</div>
                )}
              </div>
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Team</p>
                <p className="mt-3 text-sm font-semibold text-slate-900">{employees.length} assigned</p>
                <p className="text-sm text-slate-500 mt-1">{tasks.filter((task) => task.status !== 'completed').length} open tasks</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('employees')}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                View team
              </button>
            </div>
            <div className="mt-4 grid gap-3">
              {employees.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">No team members assigned yet.</div>
              ) : (
                <div className="grid gap-3">
                  {employees.slice(0, 3).map((employee: any) => {
                    const name = employee.user?.name || employee.name || 'Unknown';
                    const email = employee.user?.email || employee.email || '';
                    const initials = name
                      .split(' ')
                      .map((part: string) => part[0])
                      .slice(0, 2)
                      .join('');
                    return (
                      <button
                        key={employee.id}
                        type="button"
                        onClick={() => setActiveTab('employees')}
                        className="group flex w-full items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-cyan-300 hover:bg-cyan-50"
                      >
                        <Avatar className="h-11 w-11 bg-cyan-500 text-white">
                          <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                          {email ? <p className="truncate text-xs text-slate-500">{email}</p> : null}
                        </div>
                      </button>
                    );
                  })}
                  {employees.length > 3 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('employees')}
                      className="rounded-3xl border border-slate-200 bg-slate-50 py-3 text-sm font-semibold text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50"
                    >
                      View all {employees.length} team members
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit tour details</DialogTitle>
            <DialogDescription>Update the tour name, schedule, location, or status at any time.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTour} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Tour name</label>
              <input
                value={editForm.name}
                onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Description</label>
              <textarea
                value={editForm.description}
                onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}
                className="mt-2 w-full min-h-[120px] rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Location</label>
                <input
                  value={editForm.location}
                  onChange={(event) => setEditForm({ ...editForm, location: event.target.value })}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Destination country</label>
                <input
                  value={editForm.destination_country}
                  onChange={(event) => setEditForm({ ...editForm, destination_country: event.target.value })}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Start date</label>
                <input
                  type="date"
                  value={editForm.start_date}
                  onChange={(event) => setEditForm({ ...editForm, start_date: event.target.value })}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">End date</label>
                <input
                  type="date"
                  value={editForm.end_date}
                  onChange={(event) => setEditForm({ ...editForm, end_date: event.target.value })}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Status</label>
              <select
                value={editForm.status}
                onChange={(event) => setEditForm({ ...editForm, status: event.target.value })}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
              >
                <option value="active">Active</option>
                <option value="pending_approval">Pending approval</option>
                <option value="approved">Approved</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <button type="button" className="rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  Cancel
                </button>
              </DialogClose>
              <button type="submit" disabled={savingTour} className="rounded-3xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600 disabled:opacity-70">
                {savingTour ? 'Saving…' : 'Save changes'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <div className="flex flex-wrap gap-3 rounded-[2rem] border border-slate-200 bg-white p-3 shadow-sm">
        {[
          { id: 'overview', label: 'Overview', icon: ShieldCheck },
          { id: 'routes', label: 'Routes', icon: MapPin },
          ...(isEmployeeRole ? [] : [{ id: 'hotels', label: 'Hotels', icon: Globe2 }]),
          { id: 'employees', label: 'Employees', icon: Users },
          { id: 'tasks', label: 'Tasks', icon: ClipboardList },
          { id: 'activity', label: 'Activity', icon: Activity },
          { id: 'chat', label: 'Chat', icon: MessageSquare },
          { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationsCount },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                isActive ? 'bg-cyan-500/10 text-cyan-600 border border-cyan-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              {tab.badge ? <span className="ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 text-[11px] font-semibold text-white">{tab.badge}</span> : null}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-foreground">Overview</h2>
            <p className="mt-3 text-sm text-muted-foreground">Everything you need to know about this tour in one place.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-border bg-muted p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Agency status</p>
                <p className="mt-3 text-base font-semibold text-foreground">{tour.agency?.name || 'No agency'}</p>
              </div>
              <div className="rounded-3xl border border-border bg-muted p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Tour progress</p>
                <p className="mt-3 text-base font-semibold text-foreground">{progressValue}% complete</p>
              </div>
              <div className="rounded-3xl border border-border bg-muted p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Active rooms</p>
                <p className="mt-3 text-base font-semibold text-foreground">{rooms.length}</p>
              </div>
              <div className="rounded-3xl border border-border bg-muted p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Unread notifications</p>
                <p className="mt-3 text-base font-semibold text-foreground">{unreadNotificationsCount}</p>
              </div>
            </div>

            <div className="mt-6 rounded-3xl border border-border bg-muted p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Description</p>
              <p className="mt-3 text-sm leading-7 text-foreground/80">{tour.description || 'No description available for this tour.'}</p>
            </div>

            <div className="mt-6 rounded-[2rem] border border-border bg-card p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Insight</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
{[
                  { id: 'timeline', title: 'Timeline', value: `${tourTimelineProgress}%`, subtitle: 'Schedule flow', color: 'from-primary via-primary to-primary/80' },
                  { id: 'completion', title: 'Completion', value: `${progressValue}%`, subtitle: 'Task momentum', color: 'from-secondary via-secondary to-primary/80' },
                  { id: 'readiness', title: 'Readiness', value: `${readinessValue}%`, subtitle: 'Operational pulse', color: 'from-primary/90 via-primary/80 to-secondary/80' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOverviewDetail(item.id as typeof overviewDetail)}
                    className={`group rounded-3xl border p-4 text-left transition-all duration-300 ${overviewDetail === item.id ? 'border-primary/40 bg-card shadow-lg' : 'border-border bg-muted hover:border-primary/30 hover:bg-card'}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{item.title}</p>
                        <p className="mt-3 text-2xl font-semibold text-foreground">{item.value}</p>
                      </div>
                      <div className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${item.color} text-primary-foreground shadow-lg shadow-primary/20 flex items-center justify-center text-sm font-semibold`}>Go</div>
                    </div>
                    <p className="mt-4 text-sm text-muted-foreground">{item.subtitle}</p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out bg-primary"
                        style={{ width: item.value }}
                      />
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-6 rounded-[1.8rem] border border-border bg-card p-5 text-foreground shadow-xl shadow-black/5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Detailed view</p>
                    <h3 className="mt-2 text-xl font-semibold text-foreground">
                      {overviewDetail === 'timeline' ? 'Schedule analytics' : overviewDetail === 'completion' ? 'Task completion dashboard' : 'Readiness indicator'}
                    </h3>
                  </div>
                  <p className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">{overviewDetail === 'timeline' ? `${tourTimelineProgress}%` : overviewDetail === 'completion' ? `${progressValue}%` : `${readinessValue}%`}</p>
                </div>
                <div className="mt-5 space-y-5">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p className="font-semibold text-foreground">{overviewDetail === 'timeline' ? 'Where the tour stands in its schedule:' : overviewDetail === 'completion' ? 'How the tour team is tracking against tasks:' : 'How ready the tour is for the next phase:'}</p>
                    <p>{overviewDetail === 'timeline'
                      ? 'Live schedule progress updates the mission-critical timeline and shows whether the tour is ahead, on pace, or behind.'
                      : overviewDetail === 'completion'
                        ? 'Task completion is the strongest leading indicator for a smooth tour execution — see the current momentum below.'
                        : 'Readiness combines task completion and timeline cadence into a single pulse score for operational visibility.'
                    }</p>
                  </div>
                  <div className="space-y-4">
                    {overviewDetail === 'timeline' && (
                      <>
                        <div className="rounded-3xl bg-muted p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm text-muted-foreground">Schedule progress</p>
                            <p className="text-sm font-semibold text-foreground">{tourTimelineProgress}%</p>
                          </div>
                          <div className="mt-3 h-3 overflow-hidden rounded-full bg-border">
                            <div className="h-full rounded-full bg-primary transition-all duration-1000 ease-out" style={{ width: `${tourTimelineProgress}%` }} />
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Elapsed</p>
                            <p className="mt-2">{tourTimelineProgress}%</p>
                          </div>
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Remaining</p>
                            <p className="mt-2">{100 - tourTimelineProgress}%</p>
                          </div>
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Countdown</p>
                            <p className="mt-2">{tourCountdown}</p>
                          </div>
                        </div>
                      </>
                    )}

                    {overviewDetail === 'completion' && (
                      <>
                        <div className="rounded-3xl bg-muted p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm text-muted-foreground">Completion progress</p>
                            <p className="text-sm font-semibold text-foreground">{progressValue}%</p>
                          </div>
                          <div className="mt-3 h-3 overflow-hidden rounded-full bg-border">
                            <div className="h-full rounded-full bg-secondary transition-all duration-1000 ease-out" style={{ width: `${progressValue}%` }} />
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Completed</p>
                            <p className="mt-2">{completedTasks}</p>
                          </div>
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Open</p>
                            <p className="mt-2">{openTasks}</p>
                          </div>
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Velocity</p>
                            <p className="mt-2">{Math.max(6, 10 - Math.round(openTasks / Math.max(1, tasks.length)))} /10</p>
                          </div>
                        </div>
                      </>
                    )}

                    {overviewDetail === 'readiness' && (
                      <>
                        <div className="rounded-3xl bg-muted p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm text-muted-foreground">Readiness pulse</p>
                            <p className="text-sm font-semibold text-foreground">{readinessValue}%</p>
                          </div>
                          <div className="mt-3 h-3 overflow-hidden rounded-full bg-border">
                            <div className="h-full rounded-full bg-primary transition-all duration-1000 ease-out" style={{ width: `${readinessValue}%` }} />
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Notifications</p>
                            <p className="mt-2">{unreadNotificationsCount}</p>
                          </div>
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Tasks</p>
                            <p className="mt-2">{tasks.length}</p>
                          </div>
                          <div className="rounded-3xl bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-semibold text-foreground">Timeline</p>
                            <p className="mt-2">{tourTimelineProgress}%</p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Timeline</p>
                  <h3 className="mt-2 text-lg font-semibold text-foreground">Tour dates</h3>
                </div>
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div className="mt-5 grid gap-4">
                <div className="grid gap-3">
                  {[
                    { label: 'Start', info: startDateInfo, gradient: 'linear-gradient(135deg, var(--primary), var(--secondary))' },
                    { label: 'End', info: endDateInfo, gradient: 'linear-gradient(135deg, var(--secondary), var(--primary))' },
                  ].map((item) => (
                    <div key={item.label} className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm">
                      <div
                        className="flex h-full min-h-[170px] flex-col justify-between gap-4 rounded-[1.75rem] px-5 py-5 shadow-lg"
                        style={{ background: item.gradient, color: 'var(--primary-foreground)' }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--primary-foreground)' }}>{item.label}</p>
                            <p className="mt-1 text-xs" style={{ color: 'color-mix(in srgb, var(--primary-foreground) 82%, white 18%)' }}>{item.info.weekday}</p>
                          </div>
                          <div
                            className="rounded-3xl px-3 py-2 text-xs uppercase tracking-[0.2em]"
                            style={{ backgroundColor: 'color-mix(in srgb, var(--primary-foreground) 14%, transparent)', color: 'var(--primary-foreground)' }}
                          >
                            {item.info.month}
                          </div>
                        </div>
                        <div className="grid gap-3 grid-cols-[auto_1fr] items-center">
                          <div
                            className="flex h-20 w-20 items-center justify-center rounded-[1.5rem] text-4xl font-semibold shadow-inner"
                            style={{ backgroundColor: 'color-mix(in srgb, var(--primary-foreground) 12%, transparent)', color: 'var(--primary-foreground)' }}
                          >
                            {item.info.day}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--primary-foreground)' }}>{item.info.full}</p>
                            <p className="mt-1 text-xs" style={{ color: 'color-mix(in srgb, var(--primary-foreground) 82%, white 18%)' }}>{item.label} date for the tour</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rounded-3xl border border-border bg-card p-4 text-foreground shadow-lg">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Duration</p>
                      <p className="mt-2 text-lg font-semibold">{tourDurationDays ?? '--'} days</p>
                    </div>
                    <div className="rounded-3xl bg-muted px-3 py-2 text-xs uppercase tracking-[0.2em] text-foreground">
                      {tourDurationDays ? `${tourDurationDays} day${tourDurationDays === 1 ? '' : 's'}` : 'Unknown'}
                    </div>
                  </div>
                  <div className="mt-4 rounded-2xl bg-muted p-4">
                    <div className="flex flex-col items-start gap-3">
                      <div className="w-full">
                        <div className="text-xs text-muted-foreground mb-1">Progress</div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-border">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${tourTimelineProgress}%` }} />
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">{tourTimelineProgress}% elapsed</div>
                      </div>

                      <div className="mt-2 w-full text-center">
                        <div className="text-sm text-muted-foreground uppercase tracking-[0.12em]">Time remaining</div>
                        <div className="mt-1 text-lg font-semibold text-foreground">{tourCountdown}</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl border border-border bg-card p-4 text-foreground shadow-lg">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Route preview</p>
                      <h3 className="mt-2 text-lg font-semibold text-foreground">Active routes</h3>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-foreground">Go to routes</span>
                  </div>
                  <div className="mt-5 w-full rounded-[2rem] border border-border bg-muted p-4 text-left shadow-inner transition hover:border-primary/40">
                    {activeRoutes.length > 0 ? (
                      <div className="space-y-3">
                        {activeRoutes.map((route) => (
                          <div key={route.id} className="rounded-3xl border border-border bg-card p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">{route.name}</p>
                                <p className="mt-1 text-xs text-muted-foreground">{route.status === 'live' ? 'In progress' : 'Paused'}</p>
                              </div>
                              <span className={`rounded-full px-2 py-1 text-[11px] uppercase tracking-[0.18em] ${route.status === 'live' ? 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/20' : 'bg-amber-500/15 text-amber-700 border border-amber-500/20'}`}>
                                {route.status}
                              </span>
                            </div>
                            <div className="mt-4 grid gap-2 sm:grid-cols-2 text-xs text-muted-foreground">
                              <div>
                                <p className="text-sm font-semibold text-foreground">{route.etaMinutes ?? calculateRouteEta(route)} min ETA</p>
                                <p>{route.assignedEmployeeIds.length || 1} crew member{route.assignedEmployeeIds.length === 1 ? '' : 's'}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Progress</p>
                                <p className="mt-1 text-sm font-semibold text-foreground">{getRouteProgressPercent(route)}%</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-3xl border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
                        No active routes. Start or resume a route to show it here.
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('routes')}
                    className="mt-4 w-full rounded-3xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary/15"
                  >
                    View all routes
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
      {/* Status modal for tour employee */}
      {statusModalOpen && statusModalEmployee ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Update status</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">{statusModalEmployee.user?.name || `Employee #${statusModalEmployee.id}`}</h2>
              </div>
              <button
                type="button"
                onClick={() => { setStatusModalOpen(false); setStatusModalEmployee(null); }}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-1">
                <span className="text-sm font-medium text-slate-700">Status</span>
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
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {predefinedStatuses.map((status) => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                  <option value="custom">Custom status</option>
                </select>
              </label>

              {statusModalSelection === 'custom' ? (
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">Custom status label</span>
                  <input
                    type="text"
                    value={statusModalCustom}
                    onChange={(e) => setStatusModalCustom(e.target.value)}
                    placeholder="e.g. At Lunch, In transit"
                    className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </label>
              ) : null}

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">Status color</span>
                <div className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-200 bg-white px-4 py-3">
                  <input
                    type="color"
                    value={statusModalColor}
                    onChange={(e) => setStatusModalColor(e.target.value)}
                    className="h-12 w-12 rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    value={statusModalColor}
                    onChange={(e) => setStatusModalColor(e.target.value)}
                    className="w-full rounded-3xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
                onClick={() => { setStatusModalOpen(false); setStatusModalEmployee(null); }}
                className="rounded-3xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === 'routes' && (
        <div className="grid gap-6">
          <div className="rounded-[2rem] border border-white/10 bg-white/10 p-6 shadow-[0_40px_80px_rgba(15,23,42,0.18)] backdrop-blur-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Route Management</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Build Your Tour Route</h2>
                <p className="mt-2 text-sm text-slate-600">Create a route by clicking on the canvas to add stops, then connect them</p>
              </div>
              {!isEmployeeRole && (
                <div className="flex gap-2">
                  <input
                    value={newRouteName}
                    onChange={(event) => setNewRouteName(event.target.value)}
                    placeholder="Route name"
                    className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white outline-none focus:border-cyan-400"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateRoute()}
                  />
                  <button
                    type="button"
                    onClick={handleCreateRoute}
                    disabled={!newRouteName.trim()}
                    className="rounded-2xl bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-slate-500 px-4 py-2 text-sm font-semibold text-white transition"
                  >
                    Create route
                  </button>
                </div>
              )}
            </div>

            {/* Node-based route builder */}
            <NodeRouteBuilder
              routeId={selectedRoute?.id}
              onRouteSave={async (nodes, connections) => {
                if (selectedRoute) {
                  const newStops = nodes.map((node, idx) => {
                    const stopType: 'origin' | 'stop' | 'destination' =
                      node.type === 'start' ? 'origin' :
                      node.type === 'finish' ? 'destination' :
                      'stop';
                    const geo = getGeoForLabel(node.label);
                    return {
                      id: node.id,
                      type: stopType,
                      label: node.label,
                      location: node.label,
                      lat: geo?.lat ?? 0,
                      lng: geo?.lng ?? 0,
                      icon: node.icon,
                      color: node.color,
                      x: node.x,
                      y: node.y,
                    };
                  });
                  const updatedRoutes = routes.map((route) =>
                    route.id === selectedRoute.id ? { ...route, stops: newStops, connections } : route
                  );
                  setRoutes(updatedRoutes);
                  await saveRoutesToTour(updatedRoutes);
                }
              }}
              initialNodes={
                // use saved positions when available
                selectedRoute?.stops.map((stop, idx) => ({
                  id: stop.id,
                  label: stop.label,
                  x: stop.x ?? 120 + idx * 120,
                  y: stop.y ?? 120 + ((idx % 3) * 40),
                  type: stop.type === 'origin' ? 'start' : stop.type === 'destination' ? 'finish' : 'stop',
                  icon: stop.icon,
                  color: stop.color,
                })) ?? []
              }
              initialConnections={selectedRoute?.connections ?? []}
              readOnly={isEmployeeRole}
            />
          </div>

          {/* Routes list */}
          {routes.length > 0 && (
            <div className="rounded-[2rem] border border-white/10 bg-white/10 p-6 shadow-[0_40px_80px_rgba(15,23,42,0.18)] backdrop-blur-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">All Routes</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {routes.map((route) => (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setSelectedRouteId(route.id)}
                    className={`rounded-2xl border-2 p-4 text-left transition ${
                      route.id === selectedRoute?.id
                        ? 'border-cyan-400 bg-slate-950/95 text-white shadow-[0_24px_80px_rgba(6,182,212,0.14)] ring-1 ring-cyan-400/20'
                        : 'border-white/10 bg-slate-950/70 text-slate-100 hover:border-cyan-300 hover:bg-slate-950/80'
                    }`}
                  >
                    <p className="font-semibold text-white">{route.name}</p>
                    <p className="mt-2 text-xs text-slate-400">{route.stops.length} stops</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Route assignment */}
          {selectedRoute && (
            <div className="space-y-4">
              <div className="rounded-[2rem] border border-slate-700 bg-slate-900/60 p-6 shadow-lg">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Route Team</p>
                    <h3 className="mt-2 text-lg font-semibold text-white">Assign employees to "{selectedRoute.name}"</h3>
                  </div>
                  <span className="rounded-full bg-cyan-500/20 border border-cyan-400 px-3 py-1 text-xs font-semibold text-cyan-300">
                    {selectedRoute.assignedEmployeeIds.length} assigned
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  {employees.length === 0 ? (
                    <div className="rounded-2xl bg-slate-950/50 border border-slate-700 p-4 text-sm text-slate-400">
                      No employees available. Add team members under the Employees tab.
                    </div>
                  ) : (
                    employees.map((employee: any) => {
                      const assigned = selectedRoute.assignedEmployeeIds.includes(employee.id);
                      return (
                        <div key={employee.id} className="rounded-2xl border border-slate-700 bg-slate-950/50 p-4 flex items-center justify-between hover:border-slate-600 transition">
                          <div>
                            <p className="font-semibold text-white">{employee.user?.name || employee.name || 'Unknown'}</p>
                            <p className="text-xs text-slate-500">{employee.user?.email || 'No email'}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleRouteEmployee(employee.id)}
                            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                              assigned
                                ? 'bg-rose-500/20 border border-rose-400 text-rose-300 hover:bg-rose-500/30'
                                : 'bg-slate-700/50 border border-slate-600 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {assigned ? 'Unassign' : 'Assign'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-[2rem] border border-cyan-400/20 bg-slate-950/80 p-6 shadow-lg">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-400">Live Route</p>
                    <h3 className="mt-2 text-lg font-semibold text-white">Start and track the route</h3>
                    <p className="mt-2 text-sm text-slate-400">Assigned crew members can follow the active stop and ETA in real time.</p>
                  </div>
                  <div className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                    {selectedRoute.status === 'live' ? 'On route' : selectedRoute.status === 'paused' ? 'Paused' : selectedRoute.status === 'completed' ? 'Completed' : 'Ready'}
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4">
                    <div className="flex flex-wrap gap-2">
                      {selectedRoute.status === 'draft' || selectedRoute.status === undefined ? (
                        <button type="button" onClick={handleStartRoute} className="rounded-full bg-cyan-500 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-600">Start route</button>
                      ) : null}
                      {selectedRoute.status === 'live' ? (
                        <>
                          <button type="button" onClick={handlePauseRoute} className="rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">Pause</button>
                          <button
                            type="button"
                            onClick={handleAdvanceRoute}
                            disabled={!routeCanArrive}
                            className={`rounded-full border border-cyan-400/40 px-3 py-2 text-xs font-semibold transition ${routeCanArrive ? 'bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/15' : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'}`}
                          >
                            {selectedRoute.currentStopId ? `Arrived at ${selectedRoute.stops.find((stop) => stop.id === selectedRoute.currentStopId)?.label || 'current stop'}` : 'Start first leg'}
                          </button>
                        </>
                      ) : null}
                      {selectedRoute.status === 'paused' ? (
                        <button type="button" onClick={handleResumeRoute} className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200">Resume</button>
                      ) : null}
                      {selectedRoute.status !== 'draft' ? (
                        <button type="button" onClick={handleResetRoute} className="rounded-full border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200">Reset route</button>
                      ) : null}
                      {selectedRoute.status === 'completed' ? (
                        <div className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200">Route completed</div>
                      ) : null}
                    </div>

                    <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Current step</p>
                      <p className="mt-2 text-lg font-semibold text-white">
                        {selectedRoute.currentStopId
                          ? selectedRoute.stops.find((stop) => stop.id === selectedRoute.currentStopId)?.label || 'Moving to next stop'
                          : selectedRoute.stops[0]?.label || 'Route ready'}
                      </p>
                      <p className="mt-2 text-sm text-slate-400">
                        {selectedRoute.status === 'live'
                          ? 'Crew is actively moving. Use the arrival action to update progress at each stop.'
                          : selectedRoute.status === 'paused'
                            ? 'Route is paused. Resume when the team is ready to move again.'
                            : selectedRoute.status === 'completed'
                              ? 'The route has reached the destination.'
                              : 'This route is ready to start.'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">ETA</p>
                        <label className="text-[11px] font-medium text-slate-400">
                          <span className="mr-2">Manual</span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={selectedRoute.etaMinutes ?? calculateRouteEta(selectedRoute)}
                            onChange={(event) => handleUpdateRouteEta(event.target.value)}
                            className="w-20 rounded-lg border border-slate-700 bg-slate-950/80 px-2 py-1 text-sm text-white outline-none"
                          />
                        </label>
                      </div>
                      <p className="mt-2 text-3xl font-semibold text-white">{selectedRoute.etaMinutes ?? calculateRouteEta(selectedRoute)} min</p>
                      {routeCountdown ? (
                        <p className="mt-2 text-sm text-cyan-300">Live countdown: {routeCountdown}</p>
                      ) : null}
                      <p className="mt-2 text-sm text-slate-400">Estimated for {selectedRoute.assignedEmployeeIds.length || 1} assigned crew member{selectedRoute.assignedEmployeeIds.length === 1 ? '' : 's'}.</p>
                    </div>

                    <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Assigned crew</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selectedRoute.assignedEmployeeIds.length === 0 ? (
                          <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-400">No crew assigned yet</span>
                        ) : (
                          selectedRoute.assignedEmployeeIds.map((employeeId) => {
                            const employee = employees.find((item: any) => item.id === employeeId);
                            return (
                              <span key={employeeId} className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-100">
                                {employee?.user?.name || employee?.name || `Crew ${employeeId}`}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-white">Route progress</p>
                    <span className="text-xs text-slate-400">Live updates are saved with the route</span>
                  </div>
                  <div className="mt-3">
                    <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                      <span>Completed</span>
                      <span>{routeProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800">
                      <div className="h-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all" style={{ width: `${routeProgress}%` }} />
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    {(selectedRoute.timeline ?? []).slice(-5).reverse().map((entry) => (
                      <div key={entry.id} className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2">
                        <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-cyan-400" />
                        <div>
                          <p className="text-sm text-white">{entry.message}</p>
                          <p className="text-xs text-slate-400">{entry.stopLabel ? `${entry.stopLabel} • ` : ''}{new Date(entry.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'hotels' && (
        <div className="grid gap-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-500">Hotel reservation</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Tour hotel and employee check-in</h2>
              </div>
              <div className="rounded-full bg-cyan-500/10 px-3 py-1 text-sm font-semibold text-cyan-600">
                {employees.filter((employee: any) => employee.hotel_id).length} checked in
              </div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <label className="block text-sm text-slate-500">Tour hotel</label>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <select
                      value={tourHotelId}
                      onChange={(event) => setTourHotelId(event.target.value)}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none"
                    >
                      <option value="">Select tour hotel</option>
                      {hotels.map((hotel) => (
                        <option key={hotel.id} value={hotel.id}>{hotel.name || hotel.title || `Hotel ${hotel.id}`}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleSaveTourHotel}
                      disabled={savingTourHotel}
                      className="rounded-2xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600 disabled:opacity-70"
                    >
                      {savingTourHotel ? 'Saving…' : tourHotelId ? 'Save tour hotel' : 'Clear tour hotel'}
                    </button>
                  </div>
                  {tourHotelSaveError ? (
                    <p className="mt-3 text-sm text-rose-500">{tourHotelSaveError}</p>
                  ) : null}
                </div>

                {selectedTourHotel ? (
                  <div className="rounded-[2rem] border border-slate-200 bg-white shadow-sm">
                    {selectedTourHotel.photos?.[0] ? (
                      <div className="overflow-hidden rounded-t-[2rem] border-b border-slate-200 bg-slate-100">
                        <img
                          src={buildHotelImageUrl(selectedTourHotel.photos[0])}
                          alt={selectedTourHotel.name}
                          loading="lazy"
                          className="h-52 w-full object-cover transition duration-500"
                        />
                      </div>
                    ) : (
                      <div className="flex h-52 items-center justify-center rounded-t-[2rem] border-b border-slate-200 bg-slate-100 text-sm text-slate-500">
                        No image available
                      </div>
                    )}
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-cyan-600 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white shadow-sm">
                              {selectedTourHotel.hotel_type ? selectedTourHotel.hotel_type.charAt(0).toUpperCase() + selectedTourHotel.hotel_type.slice(1) : 'Hotel'}
                            </span>
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
                              {selectedTourHotel.city || selectedTourHotel.country || 'Unknown location'}
                            </span>
                          </div>
                          <h2 className="mt-3 truncate text-2xl font-semibold text-slate-900">{selectedTourHotel.name}</h2>
                          <p className="mt-2 truncate text-sm text-slate-500">
                            {[selectedTourHotel.location, selectedTourHotel.city, selectedTourHotel.country]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                        <ChevronRight className="mt-1 h-6 w-6 text-slate-400" />
                      </div>

                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                          <Star className="h-3.5 w-3.5 text-amber-400" />
                          {selectedTourHotel.star_rating ? `${selectedTourHotel.star_rating}/5` : 'No rating'}
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                          <MapPin className="h-3.5 w-3.5 text-cyan-600" />
                          {selectedTourHotel.rooms ? `${selectedTourHotel.rooms} rooms` : 'Rooms TBD'}
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                          <span className={`h-2.5 w-2.5 rounded-full ${selectedTourHotel.breakfast_included ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                          {selectedTourHotel.breakfast_included ? 'Breakfast included' : 'No breakfast'}
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                          <span className={`h-2.5 w-2.5 rounded-full ${selectedTourHotel.smoking_rooms ? 'bg-amber-400' : 'bg-slate-400'}`}></span>
                          {selectedTourHotel.smoking_rooms ? 'Smoking rooms' : 'No smoking'}
                        </div>
                      </div>

                      <div className="mt-4 space-y-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Description</p>
                          <p className="mt-3 text-sm leading-7 text-slate-600">{selectedTourHotel.description || 'No description provided.'}</p>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">Room types</p>
                            <p className="mt-2 text-sm text-slate-600">{selectedTourHotel.room_types?.join(', ') || 'Not set'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">Cuisines</p>
                            <p className="mt-2 text-sm text-slate-600">{selectedTourHotel.cuisines?.join(', ') || 'Not specified'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {(selectedTourHotel.features || []).slice(0, 3).map((feature: string) => {
                          const Icon = getFeatureIcon(feature);
                          return (
                            <span
                              key={feature}
                              className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-700 shadow-sm"
                            >
                              <Icon className="h-3 w-3 text-cyan-600" />
                              <span>{feature}</span>
                            </span>
                          );
                        })}
                        {selectedTourHotel.features?.length ? (
                          selectedTourHotel.features.length > 3 ? (
                            <span className="inline-flex items-center gap-1 rounded-2xl bg-slate-100 px-3 py-2 text-[11px] font-medium text-slate-500">
                              +{selectedTourHotel.features.length - 3} more
                            </span>
                          ) : null
                        ) : (
                          <span className="rounded-2xl bg-slate-100 px-3 py-2 text-[11px] text-slate-500">No features listed</span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">
                    Choose a hotel above to attach it to this tour and view its profile.
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Assigned tour hotel crew</p>
                <p className="mt-3 text-sm text-slate-700">{tourHotelEmployees.length} employee(s) currently assigned to this hotel.</p>
                <div className="mt-4 space-y-2">
                  {tourHotelEmployees.slice(0, 4).map((employee: any) => (
                    <div key={employee.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                      <p className="text-sm font-semibold text-slate-900">{employee.user?.name || employee.name}</p>
                      <p className="text-xs text-slate-500">{employee.user?.email || employee.email || 'No email'}</p>
                    </div>
                  ))}
                  {tourHotelEmployees.length > 4 ? (
                    <p className="text-xs text-slate-500">And {tourHotelEmployees.length - 4} more employee(s).</p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-500">Employee reservations</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Hotel check-in details</h2>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {employees.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-sm text-slate-500">No employees assigned to this tour yet.</div>
              ) : (
                employees.map((employee: any) => {
                  const currentHotelId = String(employee.hotel?.id ?? employee.hotel_id ?? '');
                  const roomNumberValue = roomNumberDrafts[employee.id] ?? employee.room_number ?? '';
                  const invoiceUrl = employee.invoice_url;
                  const reservationDraft = employeeReservationDrafts[employee.id] ?? {};
                  const checkInDate = reservationDraft.check_in_date ?? employee.check_in_date ?? '';
                  const checkOutDate = reservationDraft.check_out_date ?? employee.check_out_date ?? '';
                  const roomType = reservationDraft.room_type ?? employee.room_type ?? '';
                  const reservationStatus = reservationDraft.reservation_status ?? employee.reservation_status ?? '';
                  const savingReservation = reservationSaving[employee.id];
                  return (
                    <article key={employee.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{employee.user?.name || employee.name || 'Unknown employee'}</p>
                          <p className="text-sm text-slate-500">{employee.user?.email || ''}</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Status: {statusLabel(employee.user?.status ?? employee.status)}</span>
                      </div>

                      <div className="mt-5 grid gap-4 lg:grid-cols-3">
                        <div>
                          <label className="block text-sm text-slate-500">Hotel</label>
                          <select
                            value={currentHotelId}
                            onChange={(event) => handleAssignEmployeeHotel(employee.id, event.target.value)}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none"
                          >
                            <option value="">Select hotel</option>
                            {hotels.map((hotel) => (
                              <option key={hotel.id} value={hotel.id}>{hotel.name || hotel.title || `Hotel ${hotel.id}`}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm text-slate-500">Room number</label>
                          <div className="mt-2 flex gap-2">
                            <input
                              value={roomNumberValue}
                              onChange={(event) => handleRoomNumberChange(employee.id, event.target.value)}
                              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none"
                              placeholder="Room #"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveRoomNumber(employee.id)}
                              className="rounded-2xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600"
                            >
                              Save
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm text-slate-500">Invoice</label>
                          <div className="mt-2 flex items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                              {invoiceUploading[employee.id] ? 'Uploading…' : 'Upload'}
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) uploadInvoiceForEmployee(employee.id, file);
                                }}
                                className="hidden"
                              />
                            </label>
                          </div>
                          {invoiceUrl ? (
                            <a href={invoiceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-cyan-600 hover:text-cyan-700">
                              View uploaded invoice
                            </a>
                          ) : (
                            <p className="mt-2 text-sm text-slate-500">No invoice uploaded yet.</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 grid gap-4 lg:grid-cols-4">
                        <div>
                          <label className="block text-sm text-slate-500">Check-in</label>
                          <input
                            type="date"
                            value={checkInDate}
                            onChange={(event) => handleReservationDraftChange(employee.id, 'check_in_date', event.target.value)}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-slate-500">Check-out</label>
                          <input
                            type="date"
                            value={checkOutDate}
                            onChange={(event) => handleReservationDraftChange(employee.id, 'check_out_date', event.target.value)}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-slate-500">Room type</label>
                          <input
                            value={roomType}
                            onChange={(event) => handleReservationDraftChange(employee.id, 'room_type', event.target.value)}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none"
                            placeholder="e.g. Deluxe"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-slate-500">Reservation status</label>
                          <input
                            value={reservationStatus}
                            onChange={(event) => handleReservationDraftChange(employee.id, 'reservation_status', event.target.value)}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none"
                            placeholder="Reserved / Checked in"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleUpdateEmployeeStatus(employee.id, employee.status === 'at_hotel' ? 'registered' : 'at_hotel')}
                          className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${employee.status === 'at_hotel' ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                        >
                          {employee.status === 'at_hotel' ? 'Checked in' : 'Check in'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEmployeeReservation(employee.id)}
                          disabled={savingReservation}
                          className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70"
                        >
                          {savingReservation ? 'Saving…' : 'Save reservation'}
                        </button>
                        <span className="text-sm text-slate-500">Assigned hotel: {employee.hotel?.name || 'None'}</span>
                      </div>

                      {reservationErrors[employee.id] ? (
                        <p className="mt-3 text-sm text-rose-500">{reservationErrors[employee.id]}</p>
                      ) : null}
                      {hotelTabErrors[employee.id] ? (
                        <p className="mt-3 text-sm text-rose-500">{hotelTabErrors[employee.id]}</p>
                      ) : null}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'employees' && (
        <div className="grid gap-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-500">Assigned employees</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Team roster</h2>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="rounded-full bg-cyan-500/10 px-3 py-1 text-sm font-semibold text-cyan-600">{employees.length} people</div>
                {!isEmployeeRole && (
                  <button
                    type="button"
                    onClick={() => setShowEmployeeForm(true)}
                    className="inline-flex items-center justify-center rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    New Employee
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
              <div className="relative">
                <input
                  type="text"
                  value={employeeSearch}
                  onChange={(event) => setEmployeeSearch(event.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-200"
                />
              </div>
              {!isEmployeeRole && (
                <form onSubmit={handleAddEmployee} className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <select
                    value={newEmployeeId}
                    onChange={(event) => setNewEmployeeId(event.target.value)}
                    className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none"
                  >
                    <option value="">Select employee to add</option>
                    {filteredAvailableEmployees.map((employee) => (
                      <option key={employee.id} value={employee.id}>{employee.name} — {employee.email}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-3xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600 disabled:opacity-70"
                  >
                    Add
                  </button>
                </form>
              )}
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {employees.length === 0 ? (
                <div className="sm:col-span-2 xl:col-span-3 rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                  No employees assigned yet.
                </div>
              ) : (
                employees.map((employee: any) => (
                  <article
                    key={employee.id}
                    className="group h-full rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300/40 hover:shadow-md"
                  >
                    <div className="mb-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Employee ID</p>
                          <p className="mt-2 text-lg font-semibold text-slate-900">#{employee.id}</p>
                        </div>
                        {!isEmployeeRole && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); openStatusModal(employee); }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
                            title="Change status"
                          >
                            <Tag className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">{employee.user?.position || 'Staff'}</span>
                        {(() => {
                          const dispStatus = employee.user?.status ?? employee.status;
                          const dispColor = employee.user?.status_color ?? employee.status_color;
                          return (
                            <span className="rounded-full px-3 py-1 font-semibold text-slate-700" style={{ backgroundColor: statusColor(dispStatus, dispColor), color: dispColor ? '#111827' : undefined }}>
                              {statusLabel(dispStatus)}
                            </span>
                          );
                        })()}
                        {employee.user?.agency?.name ? (
                          <span className="rounded-full bg-white/90 px-2 py-0.5 font-medium text-slate-700 border border-slate-200">{employee.user.agency.name}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-slate-500">Name</p>
                        <p className="mt-1 text-base font-semibold text-slate-900">{employee.user?.name || 'Unknown'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Email</p>
                        <p className="mt-1 text-sm text-slate-700">{employee.user?.email || 'No email'}</p>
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

                      {!isEmployeeRole && (
                        <div className="mt-4">
                          <label className="block text-sm text-slate-500">Hotel assignment</label>
                          <select
                            value={String(employee.hotel?.id ?? employee.hotel_id ?? '')}
                            onChange={(event) => handleAssignEmployeeHotel(employee.id, event.target.value)}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                          >
                            <option value="">None</option>
                            {hotels.map((hotel) => (
                              <option key={hotel.id} value={hotel.id}>{hotel.name || hotel.title || `Hotel ${hotel.id}`}</option>
                            ))}
                          </select>
                          {hotelAssignError ? (
                            <p className="mt-2 text-xs text-rose-500">{hotelAssignError}</p>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-sm">
                      {!isEmployeeRole && (
                        <button
                          type="button"
                          onClick={() => router.push(`/dashboard/admin/employees/${employee.user?.id ?? employee.id}`)}
                          className="rounded-full bg-cyan-600 px-3 py-2 text-white transition hover:bg-cyan-700"
                        >
                          View profile
                        </button>
                      )}
                      {!isEmployeeRole && (
                        <button
                          type="button"
                          onClick={() => router.push(`/dashboard/admin/employees/${employee.user?.id ?? employee.id}/tasks`)}
                          className="rounded-full border border-cyan-600 bg-white px-3 py-2 text-cyan-700 transition hover:bg-cyan-50"
                        >
                          View tasks
                        </button>
                      )}
                      {!isEmployeeRole && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!effectiveTourId) return;
                            try {
                              const res = await apiClient.post(`/tours/${effectiveTourId}/rooms/private`, { user_id: employee.user?.id ?? employee.id });
                              const room = res.data?.data ?? res.data ?? null;
                            if (room) {
                              const all = await apiClient.get(`/tours/${effectiveTourId}/rooms`);
                              const normalizedRooms = all.data?.data ?? all.data ?? [];
                              setRooms(normalizedRooms);
                              setActiveTab('chat');
                              setActiveRoom(room.id);
                              const m = await apiClient.get(`/tours/${effectiveTourId}/messages?room_id=${room.id}`);
                              setMessages(m.data?.data ?? m.data ?? []);
                            }
                          } catch (err) {
                            console.error('Failed to start private chat', err);
                          }
                        }}
                          className="rounded-full bg-slate-100 px-3 py-2 text-slate-700 transition hover:bg-slate-200"
                        >
                          Message
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <TaskPanel
          tasks={tasks}
          tourId={effectiveTourId}
          employeeId={selectedEmployeeProfile?.user?.id ?? 0}
          employees={employees}
          onTasksUpdated={setTasks}
          showOpenTaskSpaceLink={false}
          isEmployeeRole={isEmployeeRole}
        />
      )}

      {activeTab === 'activity' && (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Activity log</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Tour events</h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{activity.length} entries</span>
            </div>

            <div className="mt-6 space-y-3">
              {activity.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">No activity recorded yet.</div>
              ) : (
                activity.map((event: any) => {
                  const actor = event.user?.name || event.actor_name || 'Unknown';
                  const section = (() => {
                    if (event.model_type === 'routes' || event.action?.includes('route') || event.action === 'routes_updated') return 'Routes';
                    if (event.model_type === 'tour_task' || event.action?.includes('task')) return 'Tasks';
                    if (event.model_type === 'tour_employee' || event.action?.includes('employee')) return 'Employees';
                    if (event.model_type === 'chat_message' || event.action?.includes('message')) return 'Chat';
                    if (event.action?.includes('expense')) return 'Expenses';
                    return event.model_type ? event.model_type.replace(/_/g, ' ') : 'Tour';
                  })();

                  return (
                    <div key={event.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900">{actor}</span>
                            <span className="text-xs text-slate-500">{new Date(event.created_at).toLocaleString()}</span>
                          </div>
                          <span className="ml-3 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">{section}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500">{event.action?.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-700">{event.description}</p>
                      {/* If structured data exists, show quick info capsules */}
                      {event.data && typeof event.data === 'object' && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {Object.entries(event.data).map(([k, v]) => (
                            <div key={k} className="rounded-full bg-white/80 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">{k}: {typeof v === 'string' || typeof v === 'number' ? String(v).slice(0,40) : Array.isArray(v) ? `${v.length} items` : 'details'}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">Log event</h3>
            <form onSubmit={handleCreateEvent} className="mt-5 space-y-4">
              <label className="block text-sm text-slate-600">Type</label>
              <select
                value={newEvent.type}
                onChange={(event) => setNewEvent({ ...newEvent, type: event.target.value as TourActivityType })}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
              >
                {eventOptions.map((eventOption) => (
                  <option key={eventOption.id} value={eventOption.id}>{eventOption.label}</option>
                ))}
              </select>

              <label className="block text-sm text-slate-600">Description</label>
              <textarea
                value={newEvent.description}
                onChange={(event) => setNewEvent({ ...newEvent, description: event.target.value })}
                className="w-full min-h-[120px] rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                placeholder="Describe what happened"
              />
              <label className="block text-sm text-slate-600">Details</label>
              <input
                value={newEvent.metadata}
                onChange={(event) => setNewEvent({ ...newEvent, metadata: event.target.value })}
                placeholder="Optional details, e.g. expense amount or team note"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
              />
              <button type="submit" disabled={saving} className="w-full rounded-3xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600 disabled:opacity-70">
                Log event
              </button>
            </form>
          </aside>
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_3.1fr]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Rooms</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">Chat channels</h3>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{rooms.length}</span>
            </div>
            <div className="mt-5 space-y-3">
              {rooms.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">No rooms created yet.</div>
              ) : (
                rooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      setActiveRoom(room.id);
                      setRoomMemberModalOpen(true);
                    }}
                    className={`group flex w-full cursor-pointer items-center gap-4 rounded-3xl border px-4 py-3 text-left transition ${String(activeRoom) === String(room.id) ? 'border-cyan-500 bg-cyan-500/10 text-cyan-700 shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-200 hover:bg-cyan-50'}`}
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-3xl bg-cyan-500/10 text-cyan-600 shadow-sm">
                      {(() => {
                        const Icon = getRoomIconComponent(room.icon);
                        return <Icon className="h-5 w-5" />;
                      })()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{room.name}</p>
                          <p className="truncate text-xs text-slate-500">{room.description || 'Tour chat room'}</p>
                        </div>
                        {room.members?.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-700">
                            <Users className="h-3.5 w-3.5" />
                            {room.members.length}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-700">Create room</p>
              <div className="mt-3 grid gap-3">
                <input
                  value={roomName}
                  onChange={(event) => setRoomName(event.target.value)}
                  placeholder="New room name"
                  className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900"
                />
                <div className="flex flex-wrap items-center gap-2">
                  {roomIconOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setNewRoomIcon(option.id)}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border ${newRoomIcon === option.id ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600' : 'border-slate-200 bg-white text-slate-500'} transition`}
                    >
                      <option.Icon className="h-5 w-5" />
                    </button>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    if (!effectiveTourId || !roomName.trim()) return;
                    try {
                      const created = await apiClient.post(`/tours/${effectiveTourId}/rooms`, {
                        name: roomName.trim(),
                        icon: newRoomIcon,
                      });
                      setRoomName('');
                      setNewRoomIcon('message-circle');
                      const rRes = await apiClient.get(`/tours/${effectiveTourId}/rooms`);
                      setRooms(rRes.data?.data ?? rRes.data ?? []);
                      if (created.data?.id) setActiveRoom(created.data.id);
                    } catch (err) {
                      console.error('Failed to create room', err);
                    }
                  }}
                  type="button"
                  className="mt-3 w-full rounded-3xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600"
                >
                  Create
                </button>
              </div>
            </div>
          </aside>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col overflow-hidden h-full min-h-[720px]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-3xl bg-cyan-500/10 text-cyan-600 shadow-sm">
                  {(() => {
                    const Icon = getRoomIconComponent(activeRoomDetails?.icon);
                    return <Icon className="h-6 w-6" />;
                  })()}
                </span>
                <div>
                  <p className="text-sm text-slate-500">{activeRoomName}</p>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-900">{activeRoomDetails?.name ?? 'Current room'}</h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-3xl bg-slate-50 px-4 py-2 text-sm text-slate-600">{activeRoomMessages.length} messages</div>
                <button
                  type="button"
                  onClick={() => setRoomEditModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-3xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-cyan-200 hover:text-cyan-600"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit room
                </button>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-500">{activeRoomDescription}</p>

            <div ref={messageListRef} className="mt-6 flex-1 min-h-[420px] max-h-[calc(100vh-330px)] space-y-3 overflow-y-auto rounded-3xl border border-slate-200 bg-slate-50 p-4">
              {activeRoomMessages.length === 0 ? (
                <div className="flex min-h-[260px] items-center justify-center text-center text-sm text-slate-500">No messages yet. Start the conversation.</div>
              ) : (
                activeRoomMessages.map((message: any, index: number) => {
                  const isMine = String(message.sender?.id || '') === String(tour?.created_by || '') || String(message.sender?.id || '') === String(message.sender_id || '');
                  return (
                    <div
                      key={message.id || message.created_at || index}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[85%] rounded-[2rem] border px-4 py-3 shadow-sm ${isMine ? 'border-cyan-200 bg-cyan-500/10 text-slate-900' : 'border-slate-200 bg-white text-slate-700'}`}>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className={`text-sm font-semibold ${isMine ? 'text-cyan-700' : 'text-slate-900'}`}>{message.sender?.name || 'System'}</p>
                            <p className="text-xs text-slate-500">{message.created_at ? new Date(message.created_at).toLocaleString() : ''}</p>
                          </div>
                          <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${isMine ? 'bg-cyan-100 text-cyan-700' : 'bg-slate-100 text-slate-500'}`}>{message.type ?? 'message'}</span>
                        </div>
                        <p className="mt-4 text-sm leading-7">{message.message || message.text}</p>
                        {message.attachment_url ? (
                          <a href={message.attachment_url} target="_blank" rel="noreferrer" className={`mt-4 inline-flex items-center gap-2 text-sm font-semibold ${isMine ? 'text-cyan-700' : 'text-cyan-600'}`}>
                            View attachment
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveTourId) return;
                if (!draftMessage.trim() && !attachedFileUrl.trim()) return;
                try {
                  await apiClient.post(`/tours/${effectiveTourId}/messages`, {
                    message: draftMessage,
                    room_id: activeRoom,
                    attachment_url: attachedFileUrl || undefined,
                  });
                  setDraftMessage('');
                  setSelectedFileName('');
                  setAttachedFileUrl('');
                  const res = await apiClient.get(`/tours/${effectiveTourId}/messages`);
                  setMessages(res.data?.data ?? res.data ?? []);
                } catch (err) {
                  console.error('Failed to send message', err);
                }
              }}
              className="mt-6 space-y-4"
            >
              <div className="relative">
                <textarea
                  ref={messageTextareaRef}
                  value={draftMessage}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDraftMessage(value);
                    const caret = event.target.selectionStart || value.length;
                    const before = value.slice(0, caret);
                    const match = before.match(/@([\w\s\-\.]*)$/);
                    if (match) {
                      const query = match[1].toLowerCase();
                      const suggestions = availableEmployees.filter((emp) => {
                        const name = (emp.name || '').toLowerCase();
                        const email = (emp.email || '').toLowerCase();
                        return query.length === 0 ? true : name.includes(query) || email.includes(query);
                      }).slice(0, 6);
                      setMentionSuggestions(suggestions);
                      setShowMentions(suggestions.length > 0);
                    } else {
                      setShowMentions(false);
                    }
                  }}
                  rows={5}
                  placeholder="Write a message to the room"
                  className="w-full resize-none rounded-[2rem] border border-slate-200 bg-white px-5 py-4 text-sm text-slate-900 shadow-sm"
                />
                {showMentions && mentionSuggestions.length > 0 ? (
                  <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-48 overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-lg">
                    {mentionSuggestions.map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
                        onMouseDown={(ev) => {
                          ev.preventDefault();
                          const textarea = messageTextareaRef.current;
                          if (!textarea) return;
                          const caret = textarea.selectionStart || textarea.value.length;
                          const before = textarea.value.slice(0, caret);
                          const after = textarea.value.slice(caret);
                          const newBefore = before.replace(/@([\w\s\-\.]*)$/, '@' + (emp.name || emp.email));
                          const next = newBefore + after;
                          setDraftMessage(next);
                          setShowMentions(false);
                          textarea.focus();
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{emp.name || emp.email}</span>
                          <span className="text-xs text-slate-400">@{emp.email?.split('@')[0] ?? ''}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <button type="submit" className="rounded-3xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600">
                  Send
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-slate-700 transition hover:bg-slate-100">
                  Attach file
                  <input
                    type="file"
                    onChange={async (ev) => {
                      const f = ev.target.files?.[0];
                      if (!f || !effectiveTourId) return;
                      try {
                        const form = new FormData();
                        form.append('file', f);
                        form.append('room_id', String(activeRoom ?? ''));
                        const up = await apiClient.post('/uploads', form, { headers: { 'Content-Type': 'multipart/form-data' } });
                        const url = up.data?.data?.url ?? up.data?.url ?? up.data?.data?.path ?? null;
                        if (url) {
                          setAttachedFileUrl(url);
                          setSelectedFileName(f.name);
                        }
                      } catch (err) {
                        console.error('Upload failed', err);
                        alert('Upload failed');
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <button type="button" onClick={() => { setDraftMessage(''); setSelectedFileName(''); setAttachedFileUrl(''); setShowMentions(false); }} className="rounded-full bg-slate-100 px-4 py-2 text-slate-700">
                  Clear
                </button>
              </div>
              {selectedFileName ? (
                <div className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  Attached: <span className="font-semibold text-slate-900">{selectedFileName}</span>
                </div>
              ) : null}
            </form>
          </section>
        </div>
      )}

      <Dialog open={roomEditModalOpen} onOpenChange={setRoomEditModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit room</DialogTitle>
            <DialogDescription>Update the room name, icon, and description.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <label className="block text-sm text-slate-600">Room name</label>
            <input
              value={roomEditName}
              onChange={(event) => setRoomEditName(event.target.value)}
              className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
            />
            <label className="block text-sm text-slate-600">Description</label>
            <textarea
              value={roomEditDescription}
              onChange={(event) => setRoomEditDescription(event.target.value)}
              className="w-full min-h-[120px] rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
            />
            <div>
              <p className="text-sm text-slate-600">Room icon</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {roomIconOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setRoomEditIcon(option.id)}
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-3xl border text-slate-500 transition ${roomEditIcon === option.id ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600' : 'border-slate-200 bg-white'}`}
                  >
                    <option.Icon className="h-5 w-5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <button type="button" className="rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 transition hover:bg-slate-100">Cancel</button>
            </DialogClose>
            <button type="button" onClick={handleSaveRoomEdit} className="rounded-3xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600">Save room</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={roomMemberModalOpen} onOpenChange={setRoomMemberModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Room members</DialogTitle>
            <DialogDescription>Review current participants and add new users to this room.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Current members</p>
                  <p className="text-xs text-slate-500">Manage room participants in one place.</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{activeRoomMembers.length} members</span>
              </div>
              <div className="mt-3 max-h-52 overflow-y-auto space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-3">
                {activeRoomMembers.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500">No members added yet.</div>
                ) : (
                  activeRoomMembers.map((member: any) => (
                    <div key={member.id} className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{member.name || member.email || 'Guest'}</p>
                        <p className="text-xs text-slate-500">{member.email || 'No email'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRoomMember(member.id)}
                        className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 transition hover:border-rose-200 hover:text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <input
                value={roomMemberSearch}
                onChange={(event) => setRoomMemberSearch(event.target.value)}
                placeholder="Search users"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
              />
              <div className="mt-4 max-h-72 overflow-y-auto space-y-2">
                {availableEmployees.filter((emp) => {
                  const employee = emp.user || emp;
                  const alreadyMember = activeRoomMembers.some((member: any) => String(member.id) === String(employee.id));
                  const query = roomMemberSearch.trim().toLowerCase();
                  const match = query.length === 0 || (employee.name || '').toLowerCase().includes(query) || (employee.email || '').toLowerCase().includes(query);
                  return !alreadyMember && match;
                }).map((employeeOrTourEmployee) => {
                  const employee = (employeeOrTourEmployee as any).user || employeeOrTourEmployee;
                  return (
                    <button
                      key={employee.id}
                      type="button"
                      onClick={() => {
                        const idValue = Number(employee.id);
                        setSelectedRoomMemberIds((prev) => prev.includes(idValue) ? prev.filter((id) => id !== idValue) : [...prev, idValue]);
                      }}
                      className={`w-full rounded-3xl border px-4 py-3 text-left transition ${selectedRoomMemberIds.includes(Number(employee.id)) ? 'border-cyan-500 bg-cyan-500/10 text-cyan-900' : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-200 hover:bg-cyan-50'}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{employee.name || employee.email}</p>
                          <p className="text-xs text-slate-500">{employee.email || 'No email'}</p>
                        </div>
                        {selectedRoomMemberIds.includes(Number(employee.id)) ? (
                          <span className="rounded-full bg-cyan-500 px-2 py-1 text-xs font-semibold text-white">Selected</span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <button type="button" className="rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 transition hover:bg-slate-100">Cancel</button>
            </DialogClose>
            <button type="button" onClick={handleAddRoomMembers} className="rounded-3xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600">Add members</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {activeTab === 'notifications' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">Notifications</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Tour alerts</h2>
            </div>
            <span className="rounded-full bg-rose-500/10 px-3 py-1 text-sm font-semibold text-rose-600">{unreadNotificationsCount} unread</span>
          </div>
          <div className="mt-6 space-y-4">
            {notifications.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">No notifications yet.</div>
            ) : (
              notifications.map((notification: any) => {
                const data = notification.data || (notification.data && JSON.parse(notification.data)) || {};
                const title = notification.type === 'tour_message'
                  ? 'New tour message'
                  : notification.type?.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Notification';
                const messageText = data.message || 'You have a new notification.';
                return (
                  <div key={notification.id} className={`rounded-3xl border p-4 ${notification.read ? 'border-slate-200 bg-slate-50' : 'border-cyan-200 bg-cyan-50'}`}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">{title}</span>
                          {!notification.read ? (
                            <span className="rounded-full bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-700">Unread</span>
                          ) : null}
                        </div>
                        <p className="text-sm text-slate-700">{messageText}</p>
                        <p className="text-xs text-slate-500">{notification.created_at ? new Date(notification.created_at).toLocaleString() : ''}</p>
                      </div>
                      {!notification.read && (
                        <button
                          onClick={async () => {
                            try {
                              await apiClient.post(`/notifications/${notification.id}/read`, {});
                              await refreshNotifications();
                            } catch (err) {
                              console.error('Unable to mark notification read', err);
                            }
                          }}
                          className="rounded-3xl bg-white px-4 py-2 text-xs font-semibold text-cyan-600 shadow-sm"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
