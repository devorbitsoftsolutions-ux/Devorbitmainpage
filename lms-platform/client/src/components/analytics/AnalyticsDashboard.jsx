import { useState, useEffect } from 'react'
import { analyticsAPI } from '../../api'
import { BarChart, DonutChart, StatCard, ProgressBar } from './Charts'
import { TrendingUp, Users, BookOpen, Award, BarChart3 } from 'lucide-react'

/**
 * Mentor Analytics Dashboard - shows mentor's performance metrics.
 * Can be embedded in MentorDashboard or used standalone.
 */
export function MentorAnalytics({ mentorId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!mentorId) return
    setLoading(true)
    analyticsAPI.mentor(mentorId)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [mentorId])

  if (loading) return <div className="text-center py-8 text-gray-400">Loading analytics...</div>
  if (!data) return null

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold flex items-center gap-2">
        <TrendingUp size={18} className="text-brand-600" />
        Performance Analytics
      </h3>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Interns" value={data.totalInterns} icon={Users} color="text-blue-600" />
        <StatCard label="Courses" value={data.totalCourses} icon={BookOpen} color="text-brand-600" />
        <StatCard label="Pending Reviews" value={data.pendingProjects} icon={BarChart3} color="text-amber-600" />
        <StatCard label="Avg Rating" value={data.avgRating || '—'} icon={Award} color="text-green-600" subtext={`${data.totalFeedbacks} feedbacks`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <BarChart data={data.monthlyEnrollments} title="Monthly Enrollments (6 months)" color="bg-blue-500" />
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <DonutChart data={data.projectsByStatus} title="Projects by Status" />
        </div>
      </div>
    </div>
  )
}

/**
 * Course Analytics Dashboard - shows detailed metrics for a specific course.
 */
export function CourseAnalytics({ courseId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!courseId) return
    setLoading(true)
    analyticsAPI.course(courseId)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [courseId])

  if (loading) return <div className="text-center py-8 text-gray-400">Loading course analytics...</div>
  if (!data) return null

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold flex items-center gap-2">
        <BarChart3 size={18} className="text-brand-600" />
        Course Analytics: {data.course?.title}
      </h3>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Interns" value={data.totalInterns} icon={Users} color="text-blue-600" />
        <StatCard label="Weeks" value={data.totalWeeks} icon={BookOpen} color="text-purple-600" />
        <StatCard label="Pending Reviews" value={data.pendingReviews} icon={BarChart3} color="text-amber-600" />
        <StatCard label="Avg Rating" value={data.avgRating || '—'} icon={Award} color="text-green-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <BarChart data={data.progressDistribution} title="Progress Distribution" color="bg-green-500" />
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <DonutChart data={data.projectsByStatus} title="Projects by Status" />
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <DonutChart data={data.ratingDistribution} title="Rating Distribution" />
        </div>
      </div>

      {/* Curriculum status */}
      {data.curriculum?.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h4 className="text-sm font-bold mb-3">Curriculum Status</h4>
          <div className="space-y-2">
            {data.curriculum.map(w => (
              <div key={w.id} className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-12">Week {w.weekNumber}</span>
                <span className="text-sm flex-1">{w.title}</span>
                <span className="text-xs text-gray-400">{w.topicCount} topics</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  w.status === 'published' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                  'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                }`}>
                  {w.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Batch Analytics Dashboard - shows batch performance metrics.
 */
export function BatchAnalytics({ batchId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!batchId) return
    setLoading(true)
    analyticsAPI.batch(batchId)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [batchId])

  if (loading) return <div className="text-center py-8 text-gray-400">Loading batch analytics...</div>
  if (!data) return null

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold flex items-center gap-2">
        <Users size={18} className="text-purple-600" />
        Batch Analytics
      </h3>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Avg Modules" value={data.avgModulesCompleted} icon={BookOpen} color="text-blue-600" />
        <StatCard label="Avg Projects" value={data.avgProjectsPerIntern} icon={BarChart3} color="text-purple-600" />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <h4 className="text-sm font-bold mb-3">Intern Progress</h4>
        <div className="space-y-3">
          {data.internProgress.map(intern => (
            <div key={intern.internId} className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-600 flex items-center justify-center text-[10px] font-bold">
                {intern.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <span className="text-sm flex-1 min-w-0 truncate">{intern.name}</span>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>{intern.modulesCompleted} modules</span>
                <span>{intern.projectsApproved}/{intern.projectsSubmitted} projects</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
