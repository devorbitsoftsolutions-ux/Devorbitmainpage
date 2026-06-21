import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { adminDashboardAPI } from '../api'
import { LogOut, Users, School, Layers, BookOpen, Award, MessageSquare, Activity, TrendingUp, Search, Shield, ExternalLink } from 'lucide-react'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [courses, setCourses] = useState([])
  const [batches, setBatches] = useState([])
  const [activity, setActivity] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [auditPage, setAuditPage] = useState(1)
  const [auditTotal, setAuditTotal] = useState(0)
  const [auditFilter, setAuditFilter] = useState('')
  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  useEffect(() => {
    Promise.all([
      adminDashboardAPI.stats(),
      adminDashboardAPI.users({ limit: 50 }),
      adminDashboardAPI.courses(),
      adminDashboardAPI.batches(),
      adminDashboardAPI.activity(),
    ]).then(([s, u, c, b, a]) => {
      setStats(s.data)
      setUsers(u.data.users)
      setCourses(c.data)
      setBatches(b.data)
      setActivity(a.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!searchQuery && !roleFilter) return
    adminDashboardAPI.users({ search: searchQuery || undefined, role: roleFilter || undefined, limit: 50 })
      .then(r => setUsers(r.data.users))
      .catch(() => {})
  }, [searchQuery, roleFilter])

  useEffect(() => {
    if (tab !== 'audit') return
    adminDashboardAPI.auditLogs({ page: auditPage, limit: 50, action: auditFilter || undefined })
      .then(r => { setAuditLogs(r.data.logs); setAuditTotal(r.data.total) })
      .catch(() => {})
  }, [tab, auditPage, auditFilter])

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'A'

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-300 flex items-center justify-center text-lg font-bold">
              {initials}
            </div>
            <div>
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
              <p className="text-sm text-gray-500">System Management & Overview</p>
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-500 transition-colors">
            <LogOut size={16} />
            Sign out
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-1 shadow-sm">
          {[
            { key: 'overview', label: 'Overview', icon: TrendingUp },
            { key: 'users', label: 'Users', icon: Users },
            { key: 'courses', label: 'Courses', icon: School },
            { key: 'batches', label: 'Batches', icon: Layers },
            { key: 'audit', label: 'Audit Logs', icon: Shield },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === t.key ? 'bg-brand-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <t.icon size={16} />
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: stats?.users?.total || 0, icon: Users, color: 'text-blue-600' },
                { label: 'Courses', value: stats?.courses?.total || 0, icon: School, color: 'text-brand-600' },
                { label: 'Batches', value: stats?.batches?.total || 0, icon: Layers, color: 'text-purple-600' },
                { label: 'Active Enrollments', value: stats?.enrollments?.active || 0, icon: BookOpen, color: 'text-green-600' },
                { label: 'Interns', value: stats?.users?.interns || 0, icon: Users, color: 'text-cyan-600' },
                { label: 'Mentors', value: stats?.users?.mentors || 0, icon: Users, color: 'text-amber-600' },
                { label: 'Projects', value: stats?.projects?.total || 0, icon: Activity, color: 'text-pink-600' },
                { label: 'Certificates Issued', value: stats?.certificates?.issued || 0, icon: Award, color: 'text-emerald-600' },
              ].map((s, i) => (
                <div key={i} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm">
                  <div className={`w-10 h-10 rounded-lg ${s.color} bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center mb-3`}>
                    <s.icon size={20} />
                  </div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-sm text-gray-500">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Recent Activity */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Activity size={18} className="text-brand-600" />
                Recent Activity
              </h2>
              {activity.length > 0 ? (
                <div className="space-y-3">
                  {activity.map((a, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                        a.type === 'user' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                        a.type === 'enrollment' ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' :
                        'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                      }`}>
                        {a.type === 'user' ? <Users size={14} /> : a.type === 'enrollment' ? <BookOpen size={14} /> : <Activity size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">{a.text}</p>
                        <p className="text-xs text-gray-400">{new Date(a.date).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">No recent activity.</p>
              )}
            </div>
          </>
        )}

        {/* Users */}
        {tab === 'users' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Users size={18} className="text-blue-600" />
                User Management
              </h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 w-48"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200"
                >
                  <option value="">All Roles</option>
                  <option value="intern">Interns</option>
                  <option value="mentor">Mentors</option>
                  <option value="admin">Admins</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-2 px-3 font-medium text-gray-500">Name</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500">Email</th>
                    <th className="text-center py-2 px-3 font-medium text-gray-500">Role</th>
                    <th className="text-center py-2 px-3 font-medium text-gray-500">Status</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-b border-gray-100 dark:border-gray-800">
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          {u.profilePhoto ? (
                            <img src={u.profilePhoto} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-600 flex items-center justify-center text-[10px] font-bold">
                              {u.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </div>
                          )}
                          <span className="font-medium">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-gray-500">{u.email}</td>
                      <td className="text-center py-2 px-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          u.role === 'admin' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          u.role === 'mentor' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                          'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="text-center py-2 px-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          u.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-400 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {users.length === 0 && <p className="text-sm text-gray-400 text-center py-8">No users found.</p>}
          </div>
        )}

        {/* Courses */}
        {tab === 'courses' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <School size={18} className="text-brand-600" />
              Course Management
            </h2>
            {courses.length > 0 ? (
              <div className="space-y-3">
                {courses.map(c => (
                  <div key={c.id} className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="text-xs text-gray-400">
                        {c.mentor ? `Mentor: ${c.mentor.name}` : 'No mentor assigned'} &middot; {c.enrollmentCount} enrollments &middot; {c.weekCount} weeks
                      </p>
                    </div>
                    <span className="text-xs text-gray-400">{c.cohort || '—'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No courses found.</p>
            )}
          </div>
        )}

        {/* Audit Logs */}
        {tab === 'audit' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Shield size={18} className="text-red-600" />
                Audit Logs
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Filter by action..."
                  value={auditFilter}
                  onChange={e => { setAuditFilter(e.target.value); setAuditPage(1) }}
                  className="px-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-200 w-48"
                />
              </div>
            </div>
            {auditLogs.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-2 px-3 font-medium text-gray-500">Time</th>
                        <th className="text-left py-2 px-3 font-medium text-gray-500">User</th>
                        <th className="text-left py-2 px-3 font-medium text-gray-500">Action</th>
                        <th className="text-left py-2 px-3 font-medium text-gray-500">Status</th>
                        <th className="text-left py-2 px-3 font-medium text-gray-500">IP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map(log => (
                        <tr key={log.id} className="border-b border-gray-100 dark:border-gray-800">
                          <td className="py-2 px-3 text-xs text-gray-400 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                          <td className="py-2 px-3">
                            <span className="font-medium text-xs">{log.user?.name || 'System'}</span>
                            <span className="text-gray-400 text-xs ml-1">({log.user?.role || '—'})</span>
                          </td>
                          <td className={`py-2 px-3 text-xs font-mono ${log.status === 'FAILED' || log.status === 'FAILURE' ? 'text-red-600' : 'text-gray-700 dark:text-gray-300'}`}>{log.action}</td>
                          <td className="py-2 px-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              log.status === 'SUCCESS' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              log.status === 'FAILED' || log.status === 'FAILURE' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                              'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                            }`}>{log.status}</span>
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-400 font-mono">{log.ipAddress || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {auditTotal > 50 && (
                  <div className="flex items-center justify-between mt-4">
                    <p className="text-xs text-gray-400">{auditTotal} total entries</p>
                    <div className="flex gap-2">
                      <button disabled={auditPage <= 1} onClick={() => setAuditPage(p => p - 1)} className="text-xs px-3 py-1 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-40">Prev</button>
                      <button disabled={auditPage >= Math.ceil(auditTotal / 50)} onClick={() => setAuditPage(p => p + 1)} className="text-xs px-3 py-1 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-40">Next</button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No audit logs found.</p>
            )}
          </div>
        )}

        {/* Batches */}
        {tab === 'batches' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Layers size={18} className="text-purple-600" />
                Batch Overview
              </h2>
              <button onClick={() => navigate('/admin/batches')} className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-brand-600 text-white rounded-lg hover:bg-brand-700">
                <ExternalLink size={14} /> Manage
              </button>
            </div>
            {batches.length > 0 ? (
              <div className="space-y-3">
                {batches.slice(0, 10).map(b => (
                  <div key={b.id} className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{b.name}</p>
                      <p className="text-xs text-gray-400">
                        {b.courseTitle || 'No course'} &middot; {b.enrolledCount}/{b.maxCapacity} enrolled &middot; {b.mentorCount} mentors
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      b.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      b.status === 'upcoming' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                      'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                    }`}>
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No batches found.</p>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
