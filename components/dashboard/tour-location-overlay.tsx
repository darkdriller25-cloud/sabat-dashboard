import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';

export type SelectedLocation = {
  label: string;
  lat: number;
  lng: number;
};

type TourLocationOverlayProps = {
  currentLocation: SelectedLocation | null;
  onSelect: (location: SelectedLocation) => void;
};

const LOCATION_SUGGESTIONS: SelectedLocation[] = [
  { label: 'New York, USA', lat: 40.7128, lng: -74.0060 },
  { label: 'Paris, France', lat: 48.8566, lng: 2.3522 },
  { label: 'London, UK', lat: 51.5074, lng: -0.1278 },
  { label: 'Dubai, UAE', lat: 25.2048, lng: 55.2708 },
  { label: 'Tokyo, Japan', lat: 35.6762, lng: 139.6503 },
];

export default function TourLocationOverlay({ currentLocation, onSelect }: TourLocationOverlayProps) {
  const [query, setQuery] = useState('');

  const filteredLocations = useMemo(
    () => LOCATION_SUGGESTIONS.filter((location) =>
      location.label.toLowerCase().includes(query.trim().toLowerCase())
    ),
    [query]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-slate-700">
          <MapPin className="h-4 w-4" />
          <span className="text-sm font-semibold">Current location</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {currentLocation?.label ?? 'Select a location from the list below.'}
        </p>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search locations"
            className="w-full bg-transparent text-sm text-slate-700 outline-none"
          />
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {filteredLocations.length > 0 ? (
            filteredLocations.map((location) => (
              <button
                key={location.label}
                type="button"
                onClick={() => onSelect(location)}
                className="rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-left text-sm text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50"
              >
                {location.label}
              </button>
            ))
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
              No locations found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
