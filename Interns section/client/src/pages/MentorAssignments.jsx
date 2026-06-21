import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { curriculumAPI } from '../api'
import { ArrowLeft, LogOut, CheckCircle, Clock, Download, Search, FileText, ExternalLink, Github } from 'lucide-react'

export default function MentorAssignments() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [weeks, setWeeks] = useState([])
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [gradeForm, setGradeForm] = useState({ score: '', feedback: '' })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAssignments()
  }, [courseId])

  async function loadAssignments() {
    setLoading(true)
    try {
      const res = await curriculumAPI.getMentorModules(courseId)
      const data = Array.isArray(res.data) ? res.data : []
      const assignWeeks = []
      for (const mod of data) {
        for (const week of mod.weeks || []) {
          const assignTopics = (week.topics || []).filter(t => t.contentType === 'assignment')
          if (assignTopics.length > 0) {
            assignWeeks.push({ ...week, moduleTitle: mod.title, assignmentTopics: assignTopics })
          }
        }
      }
      setWeeks(assignWeeks)
    } catch (e) {
      try {
        const res = await curriculumAPI.get(courseId)
        const data = Array.isArray(res.data) ? res.data : []
        const assignWeeks = []
        for (const week of data) {
          const assignTopics = (week.topics || []).filter(t => t.contentType === 'assignment')
          if (assignTopics.length > 0) {
            assignWeeks.push({ ...week, moduleTitle: week.title, assignmentTopics: assignTopics })
          }
        }
        setWeeks(assignWeeks)
      } catch (e2) { console.error(e2) }
    }
    setLoading(false)
  }

  async function loadSubmissions(topicId) {
    try {
      const res = await curriculumAPI.get(topicId)
      setSelectedTopic(topicId)
    } catch (e) { console.error(e) }

    try {
      const res = await fetch(`/api/curriculum/topics/${topicId}/submissions`)
      if (res.ok) {
        const data = await res.json()
        setSubmissions(Array.isArray(data) ? data : [])
      }
    } catch (e) { setSubmissions([]) }
  }

  async function handleGrade(submissionId) {
    try {
      await fetch(`/api/curriculum/submissions/${submissionId}/grade`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: parseFloat(gradeForm.score), feedback: gradeForm.feedback }),
      })
      setGradeForm({ score: '', feedback: '' })
      if (selectedTopic) loadSubmissions(selectedTopic)
    } catch (e) { alert(e.message) }
  }

  const filteredSubmissions = submissions.filter(s =>
    !search || s.user?.name?.toLowerCase().includes(search.toLowerCase()) || s.user?.email?.toLowerCase().includes(search.toLowerCase())
  )

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/mentor')} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ArrowLeft size={18} /></button>
              <div>
                <h1 className="text-xl font-bold">Assignments</h1>
                <p className="text-sm text-gray-500">Review and grade intern submissions</p>
              </div>
            </div>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 shadow-sm">
            <h2 className="text-sm font-bold mb-3">Assignment Topics</h2>
            {loading ? (
              <div className="animate-pulse space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />)}
              </div>
            ) : weeks.length > 0 ? (
              <div className="space-y-1">
                {weeks.map(week => week.assignmentTopics.map(topic => (
                  <button key={topic.id} onClick={() => loadSubmissions(topic.id)} className={`w-full text-left p-2 rounded-lg text-xs transition-colors ${selectedTopic === topic.id ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 border border-brand-200' : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'}`}>
                    <p className="font-medium truncate">{topic.title}</p>
                    <p className="text-gray-400 truncate">{week.moduleTitle} &middot; {topic.submissions?.length || 0} submissions</p>
                  </button>
                )))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-4">No assignment topics yet. Create them in the Course Builder.</p>
            )}
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 shadow-sm">
            {selectedTopic ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold">Submissions</h2>
                  <div className="relative">
                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-7 pr-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 w-40" />
                  </div>
                </div>
                {filteredSubmissions.length > 0 ? (
                  <div className="space-y-3">
                    {filteredSubmissions.map(sub => (
                      <div key={sub.id} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center text-xs font-bold">
                              {sub.user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || '?'}
                            </div>
                            <div>
                              <p className="text-xs font-medium">{sub.user?.name || 'Unknown'}</p>
                              <p className="text-[10px] text-gray-400">{new Date(sub.submittedAt).toLocaleString()}</p>
                            </div>
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            sub.status === 'graded' ? 'bg-green-100 text-green-700' : sub.status === 'submitted' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                          }`}>{sub.status}</span>
                        </div>

                        <div className="flex gap-2 mb-2 flex-wrap">
                          {sub.fileUrl && <a href={sub.fileUrl} target="_blank" className="flex items-center gap-1 text-[10px] text-brand-600 hover:underline"><Download size={10} /> File</a>}
                          {sub.externalLink && <a href={sub.externalLink} target="_blank" className="flex items-center gap-1 text-[10px] text-brand-600 hover:underline"><ExternalLink size={10} /> Link</a>}
                          {sub.githubLink && <a href={sub.githubLink} target="_blank" className="flex items-center gap-1 text-[10px] text-brand-600 hover:underline"><Github size={10} /> GitHub</a>}
                        </div>

                        {sub.text && <p className="text-xs text-gray-500 mb-2 bg-white dark:bg-gray-700 p-2 rounded whitespace-pre-wrap max-h-24 overflow-y-auto">{sub.text}</p>}

                        <div className="flex items-center gap-3 mt-2">
                          <input type="number" placeholder="Score" value={gradeForm.score} onChange={e => setGradeForm({ ...gradeForm, score: e.target.value })} className="w-20 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700" />
                          <input type="text" placeholder="Feedback" value={gradeForm.feedback} onChange={e => setGradeForm({ ...gradeForm, feedback: e.target.value })} className="flex-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700" />
                          <button onClick={() => handleGrade(sub.id)} className="text-[10px] px-2 py-1 bg-brand-600 text-white rounded hover:bg-brand-700">Grade</button>
                        </div>
                        {sub.score !== null && <p className="text-xs text-gray-400 mt-1">Score: {sub.score} {sub.feedback && `· Feedback: ${sub.feedback}`}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-8">No submissions yet.</p>
                )}
              </>
            ) : (
              <div className="text-center py-16 text-gray-400">
                <FileText size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">Select an assignment topic</p>
                <p className="text-xs mt-1">Choose from the left panel to review submissions</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
