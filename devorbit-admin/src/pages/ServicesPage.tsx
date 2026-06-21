import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { Service } from '../types';
import Modal from '../components/Modal';

const ICONS = ['web', 'phone_iphone', 'smart_toy', 'cloud_queue', 'design_services', 'analytics', 'security', 'code', 'database', 'settings'];

export default function ServicesPage() {
  const [items, setItems] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState({ title: '', description: '', detailedDescription: '', imageUrl: '', features: [] as string[], technologies: [] as string[], icon: 'web', color: 'blue', active: true });
  const [featureInput, setFeatureInput] = useState('');
  const [techInput, setTechInput] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setItems(await api.get<Service[]>('/services')); } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm({ title: '', description: '', detailedDescription: '', imageUrl: '', features: [], technologies: [], icon: 'web', color: 'blue', active: true }); setModalOpen(true); };
  const openEdit = (item: Service) => { setEditing(item); setForm({ title: item.title, description: item.description, detailedDescription: item.detailedDescription || '', imageUrl: item.imageUrl || '', features: item.features || [], technologies: item.technologies || [], icon: item.icon, color: item.color, active: item.active }); setModalOpen(true); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) { await api.put(`/services/${editing.id}`, form); }
      else { await api.post('/services', form); }
      setModalOpen(false); load();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this service?')) return;
    try { await api.delete(`/services/${id}`); load(); } catch (e: any) { alert(e.message); }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Services</h1>
          <p className="text-slate-500 mt-1">Manage your service offerings ({items.length} total)</p>
        </div>
        <button onClick={openNew} className="btn-primary"><span className="material-symbols-outlined text-lg">add</span> Add Service</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center"><span className="material-symbols-outlined text-6xl text-slate-200 mb-4">settings_off</span><p className="text-slate-500">No services yet</p></div>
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
              <span className={`badge ${item.active ? 'badge-navy' : 'badge-gray'}`}>{item.active ? 'Active' : 'Inactive'}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Service' : 'New Service'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Title</label><input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
          <div><label className="label">Description</label><textarea className="input-field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required /></div>
          <div><label className="label">Detailed Description</label><textarea className="input-field" rows={5} value={form.detailedDescription} onChange={e => setForm({ ...form, detailedDescription: e.target.value })} /></div>
          <div><label className="label">Image URL</label><input className="input-field" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." /></div>
          <div>
            <label className="label">Features</label>
            <div className="flex gap-2 mb-2">
              <input className="input-field flex-1" value={featureInput} onChange={e => setFeatureInput(e.target.value)} placeholder="Add a feature..." />
              <button type="button" onClick={() => { if (featureInput.trim()) { setForm({ ...form, features: [...form.features, featureInput.trim()] }); setFeatureInput(''); } }} className="btn-primary text-sm px-4">Add</button>
            </div>
            <div className="flex flex-wrap gap-2">{form.features.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                {f}
                <button type="button" onClick={() => setForm({ ...form, features: form.features.filter((_, j) => j !== i) })} className="text-blue-400 hover:text-blue-700">&times;</button>
              </span>
            ))}</div>
          </div>
          <div>
            <label className="label">Technologies</label>
            <div className="flex gap-2 mb-2">
              <input className="input-field flex-1" value={techInput} onChange={e => setTechInput(e.target.value)} placeholder="Add a technology..." />
              <button type="button" onClick={() => { if (techInput.trim()) { setForm({ ...form, technologies: [...form.technologies, techInput.trim()] }); setTechInput(''); } }} className="btn-primary text-sm px-4">Add</button>
            </div>
            <div className="flex flex-wrap gap-2">{form.technologies.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm">
                {t}
                <button type="button" onClick={() => setForm({ ...form, technologies: form.technologies.filter((_, j) => j !== i) })} className="text-indigo-400 hover:text-indigo-700">&times;</button>
              </span>
            ))}</div>
          </div>
          <div><label className="label">Icon</label>
            <div className="flex flex-wrap gap-2">{ICONS.map(icon => (
              <button key={icon} type="button" onClick={() => setForm({ ...form, icon })} className={`w-10 h-10 rounded-lg flex items-center justify-center border-2 transition-colors ${form.icon === icon ? 'border-blue-600 bg-blue-50 text-blue-600' : 'border-slate-200 text-slate-400 hover:border-slate-300'}`}>
                <span className="material-symbols-outlined">{icon}</span>
              </button>
            ))}</div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm text-slate-700">Active</span>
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