import { useParams } from 'react-router-dom'
import { useWeekDetail, useTopicProgress, useMarkComplete } from '../../hooks/useCurriculum'
import ContentLayout from '../../components/shared/ContentLayout'
import { ExternalLink, Code, CheckCircle, Clock, Terminal, BookOpen } from 'lucide-react'

const languageLabels = {
  python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++',
  csharp: 'C#', php: 'PHP', go: 'Go', rust: 'Rust', sql: 'SQL',
}

export default function LabLauncherPage() {
  const { weekId, topicId } = useParams()
  const { data: week } = useWeekDetail(weekId)
  const { data: progress } = useTopicProgress(topicId)
  const markCompleteMut = useMarkComplete()

  const topics = week?.topics || []
  const topic = topics.find(t => t.id === topicId)
  const completed = progress?.completed

  const isCoding = topic?.contentType === 'coding'
  const externalUrl = topic?.content?.url || (isCoding ? null : topic?.content?.externalUrl)
  const language = isCoding ? topic?.content?.language : null
  const templateCode = isCoding ? topic?.content?.templateCode : null

  if (!topic) return null

  return (
    <ContentLayout weekId={weekId} topicId={topicId}>
      <div className="space-y-5">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
              {isCoding ? <Code size={24} className="text-brand-600" /> : <BookOpen size={24} className="text-brand-600" />}
            </div>
            <div>
              <h2 className="text-sm font-bold dark:text-white">
                {isCoding ? `${languageLabels[language] || language || 'Programming'} Lab` : 'External Lab'}
              </h2>
              {language && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                  <Terminal size={12} />
                  {languageLabels[language] || language}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            {topic.content?.description || (
              isCoding
                ? 'Complete the coding exercise below. Write your solution and test it against the provided test cases.'
                : 'Launch the external learning platform to access this resource.'
            )}
          </p>

          {externalUrl && (
            <a href={externalUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-all active:scale-95 shadow-sm">
              <ExternalLink size={16} />
              {isCoding ? 'Open Lab Environment' : 'Launch Platform'}
            </a>
          )}
        </div>

        {isCoding && templateCode && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Terminal size={16} className="text-brand-600" />
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Template Code</h3>
            </div>
            <pre className="bg-gray-950 text-gray-100 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-64">
              <code>{templateCode}</code>
            </pre>
          </div>
        )}

        {isCoding && topic.content?.testCases?.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Test Cases</h3>
            <div className="space-y-2">
              {topic.content.testCases.map((tc, i) => (
                <div key={i}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-sm">
                  <span className="text-xs font-medium text-gray-400 w-6">#{i + 1}</span>
                  <span className="text-xs text-gray-600 dark:text-gray-400 flex-1">
                    Input: <code className="text-brand-600 bg-brand-50 dark:bg-brand-900/20 px-1.5 py-0.5 rounded">{tc.input}</code>
                  </span>
                  <span className="text-gray-300">→</span>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Expected: <code className="text-green-600 bg-green-50 dark:bg-green-900/20 px-1.5 py-0.5 rounded">{tc.expected}</code>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isCoding && topic.content?.instructions && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Access Instructions</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{topic.content.instructions}</p>
          </div>
        )}

        <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {topic.duration ? `${topic.duration} minutes` : 'Self-paced'}
            </span>
          </div>
          <button onClick={() => markCompleteMut.mutate(topicId)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all active:scale-95 ${
              completed
                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
                : 'bg-brand-600 text-white hover:bg-brand-700'
            }`}>
            <CheckCircle size={16} />
            {completed ? 'Completed' : 'Mark as Complete'}
          </button>
        </div>
      </div>
    </ContentLayout>
  )
}
