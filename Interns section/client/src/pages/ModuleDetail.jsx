import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle, Circle, Clock, BookOpen, Video, FileText, HelpCircle,
  Briefcase, Code, BarChart3, Calendar,
} from 'lucide-react'
import { useWeekDetail } from '../hooks/useCurriculum'

const contentTypeIcons = {
  video: Video, theory: FileText, assessment: HelpCircle,
  assignment: Briefcase, quiz: HelpCircle, coding: Code,
}
const contentTypeLabels = {
  video: 'Video', theory: 'Theory', assessment: 'Assessment',
  assignment: 'Assignment', quiz: 'Quiz', coding: 'Lab',
}
const contentTypeColors = {
  video: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
  theory: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
  assessment: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
  assignment: 'text-green-600 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
  quiz: 'text-pink-600 bg-pink-50 dark:bg-pink-900/20 border-pink-200 dark:border-pink-800',
  coding: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-900/20 border-cyan-200 dark:border-cyan-800',
}
const contentTypeRoute = {
  video: 'videos', theory: 'theory', quiz: 'quizzes',
  assignment: 'assignments', coding: 'labs', assessment: 'labs',
}

export default function ModuleDetail() {
  const { weekId } = useParams()
  const navigate = useNavigate()
  const { data: week, isLoading } = useWeekDetail(weekId)

  const topics = week?.topics || []
  const completedTopics = topics.filter((t) => t.progress?.[0]?.completed).length
  const totalTopics = topics.length
  const progress = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!week) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center gap-3">
        <BookOpen size={48} className="text-gray-300" />
        <p className="text-gray-400 text-sm">Module not found</p>
        <button onClick={() => navigate('/')} className="text-sm text-brand-600 hover:underline">Back to Dashboard</button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto">
        {/* Sticky header */}
        <div className="sticky top-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="px-4 lg:px-6 py-3 flex items-center gap-3">
            <button onClick={() => navigate('/')}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-brand-600 transition-colors">
              <ArrowLeft size={14} /> Back
            </button>
            <span className="text-gray-300 dark:text-gray-600">/</span>
            <span className="text-xs text-gray-700 dark:text-gray-300 font-medium truncate">{week.title}</span>
            <div className="ml-auto flex items-center gap-3 text-xs text-gray-400">
              <span className="flex items-center gap-1"><BarChart3 size={12} />{completedTopics}/{totalTopics} done</span>
              {week.estimatedHours && <span className="flex items-center gap-1"><Clock size={12} />{week.estimatedHours}h</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row">
          {/* Sidebar */}
          <aside className="lg:w-72 shrink-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 lg:min-h-[calc(100vh-57px)]">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Topics</h3>
                <span className="text-xs font-medium text-brand-600">{progress}%</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mb-4 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all duration-700"
                  style={{ width: `${progress}%` }} />
              </div>
              <div className="space-y-0.5">
                {topics.map((topic) => {
                  const Icon = contentTypeIcons[topic.contentType] || FileText
                  const completed = topic.progress?.[0]?.completed
                  const route = contentTypeRoute[topic.contentType] || 'theory'
                  return (
                    <button key={topic.id}
                      onClick={() => navigate(`/modules/${weekId}/${route}/${topic.id}`)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all text-sm hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400">
                      <Icon size={14} className="shrink-0" />
                      <span className="truncate flex-1">{topic.title}</span>
                      <span className="text-[10px] text-gray-400 shrink-0">{contentTypeLabels[topic.contentType]}</span>
                      {completed ? (
                        <CheckCircle size={12} className="text-green-500 shrink-0" />
                      ) : (
                        <Circle size={12} className="text-gray-300 dark:text-gray-600 shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>

              {week.resources?.length > 0 && (
                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Resources</p>
                  <div className="space-y-1">
                    {week.resources.map((r, i) => (
                      <a key={i} href={r.url || r} target="_blank" rel="noreferrer"
                        className="block text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 py-1 truncate">
                        {r.title || `Resource ${i + 1}`}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0 p-4 lg:p-6">
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Module info */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
                <h1 className="text-xl font-bold dark:text-white mb-2">{week.title}</h1>
                {week.description && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{week.description}</p>
                )}
                {week.objectives && (
                  <div className="bg-brand-50 dark:bg-brand-900/20 rounded-lg p-4 border border-brand-100 dark:border-brand-800">
                    <p className="text-xs font-semibold text-brand-700 dark:text-brand-300 uppercase tracking-wider mb-2">Learning Objectives</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{week.objectives}</p>
                  </div>
                )}
              </div>

              {/* Module progress */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
                <h2 className="text-sm font-bold dark:text-white mb-4 flex items-center gap-2">
                  <BarChart3 size={16} className="text-brand-600" /> Module Progress
                </h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-brand-600">{totalTopics}</p>
                    <p className="text-xs text-gray-500">Topics</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-green-600">{completedTopics}</p>
                    <p className="text-xs text-gray-500">Completed</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-amber-600">{totalTopics - completedTopics}</p>
                    <p className="text-xs text-gray-500">Remaining</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-purple-600">{progress}%</p>
                    <p className="text-xs text-gray-500">Progress</p>
                  </div>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 h-3 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all duration-1000"
                    style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* Topics list for quick access */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
                <h2 className="text-sm font-bold dark:text-white mb-4">Topic List</h2>
                <div className="space-y-2">
                  {topics.map((topic, i) => {
                    const Icon = contentTypeIcons[topic.contentType] || FileText
                    const completed = topic.progress?.[0]?.completed
                    const route = contentTypeRoute[topic.contentType] || 'theory'
                    return (
                      <button key={topic.id}
                        onClick={() => navigate(`/modules/${weekId}/${route}/${topic.id}`)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left border-gray-100 dark:border-gray-800 hover:border-brand-200 dark:hover:border-brand-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <span className="text-xs font-medium text-gray-400 w-6 shrink-0">{i + 1}</span>
                        <span className={`p-1.5 rounded-lg ${contentTypeColors[topic.contentType] || ''}`}>
                          <Icon size={14} />
                        </span>
                        <span className="flex-1 text-sm dark:text-gray-200">{topic.title}</span>
                        <span className="text-xs text-gray-400">{contentTypeLabels[topic.contentType]}</span>
                        {completed ? (
                          <CheckCircle size={14} className="text-green-500 shrink-0" />
                        ) : (
                          <Circle size={14} className="text-gray-300 dark:text-gray-600 shrink-0" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Live sessions */}
              {week.liveSessions?.length > 0 && (
                <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
                  <h2 className="text-sm font-bold dark:text-white mb-4 flex items-center gap-2">
                    <Calendar size={16} className="text-brand-600" /> Live Sessions
                  </h2>
                  <div className="space-y-3">
                    {week.liveSessions.map((s) => (
                      <div key={s.id}
                        className="flex items-center gap-4 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        <div className="flex-1">
                          <p className="text-sm font-medium dark:text-white">{s.title}</p>
                          <p className="text-xs text-gray-400">{new Date(s.scheduledAt).toLocaleString()}</p>
                        </div>
                        {s.meetingUrl && (
                          <a href={s.meetingUrl} target="_blank" rel="noreferrer"
                            className="text-xs text-brand-600 hover:text-brand-700 font-medium">Join</a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
