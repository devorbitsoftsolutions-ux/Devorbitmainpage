import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { curriculumAPI } from '../../api'
import { useInternCurriculum } from '../../hooks/useCurriculum'
import { Briefcase, CheckCircle, Clock, FileText, ExternalLink, Github, Search, ChevronDown, ArrowRight, Upload } from 'lucide-react'

export default function Assignments({ onTabChange, onCourseChange, activeCourseId }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: courseData } = useInternCurriculum(activeCourseId)
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!courseData) return
    const items = []
    const extract = (data) => {
      if (!data) return
      if (Array.isArray(data)) {
        if (data[0]?.weeks) {
          data.forEach(mod => (mod.weeks || []).forEach(w => extract(w)))
        } else {
          data.forEach(w => extract(w))
        }
      } else if (data.topics) {
        data.topics.forEach(t => {
          if (t.contentType === 'assignment') {
            items.push({ ...t, weekTitle: data.title, weekId: data.id, moduleTitle: data.moduleTitle || '' })
          }
        })
      }
    }
    extract(courseData)
    setAssignments(items)
    setLoading(false)
  }, [courseData])

  const pending = assignments.filter(a => {
    const sub = a.submissions?.[0]
    return !sub || sub.status === 'submitted'
  })
  const graded = assignments.filter(a => {
    const sub = a.submissions?.[0]
    return sub && sub.status === 'graded'
  })

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">Assignments</h1>
          <p className="text-sm text-gray-500 mt-1">{assignments.length} total &middot; {graded.length} graded &middot; {pending.length} pending</p>
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-xl" />)}
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center shadow-sm">
          <Briefcase size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-sm font-medium text-gray-500">No assignments yet</p>
          <p className="text-xs text-gray-400 mt-1">Assignments will appear here once your mentor creates them.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {assignments.map(a => {
            const sub = a.submissions?.[0]
            const status = sub ? (sub.status === 'graded' ? 'Graded' : 'Submitted') : 'Not Submitted'
            const statusColor = status === 'Graded' ? 'bg-green-100 text-green-700' : status === 'Submitted' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'

            return (
              <div key={a.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold">{a.title}</h3>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusColor}`}>{status}</span>
                    </div>
                    <p className="text-xs text-gray-400 mb-2">{a.weekTitle}{a.moduleTitle ? ` · ${a.moduleTitle}` : ''}</p>

                    {sub && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {sub.fileUrl && <a href={sub.fileUrl} target="_blank" className="flex items-center gap-1 text-[10px] text-brand-600 hover:underline"><FileText size={10} /> Submitted File</a>}
                        {sub.externalLink && <a href={sub.externalLink} target="_blank" className="flex items-center gap-1 text-[10px] text-brand-600 hover:underline"><ExternalLink size={10} /> Link</a>}
                        {sub.githubLink && <a href={sub.githubLink} target="_blank" className="flex items-center gap-1 text-[10px] text-brand-600 hover:underline"><Github size={10} /> Repo</a>}
                      </div>
                    )}

                    {sub?.score !== null && sub?.score !== undefined && (
                      <div className="flex items-center gap-3 mt-2 text-xs">
                        <span className="font-semibold text-green-600">Score: {sub.score}</span>
                        {sub.feedback && <span className="text-gray-500">· Feedback: {sub.feedback}</span>}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => navigate(`/modules/${a.weekId}/assignments/${a.id}`)}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 shrink-0"
                  >
                    {sub ? 'View' : 'Submit'} <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
