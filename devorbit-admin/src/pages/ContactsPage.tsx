import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { ContactMessage, PaginatedResponse } from '../types';

export default function ContactsPage() {
  const [items, setItems] = useState<ContactMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const load = async (p = page) => {
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<ContactMessage> & { unreadCount: number }>('/contact', { page: p, limit: 10 });
      setItems(data.items); setTotal(data.total); setUnreadCount(data.unreadCount);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page]);

  const markRead = async (id: string) => { try { await api.patch(`/contact/${id}/read`); if (selected?.id === id) setSelected({ ...selected, read: true }); load(); } catch (e) { console.error(e); } };
  const handleDelete = async (id: string) => { if (!confirm('Delete?')) return; try { await api.delete(`/contact/${id}`); setSelected(null); load(); } catch (e: any) { alert(e.message); } };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 font-display">Messages</h1>
        <p className="text-slate-500 mt-1">{total} total, {unreadCount} unread</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className={`${selected ? 'hidden lg:block' : ''} lg:col-span-1`}>
          <div className="card overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>
            ) : items.length === 0 ? (
              <div className="p-12 text-center"><span className="material-symbols-outlined text-6xl text-slate-200 mb-4">mail</span><p className="text-slate-500">No messages</p></div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto scrollbar-thin">
                {items.map((item) => (
                  <button key={item.id} onClick={() => { setSelected(item); if (!item.read) markRead(item.id); }} className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${selected?.id === item.id ? 'bg-blue-50 border-l-2 border-blue-600' : ''}`}>
                    <div className="flex items-center justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-sm font-medium truncate ${item.read ? 'text-slate-600' : 'text-slate-900'}`}>{item.name}</p>
                          {!item.read && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"></span>}
                        </div>
                        <p className="text-xs text-slate-400 truncate">{item.email}</p>
                        <p className="text-xs text-slate-400 mt-1">{new Date(item.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className={`${selected ? '' : 'hidden lg:block'} lg:col-span-2`}>
          {selected ? (
            <div className="card p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">{selected.name}</h2>
                    <span className={`badge ${selected.read ? 'badge-gray' : 'badge-navy'}`}>{selected.read ? 'Read' : 'New'}</span>
                  </div>
                  <p className="text-sm text-slate-500">{selected.email}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setSelected(null)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 lg:hidden"><span className="material-symbols-outlined">arrow_back</span></button>
                  <button onClick={() => handleDelete(selected.id)} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"><span className="material-symbols-outlined">delete</span></button>
                </div>
              </div>
              <div className="space-y-4">
                <div><span className="label">Project Type</span><p className="text-slate-700">{selected.projectType}</p></div>
                <div><span className="label">Message</span><p className="text-slate-700 whitespace-pre-wrap">{selected.message}</p></div>
                <div><span className="label">Received</span><p className="text-slate-500 text-sm">{new Date(selected.createdAt).toLocaleString()}</p></div>
              </div>
            </div>
          ) : (
            <div className="card p-12 text-center hidden lg:block">
              <span className="material-symbols-outlined text-6xl text-slate-200 mb-4">select_all</span>
              <p className="text-slate-500">Select a message to view details</p>
            </div>
          )}
        </div>
      </div>

      {Math.ceil(total / 10) > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: Math.ceil(total / 10) }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setPage(p)} className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${p === page ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-600'}`}>{p}</button>
          ))}
        </div>
      )}
    </div>
  );
}