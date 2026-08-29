import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { Bell } from 'lucide-react';

export default function ActivityLogWidget() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get('/activity-logs?limit=10');
        const data = response.data || response.data?.data || [];
        const items = Array.isArray(data)
          ? data
          : data.data || data.items || [];
        const sortedLogs = Array.isArray(items)
          ? [...items].sort((a, b) =>
              new Date(b.created_at || b.createdAt || '').getTime() -
              new Date(a.created_at || a.createdAt || '').getTime()
            )
          : [];
        setLogs(sortedLogs);
      } catch (err: any) {
        setError('Activity log not available');
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchLogs();
  }, []);

  return (
    <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-foreground/5 p-2"><Bell className="w-4 h-4 text-foreground/80" /></div>
          <div>
            <p className="text-sm text-muted-foreground">Event log</p>
            <h4 className="text-lg font-semibold text-foreground">Recent activity</h4>
          </div>
        </div>
      </div>

      <div className="mt-4 max-h-56 overflow-auto space-y-3">
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading activity…</div>
        ) : error ? (
          <div className="text-sm text-muted-foreground">{error}</div>
        ) : logs.length === 0 ? (
          <div className="text-sm text-muted-foreground">No recent activity.</div>
        ) : (
          logs.map((log) => (
            <div key={log.id || Math.random()} className="rounded-2xl border border-foreground/10 bg-background/70 p-4 text-sm transition hover:bg-foreground/5">
              <div className="flex items-center justify-between gap-3">
                <div className="font-medium text-foreground">{log.user?.name || log.actor_name || log.actor || 'Unknown'}</div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">{new Date(log.created_at || log.createdAt || Date.now()).toLocaleString()}</div>
              </div>
              <div className="text-muted-foreground text-xs mt-2 leading-5">{log.description || log.message || log.action || JSON.stringify(log).slice(0, 80)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
