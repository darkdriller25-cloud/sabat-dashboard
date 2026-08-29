'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { Send, Loader } from 'lucide-react';

interface Props {
  tourId: number;
  availableEmployees?: any[];
}

export default function MessageThread({ tourId, availableEmployees = [] }: Props) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');

  const [mentions, setMentions] = useState<number[]>([]);
  const [mentionCandidates, setMentionCandidates] = useState<any[]>([]);
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/tours/${tourId}/messages`);
      setMessages(res.data || []);
    } catch (err) {
      console.error('Failed to load messages', err);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMessages();
    const iv = setInterval(fetchMessages, 5000);
    return () => clearInterval(iv);
  }, [tourId]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() && attachments.length === 0) return;

    try {
      const form = new FormData();
      form.append('message', text);
      if (mentions.length > 0) {
        form.append('mentions', JSON.stringify(mentions));
      }
      attachments.forEach((file) => form.append('attachments[]', file));

      await apiClient.post(`/tours/${tourId}/messages`, form, { headers: {} });
      setText('');
      setMentions([]);
      setAttachments([]);
      await fetchMessages();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send message');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setAttachments(Array.from(e.target.files));
  };

  const handleTextChange = (value: string) => {
    setText(value);
    const atIndex = value.lastIndexOf('@');
    if (atIndex >= 0) {
      const token = value.slice(atIndex + 1).trim();
      if (token.length >= 0) {
        const candidates = availableEmployees.filter((emp) => emp.name?.toLowerCase().includes(token.toLowerCase()));
        setMentionCandidates(candidates.slice(0, 6));
        setShowMentionDropdown(candidates.length > 0);
        return;
      }
    }
    setShowMentionDropdown(false);
  };

  const selectMention = (emp: any) => {
    // Replace last @token with @name and add to mentions
    const atIndex = text.lastIndexOf('@');
    const newText = text.slice(0, atIndex) + `@${emp.name} `;
    setText(newText);
    setMentions((prev) => Array.from(new Set([...prev, emp.id])));
    setShowMentionDropdown(false);
  };

  return (
    <div className="rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden shadow-sm flex flex-col h-96">
      <div className="p-6 border-b border-foreground/10">
        <h3 className="text-lg font-semibold text-foreground">Tour chat</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {loading ? (
          <div className="text-center"><Loader className="w-6 h-6 animate-spin mx-auto" /></div>
        ) : messages.length === 0 ? (
          <p className="text-center text-muted-foreground">No messages yet. Start the conversation.</p>
        ) : messages.map((msg: any, idx: number) => (
          <div key={idx} className="rounded-2xl border border-foreground/10 bg-background/70 p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-semibold text-foreground">{msg.sender?.name || 'Unknown'}</p>
              <span className="text-xs text-muted-foreground">{new Date(msg.created_at).toLocaleTimeString()}</span>
            </div>
            <p className="text-sm text-muted-foreground">{msg.message}</p>
          </div>
        ))}
      </div>
      <form onSubmit={(e) => void handleSend(e)} className="p-4 border-t border-foreground/10 flex flex-col gap-2">
        <div className="flex items-start gap-2">
          <input value={text} onChange={(e) => handleTextChange(e.target.value)} placeholder="Type a team update or instruction" className="flex-1 px-3 py-2 rounded-xl border border-foreground/10 bg-background/80" />
          <input type="file" multiple onChange={handleFileChange} className="text-sm" />
        </div>
        {showMentionDropdown && mentionCandidates.length > 0 && (
          <div className="bg-white border rounded mt-1 max-h-44 overflow-auto shadow-sm">
            {mentionCandidates.map((c) => (
              <button key={c.id} type="button" onClick={() => selectMention(c)} className="w-full text-left px-3 py-2 hover:bg-background/50">{c.name} — {c.email}</button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">{attachments.length > 0 ? `${attachments.length} attachment(s)` : ''}</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setText(''); setAttachments([]); setMentions([]); }} className="px-3 py-2 rounded-xl border">Clear</button>
            <button type="submit" className="px-3 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-400">Send</button>
          </div>
        </div>
      </form>
    </div>
  );
}
