'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '@/lib/api-client';

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function daysInMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export default function EventsPlanner() {
  const [date, setDate] = useState(() => new Date());
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');

  const first = useMemo(() => startOfMonth(date), [date]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const start = new Date(first.getFullYear(), first.getMonth(), 1).toISOString();
      const end = new Date(first.getFullYear(), first.getMonth() + 1, 0, 23, 59, 59).toISOString();
      const res = await apiClient.get(`/events?start=${start}&end=${end}`);
      setEvents(res.data || []);
    } catch (err) {
      console.error('Failed to load events', err);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchEvents();
  }, [date]);

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title || !eventDate) return;
    try {
      await apiClient.post('/events', { title, start_at: eventDate, end_at: eventDate, all_day: true });
      setTitle('');
      setEventDate('');
      await fetchEvents();
    } catch (err) {
      alert('Failed to create event');
    }
  };

  const days = daysInMonth(first);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Events Planner</h2>
          <p className="text-sm text-muted-foreground">Month view — simple planner</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() - 1, 1))} className="px-3 py-1 border rounded">Prev</button>
          <div className="px-4 py-1 border rounded">{first.toLocaleString('default', { month: 'long', year: 'numeric' })}</div>
          <button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() + 1, 1))} className="px-3 py-1 border rounded">Next</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: days }).map((_, i) => {
          const day = i + 1;
          const iso = new Date(first.getFullYear(), first.getMonth(), day).toISOString();
          const dayEvents = events.filter(ev => new Date(ev.start_at).toDateString() === new Date(iso).toDateString());
          return (
            <div key={i} className="p-2 border rounded min-h-[80px]">
              <div className="text-sm font-semibold">{day}</div>
              <div className="mt-2 space-y-1 text-xs">
                {dayEvents.map(ev => <div key={ev.id} className="px-2 py-1 bg-background/60 rounded">{ev.title}</div>)}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={(e) => void handleCreate(e)} className="rounded-2xl border p-4">
        <div className="grid grid-cols-3 gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="col-span-2 px-3 py-2 border rounded" />
          <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="px-3 py-2 border rounded" />
        </div>
        <div className="mt-3 flex justify-end">
          <button type="submit" className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded">Create Event</button>
        </div>
      </form>
    </div>
  );
}
