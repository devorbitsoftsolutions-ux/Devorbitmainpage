import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { Portfolio, PaginatedResponse } from '../types';
import Modal from '../components/Modal';

export default function PortfolioPage() {
  const [items, setItems] = useState<Portfolio[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Portfolio | null>(null);
  const [form, setForm] = useState({ title: '', category: '', description: '', imageUrl: '', projectUrl: '', featured: false });
  const [saving, setSaving] = useState(false);

  const load = async (p = page) => {
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<Portfolio>>('/portfolio', { page: p, limit: 10 });
      setItems(data.items);
      setTotal(data.total);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page]);

  const openNew = () => {
    setEditing(null);
    setForm({ title: '', category: '', description: '', imageUrl: '', projectUrl: '', featured: false });
    setModalOpen(true);
  };

  const openEdit = (item: Portfolio) => {
    setEditing(item);
    setForm({ title: item.title, category: item.category, description: item.description, imageUrl: item.imageUrl, projectUrl: item.projectUrl || '', featured: item.featured });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form };
      if (editing) {
        await api.put(`/portfolio/${editing.id}`, body);
      } else {
        await api.post('/portfolio', body);
      }
      setModalOpen(false);
      load();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this portfolio item?')) return;
    try { await api.delete(`/portfolio/${id}`); load(); } catch (e: any) { alert(e.message); }
  };

  const totalPages = Math.ceil(total / 10);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Portfolio</h1>
          <p className="text-slate-500 mt-1">Manage your portfolio projects ({total} total)</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <span className="material-symbols-outlined text-lg">add</span> Add Project
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <span className="material-symbols-outlined text-6xl text-slate-200 mb-4">work_off</span>
          <p className="text-slate-500">No portfolio items yet</p>
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Project</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Category</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase hidden md:table-cell">Featured</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <img src={item.imageUrl} alt={item.title} className="w-12 h-12 rounded-lg object-cover" />
                        <div>
                          <p className="font-medium text-slate-900">{item.title}</p>
                          <p className="text-xs text-slate-400 truncate max-w-[200px]">{item.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><span className="badge badge-navy">{item.category}</span></td>
                    <td className="px-5 py-4 hidden md:table-cell">
                      {item.featured ? <span className="badge badge-navy">Yes</span> : <span className="badge badge-gray">No</span>}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors mr-1">
                        <span className="material-symbols-outlined text-lg">edit</span>
                      </button>
                      <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors">
                        <span className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => setPage(p)} className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${p === page ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-600'}`}>{p}</button>
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Project' : 'New Project'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="label">Category</label>
            <input className="input-field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="e.g. E-Commerce, FinTech" required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input-field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required />
          </div>
          <div>
            <label className="label">Image URL</label>
            <input className="input-field" type="url" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} required />
          </div>
          <div>
            <label className="label">Project URL (optional)</label>
            <input className="input-field" type="url" value={form.projectUrl} onChange={e => setForm({ ...form, projectUrl: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm text-slate-700">Featured</span>
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}