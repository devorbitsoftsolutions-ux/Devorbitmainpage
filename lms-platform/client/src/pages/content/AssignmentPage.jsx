import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useWeekDetail, useTopicProgress, useSubmitAssignment } from '../../hooks/useCurriculum'
import ContentLayout from '../../components/shared/ContentLayout'
import { FileText, Github, ExternalLink, Upload, CheckCircle, Clock, Send } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AssignmentPage() {
  const { weekId, topicId } = useParams()
  const { data: week } = useWeekDetail(weekId)
  const { data: progress } = useTopicProgress(topicId)
  const submitAssignmentMut = useSubmitAssignment()

  const topics = week?.topics || []
  const topic = topics.find(t => t.id === topicId)
  const submission = topic?.submissions?.[0]
  const completed = progress?.completed
  const allowed = topic?.content?.submissionTypes || ['text', 'file', 'github']

  const [form, setForm] = useState({ text: '', githubLink: '', externalLink: '' })
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('text', form.text)
      fd.append('githubLink', form.githubLink)
      fd.append('externalLink', form.externalLink)
      if (file) fd.append('file', file)
      submitAssignmentMut.mutate(
        { topicId, data: fd },
        {
          onSuccess: () => toast.success('Assignment submitted!'),
          onError: () => toast.error('Failed to submit'),
        }
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!topic) return null

  return (
    <ContentLayout weekId={weekId} topicId={topicId}>
      <div className="space-y-5">
        {topic.content?.description && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Instructions</h3>
            <div className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
              {topic.content.description}
            </div>
          </div>
        )}

        {topic.duration && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock size={14} />
            Estimated time: {topic.duration} minutes
          </div>
        )}

        {submission && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800 p-4 flex items-center gap-3">
            <CheckCircle size={20} className="text-green-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-300">Submission received</p>
              <p className="text-xs text-green-600 dark:text-green-400">
                Submitted {new Date(submission.submittedAt).toLocaleDateString()}
              </p>
              {submission.grade && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                  Grade: {submission.grade}/100
                  {submission.feedback && ` · Feedback: ${submission.feedback}`}
                </p>
              )}
            </div>
          </div>
        )}

        {!completed && (
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Submit Your Work</h3>

            {allowed.includes('text') && (
              <textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200 h-28"
                placeholder="Write your answer here..." />
            )}

            {allowed.includes('github') && (
              <div className="relative">
                <Github size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={form.githubLink} onChange={(e) => setForm({ ...form, githubLink: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200"
                  placeholder="GitHub repository link" />
              </div>
            )}

            {allowed.includes('external_link') && (
              <div className="relative">
                <ExternalLink size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={form.externalLink} onChange={(e) => setForm({ ...form, externalLink: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200"
                  placeholder="External project link" />
              </div>
            )}

            {(allowed.includes('file') || allowed.includes('zip')) && (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-6 text-center cursor-pointer hover:border-brand-400 transition-colors">
                <Upload size={24} className="text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">{file ? file.name : 'Click to upload file'}</p>
                <p className="text-xs text-gray-400 mt-1">PDF, ZIP, DOC, or image files</p>
                <input type="file" onChange={(e) => setFile(e.target.files[0])} className="hidden" />
              </label>
            )}

            <button type="submit" disabled={submitting}
              className="w-full px-5 py-2.5 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50">
              <Send size={16} />
              {submitting ? 'Submitting...' : 'Submit Assignment'}
            </button>
          </form>
        )}

        {completed && !submission?.grade && (
          <div className="text-center text-sm text-gray-400 py-4">
            You've submitted this assignment. Awaiting mentor review.
          </div>
        )}
      </div>
    </ContentLayout>
  )
}
