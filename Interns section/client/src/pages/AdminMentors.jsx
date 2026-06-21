import { useState, useEffect, Fragment } from 'react'
import { adminAPI } from '../api'
import { useAuth } from '../context/AuthContext'
import { Users, Plus, X, Edit2, Trash2, Key, ChevronDown, Layers } from 'lucide-react'

export default function AdminMentors() {
  const { user, logout } = useAuth()
  const [mentors, setMentors] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editingMentor, setEditingMentor] = useState(null)
  const [resettingPw, setResettingPw] = useState(null)
  const [password, setPassword] = useState('')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [expanded, setExpanded] = useState(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [m, b] = await Promise.all([adminAPI.mentors(), adminAPI.batches()])
      setMentors(m.data)
      setBatches(b.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await adminAPI.createMentor(form)
      setShowCreate(false)
      setForm({ name: '', email: '', phone: '', password: '' })
      const res = await adminAPI.mentors()
      setMentors(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editingMentor) return
    try {
      await adminAPI.updateMentor(editingMentor.id, form)
      setEditingMentor(null)
      const res = await adminAPI.mentors()
      setMentors(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleDelete(id, name) {
    if (!confirm(`Delete mentor ${name}?`)) return
    try {
      await adminAPI.deleteMentor(id)
      const res = await adminAPI.mentors()
      setMentors(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    if (!resettingPw) return
    try {
      await adminAPI.resetMentorPassword({ id: resettingPw.id, password })
      alert(`Password for ${resettingPw.name} changed to: ${password}`)
      setResettingPw(null)
      setPassword('')
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleAssignBatch(mentorId, batchId) {
    try {
      await adminAPI.assignMentorBatch({ mentorId, batchId })
      const res = await adminAPI.mentors()
      setMentors(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleRemoveBatch(mentorId, batchId) {
    try {
      await adminAPI.removeMentorBatch({ mentorId, batchId })
      const res = await adminAPI.mentors()
      setMentors(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A'
  if (loading) return <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" /></div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center"><Users size={20} /></div>
            <div><h1 className="text-xl font-bold">Mentor Management</h1><p className="text-sm text-gray-500">{mentors.length} mentors</p></div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => { setEditingMentor(null); setForm({ name: '', email: '', phone: '', password: '' }); setShowCreate(true) }} className="flex items-center gap-1.5 px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700"><Plus size={16} /> New Mentor</button>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <th className="text-left py-3 px-4 font-medium text-gray-500">Name</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Email</th>
              <th className="text-center py-3 px-4 font-medium text-gray-500">Staff ID</th>
              <th className="text-center py-3 px-4 font-medium text-gray-500">Batches</th>
              <th className="text-center py-3 px-4 font-medium text-gray-500">Status</th>
              <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
            </tr></thead>
            <tbody>
              {mentors.map(m => (
                <Fragment key={m.id}>
                <tr className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="py-3 px-4 font-medium">{m.name}</td>
                  <td className="py-3 px-4 text-gray-500">{m.email}</td>
                  <td className="text-center py-3 px-4 text-xs font-mono text-gray-500">{m.staffId}</td>
                  <td className="text-center py-3 px-4">
                    <span className="px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">{m.assignedBatches?.length || 0}</span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{m.status}</span>
                  </td>
                  <td className="text-right py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => { setEditingMentor(m); setForm({ name: m.name, email: m.email, phone: m.phone || '', password: '' }) }} className="p-1.5 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Edit2 size={14} /></button>
                      <button onClick={() => { setResettingPw(m); setPassword('') }} className="p-1.5 text-gray-400 hover:text-amber-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Key size={14} /></button>
                      <button onClick={() => handleDelete(m.id, m.name)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Trash2 size={14} /></button>
                      <button onClick={() => setExpanded(expanded === m.id ? null : m.id)} className="p-1.5 text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ChevronDown size={14} className={`transition-transform ${expanded === m.id ? 'rotate-180' : ''}`} /></button>
                    </div>
                  </td>
                </tr>
                {expanded === m.id && m.assignedBatches?.length > 0 && (
                  <tr className="bg-gray-50 dark:bg-gray-800/30">
                    <td colSpan={6} className="px-4 py-3">
                      <div className="text-xs space-y-2">
                        <p className="font-semibold text-gray-600 dark:text-gray-400">Assigned Batches:</p>
                        {m.assignedBatches.map(b => (
                          <div key={b.id} className="flex flex-wrap gap-x-6 gap-y-1 pl-3 border-l-2 border-purple-300 dark:border-purple-700">
                            <span><span className="text-gray-500">Batch:</span> <span className="font-medium">{b.name}</span></span>
                            <span><span className="text-gray-500">ID:</span> <span className="font-mono">{b.batchId}</span></span>
                            <span><span className="text-gray-500">Interns:</span> <span className="font-medium">{b.internCount}/{b.capacity}</span></span>
                            <span><span className="text-gray-500">Status:</span> <span className="font-medium capitalize">{b.status}</span></span>
                            <button onClick={() => handleRemoveBatch(m.id, b.id)} className="text-red-400 hover:text-red-600 underline">Remove</button>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
                {expanded === m.id && (!m.assignedBatches || m.assignedBatches.length === 0) && (
                  <tr className="bg-gray-50 dark:bg-gray-800/30">
                    <td colSpan={6} className="px-4 py-3 text-xs text-gray-400 italic">Not assigned to any batch. Click Edit to assign a batch.</td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <Modal title="Create Mentor" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <Input label="Full Name *" value={form.name} onChange={v => setForm({ ...form, name: v })} />
            <Input label="Email *" type="email" value={form.email} onChange={v => setForm({ ...form, email: v })} />
            <Input label="Phone" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
            <Input label="Initial Password (blank = ChangeMe123!)" type="text" value={form.password} onChange={v => setForm({ ...form, password: v })} placeholder="ChangeMe123!" required={false} />
            <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Create Mentor</button>
          </form>
        </Modal>
      )}
      {editingMentor && (
        <Modal title="Edit Mentor" onClose={() => setEditingMentor(null)}>
          <form onSubmit={handleUpdate} className="space-y-4">
            <Input label="Full Name *" value={form.name} onChange={v => setForm({ ...form, name: v })} />
            <Input label="Email *" type="email" value={form.email} onChange={v => setForm({ ...form, email: v })} />
            <Input label="Phone" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
            <Input label="New Password (leave blank to keep current)" type="text" value={form.password} onChange={v => setForm({ ...form, password: v })} placeholder="Leave blank to keep current password" required={false} />
            <div>
              <label className="block text-sm font-medium mb-1">Assign to Batch</label>
              <select onChange={e => { if (e.target.value) { handleAssignBatch(editingMentor.id, e.target.value); e.target.value = '' } }} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm">
                <option value="">Select batch...</option>
                {batches.filter(b => !editingMentor.assignedBatches?.some(ab => ab.id === b.id)).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              {editingMentor.assignedBatches?.length > 0 && (
                <div className="mt-2 space-y-1">
                  {editingMentor.assignedBatches.map(b => (
                    <div key={b.id} className="flex items-center justify-between px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-xs">
                      <span>{b.name}</span>
                      <button type="button" onClick={() => handleRemoveBatch(editingMentor.id, b.id)} className="text-red-400 hover:text-red-600"><X size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Update Mentor</button>
          </form>
        </Modal>
      )}
      {resettingPw && (
        <Modal title={`Reset Password: ${resettingPw.name}`} onClose={() => setResettingPw(null)}>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <Input label="New Password *" type="text" value={password} onChange={setPassword} placeholder="Auto-generated or type custom" />
            <button type="submit" className="w-full py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700">Reset Password</button>
          </form>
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

function Input({ label, type = 'text', value, onChange, placeholder, required = true }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" required={required} />
    </div>
  )
}
