import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { News } from '../types';

export default function NewsPage() {
  const [items, setItems] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ title: '', content: '' });

  const load = async () => {
    setLoading(true);
    try {
      setItems(await api.get<News[]>('/news'));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      await api.post('/news', form);
      setForm({ title: '', content: '' });
      showToast('News published!');
      load();
    } catch (e: any) {
      alert(e.message);
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this news article?')) return;
    try {
      await api.delete(`/news/${id}`);
      showToast('News deleted');
      load();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <div className="animate-fade-in">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-slide-down">
          <span className="material-symbols-outlined text-lg">check_circle</span>
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">News Management</h1>
          <p className="text-slate-500 mt-1">Publish and manage news articles ({items.length} total)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Publish Form */}
        <div className="lg:col-span-3">
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600">newspaper</span>
              Publish News
            </h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label">News Title</label>
                <input
                  className="input-field"
                  placeholder="e.g., DevOrbit launches new AI platform"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">Full Details / Content</label>
                <textarea
                  className="input-field"
                  rows={6}
                  placeholder="Write the full news content here..."
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                  required
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-400">Published on: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                <button type="submit" disabled={saving} className="btn-primary bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 hover:scale-[1.02] transition-all">
                  <span className="material-symbols-outlined text-lg">publish</span>
                  {saving ? 'Publishing...' : 'Publish News'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Recent News */}
        <div className="lg:col-span-2">
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600">history</span>
              Recently Published
            </h2>

            {loading ? (
              <div className="flex justify-center py-8">
                <span className="material-symbols-outlined animate-spin text-blue-600 text-2xl">progress_activity</span>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <span className="material-symbols-outlined text-4xl mb-2">campaign</span>
                <p className="text-sm">No news published yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.slice(0, 5).map((item) => (
                  <div key={item.id} className="group flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className="w-2 h-2 mt-2 rounded-full bg-blue-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatDate(item.createdAt)}</p>
                    </div>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 text-slate-400 hover:text-red-600 transition-all"
                      title="Delete"
                    >
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
