import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Application, FormSection } from '../types'
import { AdminHeader } from './Applications'

const STATUS_OPTIONS = ['PENDING', 'REVIEWING', 'ACCEPTED', 'REJECTED'] as const

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>()
  const [app, setApp] = useState<Application | null>(null)
  const [sections, setSections] = useState<FormSection[]>([])
  const [loading, setLoading] = useState(true)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!id) return
    Promise.all([
      api.get<Application>(`/applications/${id}`),
      api.get<FormSection[]>('/applications/sections/active'),
    ]).then(([appData, sectionsData]) => {
      setApp(appData)
      setSections(sectionsData)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  const changeStatus = async (status: string) => {
    try {
      const updated = await api.put<Application>(`/applications/${id}/status`, { status })
      setApp(updated)
    } catch (err) { alert((err as Error).message) }
  }

  const addNote = async () => {
    if (!note.trim()) return
    try {
      await api.post(`/applications/${id}/notes`, { content: note.trim() })
      setNote('')
      const updated = await api.get<Application>(`/applications/${id}`)
      setApp(updated)
    } catch (err) { alert((err as Error).message) }
  }

  const deleteNote = async (noteId: string) => {
    try {
      await api.delete(`/applications/notes/${noteId}`)
      const updated = await api.get<Application>(`/applications/${id}`)
      setApp(updated)
    } catch (err) { alert((err as Error).message) }
  }

  if (loading) return <div className="min-h-screen bg-slate-50"><AdminHeader title="Application Detail" /><div className="text-center py-12 text-slate-400">Loading...</div></div>
  if (!app) return <div className="min-h-screen bg-slate-50"><AdminHeader title="Application Detail" /><div className="text-center py-12 text-slate-400">Application not found</div></div>

  const answerMap = new Map(app.answers.map(a => [a.questionId, a.answer]))

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Application Detail" />

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Status bar */}
        <div className="card mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-xl font-bold font-display text-slate-900">{app.candidateName || 'Anonymous'}</h1>
              <p className="text-sm text-slate-500">{app.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                app.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                app.status === 'REVIEWING' ? 'bg-blue-100 text-blue-800' :
                app.status === 'ACCEPTED' ? 'bg-green-100 text-green-800' :
                'bg-red-100 text-red-800'
              }`}>
                {app.status}
              </span>
              <select
                className="input-field w-40"
                value={app.status}
                onChange={e => changeStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          {app.submittedAt && (
            <p className="text-xs text-slate-400 mt-1">Submitted: {new Date(app.submittedAt).toLocaleString()}</p>
          )}
        </div>

        {/* Answers grouped by section */}
        <div className="space-y-4 mb-8">
          {sections.map(section => {
            const sectionAnswers = section.questions
              .filter(q => answerMap.has(q.id))
              .map(q => ({ question: q, answer: answerMap.get(q.id) }))
            if (sectionAnswers.length === 0) return null
            return (
              <div key={section.id} className="card">
                <h2 className="text-lg font-semibold text-slate-900 mb-1">{section.title}</h2>
                {section.description && <p className="text-sm text-slate-500 mb-4">{section.description}</p>}
                <div className="space-y-3">
                  {sectionAnswers.map(({ question, answer }) => (
                    <div key={question.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <p className="text-sm font-medium text-slate-700">{question.questionText}</p>
                      <p className="text-sm text-slate-900 mt-0.5">
                        {answer || <span className="text-slate-300 italic">Not answered</span>}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Activity Log */}
        <div className="card mb-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Activity Log</h2>
          {app.activityLogs.length === 0 ? (
            <p className="text-sm text-slate-400">No activity recorded</p>
          ) : (
            <div className="space-y-2">
              {app.activityLogs.map(log => (
                <div key={log.id} className="flex items-start gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-primary-400 mt-1.5 shrink-0" />
                  <div>
                    <p className="text-slate-700">{log.description || log.action}</p>
                    <p className="text-xs text-slate-400">{log.performedBy && `by ${log.performedBy} · `}{new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Admin Notes */}
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Admin Notes</h2>

          <div className="flex gap-3 mb-4">
            <textarea
              className="input-field flex-1"
              rows={2}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Add a note..."
            />
            <button onClick={addNote} disabled={!note.trim()} className="btn-primary self-end">Add Note</button>
          </div>

          {app.adminNotes.length === 0 ? (
            <p className="text-sm text-slate-400">No notes yet</p>
          ) : (
            <div className="space-y-3">
              {app.adminNotes.map(n => (
                <div key={n.id} className="bg-slate-50 rounded-xl p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-700">{n.content}</p>
                    <p className="text-xs text-slate-400 mt-1">{n.createdBy && `by ${n.createdBy} · `}{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                  <button onClick={() => deleteNote(n.id)} className="btn-ghost !px-2 !py-1 text-xs text-red-600 hover:bg-red-50 shrink-0">Delete</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
