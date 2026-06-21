import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, CheckCircle, Circle, Clock, BookOpen, Video, FileText, HelpCircle, Briefcase, Code, BarChart3, ArrowRight, Layout, Target, Globe } from 'lucide-react'
import { useInternCurriculum } from '../../hooks/useCurriculum'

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

function TopicItem({ topic, weekId }) {
  const navigate = useNavigate()
  const tCompleted = topic.progress?.length > 0 && topic.progress[0].completed
  const Icon = contentTypeIcons[topic.contentType] || FileText
  const route = contentTypeRoute[topic.contentType] || 'theory'
  return (
    <button
      onClick={() => navigate(`/modules/${weekId}/${route}/${topic.id}`)}
      className="w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left border-gray-100 dark:border-gray-800 hover:border-brand-200 dark:hover:border-brand-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
    >
      <span className={`p-1.5 rounded-lg ${contentTypeColors[topic.contentType] || ''}`}><Icon size={16} /></span>
      <span className="flex-1 text-sm dark:text-gray-200">{topic.title}</span>
      <span className="text-xs text-gray-400">{contentTypeLabels[topic.contentType] || ''}</span>
      {tCompleted ? <CheckCircle size={16} className="text-green-500 shrink-0" /> : <Circle size={16} className="text-gray-300 dark:text-gray-600 shrink-0" />}
    </button>
  )
}

function WeekContent({ week }) {
  const navigate = useNavigate()
  const totalTopics = week.topics?.length || 0
  const completedTopics = week.topics?.filter((t) => t.progress?.length > 0 && t.progress[0].completed).length || 0

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm mb-3 hover:shadow-md transition-shadow">
      <div className="relative">
        <button onClick={() => navigate(`/module/${week.id}`)}
          className="w-full p-3.5 pr-14 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors text-left">
          <div className="flex items-center gap-3">
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
              completedTopics === totalTopics && totalTopics > 0
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700'
                : 'bg-brand-50 dark:bg-brand-900/20 text-brand-700'
            }`}>
              {week.weekNumber}
            </span>
            <div className="text-left">
              <h4 className="text-sm font-bold">{week.title}</h4>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
                <span className="flex items-center gap-1"><BookOpen size={11} />{totalTopics} topics</span>
                {week.estimatedHours && <span className="flex items-center gap-1"><Clock size={11} />{week.estimatedHours}h</span>}
                <span><BarChart3 size={11} className="inline mr-0.5" />{totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0}%</span>
              </div>
            </div>
          </div>
        </button>
        <button onClick={() => navigate(`/module/${week.id}`)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-brand-600 rounded-lg">
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  )
}

function ModuleSection({ mod }) {
  const [expanded, setExpanded] = useState(false)
  const allTopics = mod.weeks?.flatMap(w => w.topics || []) || []
  const total = allTopics.length
  const completed = allTopics.filter(t => t.progress?.length > 0 && t.progress[0].completed).length

  return (
    <div className="mb-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-all text-left"
      >
        <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
          <Layout size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold">{mod.title}</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {mod.weeks?.length || 0} weeks &middot; {total} topics &middot; {completed} completed
          </p>
        </div>
        <div className="flex items-center gap-3">
          {total > 0 && (
            <div className="w-20 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden hidden sm:block">
              <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all" style={{ width: `${Math.round((completed / total) * 100)}%` }} />
            </div>
          )}
          <span className="text-sm font-bold text-brand-600">{total ? Math.round((completed / total) * 100) : 0}%</span>
          <ChevronDown size={18} className={`text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {expanded && (
        <div className="mt-2 ml-4 pl-4 border-l-2 border-purple-200 dark:border-purple-800 space-y-1">
          {mod.description && <p className="text-xs text-gray-500 mb-2 italic">{mod.description}</p>}

          {mod.weeks?.map(week => (
            <WeekContent key={week.id} week={week} />
          ))}

          {(!mod.weeks || mod.weeks.length === 0) && (
            <p className="text-xs text-gray-400 text-center py-4">No weeks in this module yet.</p>
          )}
        </div>
      )}
    </div>
  )
}

export default function MyLearning({ activeCourseId }) {
  const [expandedWeek, setExpandedWeek] = useState(null)
  const { data: curriculum = [], isLoading } = useInternCurriculum(activeCourseId)

  const hasModules = curriculum.length > 0 && curriculum[0].weeks
  const weeks = hasModules ? curriculum.flatMap(m => m.weeks || []) : curriculum

  if (isLoading) return <div className="max-w-4xl mx-auto text-center py-16 text-gray-400 text-sm">Loading curriculum...</div>

  if (curriculum.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <BookOpen size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />
        <h2 className="text-xl font-bold mb-2">No curriculum yet</h2>
        <p className="text-sm text-gray-400">Your course is being set up. Check back soon!</p>
      </div>
    )
  }

  const totalTopics = weeks.flatMap(w => w.topics || []).length
  const completedTopics = weeks.flatMap(w => w.topics || []).filter(t => t.progress?.length > 0 && t.progress[0].completed).length

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Curriculum</h2>

      {/* Progress bar */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <BarChart3 size={16} className="text-brand-600" /> Overall Progress
          </h3>
          <span className="text-xs text-gray-400">{completedTopics}/{totalTopics} topics done</span>
        </div>
        <div className="w-full bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all duration-1000"
            style={{ width: `${totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0}%` }} />
        </div>
      </div>

      {/* Modules view */}
      {hasModules ? (
        curriculum.map(mod => <ModuleSection key={mod.id} mod={mod} />)
      ) : (
        /* Fallback: flat weeks view */
        <div className="space-y-3">
          {curriculum.map((week) => (
            <WeekContent key={week.id} week={week} />
          ))}
        </div>
      )}
    </div>
  )
}
