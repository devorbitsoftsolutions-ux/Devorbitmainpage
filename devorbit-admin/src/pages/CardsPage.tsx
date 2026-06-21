import { useState, useEffect, FormEvent, useRef } from 'react';
import { api } from '../lib/api';
import { HeroCard } from '../types';
import Modal from '../components/Modal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export default function CardsPage() {
  const [items, setItems] = useState<HeroCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HeroCard | null>(null);
  const [form, setForm] = useState({
    title: '', subtitle: '', image: '', imageType: 'url' as 'url' | 'upload',
    tag: '', glowColor: '', glowOpacity: 15, titleColor: '', titleGlowColor: '', titleGlowOpacity: 15, subtitleColor: '', subtitleGlowColor: '', subtitleGlowOpacity: 15, buttonText: '', buttonLink: '', order: 0, isActive: true,
  });
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [autoGlowColor, setAutoGlowColor] = useState('#3F72AF');

  const extractGlowColor = (url: string) => {
    if (!url) return;
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = url;
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 64, 64);
      const d = ctx.getImageData(0, 0, 64, 64).data;
      const freq: Record<string, number> = {};
      for (let i = 0; i < d.length; i += 16) {
        const r = Math.round(d[i]/32)*32, g = Math.round(d[i+1]/32)*32, b = Math.round(d[i+2]/32)*32;
        const k = `${r},${g},${b}`;
        freq[k] = (freq[k] || 0) + 1;
      }
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
      if (top) {
        const [r, g, b] = top[0].split(',').map(Number);
        setAutoGlowColor(`#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`);
      }
    };
  };

  useEffect(() => {
    if (form.image && !form.glowColor) extractGlowColor(form.image);
  }, [form.image]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.get<{ items: HeroCard[] }>('/hero?all=true');
      setItems(data.items);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ title: '', subtitle: '', image: '', imageType: 'url', tag: '', glowColor: '', glowOpacity: 15, titleColor: '', titleGlowColor: '', titleGlowOpacity: 15, subtitleColor: '', subtitleGlowColor: '', subtitleGlowOpacity: 15, buttonText: '', buttonLink: '', order: items.length, isActive: true });
    setAutoGlowColor('#3F72AF');
    setModalOpen(true);
  };

  const openEdit = (item: HeroCard) => {
    setEditing(item);
    setForm({
      title: item.title, subtitle: item.subtitle, image: item.image,
      imageType: item.imageType, tag: item.tag || '',
      glowColor: item.glowColor || '',
      glowOpacity: item.glowOpacity ?? 15,
      titleColor: item.titleColor || '',
      titleGlowColor: item.titleGlowColor || '',
      titleGlowOpacity: item.titleGlowOpacity ?? 15,
      subtitleColor: item.subtitleColor || '',
      subtitleGlowColor: item.subtitleGlowColor || '',
      subtitleGlowOpacity: item.subtitleGlowOpacity ?? 15,
      buttonText: item.buttonText || '',
      buttonLink: item.buttonLink || '', order: item.order, isActive: item.isActive,
    });
    if (item.glowColor) setAutoGlowColor(item.glowColor);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setForm(f => ({ ...f, image: data.url, imageType: 'upload' }));
    } catch (e: any) { alert(e.message); }
    setUploading(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        title: form.title,
        subtitle: form.subtitle,
        image: form.image,
        imageType: form.imageType,
        tag: form.tag || '',
        glowColor: form.glowColor || '',
        glowOpacity: form.glowOpacity,
        titleColor: form.titleColor || '',
        titleGlowColor: form.titleGlowColor || '',
        titleGlowOpacity: form.titleGlowOpacity,
        subtitleColor: form.subtitleColor || '',
        subtitleGlowColor: form.subtitleGlowColor || '',
        subtitleGlowOpacity: form.subtitleGlowOpacity,
        buttonText: form.buttonText || null,
        buttonLink: form.buttonLink || null,
        order: form.order,
        isActive: form.isActive,
      };
      if (editing) {
        await api.put(`/hero/${editing.id}`, body);
      } else {
        await api.post('/hero', body);
      }
      setModalOpen(false);
      load();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    try { await api.delete(`/hero/${id}`); setDeleteId(null); load(); } catch (e: any) { alert(e.message); }
  };

  const handleDragStart = (idx: number) => setDragIdx(idx);

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    const reordered = [...items];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(idx, 0, moved);
    setItems(reordered);
    setDragIdx(idx);
  };

  const handleDragEnd = async () => {
    setDragIdx(null);
    const updated = items.map((item, i) => ({ id: item.id, order: i }));
    try { await api.patch('/hero/reorder', { items: updated }); } catch (e: any) { console.error(e); }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Hero Cards</h1>
          <p className="text-slate-500 mt-1">Manage landing page hero carousel cards ({items.length} total)</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <span className="material-symbols-outlined text-lg">add</span> Add Card
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <span className="material-symbols-outlined text-6xl text-slate-200 mb-4">view_carousel</span>
          <p className="text-slate-500 mb-4">No hero cards yet</p>
          <button onClick={openNew} className="btn-primary">Create your first card</button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="p-3 text-left text-xs font-semibold text-slate-500 uppercase w-10"></th>
                <th className="p-3 text-left text-xs font-semibold text-slate-500 uppercase w-16">Image</th>
                <th className="p-3 text-left text-xs font-semibold text-slate-500 uppercase">Title</th>
                <th className="p-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="p-3 text-left text-xs font-semibold text-slate-500 uppercase">Order</th>
                <th className="p-3 text-left text-xs font-semibold text-slate-500 uppercase">Created</th>
                <th className="p-3 text-right text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id}
                  draggable
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragEnd={handleDragEnd}
                  className={`border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-grab active:cursor-grabbing ${dragIdx === idx ? 'opacity-50 bg-blue-50' : ''}`}
                >
                  <td className="p-3 text-slate-400"><span className="material-symbols-outlined text-lg">drag_indicator</span></td>
                  <td className="p-3">
                    {item.image ? (
                      <img src={item.image} alt={item.title} className="w-12 h-8 rounded object-cover bg-slate-100" />
                    ) : (
                      <div className="w-12 h-8 rounded bg-slate-100 flex items-center justify-center"><span className="material-symbols-outlined text-slate-300 text-lg">image</span></div>
                    )}
                  </td>
                  <td className="p-3 font-medium text-slate-900">{item.title || <span className="text-slate-400 italic">Untitled</span>}</td>
                  <td className="p-3">
                    <span className={`badge ${item.isActive ? 'badge-active' : 'badge-cancelled'}`}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3 text-slate-600">{item.order}</td>
                  <td className="p-3 text-slate-500 text-sm">{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors" title="Edit">
                      <span className="material-symbols-outlined text-lg">edit</span>
                    </button>
                    <button onClick={() => setDeleteId(item.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors ml-1" title="Delete">
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Card' : 'Create Card'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input-field w-full" placeholder="Card title (optional)" />
            <div className="flex items-center gap-2 mt-1.5">
              <div className="w-6 h-6 rounded border border-slate-200 shrink-0" style={{ backgroundColor: form.titleColor || '#ffffff' }} />
              <input type="color" value={form.titleColor || '#ffffff'} onChange={e => setForm(f => ({ ...f, titleColor: e.target.value }))} className="h-7 w-10 cursor-pointer rounded border border-slate-200" title="Title font color" />
              {form.titleColor ? <button type="button" onClick={() => setForm(f => ({ ...f, titleColor: '' }))} className="text-xs text-blue-600 hover:underline">Reset</button> : <span className="text-xs text-slate-400 italic">Default white</span>}
            </div>
            <div className="flex items-center gap-2 mt-1.5 pl-1">
              <span className="text-xs text-slate-500 w-12 shrink-0">Glow</span>
              <div className="w-5 h-5 rounded border border-slate-200 shrink-0" style={{ backgroundColor: form.titleGlowColor || '#ffffff' }} />
              <input type="color" value={form.titleGlowColor || '#ffffff'} onChange={e => setForm(f => ({ ...f, titleGlowColor: e.target.value }))} className="h-6 w-9 cursor-pointer rounded border border-slate-200" title="Title glow color" />
              <input type="range" min="0" max="100" value={form.titleGlowOpacity} onChange={e => setForm(f => ({ ...f, titleGlowOpacity: parseInt(e.target.value) }))} className="w-20 h-1" title="Glow opacity" />
              <span className="text-xs text-slate-500 w-8">{form.titleGlowOpacity}%</span>
              {form.titleGlowColor ? <button type="button" onClick={() => setForm(f => ({ ...f, titleGlowColor: '' }))} className="text-xs text-blue-600 hover:underline">Reset</button> : null}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Subtitle / Description</label>
            <textarea value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))} className="input-field w-full" rows={3} placeholder="Card description (optional)" />
            <div className="flex items-center gap-2 mt-1.5">
              <div className="w-6 h-6 rounded border border-slate-200 shrink-0" style={{ backgroundColor: form.subtitleColor || '#ffffff' }} />
              <input type="color" value={form.subtitleColor || '#ffffff'} onChange={e => setForm(f => ({ ...f, subtitleColor: e.target.value }))} className="h-7 w-10 cursor-pointer rounded border border-slate-200" title="Subtitle font color" />
              {form.subtitleColor ? <button type="button" onClick={() => setForm(f => ({ ...f, subtitleColor: '' }))} className="text-xs text-blue-600 hover:underline">Reset</button> : <span className="text-xs text-slate-400 italic">Default white/80</span>}
            </div>
            <div className="flex items-center gap-2 mt-1.5 pl-1">
              <span className="text-xs text-slate-500 w-12 shrink-0">Glow</span>
              <div className="w-5 h-5 rounded border border-slate-200 shrink-0" style={{ backgroundColor: form.subtitleGlowColor || '#ffffff' }} />
              <input type="color" value={form.subtitleGlowColor || '#ffffff'} onChange={e => setForm(f => ({ ...f, subtitleGlowColor: e.target.value }))} className="h-6 w-9 cursor-pointer rounded border border-slate-200" title="Subtitle glow color" />
              <input type="range" min="0" max="100" value={form.subtitleGlowOpacity} onChange={e => setForm(f => ({ ...f, subtitleGlowOpacity: parseInt(e.target.value) }))} className="w-20 h-1" title="Glow opacity" />
              <span className="text-xs text-slate-500 w-8">{form.subtitleGlowOpacity}%</span>
              {form.subtitleGlowColor ? <button type="button" onClick={() => setForm(f => ({ ...f, subtitleGlowColor: '' }))} className="text-xs text-blue-600 hover:underline">Reset</button> : null}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Image</label>
            <div className="flex gap-3 items-start">
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setForm(f => ({ ...f, imageType: 'url' }))} className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${form.imageType === 'url' ? 'bg-blue-50 border-blue-500 text-blue-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>URL</button>
                  <button type="button" onClick={() => fileRef.current?.click()} className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${form.imageType === 'upload' ? 'bg-blue-50 border-blue-500 text-blue-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Upload</button>
                </div>
                {form.imageType === 'url' ? (
                  <input type="url" value={form.image} onChange={e => setForm(f => ({ ...f, image: e.target.value }))} className="input-field w-full" placeholder="https://example.com/image.jpg" />
                ) : null}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileUpload} className="hidden" />
                {uploading && <p className="text-sm text-blue-600">Uploading...</p>}
              </div>
              {form.image && (
                <img src={form.image} alt="Preview" className="w-20 h-16 rounded-lg object-cover border border-slate-200" />
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tag</label>
            <input type="text" value={form.tag} onChange={e => setForm(f => ({ ...f, tag: e.target.value }))} className="input-field w-full" placeholder="e.g. New, Featured, Trending" />
          </div>
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Glow Color</label>
              {form.glowColor ? (
                <button type="button" onClick={() => { setForm(f => ({ ...f, glowColor: '' })); if (form.image) extractGlowColor(form.image); }} className="text-xs text-blue-600 hover:underline">Reset to auto</button>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg border-2 border-slate-200 shrink-0" style={{ backgroundColor: form.glowColor || autoGlowColor }} />
              <input type="color" value={form.glowColor || autoGlowColor} onChange={e => setForm(f => ({ ...f, glowColor: e.target.value }))} className="h-10 w-16 cursor-pointer rounded border border-slate-200" />
              <span className="text-xs text-slate-500">Custom</span>
              {!form.glowColor ? <span className="text-xs text-slate-400 ml-auto italic">Auto-extracted from image</span> : null}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700">Opacity</label>
                <span className="text-sm text-slate-500">{form.glowOpacity}%</span>
              </div>
              <input type="range" min="0" max="100" value={form.glowOpacity} onChange={e => setForm(f => ({ ...f, glowOpacity: parseInt(e.target.value) }))} className="w-full mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CTA Button Text</label>
              <input type="text" value={form.buttonText} onChange={e => setForm(f => ({ ...f, buttonText: e.target.value }))} className="input-field w-full" placeholder="e.g. Learn More" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CTA Button Link</label>
              <input type="url" value={form.buttonLink} onChange={e => setForm(f => ({ ...f, buttonLink: e.target.value }))} className="input-field w-full" placeholder="https://..." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Display Order</label>
              <input type="number" value={form.order} onChange={e => setForm(f => ({ ...f, order: parseInt(e.target.value) || 0 }))} className="input-field w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <div className="flex items-center gap-3 mt-2">
                <button type="button" onClick={() => setForm(f => ({ ...f, isActive: true }))} className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${form.isActive ? 'bg-green-50 border-green-500 text-green-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Active</button>
                <button type="button" onClick={() => setForm(f => ({ ...f, isActive: false }))} className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${!form.isActive ? 'bg-red-50 border-red-500 text-red-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Inactive</button>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Update Card' : 'Create Card'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteId !== null} onClose={() => setDeleteId(null)} title="Delete Card" size="sm">
        <p className="text-slate-600 mb-6">Are you sure you want to delete this hero card? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => deleteId && handleDelete(deleteId)} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
