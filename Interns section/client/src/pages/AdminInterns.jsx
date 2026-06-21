import { useState, useEffect, Fragment } from 'react'
import { adminAPI, adminDashboardAPI } from '../api'
import { useAuth } from '../context/AuthContext'
import { BookOpen, Plus, X, Edit2, Trash2, Search, ChevronDown, Users, RefreshCw, Key } from 'lucide-react'

export default function AdminInterns() {
  const { user, logout } = useAuth()
  const [interns, setInterns] = useState([])
  const [batches, setBatches] = useState([])
  const [mentors, setMentors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editingIntern, setEditingIntern] = useState(null)
  const [showEnroll, setShowEnroll] = useState(null)
  const [showTransfer, setShowTransfer] = useState(null)
  const [resettingPw, setResettingPw] = useState(null)
  const [resetPassword, setResetPassword] = useState('')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: 'password123' })
  const [enrollForm, setEnrollForm] = useState({ batchId: '', mentorId: '' })
  const [transferForm, setTransferForm] = useState({ enrollmentId: '', newBatchId: '', newMentorId: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [i, b, m] = await Promise.all([adminAPI.interns(), adminAPI.batches(), adminAPI.mentors()])
      setInterns(i.data)
      setBatches(b.data)
      setMentors(m.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await adminAPI.createIntern(form)
      setShowCreate(false)
      setForm({ name: '', email: '', phone: '', password: 'password123' })
      const res = await adminAPI.interns()
      setInterns(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editingIntern) return
    try {
      await adminAPI.updateIntern(editingIntern.id, form)
      setEditingIntern(null)
      const res = await adminAPI.interns()
      setInterns(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleDelete(id, name) {
    if (!confirm(`Delete intern ${name}? This will remove all enrollments.`)) return
    try {
      await adminAPI.deleteIntern(id)
      const res = await adminAPI.interns()
      setInterns(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleEnroll(e) {
    e.preventDefault()
    if (!showEnroll) return
    try {
      await adminAPI.enrollIntern({ internId: showEnroll.id, ...enrollForm })
      setShowEnroll(null)
      setEnrollForm({ batchId: '', mentorId: '' })
      const res = await adminAPI.interns()
      setInterns(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleUnenroll(internId, enrollmentId) {
    if (!confirm('Remove this enrollment?')) return
    try {
      await adminAPI.unenrollIntern({ internId, enrollmentId })
      const res = await adminAPI.interns()
      setInterns(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleTransfer(e) {
    e.preventDefault()
    try {
      await adminAPI.transferIntern(transferForm)
      setShowTransfer(null)
      setTransferForm({ enrollmentId: '', newBatchId: '', newMentorId: '' })
      const res = await adminAPI.interns()
      setInterns(res.data)
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    if (!resettingPw) return
    try {
      await adminAPI.resetInternPassword({ id: resettingPw.id, password: resetPassword })
      alert(`Password for ${resettingPw.name} changed to: ${resetPassword}`)
      setResettingPw(null)
      setResetPassword('')
    } catch (e) { alert(e.response?.data?.message || e.message) }
  }

  const filtered = interns.filter(i =>
    !search || i.name?.toLowerCase().includes(search.toLowerCase()) || i.email?.toLowerCase().includes(search.toLowerCase()) || i.applicantId?.toLowerCase().includes(search.toLowerCase())
  )

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A'
  if (loading) return <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" /></div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center"><BookOpen size={20} /></div>
            <div><h1 className="text-xl font-bold">Intern Management</h1><p className="text-sm text-gray-500">{interns.length} interns</p></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 pr-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 w-48" />
            </div>
            <button onClick={() => { setEditingIntern(null); setForm({ name: '', email: '', phone: '', password: 'password123' }); setShowCreate(true) }} className="flex items-center gap-1.5 px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700"><Plus size={16} /> New Intern</button>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <th className="text-left py-3 px-4 font-medium text-gray-500">Name</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Email</th>
              <th className="text-center py-3 px-4 font-medium text-gray-500">ID</th>
              <th className="text-center py-3 px-4 font-medium text-gray-500">Enrolled</th>
              <th className="text-center py-3 px-4 font-medium text-gray-500">Status</th>
              <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map(intern => (
                <Fragment key={intern.id}>
                <tr className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="py-3 px-4 font-medium">{intern.name}</td>
                  <td className="py-3 px-4 text-gray-500">{intern.email}</td>
                  <td className="text-center py-3 px-4 text-xs font-mono text-gray-500">{intern.applicantId || '-'}</td>
                  <td className="text-center py-3 px-4">
                    <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">{intern.enrollments?.length || 0}</span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${intern.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{intern.status}</span>
                  </td>
                  <td className="text-right py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => { setEditingIntern(intern); setForm({ name: intern.name, email: intern.email, phone: intern.phone || '', password: '' }) }} className="p-1.5 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Edit2 size={14} /></button>
                      <button onClick={() => { setResettingPw(intern); setResetPassword('') }} className="p-1.5 text-gray-400 hover:text-amber-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Key size={14} /></button>
                      <button onClick={() => { setShowEnroll(intern); setEnrollForm({ batchId: '', mentorId: '' }) }} className="p-1.5 text-gray-400 hover:text-green-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Plus size={14} /></button>
                      {intern.enrollments?.length > 0 && (
                        <button onClick={() => { const e = intern.enrollments[0]; setShowTransfer(intern); setTransferForm({ enrollmentId: e.id, newBatchId: '', newMentorId: '' }) }} className="p-1.5 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><RefreshCw size={14} /></button>
                      )}
                      <button onClick={() => handleDelete(intern.id, intern.name)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Trash2 size={14} /></button>
                      <button onClick={() => setExpanded(expanded === intern.id ? null : intern.id)} className="p-1.5 text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ChevronDown size={14} className={`transition-transform ${expanded === intern.id ? 'rotate-180' : ''}`} /></button>
                    </div>
                  </td>
                </tr>
                {expanded === intern.id && intern.enrollments?.length > 0 && (
                  <tr className="bg-gray-50 dark:bg-gray-800/30">
                    <td colSpan={6} className="px-4 py-3">
                      <div className="text-xs space-y-2">
                        <p className="font-semibold text-gray-600 dark:text-gray-400">Enrollment Details:</p>
                        {intern.enrollments.map(e => (
                          <div key={e.id} className="flex flex-wrap gap-x-6 gap-y-1 pl-3 border-l-2 border-blue-300 dark:border-blue-700">
                            <span><span className="text-gray-500">Batch:</span> <span className="font-medium">{e.batch?.name || e.batchId || 'Unassigned'}</span></span>
                            <span><span className="text-gray-500">Course:</span> <span className="font-medium">{e.course?.title || '-'}</span></span>
                            <span><span className="text-gray-500">Mentor:</span> <span className="font-medium">{e.mentor?.name || 'None'}</span></span>
                            <span><span className="text-gray-500">Status:</span> <span className="font-medium capitalize">{e.status}</span></span>
                            <button onClick={() => handleUnenroll(intern.id, e.id)} className="text-red-400 hover:text-red-600 underline">Unenroll</button>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
                {expanded === intern.id && (!intern.enrollments || intern.enrollments.length === 0) && (
                  <tr className="bg-gray-50 dark:bg-gray-800/30">
                    <td colSpan={6} className="px-4 py-3 text-xs text-gray-400 italic">Not enrolled in any batch. Click the + button to enroll.</td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-gray-400 py-8">No interns found.</p>}
        </div>
      </div>

      {showCreate && (
        <Modal title="Create Intern" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <Input label="Full Name *" value={form.name} onChange={v => setForm({ ...form, name: v })} />
            <Input label="Email *" type="email" value={form.email} onChange={v => setForm({ ...form, email: v })} />
            <Input label="Phone" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
            <Input label="Initial Password" type="text" value={form.password} onChange={v => setForm({ ...form, password: v })} />
            <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Create Intern</button>
          </form>
        </Modal>
      )}
      {editingIntern && (
        <Modal title="Edit Intern" onClose={() => setEditingIntern(null)}>
          <form onSubmit={handleUpdate} className="space-y-4">
            <Input label="Full Name *" value={form.name} onChange={v => setForm({ ...form, name: v })} />
            <Input label="Email *" type="email" value={form.email} onChange={v => setForm({ ...form, email: v })} />
            <Input label="Phone" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
            <Input label="New Password (leave blank to keep current)" type="text" value={form.password} onChange={v => setForm({ ...form, password: v })} placeholder="Leave blank to keep unchanged" required={false} />
            <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Update Intern</button>
          </form>
        </Modal>
      )}
      {showEnroll && (
        <Modal title={`Enroll ${showEnroll.name}`} onClose={() => setShowEnroll(null)}>
          <form onSubmit={handleEnroll} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Batch *</label>
              <select value={enrollForm.batchId} onChange={e => setEnrollForm({ ...enrollForm, batchId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm" required>
                <option value="">Select batch...</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.name} ({b.enrolledCount}/{b.maxCapacity})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mentor (optional)</label>
              <select value={enrollForm.mentorId} onChange={e => setEnrollForm({ ...enrollForm, mentorId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm">
                <option value="">Auto-assign</option>
                {mentors.map(m => <option key={m.id} value={m.id}>{m.name} ({m.staffId})</option>)}
              </select>
            </div>
            <button type="submit" className="w-full py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">Enroll</button>
          </form>
        </Modal>
      )}
      {showTransfer && (
        <Modal title={`Transfer ${showTransfer.name}`} onClose={() => setShowTransfer(null)}>
          <form onSubmit={handleTransfer} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">New Batch *</label>
              <select value={transferForm.newBatchId} onChange={e => setTransferForm({ ...transferForm, newBatchId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm" required>
                <option value="">Select batch...</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">New Mentor (optional)</label>
              <select value={transferForm.newMentorId} onChange={e => setTransferForm({ ...transferForm, newMentorId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm">
                <option value="">None</option>
                {mentors.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <p className="text-xs text-gray-400">Will unenroll from current batch and enroll in the new one.</p>
            <button type="submit" className="w-full py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">Transfer</button>
          </form>
        </Modal>
      )}
      {resettingPw && (
        <Modal title={`Reset Password: ${resettingPw.name}`} onClose={() => setResettingPw(null)}>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <Input label="New Password *" type="text" value={resetPassword} onChange={setResetPassword} placeholder="Enter new password" />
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
