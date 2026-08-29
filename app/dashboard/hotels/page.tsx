 'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function HotelsPage() {
  const [hotels, setHotels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { void fetchHotels(); }, []);

  const fetchHotels = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/hotels');
      setHotels(res.data || []);
    } catch (err) {
      setHotels([]);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Hotels</h1>
        <p className="text-muted-foreground mb-4">Hotel management coming soon. Below is a simple list of partner hotels.</p>
        {loading ? <div>Loading…</div> : hotels.length === 0 ? <div className="rounded-2xl border p-6">No hotels configured yet.</div> : (
          <div className="grid gap-4">
            {hotels.map(h => (
              <div key={h.id} className="rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{h.name}</h3>
                    <p className="text-sm text-muted-foreground">{h.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
