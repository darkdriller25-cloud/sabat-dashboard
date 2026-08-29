'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Airplay,
  ArrowLeft,
  Bed,
  Check,
  ChevronRight,
  Coffee,
  Dumbbell,
  Gamepad,
  GlassWater,
  Heart,
  Home,
  Info,
  LayoutGrid,
  ListCheck,
  Loader,
  MapPin,
  Search,
  Star,
  Trash,
  Waves,
  Wifi,
  Users,
} from 'lucide-react';

interface Hotel {
  id: number;
  name: string;
  hotel_type?: string;
  city?: string;
  country?: string;
  location?: string;
  address?: string;
  phone?: string;
  email?: string;
  description?: string;
  rooms?: number;
  star_rating?: number;
  breakfast_included?: boolean;
  smoking_rooms?: boolean;
  room_types?: string[];
  plans?: Array<{ name?: string; price?: number }>;
  bed_types?: string[];
  cuisines?: string[];
  features?: string[];
  photos?: Array<string | { src?: string; caption?: string }>;
}

interface HotelFormState {
  name: string;
  hotel_type: 'hotel' | 'motel' | 'hostel' | 'resort' | 'other';
  custom_hotel_type: string;
  city: string;
  country: string;
  location: string;
  address: string;
  phone: string;
  email: string;
  description: string;
  rooms: string;
  star_rating: string;
  breakfast_included: boolean;
  smoking_rooms: boolean;
  room_types: string[];
  bed_types: string[];
  cuisines: string[];
  features: string[];
  photos: string[];
  currency: string;
  plans: Array<{ name: string; price: string }>;
}

const createEmptyFormState = (): HotelFormState => ({
  name: '',
  hotel_type: 'hotel',
  custom_hotel_type: '',
  city: '',
  country: '',
  location: '',
  address: '',
  phone: '',
  email: '',
  description: '',
  rooms: '',
  star_rating: '',
  breakfast_included: false,
  smoking_rooms: false,
  room_types: [],
  bed_types: [],
  cuisines: [],
  features: [],
  photos: [],
  currency: 'USD',
  plans: [],
});

const TYPE_OPTIONS = ['hotel', 'motel', 'hostel', 'resort', 'other'] as const;
const FEATURE_OPTIONS = ['Pool', 'Spa', 'Gym', 'Game Room', 'Restaurant', 'Bar', 'Airport Shuttle', 'Free WiFi', 'Conference Room'];
const ROOM_TYPE_OPTIONS = ['Standard', 'Deluxe', 'Suite', 'Double', 'Single', 'Family'];
const BED_TYPE_OPTIONS = ['King', 'Queen', 'Twin', 'Double', 'Bunk'];
const CUISINE_OPTIONS = ['Italian', 'Japanese', 'Local', 'International', 'Mediterranean', 'Thai', 'Indian', 'French'];
const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD (US Dollar)' },
  { value: 'EUR', label: 'EUR (Euro)' },
  { value: 'GBP', label: 'GBP (British Pound)' },
  { value: 'TOM', label: 'TOM (Toman)' },
  { value: 'IRR', label: 'IRR (Iranian Rial)' },
  { value: 'AED', label: 'AED (UAE Dirham)' },
  { value: 'SAR', label: 'SAR (Saudi Riyal)' },
];

const normalizeTagValue = (value: string) => value.trim();

