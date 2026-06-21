import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ArrowLeft, LogOut, Megaphone, Plus, X, Pin, PinOff, Edit2, Trash2 } from 'lucide-react'

export default function MentorAnnouncements() {
  const { batchId } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [announcements, setAnnouncements] = useState([])
  const [batch, setBatch] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ title: '', content: '', pinned: false, scheduledAt: '' })

  useEffect(() => {
    loadAnnouncements()
    fetch(`/api/mentor/batches`).then(r => r.json()).then(data => {
      const b = (Array.isArray(data) ? data : data?.batches || []).find(bt => bt.batchId === batchId || bt.id === batchId)
      if (b) setBatch(b)
    }).catch(() => {})
  }, [batchId])

  async function loadAnnouncements() {
    try {
      const res = await fetch(`/api/announcements/batches/${batchId}/announcements`)
      if (res.ok) {
        const data = await res.json()
        setAnnouncements(Array.isArray(data) ? data : [])
      }
    } catch (e) { console.error(e) }
  }

  async function handleCreate(e) {
    e.preventDefault()
    try {
      await fetch(`/api/announcements/batches/${batchId}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      setShowCreate(false)
      setForm({ title: '', content: '', pinned: false, scheduledAt: '' })
      loadAnnouncements()
    } catch (e) { alert(e.message) }
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editing) return
    try {
      await fetch(`/api/announcements/announcements/${editing}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      setEditing(null)
      setForm({ title: '', content: '', pinned: false, scheduledAt: '' })
      loadAnnouncements()
    } catch (e) { alert(e.message) }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this announcement?')) return
    try {
      await fetch(`/api/announcements/announcements/${id}`, { method: 'DELETE' })
      loadAnnouncements()
    } catch (e) { alert(e.message) }
  }

  async function togglePin(id, currentPinned) {
    try {
      await fetch(`/api/announcements/announcements/${id}/toggle-pin`, { method: 'POST' })
      loadAnnouncements()
    } catch (e) { alert(e.message) }
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/mentor')} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ArrowLeft size={18} /></button>
              <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center"><Megaphone size={20} /></div>
              <div>
                <h1 className="text-xl font-bold">{batch?.name || 'Batch'} Announcements</h1>
                <p className="text-sm text-gray-500">Post updates and announcements for interns</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setEditing(null); setForm({ title: '', content: '', pinned: false, scheduledAt: '' }); setShowCreate(true) }} className="flex items-center gap-1.5 px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700"><Plus size={16} /> New Announcement</button>
              <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
            </div>
          </div>
        </div>

        {announcements.length > 0 ? (
          <div className="space-y-3">
            {announcements.map(a => (
              <div key={a.id} className={`bg-white dark:bg-gray-900 rounded-xl border shadow-sm p-5 ${a.pinned ? 'border-amber-300 dark:border-amber-700 ring-1 ring-amber-200 dark:ring-amber-800' : 'border-gray-200 dark:border-gray-800'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {a.pinned && <Pin size={14} className="text-amber-500 shrink-0" />}
                      <h3 className="text-sm font-bold">{a.title}</h3>
                    </div>
                    <div className="prose prose-sm max-w-none text-gray-700 dark:text-gray-300 whitespace-pre-wrap text-sm" dangerouslySetInnerHTML={{ __html: a.content }} />
                    <div className="flex items-center gap-3 mt-3 text-[10px] text-gray-400">
                      <span>By {a.author?.name || 'Unknown'}</span>
                      <span>{new Date(a.createdAt).toLocaleString()}</span>
                      {a.scheduledAt && <span>Scheduled: {new Date(a.scheduledAt).toLocaleString()}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => { setEditing(a.id); setForm({ title: a.title, content: a.content, pinned: a.pinned, scheduledAt: a.scheduledAt ? a.scheduledAt.slice(0, 16) : '' }); setShowCreate(true) }} className="p-1.5 text-gray-400 hover:text-brand-600 rounded hover:bg-gray-100 dark:hover:bg-gray-800"><Edit2 size={14} /></button>
                    <button onClick={() => togglePin(a.id, a.pinned)} className="p-1.5 text-gray-400 hover:text-amber-600 rounded hover:bg-gray-100 dark:hover:bg-gray-800">{a.pinned ? <PinOff size={14} /> : <Pin size={14} />}</button>
                    <button onClick={() => handleDelete(a.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-gray-100 dark:hover:bg-gray-800"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center shadow-sm">
            <Megaphone size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
            <p className="text-sm font-medium text-gray-500">No announcements yet</p>
            <p className="text-xs text-gray-400 mt-1">Create the first announcement for this batch.</p>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editing ? 'Edit Announcement' : 'New Announcement'}</h2>
              <button onClick={() => { setShowCreate(false); setEditing(null) }} className="p-1 text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={editing ? handleUpdate : handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Content *</label>
                <textarea rows={5} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm" required />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="pinned" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} className="rounded border-gray-300" />
                <label htmlFor="pinned" className="text-sm">Pin this announcement</label>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Schedule (optional)</label>
                <input type="datetime-local" value={form.scheduledAt} onChange={e => setForm({ ...form, scheduledAt: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm" />
              </div>
              <button type="submit" className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">
                {editing ? 'Update' : 'Create'} Announcement
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
