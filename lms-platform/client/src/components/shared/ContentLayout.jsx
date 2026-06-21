import { useNavigate } from 'react-router-dom'
import { useWeekDetail } from '../../hooks/useCurriculum'
import {
  ArrowLeft, CheckCircle, Circle, Loader2, BookOpen, Video, FileText, HelpCircle,
  Briefcase, Code, Monitor,
} from 'lucide-react'

const typeIcons = {
  video: Video, theory: BookOpen, quiz: HelpCircle,
  assignment: Briefcase, coding: Code, assessment: FileText,
}

const typeLabels = {
  video: 'Video', theory: 'Theory', quiz: 'Quiz',
  assignment: 'Assignment', coding: 'Lab', assessment: 'Assessment',
}

export default function ContentLayout({ weekId, topicId, children }) {
  const navigate = useNavigate()
  const { data: week, isLoading } = useWeekDetail(weekId)

  const topics = week?.topics || []
  const activeIdx = topics.findIndex(t => t.id === topicId)
  const activeTopic = topics[activeIdx]
  const prevTopic = activeIdx > 0 ? topics[activeIdx - 1] : null
  const nextTopic = activeIdx < topics.length - 1 ? topics[activeIdx + 1] : null

  const contentTypeRoute = {
    video: 'videos', theory: 'theory', quiz: 'quizzes',
    assignment: 'assignments', coding: 'labs', assessment: 'labs',
  }

  const navTo = (topic) => {
    const seg = contentTypeRoute[topic.contentType] || 'theory'
    navigate(`/modules/${weekId}/${seg}/${topic.id}`)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto">
        <div className="sticky top-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
          <div className="px-4 lg:px-6 py-3 flex items-center gap-3">
            <button onClick={() => navigate(`/module/${weekId}`)}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-brand-600 transition-colors">
              <ArrowLeft size={14} /> Back to Module
            </button>
            <span className="text-gray-300 dark:text-gray-600">/</span>
            <span className="text-xs text-gray-700 dark:text-gray-300 font-medium truncate max-w-[200px] lg:max-w-md">
              {week?.title}
            </span>
            {activeTopic && (
              <>
                <span className="text-gray-300 dark:text-gray-600">/</span>
                <span className="text-xs text-brand-600 font-medium truncate max-w-[200px]">
                  {activeTopic.title}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row">
          <aside className="lg:w-72 shrink-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 lg:min-h-[calc(100vh-57px)]">
            <div className="p-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                {week?.title}
              </h3>
              <div className="space-y-0.5">
                {topics.map((topic) => {
                  const Icon = typeIcons[topic.contentType] || FileText
                  const p = topic.progress?.[0]
                  const completed = p?.completed
                  const inProgress = !completed && (p?.watchedPercentage || 0) > 0 && topic.contentType === 'video'
                  const isActive = topic.id === topicId
                  return (
                    <button key={topic.id} onClick={() => navTo(topic)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all text-sm ${
                        isActive
                          ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 font-medium border border-brand-200 dark:border-brand-800'
                          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}>
                      <Icon size={14} className="shrink-0" />
                      <span className="truncate flex-1">{topic.title}</span>
                      {completed ? (
                        <CheckCircle size={14} className="text-green-500 shrink-0" />
                      ) : inProgress ? (
                        <Loader2 size={14} className="text-brand-500 shrink-0 animate-spin" />
                      ) : (
                        <Circle size={14} className="text-gray-300 dark:text-gray-600 shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </aside>

          <main className="flex-1 min-w-0 p-4 lg:p-6">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {activeTopic && (() => {
                      const Icon = typeIcons[activeTopic.contentType] || FileText
                      return <Icon size={16} className="text-brand-600" />
                    })()}
                    <h1 className="text-lg font-bold dark:text-white">{activeTopic?.title}</h1>
                  </div>
                  {activeTopic?.duration && (
                    <p className="text-xs text-gray-400">{activeTopic.duration} min</p>
                  )}
                </div>
              </div>

              {children}

              <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-800">
                {prevTopic ? (
                  <button onClick={() => navTo(prevTopic)}
                    className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-600 transition-colors">
                    <ArrowLeft size={14} /> {prevTopic.title}
                  </button>
                ) : <div />}
                {nextTopic ? (
                  <button onClick={() => navTo(nextTopic)}
                    className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-600 transition-colors">
                    {nextTopic.title} <ArrowLeft size={14} className="rotate-180" />
                  </button>
                ) : <div />}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