const formatNumberWithCommas = (value: string) => {
  const digitsOnly = value.replace(/[^0-9]/g, '');
  if (!digitsOnly) return '';
  return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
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

const buildImageUrl = (filePath?: string | { src?: string; caption?: string }) => {
  if (!filePath) return '';
  // Handle object format (e.g., { src?: string; caption?: string })
  const pathString = typeof filePath === 'object' ? filePath.src : filePath;
  if (!pathString) return '';
  const normalizedPath = pathString.replace(/\\/g, '/');
  if (/^https?:\/\//.test(normalizedPath)) return normalizedPath;
  const assetBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') || 'http://localhost:8000';
  let rawPath = normalizedPath.replace(/^\/+/, '');
  if (rawPath.startsWith('storage/')) rawPath = rawPath.slice('storage/'.length);
  return `${assetBaseUrl}/storage/${rawPath}`;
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

const addChip = (value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
  const normalized = normalizeTagValue(value);
  if (!normalized) return;
  setter((prev) => (prev.includes(normalized) ? prev : [...prev, normalized]));
};

const removeChip = (index: number, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
  setter((prev) => prev.filter((_, idx) => idx !== index));
};

const parsePlans = (plans: Array<{ name: string; price: string }>) =>
  plans.map((plan) => ({
    name: plan.name,
    price: Number(plan.price || 0),
  }));

export default function AdminHotelsPage() {
  const router = useRouter();
  const { canAccess, isLoading } = usePermissions();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [starFilter, setStarFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [featureFilter, setFeatureFilter] = useState<string[]>([]);
  const [breakfastFilter, setBreakfastFilter] = useState<'all' | 'included' | 'excluded'>('all');
  const [smokingFilter, setSmokingFilter] = useState<'all' | 'available' | 'unavailable'>('all');

  const clearFilters = () => {
    setSearch('');
    setCityFilter('all');
    setTypeFilter('all');
    setFeatureFilter([]);
    setStarFilter('all');
    setBreakfastFilter('all');
    setSmokingFilter('all');
  };
  const [showForm, setShowForm] = useState(false);
  const [formState, setFormState] = useState<HotelFormState>(() => createEmptyFormState());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [editingHotelId, setEditingHotelId] = useState<number | null>(null);
  const [showCropDialog, setShowCropDialog] = useState(false);
  const [selectedPhotoSrc, setSelectedPhotoSrc] = useState<string | null>(null);
  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [cropLoading, setCropLoading] = useState(false);
  
  const [viewMode, setViewMode] = useState<'grid-2' | 'grid-3' | 'list'>('grid-2');
  
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per file

  // Compress image File to be under MAX_FILE_SIZE if possible
  const compressImage = async (file: File, maxSize = MAX_FILE_SIZE): Promise<File | null> => {
    try {
      const imgBitmap = await createImageBitmap(file);
      const maxDim = 1600; // downscale larger images
      let { width, height } = imgBitmap;
      const ratio = Math.min(1, maxDim / Math.max(width, height));
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(imgBitmap, 0, 0, width, height);

      // Try several quality levels
      for (let q = 0.9; q >= 0.4; q -= 0.1) {
        const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', q));
        if (!blob) continue;
        if (blob.size <= maxSize) {
          return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
        }
      }

      // Last attempt: take whatever smallest we have at lowest quality
      const lastBlob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.4));
      if (lastBlob && lastBlob.size <= maxSize) return new File([lastBlob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
      // If still too large, return null to indicate failure
      return null;
    } catch (err) {
      console.error('Compression failed', err);
      return null;
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

  const getCroppedImageFile = async (imageSrc: string, cropArea: Area, fileName: string): Promise<File> => {
    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    canvas.width = cropArea.width;
    canvas.height = cropArea.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to get canvas context');
    ctx.drawImage(
      image,
      cropArea.x,
      cropArea.y,
      cropArea.width,
      cropArea.height,
      0,
      0,
      cropArea.width,
      cropArea.height
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to crop image'));
          return;
        }
        resolve(new File([blob], fileName.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
      }, 'image/jpeg');
    });
  };

  const openPhotoPicker = () => fileInputRef.current?.click();

  const handlePhotoSelection = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const src = await readFileAsDataUrl(file);
    setSelectedPhotoFile(file);
    setSelectedPhotoSrc(src);
    setShowCropDialog(true);
    event.target.value = '';
  };

  const handleCropComplete = useCallback((_, croppedAreaPixelsValue: Area) => {
    setCroppedAreaPixels(croppedAreaPixelsValue);
  }, []);

  const applyCrop = async () => {
    if (!selectedPhotoSrc || !selectedPhotoFile || !croppedAreaPixels) return;
    setCropLoading(true);
    try {
      const croppedFile = await getCroppedImageFile(selectedPhotoSrc, croppedAreaPixels, selectedPhotoFile.name);
      const finalFile = croppedFile.size <= MAX_FILE_SIZE ? croppedFile : (await compressImage(croppedFile, MAX_FILE_SIZE)) ?? croppedFile;
      setPhotoFiles((prev) => [...prev, finalFile]);
      setShowCropDialog(false);
      setSelectedPhotoSrc(null);
      setSelectedPhotoFile(null);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
    } catch (err) {
      console.error('Crop failed', err);
      setError('Could not crop the image. Please try again.');
    } finally {
      setCropLoading(false);
    }
  };

  

  useEffect(() => {
    if (isLoading) return;
    if (!canAccess(['sabat_admin'])) {
      router.replace('/dashboard');
      return;
    }
    void fetchHotels();
  }, [isLoading, canAccess, router]);

  const fetchHotels = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get('/admin/hotels');
      const payload = response.data?.data ?? response.data ?? [];
      const list = Array.isArray(payload) ? payload : payload.items ?? [];
      setHotels(list);
    } catch (err: any) {
      console.error('Failed to load hotels', err);
      setError(err?.message || 'Failed to load hotels');
      setHotels([]);
    } finally {
      setLoading(false);
    }
  };

  const cityOptions = useMemo(
    () => Array.from(new Set(hotels.map((hotel) => hotel.city).filter(Boolean))).sort(),
    [hotels]
  );

  const hotelTypeOptions = useMemo(
    () => Array.from(new Set(hotels.map((hotel) => hotel.hotel_type).filter(Boolean))).sort(),
    [hotels]
  );

  const featureOptions = useMemo(
    () => Array.from(new Set(hotels.flatMap((hotel) => hotel.features ?? []))).sort(),
    [hotels]
  );

  const filteredHotels = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return hotels.filter((hotel) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          hotel.name,
          hotel.city,
          hotel.country,
          hotel.location,
          hotel.address,
          hotel.description,
          hotel.features?.join(' '),
          hotel.cuisines?.join(' '),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedSearch));

      const matchesCity = cityFilter === 'all' || hotel.city === cityFilter;
      const matchesType = typeFilter === 'all' || hotel.hotel_type === typeFilter;
      const matchesStar = starFilter === 'all' || String(hotel.star_rating ?? '0') === starFilter;
      const matchesBreakfast =
        breakfastFilter === 'all' ||
        (breakfastFilter === 'included' ? hotel.breakfast_included : !hotel.breakfast_included);
      const matchesSmoking =
        smokingFilter === 'all' ||
        (smokingFilter === 'available' ? hotel.smoking_rooms : !hotel.smoking_rooms);
      const matchesFeatures =
        featureFilter.length === 0 ||
        featureFilter.every((feature) => hotel.features?.includes(feature));
      return (
        matchesSearch &&
        matchesCity &&
        matchesType &&
        matchesStar &&
        matchesBreakfast &&
        matchesSmoking &&
        matchesFeatures
      );
    });
  }, [cityFilter, featureFilter, hotels, search, starFilter, typeFilter, breakfastFilter, smokingFilter]);

  const handleInput = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = event.currentTarget;
    const checked = type === 'checkbox' && event.currentTarget instanceof HTMLInputElement ? event.currentTarget.checked : false;
    setFormState((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleDeleteHotel = async (hotelId: number) => {
    if (!window.confirm('Delete this hotel? This cannot be undone.')) return;
    setDeletingHotelId(hotelId);
    try {
      await apiClient.delete(`/admin/hotels/${hotelId}`);
      setHotels((prev) => prev.filter((hotel) => hotel.id !== hotelId));
    } catch (err: any) {
      console.error('Failed to delete hotel', err);
      setError(err?.message || 'Unable to delete hotel. Please try again.');
    } finally {
      setDeletingHotelId(null);
    }
  };

  const handleListInput = (name: keyof HotelFormState, value: string) => {
    if (!value.trim()) return;
    setFormState((prev) => {
      const current = prev[name] as string[];
      const normalized = normalizeTagValue(value);
      if (current.includes(normalized)) return prev;
      return { ...prev, [name]: [...current, normalized] } as HotelFormState;
    });
  };

  const handleRemoveListItem = (name: keyof HotelFormState, index: number) => {
    setFormState((prev) => {
      const current = prev[name] as string[];
      return { ...prev, [name]: current.filter((_, idx) => idx !== index) } as HotelFormState;
    });
  };

  const handlePlanChange = (index: number, field: 'name' | 'price', value: string) => {
    setFormState((prev) => ({
      ...prev,
      plans: prev.plans.map((plan, idx) => {
        if (idx !== index) return plan;
        return {
          ...plan,
          [field]: field === 'price' ? formatNumberWithCommas(value) : value,
        };
      }),
    }));
  };

  const addPlan = () => {
    setFormState((prev) => ({ ...prev, plans: [...prev.plans, { name: '', price: '' }] }));
  };

  const removePlan = (index: number) => {
    setFormState((prev) => ({ ...prev, plans: prev.plans.filter((_, idx) => idx !== index) }));
  };

  const resetForm = () => {
    setFormState(createEmptyFormState());
    setFormErrors({});
    setPhotoFiles([]);
    setEditingHotelId(null);
  };

  const [deletingHotelId, setDeletingHotelId] = useState<number | null>(null);

  const handleSaveHotel = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormErrors({});

    try {
      // Build FormData to allow file uploads
      const formData = new FormData();
      formData.append('name', formState.name.trim());
      formData.append('hotel_type', formState.hotel_type === 'other' ? formState.custom_hotel_type.trim() || 'other' : formState.hotel_type);
      formData.append('city', formState.city.trim() || '');
      formData.append('country', formState.country.trim() || '');
      formData.append('location', formState.location.trim() || '');
      formData.append('address', formState.address.trim() || '');
      formData.append('phone', formState.phone.trim() || '');
      formData.append('email', formState.email.trim() || '');
      formData.append('description', formState.description.trim() || '');
      formData.append('rooms', formState.rooms ? String(Number(formState.rooms)) : '');
      formData.append('star_rating', formState.star_rating ? String(Number(formState.star_rating)) : '');
      formData.append('breakfast_included', formState.breakfast_included ? '1' : '0');
      formData.append('smoking_rooms', formState.smoking_rooms ? '1' : '0');

      formState.room_types.forEach((rt) => formData.append('room_types[]', rt));
      formState.bed_types.forEach((bt) => formData.append('bed_types[]', bt));
      formState.cuisines.forEach((c) => formData.append('cuisines[]', c));
      formState.features.forEach((f) => formData.append('features[]', f));
      formData.append('currency', formState.currency);

      // Plans: append only valid entries. Remove any blank rows before upload.
      const validPlans = formState.plans
        .map((plan) => ({
          name: plan.name.trim(),
          price: plan.price.replace(/,/g, '').trim(),
        }))
        .filter((plan) => plan.name !== '');

      validPlans.forEach((plan, i) => {
        formData.append(`plans[${i}][name]`, plan.name);
        formData.append(`plans[${i}][price]`, plan.price || '0');
      });

      // Append any existing photo URLs and selected files
      const existingPhotos = Array.isArray(formState.photos) ? formState.photos : [];
      existingPhotos.forEach((p) => formData.append('photos[]', p));
      photoFiles.forEach((file) => formData.append('photos[]', file));
      console.debug('Saving hotel - existingPhotos:', existingPhotos, 'photoFiles:', photoFiles.map((f) => f.name));

      let response;
      if (editingHotelId) {
        formData.append('_method', 'PUT');
        response = await apiClient.post(`/admin/hotels/${editingHotelId}`, formData);
      } else {
        response = await apiClient.post('/admin/hotels', formData);
      }
      const createdHotel = response.data?.data ?? response.data;
      if (createdHotel) {
        setHotels((prev) => {
          if (editingHotelId) return prev.map((h) => (h.id === createdHotel.id ? createdHotel : h));
          return [createdHotel, ...prev];
        });
      }
      resetForm();
      setShowForm(false);
      // After creating a hotel, navigate to its detail page so user lands on the newly created hotel
      if (createdHotel && (createdHotel.id ?? createdHotel.ID ?? createdHotel._id)) {
        const id = createdHotel.id ?? createdHotel.ID ?? createdHotel._id;
        try {
          router.push(`/dashboard/admin/hotels/${id}`);
        } catch (e) {
          // ignore routing errors
        }
      }
    } catch (err: any) {
      console.error('Failed to save hotel', err);
      if (err.data?.errors) {
        setFormErrors(
          Object.entries(err.data.errors).reduce((acc, [key, value]) => ({
            ...acc,
            [key]: Array.isArray(value) ? String(value[0]) : String(value),
          }), {} as Record<string, string>)
        );
      } else {
        setError(err.message || 'Unable to save hotel');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8 md:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-600">Hotels</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">Hotel management</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">Manage accommodation partners, filter by city and rating, and add new hotel options for tour bookings.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {/* Import button hidden temporarily */}
              <button
                onClick={() => router.push('/dashboard/admin')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to admin
              </button>
              <button
                onClick={() => setShowForm((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-500"
              >
                {showForm ? 'Close form' : 'Add new hotel'}
              </button>
            </div>
          </div>
        </div>

        {showForm && (
          <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">New hotel details</h2>
            <p className="mt-1 text-sm text-slate-500">Capture the essential hotel data so tours can assign accommodation cleanly.</p>
            <form onSubmit={handleSaveHotel} className="mt-6 grid gap-6 lg:grid-cols-2">
              <label className="block lg:col-span-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="text-sm font-medium text-slate-700">Hotel name</span>
                    <p className="text-xs text-slate-500">Enter hotel details below.</p>
                  </div>
                  {/* PDF attach button hidden temporarily */}
                </div>
                <input
                  name="name"
                  value={formState.name}
                  onChange={handleInput}
                  required
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
                {formErrors.name && <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>}
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">City</span>
                <input
                  name="city"
                  value={formState.city}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Country</span>
                <input
                  name="country"
                  value={formState.country}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Location / area</span>
                <input
                  name="location"
                  value={formState.location}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block lg:col-span-2">
                <span className="text-sm font-medium text-slate-700">Address</span>
                <input
                  name="address"
                  value={formState.address}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Phone</span>
                <input
                  name="phone"
                  value={formState.phone}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Email</span>
                <input
                  type="email"
                  name="email"
                  value={formState.email}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              
              <label className="block lg:col-span-2">
                <span className="text-sm font-medium text-slate-700">Description</span>
                <textarea
                  name="description"
                  value={formState.description}
                  onChange={handleInput}
                  rows={4}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Rooms</span>
                <input
                  name="rooms"
                  type="number"
                  min="0"
                  value={formState.rooms}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Star rating</span>
                <select
                  name="star_rating"
                  value={formState.star_rating}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                >
                  <option value="">Select rating</option>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={String(rating)}>{rating} star{rating > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="breakfast_included"
                  checked={formState.breakfast_included}
                  onChange={handleInput}
                  className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                Breakfast included
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="smoking_rooms"
                  checked={formState.smoking_rooms}
                  onChange={handleInput}
                  className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                Smoking rooms available
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Accommodation type</span>
                <select
                  name="hotel_type"
                  value={formState.hotel_type}
                  onChange={handleInput}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                >
                  {TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                  ))}
                </select>
              </label>
              {formState.hotel_type === 'other' && (
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Custom type</span>
                  <input
                    name="custom_hotel_type"
                    value={formState.custom_hotel_type}
                    onChange={handleInput}
                    placeholder="e.g. boutique, eco lodge"
                    className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  />
                </label>
              )}
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Room types</span>
                <div className="mt-2 rounded-3xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap gap-2">
                    {ROOM_TYPE_OPTIONS.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleListInput('room_types', type)}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {formState.room_types.map((roomType, index) => (
                      <button
                        key={`${roomType}-${index}`}
                        type="button"
                        onClick={() => handleRemoveListItem('room_types', index)}
                        className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {roomType}
                        <span className="text-white/80">×</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add custom room type and press Enter"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleListInput('room_types', event.currentTarget.value);
                        event.currentTarget.value = '';
                      }
                    }}
                    className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  />
                </div>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Bed types</span>
                <div className="mt-2 rounded-3xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap gap-2">
                    {BED_TYPE_OPTIONS.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleListInput('bed_types', type)}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {formState.bed_types.map((bedType, index) => (
                      <button
                        key={`${bedType}-${index}`}
                        type="button"
                        onClick={() => handleRemoveListItem('bed_types', index)}
                        className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {bedType}
                        <span className="text-white/80">×</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add custom bed type and press Enter"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleListInput('bed_types', event.currentTarget.value);
                        event.currentTarget.value = '';
                      }
                    }}
                    className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  />
                </div>
              </label>
              <label className="block lg:col-span-2">
                <span className="text-sm font-medium text-slate-700">Prices and plans</span>
                <div className="mt-2 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">Currency</label>
                      <select
                        name="currency"
                        value={formState.currency}
                        onChange={handleInput}
                        className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      >
                        {CURRENCY_OPTIONS.map((currency) => (
                          <option key={currency.value} value={currency.value}>
                            {currency.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    {formState.plans.map((plan, index) => (
                      <div key={`plan-${index}`} className="flex flex-col gap-2 rounded-3xl bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <input
                          type="text"
                          value={plan.name}
                          onChange={(event) => handlePlanChange(index, 'name', event.target.value)}
                          placeholder="Plan name"
                          className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                        />
                        <input
                          type="text"
                          value={plan.price}
                          onChange={(event) => handlePlanChange(index, 'price', event.target.value)}
                          placeholder="Price"
                          className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                        />
                        <button
                          type="button"
                          onClick={() => removePlan(index)}
                          className="rounded-3xl bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addPlan}
                      className="inline-flex items-center justify-center rounded-3xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-500"
                    >
                      Add plan
                    </button>
                  </div>
                </div>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Cuisines</span>
                <div className="mt-2 rounded-3xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap gap-2">
                    {CUISINE_OPTIONS.map((cuisine) => (
                      <button
                        key={cuisine}
                        type="button"
                        onClick={() => handleListInput('cuisines', cuisine)}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {cuisine}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {formState.cuisines.map((cuisine, index) => (
                      <button
                        key={`${cuisine}-${index}`}
                        type="button"
                        onClick={() => handleRemoveListItem('cuisines', index)}
                        className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {cuisine}
                        <span className="text-white/80">×</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add custom cuisine and press Enter"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleListInput('cuisines', event.currentTarget.value);
                        event.currentTarget.value = '';
                      }
                    }}
                    className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  />
                </div>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Hotel features</span>
                <div className="mt-2 rounded-3xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap gap-2">
                    {FEATURE_OPTIONS.map((feature) => (
                      <button
                        key={feature}
                        type="button"
                        onClick={() => handleListInput('features', feature)}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {feature}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {formState.features.map((feature, index) => (
                      <button
                        key={`${feature}-${index}`}
                        type="button"
                        onClick={() => handleRemoveListItem('features', index)}
                        className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {feature}
                        <span className="text-white/80">×</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add custom feature and press Enter"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleListInput('features', event.currentTarget.value);
                        event.currentTarget.value = '';
                      }
                    }}
                    className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  />
                </div>
              </label>
              <label className="block lg:col-span-2">
                <span className="text-sm font-medium text-slate-700">Photos</span>
                <p className="mt-1 text-xs text-slate-500">Crop and upload hotel images, or add image URLs directly.</p>
                <div className="mt-3 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={openPhotoPicker}
                    className="inline-flex items-center justify-center rounded-3xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-500"
                  >
                    Upload and crop photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelection}
                    className="hidden"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {formState.photos.map((photo, index) => (
                    <a key={`url-${index}`} href={photo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {photo}
                    </a>
                  ))}
                  {photoFiles.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white">
                      <img src={URL.createObjectURL(file)} alt={file.name} className="h-6 w-6 rounded-sm object-cover" />
                      <span className="max-w-[10rem] truncate">{file.name}</span>
                      <button type="button" onClick={() => setPhotoFiles((prev) => prev.filter((_, i) => i !== index))} className="ml-2 text-white/80">×</button>
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <input
                    type="text"
                    id="photo-url-input"
                    placeholder="Or paste an image URL and press Enter"
                    className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        const value = (event.target as HTMLInputElement).value;
                        handleListInput('photos', value);
                        (event.target as HTMLInputElement).value = '';
                      }
                    }}
                  />
                </div>
              </label>
              {selectedPhotoSrc && (
                <Dialog open={showCropDialog} onOpenChange={setShowCropDialog}>
                  <DialogContent className="max-w-3xl">
                    <DialogHeader>
                      <DialogTitle>Crop hotel photo</DialogTitle>
                      <DialogDescription>Adjust the crop area, then save the image to add it to the gallery.</DialogDescription>
                    </DialogHeader>
                    <div className="relative h-[400px] w-full overflow-hidden rounded-3xl bg-slate-900">
                      <Cropper
                        image={selectedPhotoSrc}
                        crop={crop}
                        zoom={zoom}
                        aspect={16 / 9}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={handleCropComplete}
                      />
                    </div>
                    <div className="mt-4 flex items-center gap-4">
                      <label className="flex-1">
                        <span className="block text-sm font-medium text-slate-700">Zoom</span>
                        <input
                          type="range"
                          min="1"
                          max="3"
                          step="0.01"
                          value={zoom}
                          onChange={(event) => setZoom(Number(event.target.value))}
                          className="mt-2 w-full"
                        />
                      </label>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <button type="button" className="rounded-3xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                          Cancel
                        </button>
                      </DialogClose>
                      <button
                        type="button"
                        onClick={applyCrop}
                        disabled={cropLoading}
                        className="rounded-3xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        {cropLoading ? 'Saving…' : 'Save crop'}
                      </button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
              <div className="lg:col-span-2 flex flex-col gap-3">
                {error && <div className="rounded-3xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-3xl bg-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {saving ? <Loader className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {editingHotelId ? 'Save hotel' : 'Create hotel'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <p className="text-sm font-semibold text-slate-700">Showing {filteredHotels.length} of {hotels.length} hotels</p>
                <div className="ml-2 inline-flex items-center gap-2 rounded-full bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid-2')}
                    className={`px-2 py-1 text-xs font-semibold ${viewMode === 'grid-2' ? 'bg-cyan-600 text-white rounded' : 'text-slate-600'}`}
                  >
                    2-up
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid-3')}
                    className={`px-2 py-1 text-xs font-semibold ${viewMode === 'grid-3' ? 'bg-cyan-600 text-white rounded' : 'text-slate-600'}`}
                  >
                    3-up
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`px-2 py-1 text-xs font-semibold ${viewMode === 'list' ? 'bg-cyan-600 text-white rounded' : 'text-slate-600'}`}
                  >
                    List
                  </button>
                </div>
              </div>
              <label className="relative block">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search hotels, locations, or features"
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-cyan-400"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Clear filters
            </button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <label className="block">
              <span className="text-sm text-slate-600">City</span>
              <select
                value={cityFilter}
                onChange={(event) => setCityFilter(event.target.value)}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
              >
                <option value="all">All cities</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-slate-600">Type</span>
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
              >
                <option value="all">All types</option>
                {hotelTypeOptions.map((type) => (
                  <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                ))}
              </select>
            </label>
            <label className="block lg:col-span-2">
              <span className="text-sm text-slate-600">Features</span>
              <div className="mt-2 overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                <div className="flex gap-2 overflow-x-auto px-2 py-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100">
                  {featureOptions.length === 0 ? (
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500">No features available</span>
                  ) : (
                    featureOptions.map((feature) => {
                      const selected = featureFilter.includes(feature);
                      return (
                        <button
                          key={feature}
                          type="button"
                          onClick={() =>
                            setFeatureFilter((prev) =>
                              prev.includes(feature)
                                ? prev.filter((item) => item !== feature)
                                : [...prev, feature]
                            )
                          }
                          className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? 'bg-cyan-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {feature}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </label>
            <label className="block">
              <span className="text-sm text-slate-600">Rating</span>
              <select
                value={starFilter}
                onChange={(event) => setStarFilter(event.target.value)}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
              >
                <option value="all">All ratings</option>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={String(rating)}>{rating} star{rating > 1 ? 's' : ''}</option>
                ))}
              </select>
            </label>
            <div className="block">
              <span className="text-sm text-slate-600">Breakfast</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {['all', 'included', 'excluded'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setBreakfastFilter(option as 'all' | 'included' | 'excluded')}
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                      breakfastFilter === option
                        ? 'bg-cyan-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {option === 'all' ? 'All' : option === 'included' ? 'Included' : 'Excluded'}
                  </button>
                ))}
              </div>
            </div>
            <div className="block">
              <span className="text-sm text-slate-600">Smoking</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {['all', 'available', 'unavailable'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSmokingFilter(option as 'all' | 'available' | 'unavailable')}
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                      smokingFilter === option
                        ? 'bg-cyan-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {option === 'all' ? 'All' : option === 'available' ? 'Available' : 'Unavailable'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-12 text-center text-sm text-slate-500">
            <Loader className="mx-auto h-6 w-6 animate-spin" />
            <p className="mt-3">Loading hotels…</p>
          </div>
        ) : filteredHotels.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/90 p-12 text-center text-sm text-slate-500">
            No hotels match the current filters.
          </div>
        ) : (
          <div className={
            viewMode === 'list'
              ? 'space-y-6'
              : `grid gap-6 ${viewMode === 'grid-3' ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-2'}`
          }>
            {filteredHotels.map((hotel) => (
              <article
                key={hotel.id}
                onClick={() => router.push(`/dashboard/admin/hotels/${hotel.id}`)}
                className="group cursor-pointer overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-4 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300 hover:shadow-2xl"
              >
                <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100">
                  {hotel.photos?.[0] ? (
                    <img
                      src={buildImageUrl(hotel.photos[0])}
                      alt={hotel.name}
                      loading="lazy"
                      className="h-48 w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-slate-500">No image</div>
                  )}
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-600 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white shadow-sm">
                        {hotel.hotel_type ? hotel.hotel_type.charAt(0).toUpperCase() + hotel.hotel_type.slice(1) : 'Hotel'}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
                        {hotel.city || hotel.country || 'Unknown location'}
                      </span>
                    </div>
                    <h2 className="mt-3 truncate text-xl font-semibold text-slate-900">{hotel.name}</h2>
                    <p className="mt-2 truncate text-sm text-slate-500">
                      {[hotel.location, hotel.city, hotel.country].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDeleteHotel(hotel.id);
                      }}
                      disabled={deletingHotelId === hotel.id}
                      className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash className="h-4 w-4" />
                      {deletingHotelId === hotel.id ? 'Deleting' : 'Delete'}
                    </button>
                    <ChevronRight className="mt-1 h-6 w-6 text-slate-400 transition group-hover:text-cyan-600" />
                  </div>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                    <Star className="h-3.5 w-3.5 text-amber-400" />
                    {hotel.star_rating ? `${hotel.star_rating}/5` : 'No rating'}
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                    <MapPin className="h-3.5 w-3.5 text-cyan-600" />
                    {hotel.rooms ? `${hotel.rooms} rooms` : 'Rooms TBD'}
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                    <span className={`h-2.5 w-2.5 rounded-full ${hotel.breakfast_included ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                    {hotel.breakfast_included ? 'Breakfast included' : 'No breakfast'}
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                    <span className={`h-2.5 w-2.5 rounded-full ${hotel.smoking_rooms ? 'bg-amber-400' : 'bg-slate-400'}`}></span>
                    {hotel.smoking_rooms ? 'Smoking rooms' : 'No smoking'}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(hotel.features || []).slice(0, 3).map((feature) => {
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
                  {hotel.features?.length ? (
                    hotel.features.length > 3 ? (
                      <span className="inline-flex items-center gap-1 rounded-2xl bg-slate-100 px-3 py-2 text-[11px] font-medium text-slate-500">
                        +{hotel.features.length - 3} more
                      </span>
                    ) : null
                  ) : (
                    <span className="rounded-2xl bg-slate-100 px-3 py-2 text-[11px] text-slate-500">No features listed</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
