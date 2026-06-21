import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import type { FormSection, FormQuestion, FieldType, InternshipRole } from '../types'
import { AdminHeader } from './Applications'

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'textarea', label: 'Textarea' },
  { value: 'email', label: 'Email' },
  { value: 'tel', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Dropdown' },
  { value: 'multiselect', label: 'Multi Select' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'radio', label: 'Radio Group' },
  { value: 'file', label: 'File Upload' },
  { value: 'date', label: 'Date' },
  { value: 'url', label: 'URL' },
  { value: 'heading', label: 'Heading' },
]

type Tab = 'sections' | 'roles'

export default function FormBuilder() {
  const [activeTab, setActiveTab] = useState<Tab>('sections')

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Form Builder" />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex gap-6 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('sections')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'sections'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Sections
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'roles'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Roles
          </button>
        </div>

        {activeTab === 'sections' ? <SectionsTab /> : <RolesTab />}
      </div>
    </div>
  )
}

function SectionsTab() {
  const [sections, setSections] = useState<FormSection[]>([])
  const [loading, setLoading] = useState(true)
  const [editingSection, setEditingSection] = useState<FormSection | null>(null)
  const [editingQuestion, setEditingQuestion] = useState<FormQuestion | null>(null)
  const [sectionForm, setSectionForm] = useState({ title: '', description: '' })
  const [questionForm, setQuestionForm] = useState({
    sectionId: '', questionText: '', fieldName: '', fieldType: 'text' as FieldType,
    placeholder: '', helpText: '', required: false, options: '', displayOrder: 0,
  })

  const loadSections = () => {
    setLoading(true)
    api.get<FormSection[]>('/applications/sections')
      .then(setSections)
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(loadSections, [])

  const saveSection = async () => {
    try {
      if (editingSection) {
        await api.put(`/applications/sections/${editingSection.id}`, sectionForm)
      } else {
        await api.post('/applications/sections', sectionForm)
      }
      setEditingSection(null)
      setSectionForm({ title: '', description: '' })
      loadSections()
    } catch (err) { alert((err as Error).message) }
  }

  const deleteSection = async (id: string) => {
    if (!confirm('Delete this section and all its questions?')) return
    try {
      await api.delete(`/applications/sections/${id}`)
      loadSections()
    } catch (err) { alert((err as Error).message) }
  }

  const editSection = (s: FormSection) => {
    setEditingSection(s)
    setSectionForm({ title: s.title, description: s.description || '' })
  }

  const saveQuestion = async () => {
    try {
      const body = {
        ...questionForm,
        options: questionForm.options ? questionForm.options.split(',').map(s => s.trim()).filter(Boolean) : [],
      }
      if (editingQuestion) {
        await api.put(`/applications/questions/${editingQuestion.id}`, body)
      } else {
        await api.post('/applications/questions', body)
      }
      setEditingQuestion(null)
      setQuestionForm({ sectionId: '', questionText: '', fieldName: '', fieldType: 'text', placeholder: '', helpText: '', required: false, options: '', displayOrder: 0 })
      loadSections()
    } catch (err) { alert((err as Error).message) }
  }

  const deleteQuestion = async (id: string) => {
    if (!confirm('Delete this question?')) return
    try {
      await api.delete(`/applications/questions/${id}`)
      loadSections()
    } catch (err) { alert((err as Error).message) }
  }

  const editQuestion = (q: FormQuestion) => {
    setEditingQuestion(q)
    setQuestionForm({
      sectionId: q.sectionId,
      questionText: q.questionText,
      fieldName: q.fieldName,
      fieldType: q.fieldType,
      placeholder: q.placeholder || '',
      helpText: q.helpText || '',
      required: q.required,
      options: q.options?.join(', ') || '',
      displayOrder: q.displayOrder,
    })
  }

  const newQuestion = (sectionId: string) => {
    const nextOrder = sections.find(s => s.id === sectionId)?.questions.length || 0
    setEditingQuestion(null)
    setQuestionForm({ sectionId, questionText: '', fieldName: '', fieldType: 'text', placeholder: '', helpText: '', required: false, options: '', displayOrder: nextOrder })
  }

  return (
    <>
      <div className="card mb-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          {editingSection ? 'Edit Section' : 'New Section'}
        </h2>
        <div className="flex gap-3">
          <input
            className="input-field flex-1"
            placeholder="Section title"
            value={sectionForm.title}
            onChange={e => setSectionForm(p => ({ ...p, title: e.target.value }))}
          />
          <input
            className="input-field flex-1"
            placeholder="Description (optional)"
            value={sectionForm.description}
            onChange={e => setSectionForm(p => ({ ...p, description: e.target.value }))}
          />
          <button onClick={saveSection} className="btn-primary">
            {editingSection ? 'Update' : 'Add'}
          </button>
          {editingSection && (
            <button onClick={() => { setEditingSection(null); setSectionForm({ title: '', description: '' }) }} className="btn-secondary">
              Cancel
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center text-slate-400 py-12">Loading...</div>
      ) : (
        <div className="space-y-6">
          {sections.map(section => (
            <div key={section.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900 text-lg">{section.title}</h3>
                    {!section.isActive && <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Inactive</span>}
                  </div>
                  {section.description && <p className="text-sm text-slate-500 mt-0.5">{section.description}</p>}
                  <p className="text-xs text-slate-400 mt-1">Order: {section.displayOrder} | Questions: {section.questions.length}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => editSection(section)} className="btn-ghost !px-3 !py-1.5 text-xs">Edit</button>
                  <button onClick={() => deleteSection(section.id)} className="btn-ghost !px-3 !py-1.5 text-xs text-red-600 hover:bg-red-50">Delete</button>
                </div>
              </div>

              <div className="space-y-2">
                {section.questions.map((q, idx) => (
                  <div key={q.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl group">
                    <span className="text-xs text-slate-400 w-6">{idx + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900">{q.questionText}</span>
                        {q.required && <span className="text-xs text-red-500">*</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs bg-primary-100 text-primary-700 px-1.5 py-0.5 rounded">{q.fieldType}</span>
                        <span className="text-xs text-slate-400">{q.fieldName}</span>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => editQuestion(q)} className="btn-ghost !px-2 !py-1 text-xs">Edit</button>
                      <button onClick={() => deleteQuestion(q.id)} className="btn-ghost !px-2 !py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                    </div>
                  </div>
                ))}
                <button onClick={() => newQuestion(section.id)} className="text-sm text-primary-600 hover:text-primary-700 font-medium mt-2 inline-flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Add Question
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Question Modal */}
      {(editingQuestion !== null) && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setEditingQuestion(null)}>
          <div className="card max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              {editingQuestion ? 'Edit Question' : 'New Question'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="label">Question Text</label>
                <input className="input-field" value={questionForm.questionText} onChange={e => setQuestionForm(p => ({ ...p, questionText: e.target.value }))} placeholder="Enter the question" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Field Name</label>
                  <input className="input-field" value={questionForm.fieldName} onChange={e => setQuestionForm(p => ({ ...p, fieldName: e.target.value }))} placeholder="e.g. fullName" />
                </div>
                <div>
                  <label className="label">Field Type</label>
                  <select className="input-field" value={questionForm.fieldType} onChange={e => setQuestionForm(p => ({ ...p, fieldType: e.target.value as FieldType }))}>
                    {FIELD_TYPES.map(ft => <option key={ft.value} value={ft.value}>{ft.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Placeholder</label>
                  <input className="input-field" value={questionForm.placeholder} onChange={e => setQuestionForm(p => ({ ...p, placeholder: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Display Order</label>
                  <input type="number" className="input-field" value={questionForm.displayOrder} onChange={e => setQuestionForm(p => ({ ...p, displayOrder: parseInt(e.target.value) || 0 }))} />
                </div>
              </div>

              <div>
                <label className="label">Help Text</label>
                <input className="input-field" value={questionForm.helpText} onChange={e => setQuestionForm(p => ({ ...p, helpText: e.target.value }))} placeholder="Optional hint for the applicant" />
              </div>

              {['select', 'multiselect', 'radio', 'checkbox'].includes(questionForm.fieldType) && (
                <div>
                  <label className="label">Options (comma separated)</label>
                  <textarea className="input-field" rows={3} value={questionForm.options} onChange={e => setQuestionForm(p => ({ ...p, options: e.target.value }))} placeholder="Option 1, Option 2, Option 3" />
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={questionForm.required} onChange={e => setQuestionForm(p => ({ ...p, required: e.target.checked }))} className="w-4 h-4 text-primary-600 rounded border-slate-300" />
                <span className="text-sm text-slate-700">Required field</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setEditingQuestion(null)} className="btn-secondary">Cancel</button>
              <button onClick={saveQuestion} className="btn-primary">{editingQuestion ? 'Update' : 'Add'} Question</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function RolesTab() {
  const [roles, setRoles] = useState<InternshipRole[]>([])
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')

  const loadRoles = () => {
    setLoading(true)
    api.get<InternshipRole[]>('/applications/roles')
      .then(setRoles)
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(loadRoles, [])

  const addRole = async () => {
    if (!newTitle.trim()) return
    try {
      await api.post('/applications/roles', { title: newTitle.trim() })
      setNewTitle('')
      loadRoles()
    } catch (err) { alert((err as Error).message) }
  }

  const saveEdit = async (id: string) => {
    if (!editTitle.trim()) return
    try {
      await api.put(`/applications/roles/${id}`, { title: editTitle.trim() })
      setEditingId(null)
      setEditTitle('')
      loadRoles()
    } catch (err) { alert((err as Error).message) }
  }

  const toggleActive = async (role: InternshipRole) => {
    try {
      await api.put(`/applications/roles/${role.id}`, { isActive: !role.isActive })
      loadRoles()
    } catch (err) { alert((err as Error).message) }
  }

  const deleteRole = async (id: string) => {
    if (!confirm('Delete this role?')) return
    try {
      await api.delete(`/applications/roles/${id}`)
      loadRoles()
    } catch (err) { alert((err as Error).message) }
  }

  const moveUp = async (idx: number) => {
    if (idx === 0) return
    const ids = roles.map(r => r.id)
    ;[ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]]
    try {
      await api.patch('/applications/roles/reorder', { ids })
      loadRoles()
    } catch (err) { alert((err as Error).message) }
  }

  const moveDown = async (idx: number) => {
    if (idx === roles.length - 1) return
    const ids = roles.map(r => r.id)
    ;[ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]]
    try {
      await api.patch('/applications/roles/reorder', { ids })
      loadRoles()
    } catch (err) { alert((err as Error).message) }
  }

  return (
    <div>
      <div className="card mb-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Add New Role</h2>
        <div className="flex gap-3">
          <input
            className="input-field flex-1"
            placeholder="e.g. Frontend Developer Intern"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addRole()}
          />
          <button onClick={addRole} disabled={!newTitle.trim()} className="btn-primary">
            Add Role
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-slate-400 py-12">Loading...</div>
      ) : roles.length === 0 ? (
        <div className="text-center text-slate-400 py-12">
          No roles defined yet. Add your first internship role above.
        </div>
      ) : (
        <div className="space-y-2">
          {roles.map((role, idx) => (
            <div key={role.id} className="card flex items-center gap-3">
              <div className="flex flex-col gap-0.5">
                <button onClick={() => moveUp(idx)} disabled={idx === 0} className="text-xs text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer border-0 bg-transparent p-0 leading-none">
                  ▲
                </button>
                <button onClick={() => moveDown(idx)} disabled={idx === roles.length - 1} className="text-xs text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer border-0 bg-transparent p-0 leading-none">
                  ▼
                </button>
              </div>
              <div className="flex-1 min-w-0">
                {editingId === role.id ? (
                  <div className="flex gap-2">
                    <input
                      className="input-field flex-1"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && saveEdit(role.id)}
                      autoFocus
                    />
                    <button onClick={() => saveEdit(role.id)} disabled={!editTitle.trim()} className="btn-primary text-sm !py-1.5 !px-3">Save</button>
                    <button onClick={() => { setEditingId(null); setEditTitle('') }} className="btn-secondary text-sm !py-1.5 !px-3">Cancel</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">{role.title}</span>
                    {!role.isActive && <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Inactive</span>}
                  </div>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                {editingId !== role.id && (
                  <>
                    <button onClick={() => toggleActive(role)} className="btn-ghost !px-2 !py-1 text-xs">
                      {role.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => { setEditingId(role.id); setEditTitle(role.title) }} className="btn-ghost !px-2 !py-1 text-xs">Edit</button>
                    <button onClick={() => deleteRole(role.id)} className="btn-ghost !px-2 !py-1 text-xs text-red-600 hover:bg-red-50">Delete</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
