'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader } from 'lucide-react';

export default function AdminUsersPage() {
  const router = useRouter();
  const { canAccess, isLoading: permLoading } = usePermissions();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);

  useEffect(() => {
    if (permLoading) return;
    if (!canAccess(['sabat_admin'])) {
      router.push('/dashboard');
      return;
    }
    void fetchUsers();
  }, [permLoading]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/users');
      const data = res.data || res.data?.data || [];
      setUsers(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = users.filter(u => u.name?.toLowerCase().includes(q.toLowerCase()) || u.email?.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/dashboard/admin')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to admin
          </button>
          <div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users" className="px-3 py-2 border rounded-lg" />
          </div>
        </div>

        {loading ? <div className="p-12 text-center"><Loader className="w-8 h-8 animate-spin mx-auto"/></div> : error ? <div className="p-6 text-red-600">{error}</div> : (
          <div className="grid md:grid-cols-2 gap-6">
            {filtered.map(user => (
              <button key={user.id} onClick={() => setSelectedUser(user)} className="text-left rounded-3xl border p-6 bg-background/70">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="text-sm text-muted-foreground">{user.account_type || user.role}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {selectedUser && (
          <div className="fixed inset-0 bg-black/40 flex items-start justify-center p-6">
            <div className="bg-background rounded-2xl border p-6 w-full max-w-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">User</p>
                  <h2 className="text-xl font-semibold">{selectedUser.name}</h2>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => router.push(`/users/${selectedUser.id}`)} className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-lg">View Full Profile</button>
                  <button onClick={() => setSelectedUser(null)} className="px-4 py-2 border rounded-lg">Close</button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                <div>
                  <p className="text-xs uppercase">Email</p>
                  <p className="font-medium text-foreground">{selectedUser.email}</p>
                </div>
                <div>
                  <p className="text-xs uppercase">Role</p>
                  <p className="font-medium text-foreground">{selectedUser.account_type || selectedUser.role}</p>
                </div>
              </div>

              <div className="mt-6">
                <button onClick={() => alert('MessageThread will be integrated here (Phase 5)')} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">Message</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
