'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });

  useEffect(() => {
    void fetchUser();
  }, [id]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/users/${id}`);
      setUser(res.data || res.data?.data || null);
      setForm({ name: res.data.name || '', email: res.data.email || '', phone: res.data.phone || '' });
    } catch (err) {
      console.error(err);
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.put(`/users/${id}`, form);
      alert('Saved');
      setEditing(false);
      await fetchUser();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save');
    }
  };

  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <div className="p-8">User not found</div>;

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="text-sm text-muted-foreground">User profile</p>
          </div>
          <div>
            <button onClick={() => setEditing(!editing)} className="px-4 py-2 border rounded-lg">{editing ? 'Cancel' : 'Edit'}</button>
          </div>
        </div>

        {!editing ? (
          <div className="rounded-3xl border p-6">
            <p className="text-sm text-muted-foreground">Email</p>
            <p className="font-medium text-foreground">{user.email}</p>
            <p className="text-sm text-muted-foreground mt-4">Phone</p>
            <p className="font-medium text-foreground">{user.phone || 'N/A'}</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-lg">Save</button>
              <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
