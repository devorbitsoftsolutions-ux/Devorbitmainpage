import { useState, useEffect, Fragment, KeyboardEvent } from 'react'
import { adminAPI } from '../api'
import { useAuth } from '../context/AuthContext'
import {
  Users, Plus, X, Edit2, Trash2, Key, ChevronDown, Layers,
  Briefcase, GraduationCap, Tag, FileText,
} from 'lucide-react'

const EMPTY_FORM = {
  name: '', email: '', phone: '', password: '',
  bio: '', profession: '', fieldOfStudy: '', skills: [],
}

export default function AdminMentors() {
  const { user, logout } = useAuth()
  const [mentors, setMentors] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editingMentor, setEditingMentor] = useState(null)
  const [resettingPw, setResettingPw] = useState(null)
  const [password, setPassword] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [expanded, setExpanded] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [m, b] = await Promise.all([adminAPI.mentors(), adminAPI.batches()])
      setMentors(m.data)
      setBatches(b.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  function openCreate() {
    setEditingMentor(null)
    setForm(EMPTY_FORM)
    setShowCreate(true)
  }

  function openEdit(m) {
    setEditingMentor(m)
    setForm({
      name: m.name, email: m.email, phone: m.phone || '', password: '',
      bio: m.bio || '', profession: m.profession || '',
      fieldOfStudy: m.fieldOfStudy || '', skills: m.skills || [],
    })
  }

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await adminAPI.createMentor(form)
      setShowCreate(false)
      setForm(EMPTY_FORM)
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
    if (!confirm(`Delete mentor ${name}? This cannot be undone.`)) return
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

  const filtered = mentors.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase()) ||
    (m.staffId || '').toLowerCase().includes(search.toLowerCase()) ||
    (m.profession || '').toLowerCase().includes(search.toLowerCase())
  )

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A'
  if (loading) return <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" /></div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center"><Users size={20} /></div>
            <div>
              <h1 className="text-xl font-bold">Mentor Management</h1>
              <p className="text-sm text-gray-500">{mentors.length} mentor{mentors.length !== 1 ? 's' : ''} registered</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search mentors..."
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm w-48"
            />
            <button onClick={openCreate} className="flex items-center gap-1.5 px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700"><Plus size={16} /> Add Mentor</button>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
          </div>
        </div>

        {/* Mentor Cards Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center">
            <Users size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-400">{search ? 'No mentors match your search.' : 'No mentors yet. Create your first mentor.'}</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map(m => (
              <div key={m.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                {/* Main Row */}
                <div className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-sm">
                      {m.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{m.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500'}`}>{m.status}</span>
                        <span className="text-xs font-mono text-gray-400">{m.staffId}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                        <span>{m.email}</span>
                        {m.profession && <span className="flex items-center gap-1"><Briefcase size={10} />{m.profession}</span>}
                        {m.fieldOfStudy && <span className="flex items-center gap-1"><GraduationCap size={10} />{m.fieldOfStudy}</span>}
                      </div>
                      {m.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {m.skills.slice(0, 5).map((s, i) => (
                            <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium">{s}</span>
                          ))}
                          {m.skills.length > 5 && <span className="text-[10px] text-gray-400">+{m.skills.length - 5} more</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400">
                      <Layers size={10} /> {m.assignedBatches?.length || 0} batch{m.assignedBatches?.length !== 1 ? 'es' : ''}
                    </span>
                    <button onClick={() => openEdit(m)} className="p-1.5 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Edit2 size={14} /></button>
                    <button onClick={() => { setResettingPw(m); setPassword('') }} className="p-1.5 text-gray-400 hover:text-amber-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Key size={14} /></button>
                    <button onClick={() => handleDelete(m.id, m.name)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><Trash2 size={14} /></button>
                    <button onClick={() => setExpanded(expanded === m.id ? null : m.id)} className="p-1.5 text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                      <ChevronDown size={16} className={`transition-transform ${expanded === m.id ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Expanded: Batches + Full Profile */}
                {expanded === m.id && (
                  <div className="border-t border-gray-100 dark:border-gray-800 p-5 space-y-4 bg-gray-50 dark:bg-gray-800/30">
                    {/* Bio */}
                    {m.bio && (
                      <div className="flex items-start gap-2">
                        <FileText size={14} className="text-gray-400 mt-0.5 shrink-0" />
                        <p className="text-sm text-gray-600 dark:text-gray-400">{m.bio}</p>
                      </div>
                    )}

                    {/* Assigned Batches */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Assigned Batches</h4>
                      {m.assignedBatches?.length > 0 ? (
                        <div className="space-y-2">
                          {m.assignedBatches.map(b => (
                            <div key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 text-xs">
                              <span className="font-medium">{b.name}</span>
                              <span className="font-mono text-gray-400">{b.batchId}</span>
                              <span className="text-gray-500">Interns: <strong>{b.internCount}/{b.capacity}</strong></span>
                              <span className={`px-1.5 py-0.5 rounded-full font-medium capitalize ${b.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500'}`}>{b.status}</span>
                              <button onClick={() => handleRemoveBatch(m.id, b.id)} className="ml-auto text-red-400 hover:text-red-600 text-xs underline">Remove</button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic">Not assigned to any batch. Edit to assign one.</p>
                      )}
                    </div>

                    {/* Quick Assign */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Quick Assign to Batch</h4>
                      <select
                        onChange={e => { if (e.target.value) { handleAssignBatch(m.id, e.target.value); e.target.value = '' } }}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm w-64"
                      >
                        <option value="">Select batch...</option>
                        {batches.filter(b => !m.assignedBatches?.some(ab => ab.id === b.id)).map(b => (
                          <option key={b.id} value={b.id}>{b.name} ({b.batchId})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Create New Mentor" onClose={() => setShowCreate(false)}>
          <MentorForm form={form} setForm={setForm} onSubmit={handleCreate} submitLabel="Create Mentor" />
        </Modal>
      )}

      {/* Edit Modal */}
      {editingMentor && (
        <Modal title={`Edit: ${editingMentor.name}`} onClose={() => setEditingMentor(null)}>
          <MentorForm form={form} setForm={setForm} onSubmit={handleUpdate} submitLabel="Update Mentor" isEdit batches={batches} mentorId={editingMentor.id} onAssignBatch={handleAssignBatch} onRemoveBatch={handleRemoveBatch} assignedBatches={editingMentor.assignedBatches} />
        </Modal>
      )}

      {/* Reset Password Modal */}
      {resettingPw && (
        <Modal title={`Reset Password: ${resettingPw.name}`} onClose={() => setResettingPw(null)}>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <FormField label="New Password *" icon={<Key size={14} />}>
              <input type="text" value={password} onChange={e => setPassword(e.target.value)} placeholder="Type new password" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" required />
            </FormField>
            <button type="submit" className="w-full py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700">Reset Password</button>
          </form>
        </Modal>
      )}
    </div>
  )
}

/* ─── Mentor Form (shared by Create and Edit) ────────────────────────────── */
function MentorForm({ form, setForm, onSubmit, submitLabel, isEdit, batches, mentorId, onAssignBatch, onRemoveBatch, assignedBatches }) {
  const [skillInput, setSkillInput] = useState('')

  function handleSkillKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addSkill()
    } else if (e.key === 'Backspace' && skillInput === '' && form.skills.length > 0) {
      setForm({ ...form, skills: form.skills.slice(0, -1) })
    }
  }

  function addSkill() {
    const val = skillInput.trim()
    if (val && !form.skills.includes(val)) {
      setForm({ ...form, skills: [...form.skills, val] })
    }
    setSkillInput('')
  }

  function removeSkill(skill) {
    setForm({ ...form, skills: form.skills.filter(s => s !== skill) })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Basic Info */}
      <FormField label="Full Name *" icon={<Users size={14} />}>
        <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Dr. Jane Smith" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" required />
      </FormField>

      <FormField label="Email *" icon={<FileText size={14} />}>
        <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="mentor@example.com" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" required />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Phone">
          <input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+1 234 567 8900" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" />
        </FormField>
        <FormField label={isEdit ? 'New Password (blank = keep)' : 'Initial Password'}>
          <input type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={isEdit ? 'Leave blank' : 'ChangeMe123!'} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" />
        </FormField>
      </div>

      {/* Professional Details */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Professional Profile</p>

        <FormField label="Brief Description">
          <textarea value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="A short bio about the mentor's background and expertise..." rows={3} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm resize-none" />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Profession" icon={<Briefcase size={14} />}>
            <input type="text" value={form.profession} onChange={e => setForm({ ...form, profession: e.target.value })} placeholder="e.g. Senior Developer" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" />
          </FormField>
          <FormField label="Field of Study" icon={<GraduationCap size={14} />}>
            <input type="text" value={form.fieldOfStudy} onChange={e => setForm({ ...form, fieldOfStudy: e.target.value })} placeholder="e.g. Computer Science" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 text-sm" />
          </FormField>
        </div>

        {/* Skills Tag Input */}
        <FormField label="Key Skills" icon={<Tag size={14} />}>
          <div className="flex flex-wrap gap-1.5 p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 min-h-[42px]">
            {form.skills.map((skill, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs font-medium">
                {skill}
                <button type="button" onClick={() => removeSkill(skill)} className="hover:text-red-500"><X size={10} /></button>
              </span>
            ))}
            <input
              type="text" value={skillInput} onChange={e => setSkillInput(e.target.value)}
              onKeyDown={handleSkillKeyDown} onBlur={addSkill}
              placeholder={form.skills.length === 0 ? 'Type a skill and press Enter...' : 'Add more...'}
              className="flex-1 min-w-[120px] bg-transparent outline-none text-sm py-0.5"
            />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">Press Enter or comma to add a skill. Backspace to remove last.</p>
        </FormField>
      </div>

      {/* Batch Assignment (Edit mode only) */}
      {isEdit && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Batch Assignment</p>
          <select
            onChange={e => { if (e.target.value && mentorId) { onAssignBatch(mentorId, e.target.value); e.target.value = '' } }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm"
          >
            <option value="">Assign to batch...</option>
            {batches?.filter(b => !assignedBatches?.some(ab => ab.id === b.id)).map(b => (
              <option key={b.id} value={b.id}>{b.name} ({b.batchId})</option>
            ))}
          </select>
          {assignedBatches?.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {assignedBatches.map(b => (
                <div key={b.id} className="flex items-center justify-between px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-xs">
                  <span className="font-medium">{b.name}</span>
                  <button type="button" onClick={() => onRemoveBatch(mentorId, b.id)} className="text-red-400 hover:text-red-600"><X size={12} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button type="submit" className="w-full py-2.5 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 transition-colors">
        {submitLabel}
      </button>
    </form>
  )
}

/* ─── Shared Components ──────────────────────────────────────────────────── */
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

function FormField({ label, icon, children }) {
  return (
    <div className="space-y-1">
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
        {icon && <span className="text-gray-400">{icon}</span>}
        {label}
      </label>
      {children}
    </div>
  )
}
