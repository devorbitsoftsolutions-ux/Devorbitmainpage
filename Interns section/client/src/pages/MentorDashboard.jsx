import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { mentorAPI } from '../api'
import CurriculumEditor from '../components/mentor/CurriculumEditor'
import InternManagement from '../components/mentor/InternManagement'
import { MentorAnalytics, CourseAnalytics } from '../components/analytics/AnalyticsDashboard'
import { useEnrollmentSync } from '../hooks/useEnrollmentSync'
import { getSocket } from '../utils/socket'
import { School, Users, Star, LogOut, BookOpen, LayoutGrid, Layers, User, TrendingUp, MessageSquare, Megaphone, ExternalLink, ClipboardList } from 'lucide-react'

export default function MentorDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('overview')
  const [selectedCourse, setSelectedCourse] = useState(null)

  useEnrollmentSync()

  const loadDashboard = () => {
    mentorAPI.dashboard()
      .then((r) => {
        setData(r.data)
        setSelectedCourse((prev) => {
          if (prev) return prev
          return r.data?.courses?.[0]?.id
            || r.data?.batches?.[0]?.courseId
            || r.data?.interns?.[0]?.courseId
            || null
        })
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    const refresh = () => loadDashboard()
    socket.on('enrollment-sync', refresh)
    return () => socket.off('enrollment-sync', refresh)
  }, [])

  const initials = data?.profile?.name
    ? data.profile.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.name
      ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
      : 'M'

  const stats = [
    { label: 'Batches', value: data?.batches?.length || 0, icon: Layers, color: 'text-blue-600' },
    { label: 'Interns', value: data?.totalInterns || 0, icon: Users, color: 'text-purple-600' },
    { label: 'Pending Reviews', value: data?.pendingReviews || 0, icon: Star, color: 'text-amber-600' },
  ]

  const tabs = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid },
    { key: 'batches', label: 'Batches', icon: Layers },
    { key: 'interns', label: 'Interns', icon: Users },
    { key: 'curriculum', label: 'Curriculum', icon: BookOpen },
    { key: 'analytics', label: 'Analytics', icon: TrendingUp },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-6xl mx-auto p-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-4">
            {data?.profile?.profilePhoto ? (
              <img
                src={data.profile.profilePhoto}
                alt={data.profile.name}
                className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-gray-700"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-300 flex items-center justify-center text-lg font-bold">
                {initials}
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold">{data?.profile?.name || user?.name || 'Mentor Dashboard'}</h1>
              <p className="text-sm text-gray-500">{data?.profile?.email || user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {data?.courses?.length > 1 && (
              <select
                value={selectedCourse || ''}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="text-xs px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200"
              >
                {data.courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            )}
            <button onClick={logout} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-500 transition-colors">
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-1 shadow-sm">
          {tabs.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  tab === t.key
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                <Icon size={16} />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Tab content */}
        {tab === 'overview' && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((s, i) => (
                <div key={i} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm">
                  <div className={`w-10 h-10 rounded-lg ${s.color} bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center mb-3`}>
                    <s.icon size={20} />
                  </div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-sm text-gray-500">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Assigned Batches */}
            {data?.batches?.length > 0 && (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Layers size={18} className="text-blue-600" />
                  Assigned Batches
                </h2>
                <div className="space-y-3">
                  {data.batches.map((batch) => (
                    <div
                      key={batch.batchId || batch.id}
                      onClick={() => navigate(`/mentor/batches/${batch.batchId || batch.id}`)}
                      className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-blue-200 dark:hover:border-blue-700 transition-colors group"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium group-hover:text-brand-600 transition-colors">{batch.name}</p>
                        <p className="text-xs text-gray-400">{batch.program || 'No program'} &middot; {batch.enrolledCount || batch.interns?.length || 0} interns enrolled</p>
                        {batch.interns?.length > 0 && (
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            {batch.interns.slice(0, 3).map(i => i.name).join(', ')}
                            {batch.interns.length > 3 ? ` +${batch.interns.length - 3} more` : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-brand-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"><ExternalLink size={10} /> Open</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          batch.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          batch.status === 'upcoming' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                          'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                        }`}>
                          {batch.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Assigned Interns */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Users size={18} className="text-purple-600" />
                  Assigned Interns
                </h2>
                {data?.interns?.length > 0 && (
                  <button
                    onClick={() => setTab('interns')}
                    className="text-xs font-medium text-brand-600 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Manage All
                  </button>
                )}
              </div>
              {data?.interns?.length > 0 ? (
                <div className="space-y-2">
                  {data.interns.slice(0, 5).map((intern) => (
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
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        intern.status === 'active' || intern.status === 'approved'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                      }`}>
                        {intern.status}
                      </span>
                    </div>
                  ))}
                  {data.interns.length > 5 && (
                    <button
                      onClick={() => setTab('interns')}
                      className="w-full text-center text-xs text-brand-600 py-2 hover:underline"
                    >
                      View all {data.interns.length} interns
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-400">No interns assigned yet.</p>
                  <button
                    onClick={() => setTab('interns')}
                    className="text-xs font-medium text-brand-600 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Manage Interns
                  </button>
                </div>
              )}
            </div>

            {/* Mentor Tools Quick Links */}
            <div className="bg-brand-50 dark:bg-brand-900/20 rounded-xl border border-brand-200 dark:border-brand-800 p-5">
              <p className="text-sm font-semibold text-brand-800 dark:text-brand-300 mb-3">Mentor Tools</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setTab('curriculum')} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"><BookOpen size={14} /> Curriculum</button>
                <button onClick={() => setTab('interns')} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"><Users size={14} /> Manage Interns</button>
                {data?.batches?.length > 0 && (
                  <>
                    <button onClick={() => navigate(`/mentor/batches/${data.batches[0].batchId || data.batches[0].id}/discussion`)} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"><MessageSquare size={14} /> Discussion</button>
                    <button onClick={() => navigate(`/mentor/batches/${data.batches[0].batchId || data.batches[0].id}/announcements`)} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"><Megaphone size={14} /> Announcements</button>
                  </>
                )}
                {data?.courses?.length > 0 && (
                  <button onClick={() => navigate(`/mentor/courses/${data.courses[0].id}/assignments`)} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"><ClipboardList size={14} /> Assignments</button>
                )}
                <button onClick={() => setTab('analytics')} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"><TrendingUp size={14} /> Analytics</button>
              </div>
            </div>
          </>
        )}

        {tab === 'batches' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Layers size={18} className="text-blue-600" />
              Your Batches
            </h2>
            {data?.batches?.length > 0 ? (
              <div className="space-y-4">
                {data.batches.map((batch) => (
                  <div key={batch.batchId || batch.id} className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-sm font-medium">{batch.name}</p>
                        <p className="text-xs text-gray-400">{batch.program || 'No program'} &middot; Capacity: {batch.capacity || '—'}</p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        batch.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                        batch.status === 'upcoming' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                      }`}>
                        {batch.status}
                      </span>
                    </div>
                    {batch.interns?.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Enrolled Interns</p>
                        {batch.interns.map((intern) => (
                          <div key={intern.id} className="flex items-center gap-2 text-sm">
                            <User size={14} className="text-gray-400" />
                            <span className="truncate">{intern.name}</span>
                            <span className="text-xs text-gray-400 truncate">({intern.email})</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400">No interns enrolled in this batch yet.</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No batches assigned. Contact your admin.</p>
            )}
          </div>
        )}

        {tab === 'curriculum' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            {/* Course picker shown when mentor has multiple courses */}
            {data?.courses?.length > 1 && (
              <div className="mb-4 flex items-center gap-2">
                <label className="text-xs font-medium text-gray-500">Course:</label>
                <select
                  value={selectedCourse || ''}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="text-xs px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200"
                >
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
            )}
            {selectedCourse ? (
              <CurriculumEditor courseId={selectedCourse} />
            ) : (
              <div className="text-center py-16 text-gray-400">
                <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-lg font-medium">No course assigned yet</p>
                <p className="text-sm mt-1">Ask your admin to assign a batch or course to you</p>
              </div>
            )}
          </div>
        )}

        {tab === 'interns' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            {/* Course picker shown when mentor has multiple courses */}
            {data?.courses?.length > 1 && (
              <div className="mb-4 flex items-center gap-2">
                <label className="text-xs font-medium text-gray-500">Course:</label>
                <select
                  value={selectedCourse || ''}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="text-xs px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200"
                >
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
            )}
            {selectedCourse ? (
              <InternManagement courseId={selectedCourse} />
            ) : (
              <div className="text-center py-16 text-gray-400">
                <Users size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-lg font-medium">No course assigned yet</p>
                <p className="text-sm mt-1">Ask your admin to assign a batch or course to you</p>
              </div>
            )}
          </div>
        )}

        {tab === 'analytics' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            {selectedCourse ? (
              <div className="space-y-6">
                <MentorAnalytics mentorId={user?.id} />
                <hr className="border-gray-200 dark:border-gray-700" />
                <CourseAnalytics courseId={selectedCourse} />
              </div>
            ) : (
              <MentorAnalytics mentorId={user?.id} />
            )}
          </div>
        )}

      </div>
    </div>
  )
}
