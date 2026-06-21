import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { CallRequest } from '../types';

export default function CallRequestsPage() {
  const [requests, setRequests] = useState<CallRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setRequests(await api.get<CallRequest[]>('/call-requests'));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatPreferred = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Call Requests</h1>
          <p className="text-slate-500 mt-1">{requests.length} request{requests.length !== 1 ? 's' : ''} received</p>
        </div>
        <button onClick={load} className="btn-secondary flex items-center gap-2" disabled={loading}>
          <span className="material-symbols-outlined text-lg">{loading ? 'progress_activity' : 'refresh'}</span>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span>
        </div>
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center">
          <span className="material-symbols-outlined text-5xl text-slate-300 mb-3">phone_in_talk</span>
          <p className="text-slate-400 text-lg">No call requests yet</p>
          <p className="text-slate-300 text-sm mt-1">Requests from the Schedule a Call modal will appear here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Purpose</th>
                <th className="pb-3 font-medium">WhatsApp</th>
                <th className="pb-3 font-medium">Preferred Time</th>
                <th className="pb-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="py-3 pr-4 font-medium text-slate-900">{r.name}</td>
                  <td className="py-3 pr-4 text-slate-600 max-w-xs truncate">{r.purpose}</td>
                  <td className="py-3 pr-4">
                    <a href={`https://wa.me/${r.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      {r.whatsapp}
                    </a>
                  </td>
                  <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{formatPreferred(r.datetime)}</td>
                  <td className="py-3 text-slate-400 whitespace-nowrap">{formatDate(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
