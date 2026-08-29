'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import {
  Airplay,
  ChevronRight,
  Plus,
  Trash2,
  X,
  ArrowLeft,
  Bed,
  Check,
  Coffee,
  Dumbbell,
  Gamepad,
  GlassWater,
  Heart,
  Home,
  Info,
  Loader,
  Mail,
  MapPin,
  Phone,
  Star,
  Users,
  Wifi,
  Waves,
} from 'lucide-react';

type HotelPhoto = string | { src?: string; caption?: string };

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
  bed_types?: string[];
  plans?: Array<{ name?: string; price?: number }>;
  cuisines?: string[];
  features?: string[];
  photos?: HotelPhoto[];
  currency?: string;
}

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD (US Dollar)' },
  { value: 'EUR', label: 'EUR (Euro)' },
  { value: 'GBP', label: 'GBP (British Pound)' },
  { value: 'TOM', label: 'TOM (Toman)' },
  { value: 'IRR', label: 'IRR (Iranian Rial)' },
  { value: 'AED', label: 'AED (UAE Dirham)' },
  { value: 'SAR', label: 'SAR (Saudi Riyal)' },
];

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

const normalizeHotelPhotoReference = (photo?: string): string | null => {
  if (!photo) return null;
  const trimmed = photo.trim();
  if (!trimmed) return null;
  const normalizedPath = trimmed.replace(/\\/g, '/');
  if (/^[a-zA-Z]:\//.test(normalizedPath)) return null;
  if (/^https?:\/\//i.test(normalizedPath)) return normalizedPath;

  let rawPath = normalizedPath.replace(/^\/+/, '');
  if (rawPath.startsWith('storage/')) {
    rawPath = rawPath.slice('storage/'.length);
  }

  if (rawPath.startsWith('hotels/')) {
    return rawPath;
  }

  return null;
};

const normalizeHotelPhotoEntry = (photo?: HotelPhoto) => {
  if (!photo) return null;
  if (typeof photo === 'string') {
    const src = normalizeHotelPhotoReference(photo);
    return src ? { src } : null;
  }

  const src = normalizeHotelPhotoReference(photo.src);
  if (!src) return null;

  return {
    src,
    caption: typeof photo.caption === 'string' ? photo.caption : '',
  };
};

const sanitizeHotelPhotos = (photos?: HotelPhoto[]) =>
  Array.isArray(photos)
    ? photos
        .map(normalizeHotelPhotoEntry)
        .filter((photo): photo is { src: string; caption?: string } => Boolean(photo))
    : [];

const buildImageUrl = (filePath?: HotelPhoto) => {
  const normalized = normalizeHotelPhotoEntry(filePath)?.src ?? normalizeHotelPhotoReference(typeof filePath === 'string' ? filePath : undefined);
  if (!normalized) return '';
  if (/^https?:\/\//i.test(normalized)) return normalized;
  const assetBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') || 'http://localhost:8000';
  return `${assetBaseUrl}/storage/${normalized}`;
};

const renderStarRating = (rating?: number) => {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={`${rating ?? 'rating'}-${index}`}
          className={`h-4 w-4 ${index < safeRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
        />
      ))}
      {safeRating > 0 ? <span className="ml-1 text-xs font-semibold text-slate-700">{safeRating.toFixed(1)}</span> : null}
    </div>
  );
};

const formatCurrencyCode = (currency?: string) => {
  const normalized = (currency ?? '').trim().toUpperCase();
  if (!normalized) return 'Not set';
  const match = CURRENCY_OPTIONS.find((option) => option.value.toUpperCase() === normalized);
  return match ? match.value : normalized;
};

export default function HotelDetailPage() {
  const params = useParams();
  const router = useRouter();
  const hotelId = Number(params.id);
  const { canAccess, isLoading: permissionsLoading } = usePermissions();
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editState, setEditState] = useState<Partial<Hotel>>({});
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoCaptions, setPhotoCaptions] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_FILE_SIZE = 5 * 1024 * 1024;

  const handleDetailChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = event.currentTarget;
    const { name, value, type } = target;
    const checked = 'checked' in target ? Boolean(target.checked) : false;
    let parsedValue: string | number | boolean = type === 'checkbox' ? checked : value;

    if (type === 'number') {
      parsedValue = value === '' ? '' : Number(value);
    }

    setEditState((prev) => ({
      ...prev,
      [name]: parsedValue,
    }));
  };

  const cancelEdit = () => {
    setIsEditing(false);
    if (hotel) setEditState(hotel);
    setPhotoFiles([]);
    setPhotoError(null);
    setDetailError(null);
  };

  const compressImage = async (file: File, maxSize = MAX_FILE_SIZE): Promise<File | null> => {
    try {
      const imgBitmap = await createImageBitmap(file);
      const maxDim = 1600;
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

      for (let q = 0.9; q >= 0.4; q -= 0.1) {
        const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', q));
        if (!blob) continue;
        if (blob.size <= maxSize) {
          return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
        }
      }

      const lastBlob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.4));
      if (lastBlob && lastBlob.size <= maxSize) return new File([lastBlob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
      return null;
    } catch (err) {
      console.error('Compression failed', err);
      return null;
    }
  };

  const handlePhotoSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    const accepted: File[] = [];
    const skipped: string[] = [];

    for (const file of files) {
      if (file.size <= MAX_FILE_SIZE) {
        accepted.push(file);
        continue;
      }
      const compressed = await compressImage(file, MAX_FILE_SIZE);
      if (compressed) accepted.push(compressed);
      else skipped.push(file.name);
    }

    if (skipped.length) {
      setPhotoError(`Skipped files: ${skipped.join(', ')} (too large or could not compress)`);
    } else {
      setPhotoError(null);
    }

    if (accepted.length) {
      setPhotoFiles((prev) => [...prev, ...accepted]);
      setPhotoCaptions((prev) => [...prev, ...Array(accepted.length).fill('')]);
    }
    if (event.target) event.target.value = '';
  };

  const removeExistingPhoto = (index: number) => {
    setEditState((prev) => {
      const photos = Array.isArray(prev.photos) ? [...prev.photos] : [];
      photos.splice(index, 1);
      return { ...prev, photos };
    });
  };

  const removeUploadedPhoto = (index: number) => {
    setPhotoFiles((prev) => prev.filter((_, idx) => idx !== index));
    setPhotoCaptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateArrayField = (field: keyof Hotel, value: string) => {
    if (!value.trim()) return;
    setEditState((prev) => {
      const current = Array.isArray(prev[field]) ? [...(prev[field] as string[])] : [];
      if (current.includes(value)) return prev;
      return { ...prev, [field]: [...current, value] };
    });
  };

  const removeArrayItem = (field: keyof Hotel, index: number) => {
    setEditState((prev) => {
      const current = Array.isArray(prev[field]) ? [...(prev[field] as string[])] : [];
      current.splice(index, 1);
      return { ...prev, [field]: current };
    });
  };

  const handlePlanChange = (index: number, field: 'name' | 'price', value: string) => {
    setEditState((prev) => {
      const currentPlans = Array.isArray(prev.plans) ? [...prev.plans] : [];
      const updatedPlan = {
        ...currentPlans[index],
        [field]: field === 'price'
          ? value.trim() === ''
            ? undefined
            : Number(value.replace(/[^0-9]/g, '')) || 0
          : value,
      };
      currentPlans[index] = updatedPlan;
      return { ...prev, plans: currentPlans };
    });
  };

  const addPlanRow = () => {
    setEditState((prev) => ({
      ...prev,
      plans: [...(Array.isArray(prev.plans) ? prev.plans : []), { name: '', price: 0 }],
    }));
  };

  const removePlanRow = (index: number) => {
    setEditState((prev) => {
      const currentPlans = Array.isArray(prev.plans) ? [...prev.plans] : [];
      currentPlans.splice(index, 1);
      return { ...prev, plans: currentPlans };
    });
  };

  const deleteHotel = async () => {
    if (!window.confirm('Delete this hotel? This cannot be undone.')) return;
    try {
      await apiClient.delete(`/admin/hotels/${hotelId}`);
      router.push('/dashboard/admin/hotels');
    } catch (err: any) {
      console.error('Failed to delete hotel', err);
      setDetailError(err?.message || 'Unable to delete hotel. Please try again.');
    }
  };

  const saveHotelDetails = async () => {
    if (!hotel) return;
    setSavingDetails(true);
    setDetailError(null);

    try {
      const formData = new FormData();
      const data = {
        ...hotel,
        ...editState,
      } as Hotel;

      formData.append('name', String(data.name ?? ''));
      formData.append('hotel_type', String(data.hotel_type ?? 'hotel'));
      formData.append('city', String(data.city ?? ''));
      formData.append('country', String(data.country ?? ''));
      formData.append('location', String(data.location ?? ''));
      formData.append('address', String(data.address ?? ''));
      formData.append('phone', String(data.phone ?? ''));
      formData.append('email', String(data.email ?? ''));
      formData.append('description', String(data.description ?? ''));
      formData.append('rooms', data.rooms != null ? String(data.rooms) : '');
      formData.append('star_rating', data.star_rating != null ? String(data.star_rating) : '');
      formData.append('breakfast_included', data.breakfast_included ? '1' : '0');
      formData.append('smoking_rooms', data.smoking_rooms ? '1' : '0');
      formData.append('currency', String(data.currency ?? hotel.currency ?? 'USD'));

      (data.room_types ?? []).forEach((item) => formData.append('room_types[]', item));
      (data.bed_types ?? []).forEach((item) => formData.append('bed_types[]', item));
      (data.cuisines ?? []).forEach((item) => formData.append('cuisines[]', item));
      (data.features ?? []).forEach((item) => formData.append('features[]', item));

      const validPlans = (data.plans ?? []).filter((plan) => plan?.name?.trim());
      validPlans.forEach((plan, index) => {
        formData.append(`plans[${index}][name]`, plan.name ?? '');
        formData.append(`plans[${index}][price]`, String(plan.price ?? 0));
      });

      // Use a dedicated existing-photo field so uploaded files and saved URLs do not overwrite each other.
      formData.append('_method', 'PUT');
      const existingPhotos = sanitizeHotelPhotos(data.photos ?? []);
      existingPhotos.forEach((photo, index) => {
        formData.append('existing_photos[]', photo.src);
        if (photo.caption) formData.append('existing_photo_captions[]', photo.caption);
        else formData.append('existing_photo_captions[]', '');
        formData.append('existing_photo_ids[]', String(index));
      });

      photoFiles.forEach((file, index) => {
        formData.append('photos[]', file);
        formData.append('photo_captions[]', photoCaptions[index] ?? '');
      });

      const response = await apiClient.post(`/admin/hotels/${hotelId}`, formData);
      const updatedHotel = response.data?.data ?? response.data ?? data;
      setHotel(updatedHotel);
      setEditState(updatedHotel);
      setPhotoFiles([]);
      setPhotoCaptions([]);
      setIsEditing(false);
    } catch (err: any) {
      console.error('Failed to update hotel', err);
      setDetailError(err?.message || 'Unable to save hotel details.');
    } finally {
      setSavingDetails(false);
    }
  };

  useEffect(() => {
    if (permissionsLoading) return;
    if (!canAccess(['sabat_admin'])) {
      router.replace('/dashboard');
      return;
    }
    void fetchHotel();
  }, [permissionsLoading, canAccess, hotelId, router]);

  const fetchHotel = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get(`/admin/hotels/${hotelId}`);
      const payload = response.data?.data ?? response.data ?? null;
      const safePayload = payload ? { ...payload, photos: sanitizeHotelPhotos(payload.photos) } : null;
      setHotel(safePayload);
      setEditState(safePayload ?? {});
    } catch (err: any) {
      console.error('Failed to load hotel details', err);
      setError(err?.message || 'Unable to load hotel details.');
      setHotel(null);
    } finally {
      setLoading(false);
    }
  };

  if (permissionsLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-8 md:px-8">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-12 text-center shadow-sm">
          <Loader className="mx-auto h-8 w-8 animate-spin text-cyan-500" />
          <p className="mt-4 text-sm text-slate-600">Loading hotel details…</p>
        </div>
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-8 md:px-8">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-12 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-900">Unable to load hotel</p>
          <p className="mt-2 text-sm text-slate-500">{error || 'This hotel may no longer exist.'}</p>
          <button
            type="button"
            onClick={() => router.push('/dashboard/admin/hotels')}
            className="mt-6 rounded-full border border-cyan-200 bg-cyan-50 px-5 py-2 text-sm font-semibold text-cyan-700 transition hover:bg-cyan-100"
          >
            Back to hotels
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-600">Hotel details</p>
              {isEditing ? (
                <div className="mt-2 grid gap-3">
                  <input
                    name="name"
                    value={editState.name ?? ''}
                    onChange={handleDetailChange}
                    className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-2xl font-semibold text-slate-900 outline-none focus:border-cyan-400"
                    placeholder="Hotel name"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      name="location"
                      value={editState.location ?? ''}
                      onChange={handleDetailChange}
                      className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      placeholder="Location / area"
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        name="city"
                        value={editState.city ?? ''}
                        onChange={handleDetailChange}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                        placeholder="City"
                      />
                      <input
                        name="country"
                        value={editState.country ?? ''}
                        onChange={handleDetailChange}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                        placeholder="Country"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-semibold text-slate-900">{hotel.name}</h1>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-700">
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                        {hotel.hotel_type ? hotel.hotel_type.charAt(0).toUpperCase() + hotel.hotel_type.slice(1) : 'Hotel'}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                        {hotel.star_rating ? renderStarRating(hotel.star_rating) : 'No rating'}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                        {hotel.rooms ? `${hotel.rooms} rooms` : 'Rooms TBD'}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                        {formatCurrencyCode(hotel.currency)}
                      </span>
                    </div>
                  </div>
                  <p className="max-w-2xl text-sm text-slate-600">
                    {[hotel.location, hotel.city, hotel.country].filter(Boolean).join(', ')}
                  </p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => router.push('/dashboard/admin/hotels')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to hotels
              </button>
              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={saveHotelDetails}
                    disabled={savingDetails}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-200"
                  >
                    <Check className="h-4 w-4" />
                    {savingDetails ? 'Saving...' : 'Save changes'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={deleteHotel}
                    className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete hotel
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500"
                  >
                    Edit hotel
                  </button>
                  <button
                    type="button"
                    onClick={deleteHotel}
                    className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete hotel
                  </button>
                </>
              )}
            </div>
            {detailError ? (
              <div className="mt-4 rounded-3xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {detailError}
              </div>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.8fr_1fr]">
          <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100">
                {hotel.photos?.[0] ? (
                  <img
                    src={buildImageUrl(hotel.photos[0])}
                    alt={hotel.name}
                    className="h-[420px] w-full object-cover"
                  />
                ) : (
                  <div className="flex h-80 items-center justify-center text-sm text-slate-500">No image available</div>
                )}
              </div>

              {hotel.photos?.length || isEditing ? (
                <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Gallery</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500"
                          >
                            <Plus className="h-4 w-4" />
                            Add image
                          </button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handlePhotoSelection}
                            className="hidden"
                          />
                        </>
                      ) : null}
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Click to enlarge</p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(editState.photos ?? hotel.photos ?? []).map((photo, index) => {
                      const src = typeof photo === 'string' ? photo : photo?.src ?? '';
                      return (
                        <div key={`${src || 'photo'}-${index}`} className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                          <button
                            type="button"
                            onClick={() => setSelectedPhoto(src)}
                            className="block h-28 w-full"
                          >
                            <img
                              src={buildImageUrl(photo)}
                              alt={hotel.name}
                              loading="lazy"
                              className="h-28 w-full object-cover"
                            />
                          </button>
                          {isEditing ? (
                            <button
                              type="button"
                              onClick={() => removeExistingPhoto(index)}
                              className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-600 shadow-sm transition hover:bg-white"
                              aria-label="Remove image"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                    {photoFiles.map((file, index) => (
                      <div key={`${file.name}-${index}`} className="relative overflow-hidden rounded-3xl border border-cyan-200 bg-white shadow-sm">
                        <img src={URL.createObjectURL(file)} alt={file.name} className="h-24 w-full object-cover" />
                        <div className="space-y-2 bg-slate-50 p-2">
                          <input
                            value={photoCaptions[index] ?? ''}
                            onChange={(event) => {
                              const nextValue = event.target.value;
                              setPhotoCaptions((prev) => prev.map((caption, captionIndex) => (captionIndex === index ? nextValue : caption)));
                            }}
                            placeholder="Caption"
                            className="w-full rounded-full border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-cyan-400"
                          />
                        </div>
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => removeUploadedPhoto(index)}
                            className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-600 shadow-sm transition hover:bg-white"
                            aria-label="Remove uploaded image"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {photoError ? <p className="mt-3 text-sm text-red-600">{photoError}</p> : null}
                </div>
              ) : null}

              <div className="w-full">
                {isEditing ? (
                  <div className="grid w-full gap-3 sm:grid-cols-2">
                    <label className="flex min-h-[110px] flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Hotel type</span>
                      <input
                        name="hotel_type"
                        value={editState.hotel_type ?? ''}
                        onChange={handleDetailChange}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-cyan-400"
                        placeholder="Type"
                      />
                    </label>
                    <label className="flex min-h-[110px] flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Stars</span>
                      <input
                        name="star_rating"
                        type="number"
                        min="0"
                        max="5"
                        value={editState.star_rating ?? ''}
                        onChange={handleDetailChange}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-cyan-400"
                        placeholder="Rating"
                      />
                    </label>
                    <label className="flex min-h-[110px] flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Currency</span>
                      <select
                        name="currency"
                        value={editState.currency ?? hotel.currency ?? 'USD'}
                        onChange={handleDetailChange}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-cyan-400"
                      >
                        {CURRENCY_OPTIONS.map((currency) => (
                          <option key={currency.value} value={currency.value}>
                            {currency.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex min-h-[110px] flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Rooms</span>
                      <input
                        name="rooms"
                        type="number"
                        min="0"
                        value={editState.rooms ?? ''}
                        onChange={handleDetailChange}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-cyan-400"
                        placeholder="Rooms"
                      />
                    </label>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <div className="flex items-center gap-2 text-slate-500">
                  <MapPin className="h-4 w-4" />
                  <span className="font-semibold text-slate-900">Address</span>
                </div>
                {isEditing ? (
                  <input
                    name="address"
                    value={editState.address ?? ''}
                    onChange={handleDetailChange}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                    placeholder="Address"
                  />
                ) : (
                  <p>{hotel.address || 'No address provided.'}</p>
                )}
              </div>
              <div className="grid gap-3">
                <div className="space-y-2 min-w-0 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Phone className="h-4 w-4" />
                    <span className="font-semibold text-slate-900">Phone</span>
                  </div>
                  {isEditing ? (
                    <input
                      name="phone"
                      value={editState.phone ?? ''}
                      onChange={handleDetailChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      placeholder="Phone"
                    />
                  ) : (
                    <p className="break-words text-sm text-slate-700">{hotel.phone || 'Not available'}</p>
                  )}
                </div>
                <div className="space-y-2 min-w-0 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Mail className="h-4 w-4" />
                    <span className="font-semibold text-slate-900">Email</span>
                  </div>
                  {isEditing ? (
                    <input
                      type="email"
                      name="email"
                      value={editState.email ?? ''}
                      onChange={handleDetailChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      placeholder="Email"
                    />
                  ) : (
                    <p className="break-words text-sm text-slate-700">{hotel.email || 'Not available'}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Overview</p>
              {isEditing ? (
                <textarea
                  name="description"
                  value={editState.description ?? ''}
                  onChange={handleDetailChange}
                  rows={6}
                  className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="Hotel description"
                />
              ) : (
                <p className="mt-3 text-sm leading-7 text-slate-600">{hotel.description || 'No description provided.'}</p>
              )}
            </div>

          </section>

          <aside className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Quick stats</p>
              <div className="grid gap-3">
                <div className="rounded-[1.75rem] bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="text-slate-500">Breakfast</p>
                  {isEditing ? (
                    <label className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm">
                      <input
                        type="checkbox"
                        name="breakfast_included"
                        checked={Boolean(editState.breakfast_included)}
                        onChange={handleDetailChange}
                        className="h-4 w-4 rounded border-slate-300 text-cyan-600"
                      />
                      <span className="text-sm font-semibold text-slate-900">Included</span>
                    </label>
                  ) : (
                    <p className="mt-2 font-semibold text-slate-900">{hotel.breakfast_included ? 'Included' : 'Not included'}</p>
                  )}
                </div>
                <div className="rounded-[1.75rem] bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="text-slate-500">Currency</p>
                  <p className="mt-2 font-semibold text-slate-900">{formatCurrencyCode(hotel.currency)}</p>
                </div>
                <div className="rounded-[1.75rem] bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="text-slate-500">Smoking rooms</p>
                  {isEditing ? (
                    <label className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm">
                      <input
                        type="checkbox"
                        name="smoking_rooms"
                        checked={Boolean(editState.smoking_rooms)}
                        onChange={handleDetailChange}
                        className="h-4 w-4 rounded border-slate-300 text-cyan-600"
                      />
                      <span className="text-sm font-semibold text-slate-900">Available</span>
                    </label>
                  ) : (
                    <p className="mt-2 font-semibold text-slate-900">{hotel.smoking_rooms ? 'Available' : 'Not available'}</p>
                  )}
                </div>
                <div className="rounded-[1.75rem] bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="text-slate-500">Cuisine</p>
                  {isEditing ? (
                    <div className="mt-2 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {((editState.cuisines ?? hotel.cuisines) ?? []).map((cuisine, index) => (
                          <button
                            key={`${cuisine}-${index}`}
                            type="button"
                            onClick={() => removeArrayItem('cuisines', index)}
                            className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                          >
                            {cuisine}
                            <span className="text-white/80">×</span>
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Add cuisine and press Enter"
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            updateArrayField('cuisines', event.currentTarget.value);
                            event.currentTarget.value = '';
                          }
                        }}
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      />
                    </div>
                  ) : (
                    <p className="mt-2 font-semibold text-slate-900">{hotel.cuisines?.join(', ') || 'Not specified'}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Features</p>
              {isEditing ? (
                <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap gap-2">
                    {((editState.features ?? hotel.features) ?? []).map((feature, index) => (
                      <button
                        key={`${feature}-${index}`}
                        type="button"
                        onClick={() => removeArrayItem('features', index)}
                        className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {feature}
                        <span className="text-white/80">×</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add feature and press Enter"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        updateArrayField('features', event.currentTarget.value);
                        event.currentTarget.value = '';
                      }
                    }}
                    className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  />
                </div>
              ) : (
                <div className="grid gap-2">
                  {hotel.features?.length ? (
                    hotel.features.map((feature) => {
                      const Icon = getFeatureIcon(feature);
                      return (
                        <div key={feature} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                          <Icon className="h-4 w-4 text-cyan-600" />
                          <span>{feature}</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">No features listed.</div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Room & bed types</p>
              {isEditing ? (
                <div className="grid gap-4">
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4">
                    <p className="text-slate-500">Room types</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {((editState.room_types ?? hotel.room_types) ?? []).map((roomType, index) => (
                        <button
                          key={`${roomType}-${index}`}
                          type="button"
                          onClick={() => removeArrayItem('room_types', index)}
                          className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                        >
                          {roomType}
                          <span className="text-white/80">×</span>
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Add room type and press Enter"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          updateArrayField('room_types', event.currentTarget.value);
                          event.currentTarget.value = '';
                        }
                      }}
                      className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4">
                    <p className="text-slate-500">Bed types</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {((editState.bed_types ?? hotel.bed_types) ?? []).map((bedType, index) => (
                        <button
                          key={`${bedType}-${index}`}
                          type="button"
                          onClick={() => removeArrayItem('bed_types', index)}
                          className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white"
                        >
                          {bedType}
                          <span className="text-white/80">×</span>
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Add bed type and press Enter"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          updateArrayField('bed_types', event.currentTarget.value);
                          event.currentTarget.value = '';
                        }
                      }}
                      className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid gap-2">
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                    <p className="text-slate-500">Room types</p>
                    <p className="mt-2 font-semibold text-slate-900">{hotel.room_types?.join(', ') || 'Not set'}</p>
                  </div>
                  <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                    <p className="text-slate-500">Bed types</p>
                    <p className="mt-2 font-semibold text-slate-900">{hotel.bed_types?.join(', ') || 'Not set'}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Plans</p>
              {isEditing ? (
                <div className="space-y-3 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-4">
                  {((editState.plans ?? hotel.plans) ?? []).map((plan, index) => (
                    <div key={`${plan.name ?? ''}-${index}`} className="grid gap-2 rounded-3xl bg-white p-3 shadow-sm sm:grid-cols-[1.2fr_0.8fr_auto] sm:items-center">
                      <input
                        type="text"
                        value={plan.name ?? ''}
                        onChange={(event) => handlePlanChange(index, 'name', event.target.value)}
                        placeholder="Plan name"
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      />
                      <input
                        type="text"
                        value={plan.price != null ? formatNumberWithCommas(String(plan.price)) : ''}
                        onChange={(event) => handlePlanChange(index, 'price', event.target.value)}
                        placeholder="Price"
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={() => removePlanRow(index)}
                        className="rounded-3xl bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addPlanRow}
                    className="inline-flex items-center justify-center rounded-3xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-500"
                  >
                    <Plus className="h-4 w-4" />
                    Add plan
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {hotel.plans?.length ? (
                    hotel.plans.map((plan, index) => (
                      <div key={`${plan.name ?? ''}-${index}`} className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700">
                        <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                          <span>{plan.name || 'Plan'}</span>
                          <span>${plan.price?.toFixed?.(2) ?? plan.price ?? '0'}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-500">No plans available.</div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {selectedPhoto ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            className="absolute right-6 top-6 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg transition hover:bg-white"
            aria-label="Close gallery"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/20 bg-slate-900 shadow-2xl">
            <img
              src={buildImageUrl(selectedPhoto ?? '')}
              alt={hotel.name}
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
