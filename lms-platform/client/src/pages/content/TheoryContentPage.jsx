import { useParams } from 'react-router-dom'
import { useWeekDetail, useTopicProgress, useMarkComplete } from '../../hooks/useCurriculum'
import ContentLayout from '../../components/shared/ContentLayout'
import { CheckCircle, ExternalLink, Clock } from 'lucide-react'

export default function TheoryContentPage() {
  const { weekId, topicId } = useParams()
  const { data: week } = useWeekDetail(weekId)
  const { data: progress } = useTopicProgress(topicId)
  const markCompleteMut = useMarkComplete()

  const topics = week?.topics || []
  const topic = topics.find(t => t.id === topicId)
  const completed = progress?.completed
  const resources = topic?.content?.resources || []

  if (!topic) return null

  return (
    <ContentLayout weekId={weekId} topicId={topicId}>
      <div className="space-y-5">
        {topic.content?.body ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <div className="prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: topic.content.body }} />
          </div>
        ) : (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 p-8 text-center">
            <p className="text-sm text-gray-400">No content available for this topic.</p>
          </div>
        )}

        {resources.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Resources</h3>
            <div className="space-y-2">
              {resources.map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-brand-600 hover:text-brand-700 dark:text-brand-400 p-2 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors">
                  <ExternalLink size={14} />
                  <span className="truncate">{url}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {topic.duration ? `${topic.duration} min read` : 'Reading material'}
            </span>
          </div>
          <button onClick={() => markCompleteMut.mutate(topicId)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all active:scale-95 ${
              completed
                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
                : 'bg-brand-600 text-white hover:bg-brand-700'
            }`}>
            <CheckCircle size={16} />
            {completed ? 'Completed' : 'Mark as Read'}
          </button>
        </div>
      </div>
    </ContentLayout>
  )
}
