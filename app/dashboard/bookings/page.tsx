'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { void fetch(); }, []);

  const fetch = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/bookings');
      setBookings(res.data || []);
    } catch (err) { setBookings([]); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Bookings</h1>
        <p className="text-muted-foreground mb-4">Bookings management is coming soon. Below are recent bookings.</p>
        {loading ? <div>Loading…</div> : bookings.length === 0 ? <div className="rounded-2xl border p-6">No bookings yet.</div> : (
          <div className="space-y-3">
            {bookings.map(b => (
              <div key={b.id} className="rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Booking #{b.id} — {b.status}</p>
                    <p className="text-sm text-muted-foreground">{new Date(b.start_at).toLocaleString()}</p>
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
