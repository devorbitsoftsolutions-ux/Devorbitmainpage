import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { Consulting } from '../types';
import Modal from '../components/Modal';

const ICONS = ['lightbulb', 'verified_user', 'cloud_sync', 'analytics', 'security', 'code', 'settings', 'hub'];

export default function ConsultingPage() {
  const [items, setItems] = useState<Consulting[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Consulting | null>(null);
  const [form, setForm] = useState({ title: '', description: '', icon: 'lightbulb', color: 'orange', link: '', active: true });
  const [saving, setSaving] = useState(false);

  const load = async () => { setLoading(true); try { setItems(await api.get<Consulting[]>('/consulting')); } catch (e) { console.error(e); } setLoading(false); };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm({ title: '', description: '', icon: 'lightbulb', color: 'orange', link: '', active: true }); setModalOpen(true); };
  const openEdit = (item: Consulting) => { setEditing(item); setForm({ title: item.title, description: item.description, icon: item.icon, color: item.color, link: item.link || '', active: item.active }); setModalOpen(true); };

  const handleSubmit = async (e: FormEvent) => { e.preventDefault(); setSaving(true);       try { const body = { ...form }; if (editing) await api.put(`/consulting/${editing.id}`, body); else await api.post('/consulting', body); setModalOpen(false); load(); } catch (e: any) { alert(e.message); } setSaving(false); };
  const handleDelete = async (id: string) => { if (!confirm('Delete?')) return; try { await api.delete(`/consulting/${id}`); load(); } catch (e: any) { alert(e.message); } };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-900 font-display">Consulting</h1><p className="text-slate-500 mt-1">Manage consulting services ({items.length} total)</p></div>
        <button onClick={openNew} className="btn-primary"><span className="material-symbols-outlined text-lg">add</span> Add Consulting</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center"><span className="material-symbols-outlined text-6xl text-slate-200 mb-4">lightbulb</span><p className="text-slate-500">No consulting services yet</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.id} className="card p-5 group">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-${item.color}-50 text-${item.color}-600`}>
                  <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600"><span className="material-symbols-outlined text-lg">edit</span></button>
                  <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"><span className="material-symbols-outlined text-lg">delete</span></button>
                </div>
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">{item.title}</h3>
              <p className="text-sm text-slate-500 mb-3 line-clamp-2">{item.description}</p>
              <div className="flex items-center gap-2">
                <span className={`badge ${item.active ? 'badge-navy' : 'badge-gray'}`}>{item.active ? 'Active' : 'Inactive'}</span>
                {item.link && <a href={item.link} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">🔗 Link</a>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Consulting' : 'New Consulting'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Title</label><input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
          <div><label className="label">Description</label><textarea className="input-field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required /></div>
          <div><label className="label">Icon</label><div className="flex flex-wrap gap-2">{ICONS.map(icon => (<button key={icon} type="button" onClick={() => setForm({ ...form, icon })} className={`w-10 h-10 rounded-lg flex items-center justify-center border-2 transition-colors ${form.icon === icon ? 'border-blue-600 bg-blue-50 text-blue-600' : 'border-slate-200 text-slate-400 hover:border-slate-300'}`}><span className="material-symbols-outlined">{icon}</span></button>))}</div></div>

          <div><label className="label">Link (optional)</label><input className="input-field" type="url" value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} /></div>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" /><span className="text-sm text-slate-700">Active</span></label>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}