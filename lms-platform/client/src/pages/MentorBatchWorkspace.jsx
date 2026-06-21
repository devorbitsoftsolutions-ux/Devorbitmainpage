import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { mentorAPI, curriculumAPI } from '../api'
import { Layers, Users, BookOpen, MessageSquare, Megaphone, TrendingUp, ArrowLeft, LogOut } from 'lucide-react'

export default function MentorBatchWorkspace() {
  const { batchId } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [batch, setBatch] = useState(null)
  const [course, setCourse] = useState(null)
  const [interns, setInterns] = useState([])
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    // Fetch directly from the batches endpoint for fresh intern data
    mentorAPI.getBatches().then(r => {
      const batches = Array.isArray(r.data) ? r.data : []
      const b = batches.find(bt => bt.batchId === batchId || bt.id === batchId)
      if (b) {
        setBatch(b)
        setInterns(b.interns || [])
        if (b.courseId) {
          setCourse({ id: b.courseId, title: b.courseTitle || 'Course' })
        }
      }
    }).catch(() => {
      // Fallback: try dashboard
      mentorAPI.dashboard().then(r => {
        const b = r.data?.batches?.find(bt => bt.batchId === batchId || bt.id === batchId)
        if (b) {
          setBatch(b)
          setInterns(b.interns || [])
          if (b.courseId) setCourse({ id: b.courseId, title: b.courseTitle || 'Course' })
        }
      }).catch(() => {})
    })
  }, [batchId])

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M'

  if (!batch) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/mentor')} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ArrowLeft size={18} /></button>
              <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center"><Layers size={20} /></div>
              <div>
                <h1 className="text-xl font-bold">{batch.name}</h1>
                <p className="text-sm text-gray-500">{batch.program || 'No program'} &middot; Status: {batch.status}</p>
              </div>
            </div>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
          </div>

          <div className="flex gap-1 bg-gray-50 dark:bg-gray-800 rounded-lg p-1">
            {[
              { key: 'overview', label: 'Overview', icon: Layers },
              { key: 'interns', label: 'Interns', icon: Users },
              { key: 'curriculum', label: 'Curriculum', icon: BookOpen },
              { key: 'discussion', label: 'Discussion', icon: MessageSquare },
              { key: 'announcements', label: 'Announcements', icon: Megaphone },
              { key: 'analytics', label: 'Analytics', icon: TrendingUp },
            ].map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${tab === t.key ? 'bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                <t.icon size={14} />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm">
              <Users size={18} className="text-purple-600 mb-2" />
              <p className="text-2xl font-bold">{batch.enrolledCount || batch.interns?.length || 0}</p>
              <p className="text-sm text-gray-500">Enrolled Interns</p>
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm">
              <BookOpen size={18} className="text-brand-600 mb-2" />
              <p className="text-2xl font-bold">{course?.id ? 1 : 0}</p>
              <p className="text-sm text-gray-500">Course Active</p>
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm">
              <Megaphone size={18} className="text-amber-600 mb-2" />
              <p className="text-2xl font-bold">{batch.announcementCount || 0}</p>
              <p className="text-sm text-gray-500">Announcements</p>
            </div>
          </div>
        )}

        {tab === 'interns' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Users size={18} className="text-purple-600" /> Enrolled Interns ({interns.length})</h2>
            {interns.length > 0 ? (
              <div className="space-y-2">
                {interns.map(intern => (
                  <div key={intern.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    {intern.profilePhoto ? (
                      <img src={intern.profilePhoto} alt={intern.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xs font-bold">
                        {intern.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{intern.name}</p>
                      <p className="text-xs text-gray-400 truncate">{intern.email}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      intern.status === 'active' || intern.status === 'approved'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-gray-100 text-gray-500'
                    }`}>{intern.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No interns enrolled yet.</p>
            )}
          </div>
        )}

        {tab === 'curriculum' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2"><BookOpen size={18} className="text-brand-600" /> Course Curriculum</h2>
              {course?.id && (
                <button onClick={() => navigate(`/mentor/courses/${course.id}/builder`)} className="text-xs px-3 py-1.5 bg-brand-600 text-white rounded-lg hover:bg-brand-700">
                  Open Course Builder
                </button>
              )}
            </div>
            {course?.id ? (
              <p className="text-sm text-gray-400">Go to Course Builder to manage modules, lessons, and activities.</p>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No course assigned to this batch yet.</p>
            )}
          </div>
        )}

        {tab === 'discussion' && (
          navigate(`/mentor/batches/${batchId}/discussion`)
        )}

        {tab === 'announcements' && (
          navigate(`/mentor/batches/${batchId}/announcements`)
        )}

        {tab === 'analytics' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-green-600" /> Batch Analytics</h2>
            <p className="text-sm text-gray-400 text-center py-8">Analytics dashboard coming soon.</p>
          </div>
        )}
      </div>
    </div>
  )
}
