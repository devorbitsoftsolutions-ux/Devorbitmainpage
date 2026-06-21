import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { Job, PaginatedResponse } from '../types';
import Modal from '../components/Modal';

export default function JobsPage() {
  const [items, setItems] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  const [form, setForm] = useState({ title: '', department: 'JOBS' as Job['department'], location: '', type: 'FULL_TIME', description: '', imageUrl: '', compensationType: 'paid', whoCanApply: '', requirements: '', benefits: '', active: true });
  const [saving, setSaving] = useState(false);

  const load = async (p = page) => {
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<Job>>('/jobs', { page: p, limit: 10 });
      setItems(data.items); setTotal(data.total);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page]);

  const openNew = () => { setEditing(null); setForm({ title: '', department: 'JOBS', location: '', type: 'FULL_TIME', description: '', imageUrl: '', compensationType: 'paid', whoCanApply: '', requirements: '', benefits: '', active: true }); setModalOpen(true); };
  const openEdit = (item: Job) => { setEditing(item); setForm({ title: item.title, department: item.department, location: item.location, type: item.type, description: item.description, imageUrl: item.imageUrl || '', compensationType: item.compensationType || 'paid', whoCanApply: item.whoCanApply || '', requirements: item.requirements.join('\n'), benefits: item.benefits.join('\n'), active: item.active }); setModalOpen(true); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      const body = { ...form, requirements: form.requirements.split('\n').filter(Boolean), benefits: form.benefits.split('\n').filter(Boolean) };
      if (editing) { await api.put(`/jobs/${editing.id}`, body); } else { await api.post('/jobs', body); }
      setModalOpen(false); load();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this job?')) return;
    try { await api.delete(`/jobs/${id}`); load(); } catch (e: any) { alert(e.message); }
  };

  const deptBadge = (_d: string) => 'badge-navy';
  const typeBadge = (_t: string) => 'badge-navy';

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-900 font-display">Careers</h1><p className="text-slate-500 mt-1">Manage job listings ({total} total)</p></div>
        <button onClick={openNew} className="btn-primary"><span className="material-symbols-outlined text-lg">add</span> Add Opportunity</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center"><span className="material-symbols-outlined text-6xl text-slate-200 mb-4">work_off</span><p className="text-slate-500">No jobs listed</p></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead><tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Role</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Category</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase hidden md:table-cell">Location</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase hidden md:table-cell">Type</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase hidden lg:table-cell">Comp.</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase hidden lg:table-cell">Status</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4"><p className="font-medium text-slate-900">{item.title}</p></td>
                    <td className="px-5 py-4"><span className={`badge ${deptBadge(item.department)}`}>{item.department === 'JOBS' ? 'Job' : 'Internship'}</span></td>
                    <td className="px-5 py-4 text-sm text-slate-600 hidden md:table-cell">{item.location}</td>
                    <td className="px-5 py-4 hidden md:table-cell"><span className={`badge ${typeBadge(item.type)}`}>{item.type === 'CONTRACT' ? 'Contract-based' : item.type === 'FULL_TIME' ? 'Full-time' : item.type === 'PART_TIME' ? 'Part-time' : item.type}</span></td>
                    <td className="px-5 py-4 hidden lg:table-cell"><span className="text-xs capitalize text-slate-600">{item.compensationType || '—'}</span></td>
                    <td className="px-5 py-4 hidden lg:table-cell">
                      {item.active ? <span className="badge badge-navy">Active</span> : <span className="badge badge-gray">Inactive</span>}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 mr-1"><span className="material-symbols-outlined text-lg">edit</span></button>
                      <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"><span className="material-symbols-outlined text-lg">delete</span></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {Math.ceil(total / 10) > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {Array.from({ length: Math.ceil(total / 10) }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => setPage(p)} className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${p === page ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-600'}`}>{p}</button>
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Job' : 'New Job'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Title</label><input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Category</label><select className="input-field" value={form.department} onChange={e => setForm({ ...form, department: e.target.value as Job['department'], type: e.target.value === 'INTERNSHIP' ? '' : form.type })}><option value="JOBS">Job</option><option value="INTERNSHIP">Internship</option></select></div>
            <div><label className="label">Type</label><input className="input-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} placeholder={form.department === 'JOBS' ? 'e.g. Full-time, Part-time, Contract' : 'e.g. Summer Internship, Research Intern'} required /></div>
          </div>
          <div><label className="label">Location</label><input className="input-field" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="e.g. Remote, London" required /></div>
          <div><label className="label">Description</label><textarea className="input-field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required /></div>
          <div><label className="label">Image URL</label><input className="input-field" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://example.com/banner.jpg" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Compensation</label><select className="input-field" value={form.compensationType} onChange={e => setForm({ ...form, compensationType: e.target.value })}><option value="paid">Paid</option><option value="unpaid">Unpaid</option><option value="half-paid">Half-Paid</option><option value="stipend">Stipend-based</option></select></div>
            <div><label className="label">Who Can Apply</label><input className="input-field" value={form.whoCanApply} onChange={e => setForm({ ...form, whoCanApply: e.target.value })} placeholder="e.g. Students, Graduates" /></div>
          </div>
          <div><label className="label">Requirements (one per line)</label><textarea className="input-field" rows={3} value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} /></div>
          <div><label className="label">Benefits (one per line)</label><textarea className="input-field" rows={3} value={form.benefits} onChange={e => setForm({ ...form, benefits: e.target.value })} /></div>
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
