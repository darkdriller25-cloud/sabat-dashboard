'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/notifications');
      setItems(res.data || []);
    } catch (err) {
      console.error(err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchNotifications();
  }, []);

  const markRead = async (id: number) => {
    try {
      await apiClient.post(`/notifications/${id}/read`);
      await fetchNotifications();
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  return (
    <div className="p-8 min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Notifications</h1>
      {loading ? (
        <div>Loading…</div>
      ) : items.length === 0 ? (
        <div className="text-muted-foreground">No notifications</div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border ${
                n.read ? 'bg-background/50' : 'bg-gradient-to-r from-cyan-600/5 to-transparent'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{n.type}</p>
                  <p className="font-medium text-foreground mt-1">
                    {(n.data && (n.data.message || JSON.parse(n.data).message)) || 'You have a notification'}
                  </p>
                </div>
                {!n.read && (
                  <button onClick={() => void markRead(n.id)} className="text-sm text-cyan-400">
                    Mark read
                  </button>
                )}
              </div>
              <div className="text-xs text-muted-foreground mt-2">{new Date(n.created_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
