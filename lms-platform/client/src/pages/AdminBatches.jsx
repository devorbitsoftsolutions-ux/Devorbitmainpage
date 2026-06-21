import { useState, useEffect } from 'react'
import { adminAPI, adminDashboardAPI } from '../api'
import { useAuth } from '../context/AuthContext'
import { Layers, Plus, X, Edit2, Trash2, ChevronDown, Users, BookOpen } from 'lucide-react'

export default function AdminBatches() {
  const { user, logout } = useAuth()
  const [batches, setBatches] = useState([])
  const [mentors, setMentors] = useState([])
  const [interns, setInterns] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editingBatch, setEditingBatch] = useState(null)
  const [expandedBatch, setExpandedBatch] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', program: '', mentorIds: [], maxCapacity: 20, startDate: '', endDate: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [b, m, i] = await Promise.all([
        adminAPI.batches(), adminAPI.mentors(), adminAPI.interns(),
      ])
      setBatches(b.data)
      setMentors(m.data)
      setInterns(i.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await adminAPI.createBatch(form)
      setShowCreate(false)
      setForm({ name: '', description: '', program: '', mentorIds: [], maxCapacity: 20, startDate: '', endDate: '' })
      const [b, m] = await Promise.all([adminAPI.batches(), adminAPI.mentors()])
      setBatches(b.data)
      setMentors(m.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editingBatch) return
    try {
      await adminAPI.updateBatch(editingBatch.id, form)
      setEditingBatch(null)
      setForm({ name: '', description: '', program: '', mentorIds: [], maxCapacity: 20, startDate: '', endDate: '' })
      const [b, m] = await Promise.all([adminAPI.batches(), adminAPI.mentors()])
      setBatches(b.data)
      setMentors(m.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this batch? This will unenroll all interns.')) return
    try {
      await adminAPI.deleteBatch(id)
      const res = await adminAPI.batches()
      setBatches(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  function openEdit(batch) {
    setEditingBatch(batch)
    setForm({
      name: batch.name,
      description: batch.description || '',
      program: batch.program || '',
      mentorIds: batch.mentors?.map(m => m.mentor.id) || [],
      maxCapacity: batch.maxCapacity,
      startDate: batch.startDate ? batch.startDate.slice(0, 10) : '',
      endDate: batch.endDate ? batch.endDate.slice(0, 10) : '',
    })
  }

  async function toggleAssignMentor(batchId, mentorId) {
    try {
      const isAssigned = editingBatch?.id === batchId && form.mentorIds.includes(mentorId)
      if (isAssigned) {
        await adminAPI.removeMentorBatch({ batchId, mentorId })
      } else {
        await adminAPI.assignMentorBatch({ batchId, mentorId })
      }
      const res = await adminAPI.batches()
      setBatches(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A'

  if (loading) return <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" /></div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 text-purple-600 flex items-center justify-center"><Layers size={20} /></div>
            <div><h1 className="text-xl font-bold">Batch Management</h1><p className="text-sm text-gray-500">{batches.length} batches</p></div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => { setEditingBatch(null); setForm({ name: '', description: '', program: '', mentorIds: [], maxCapacity: 20, startDate: '', endDate: '' }); setShowCreate(true) }} className="flex items-center gap-1.5 px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700"><Plus size={16} /> New Batch</button>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500"><X size={16} /></button>
          </div>
        </div>

        {batches.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center"><p className="text-gray-400">No batches yet. Create your first batch.</p></div>
        ) : (
          <div className="grid gap-4">
            {batches.map(batch => (
              <div key={batch.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 text-purple-600 flex items-center justify-center font-bold">{batch.name[0]}</div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{batch.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${batch.status === 'active' ? 'bg-green-100 text-green-700' : batch.status === 'upcoming' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>{batch.status}</span>
                      </div>
                      <p className="text-xs text-gray-500">{batch.batchId} {batch.program ? `· ${batch.program}` : ''} · {batch.enrolledCount}/{batch.maxCapacity} enrolled</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(batch)} className="p-2 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(batch.id)} className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Trash2 size={14} /></button>
                    <button onClick={() => setExpandedBatch(expandedBatch === batch.id ? null : batch.id)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ChevronDown size={16} className={`transition-transform ${expandedBatch === batch.id ? 'rotate-180' : ''}`} /></button>
                  </div>
                </div>
                {expandedBatch === batch.id && (
                  <div className="border-t border-gray-100 dark:border-gray-800 p-5 space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-2"><Users size={14} /> Assigned Mentors</h4>
                      {batch.mentors?.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {batch.mentors.map(bm => (
                            <span key={bm.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 rounded-lg text-xs font-medium">{bm.mentor.name} ({bm.mentor.staffId})</span>
                          ))}
                        </div>
                      ) : <p className="text-xs text-gray-400">No mentors assigned</p>}
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-2"><BookOpen size={14} /> Enrolled Interns</h4>
                      <p className="text-xs text-gray-400">{batch.enrolledCount} interns enrolled</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <Modal title="Create Batch" onClose={() => setShowCreate(false)}>
          <Form form={form} setForm={setForm} mentors={mentors} onSubmit={handleCreate} submitLabel="Create Batch" allMentors={mentors} />
        </Modal>
      )}
      {editingBatch && (
        <Modal title="Edit Batch" onClose={() => setEditingBatch(null)}>
          <Form form={form} setForm={setForm} mentors={mentors} onSubmit={handleUpdate} submitLabel="Update Batch" allMentors={mentors} editing />
        </Modal>
      )}
    </div>
  )
}

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Form({ form, setForm, mentors, onSubmit, submitLabel, allMentors, editing }) {
  const programs = ['Web Development', 'Mobile Development', 'UI/UX Design', 'QA Testing', 'Data Science', 'AI/ML', 'Digital Marketing']
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Batch Name *</label>
        <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" required />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
        <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" rows={2} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Program</label>
        <select value={form.program} onChange={e => setForm({ ...form, program: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm">
          <option value="">Select program</option>
          {programs.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Max Capacity</label>
          <input type="number" value={form.maxCapacity} onChange={e => setForm({ ...form, maxCapacity: parseInt(e.target.value) || 20 })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" min={1} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
          <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" />
        </div>
      </div>
      {/* Mentor Assignment (shown in both create and edit modes) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assign Mentors</label>
        <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg p-2">
          {allMentors.map(m => (
            <label key={m.id} className="flex items-center gap-2 p-1.5 rounded hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer text-sm">
              <input type="checkbox" checked={form.mentorIds.includes(m.id)} onChange={() => {
                const ids = form.mentorIds.includes(m.id) ? form.mentorIds.filter(id => id !== m.id) : [...form.mentorIds, m.id]
                setForm({ ...form, mentorIds: ids })
              }} className="rounded border-gray-300" />
              <span>{m.name}</span>
              {m.profession && <span className="text-xs text-gray-400">({m.profession})</span>}
              <span className="text-xs text-gray-400 ml-auto">{m.staffId}</span>
            </label>
          ))}
        </div>
        <p className="text-[10px] text-gray-400 mt-1">Selected mentors will only see interns from this batch.</p>
      </div>
      <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">{submitLabel}</button>
    </form>
  )
}
