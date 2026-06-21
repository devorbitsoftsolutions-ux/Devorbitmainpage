import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  Plus, Trash2, Edit3, GripVertical, ChevronDown, ChevronUp,
  Video, FileText, HelpCircle, Briefcase, Code, PenTool,
  Save, X, BookOpen, Clock, Globe, Target,
  Eye, EyeOff, ExternalLink, ListChecks, Layout,
} from 'lucide-react'
import { parseVideoUrl } from '../../utils/videoUtils'
import RichTextEditor from '../shared/RichTextEditor'
import {
  useModules, useCreateModule, useUpdateModule, useDeleteModule,
  useMentorCurriculum,
  useCreateWeek, useUpdateWeek, useDeleteWeek,
  useCreateTopic, useUpdateTopic, useDeleteTopic,
  useTogglePublish,
  useCreateTask, useUpdateTask, useDeleteTask,
  useCreateExternalEnv, useUpdateExternalEnv, useDeleteExternalEnv,
} from '../../hooks/useCurriculum'

const contentTypeIcons = {
  video: Video, theory: FileText, assessment: HelpCircle,
  assignment: Briefcase, quiz: PenTool, coding: Code,
}

const contentTypeColors = {
  video: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',
  theory: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20',
  assessment: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20',
  assignment: 'text-green-600 bg-green-50 dark:bg-green-900/20',
  quiz: 'text-pink-600 bg-pink-50 dark:bg-pink-900/20',
  coding: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-900/20',
}

/* ── Content Editor Modal ── */
function ContentEditor({ topic, onSave, onClose }) {
  const [form, setForm] = useState({
    id: topic.id, weekId: topic.weekId,
    title: topic.title, contentType: topic.contentType,
    duration: topic.duration || '',
    content: JSON.parse(JSON.stringify(topic.content || {})),
  })

  const videoInfo = form.contentType === 'video' && form.content.url
    ? parseVideoUrl(form.content.url) : null

  const handleVideoUrl = (url) => {
    const info = parseVideoUrl(url)
    setForm({ ...form, content: { ...form.content, url, platform: info?.platform || 'link', platformLabel: info?.platformLabel || 'Video Link' } })
  }

  const renderContentFields = () => {
    switch (form.contentType) {
      case 'video':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Video URL</label>
              <input value={form.content.url || ''} onChange={(e) => handleVideoUrl(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200"
                placeholder="YouTube, Vimeo, Loom, Google Drive, etc." />
            </div>
            {videoInfo && (
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300 border border-brand-200">{videoInfo.platformLabel}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${videoInfo.embeddable ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{videoInfo.embeddable ? 'Embeddable' : 'External'}</span>
                <a href={videoInfo.watchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-600"><ExternalLink size={12} /> Open</a>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Completion Threshold</label>
              <select value={form.content.completionThreshold ?? 80}
                onChange={(e) => setForm({ ...form, content: { ...form.content, completionThreshold: parseInt(e.target.value) } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200">
                {[50, 60, 70, 75, 80, 85, 90, 95, 100].map((v) => (<option key={v} value={v}>{v}%</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea value={form.content.description || ''}
                onChange={(e) => setForm({ ...form, content: { ...form.content, description: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200 h-20" />
            </div>
          </>
        )
      case 'theory':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Content</label>
              <RichTextEditor value={form.content.body || ''} onChange={(html) => setForm({ ...form, content: { ...form.content, body: html } })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Resources (one URL per line)</label>
              <textarea value={(form.content.resources || []).join('\n')}
                onChange={(e) => setForm({ ...form, content: { ...form.content, resources: e.target.value.split('\n').filter(Boolean) } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200 h-20" />
            </div>
          </>
        )
      case 'assignment':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description / Instructions</label>
              <textarea value={form.content.description || ''}
                onChange={(e) => setForm({ ...form, content: { ...form.content, description: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200 h-24" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Submission Types</label>
              <div className="flex flex-wrap gap-3">
                {['text', 'file', 'github', 'external_link'].map((t) => (
                  <label key={t} className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={(form.content.submissionTypes || []).includes(t)}
                      onChange={(e) => {
                        const cur = form.content.submissionTypes || []
                        setForm({ ...form, content: { ...form.content, submissionTypes: e.target.checked ? [...cur, t] : cur.filter(x => x !== t) } })
                      }} className="rounded" />
                    {t.replace('_', ' ')}
                  </label>
                ))}
              </div>
            </div>
          </>
        )
      case 'quiz':
        return (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.content.randomized || false}
                onChange={(e) => setForm({ ...form, content: { ...form.content, randomized: e.target.checked } })} className="rounded" /> Randomized</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.content.timed || false}
                onChange={(e) => setForm({ ...form, content: { ...form.content, timed: e.target.checked } })} className="rounded" /> Timed</label>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time Limit (minutes)</label>
              <input type="number" value={form.content.timeLimit || 15}
                onChange={(e) => setForm({ ...form, content: { ...form.content, timeLimit: parseInt(e.target.value) } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200" />
            </div>
          </>
        )
      case 'coding':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">Language</label>
              <select value={form.content.language || 'python'}
                onChange={(e) => setForm({ ...form, content: { ...form.content, language: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200">
                {['python', 'javascript', 'java', 'cpp', 'go', 'rust', 'sql'].map((l) => (<option key={l} value={l}>{l}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Template Code</label>
              <textarea value={form.content.templateCode || ''}
                onChange={(e) => setForm({ ...form, content: { ...form.content, templateCode: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-mono h-24 dark:bg-gray-800 dark:text-gray-200" />
            </div>
          </>
        )
      default:
        return <p className="text-sm text-gray-400">Select a content type</p>
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-bold">{topic.id ? 'Edit' : 'Add'} Content</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Content Type</label>
            <select value={form.contentType} onChange={(e) => setForm({ ...form, contentType: e.target.value, content: {} })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200">
              {Object.keys(contentTypeIcons).map((t) => (<option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Duration (minutes)</label>
            <input type="number" value={form.duration} onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) || '' })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200" />
          </div>
          {renderContentFields()}
        </div>
        <div className="flex justify-end gap-3 px-5 py-4 border-t border-gray-200 dark:border-gray-700">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-700 flex items-center gap-1.5"><Save size={15} /> Save</button>
        </div>
      </div>
    </div>
  )
}

/* ── Week Form Modal ── */
function WeekForm({ week, onSave, onClose }) {
  const [form, setForm] = useState({
    title: week?.title || '',
    description: week?.description || '',
    objectives: week?.objectives || '',
    estimatedHours: week?.estimatedHours || '',
    moduleId: week?.moduleId || '',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border shadow-xl w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold">{week ? 'Edit Week' : 'New Week'}</h3>
        <div>
          <label className="block text-sm font-medium mb-1">Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-20" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Objectives</label>
          <textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-20" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-700">Save</button>
        </div>
      </div>
    </div>
  )
}

/* ── Module Form Modal ── */
function ModuleForm({ module, onSave, onClose }) {
  const [form, setForm] = useState({
    title: module?.title || '',
    description: module?.description || '',
    objectives: module?.objectives || '',
    estimatedDuration: module?.estimatedDuration || '',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border shadow-xl w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold">{module ? 'Edit Module' : 'New Module'}</h3>
        <div>
          <label className="block text-sm font-medium mb-1">Module Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" placeholder="e.g. Introduction to Programming" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-20" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Learning Objectives</label>
          <textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-20" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Estimated Duration (hours)</label>
          <input type="number" value={form.estimatedDuration} onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-700">Save Module</button>
        </div>
      </div>
    </div>
  )
}

/* ── Task Form Modal ── */
function TaskForm({ task, onSave, onClose }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    dueDate: task?.dueDate ? task.dueDate.split('T')[0] : '',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border shadow-xl w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold">{task ? 'Edit Task' : 'New Daily Task'}</h3>
        <div>
          <label className="block text-sm font-medium mb-1">Task Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-24" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Due Date</label>
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-700">Save Task</button>
        </div>
      </div>
    </div>
  )
}

/* ─── Environment Form Modal ─── */
function EnvForm({ env, onSave, onClose }) {
  const [form, setForm] = useState({
    title: env?.title || '',
    platform: env?.platform || 'other',
    url: env?.url || '',
    description: env?.description || '',
    instructions: env?.instructions || '',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border shadow-xl w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold">{env ? 'Edit Environment' : 'New External Environment'}</h3>
        <div>
          <label className="block text-sm font-medium mb-1">Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Platform</label>
          <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800">
            <option value="replit">Replit</option>
            <option value="codesandbox">CodeSandbox</option>
            <option value="stackblitz">StackBlitz</option>
            <option value="colab">Google Colab</option>
            <option value="figma">Figma</option>
            <option value="canva">Canva</option>
            <option value="github">GitHub</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">URL</label>
          <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800" placeholder="https://..." />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-20" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Instructions for Interns</label>
          <textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm dark:bg-gray-800 h-20" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm text-white bg-brand-600 rounded-lg hover:bg-brand-700">Save Environment</button>
        </div>
      </div>
    </div>
  )
}

/* ── Topic Row ── */
function TopicRow({ topic, onEdit, onDelete }) {
  const Icon = contentTypeIcons[topic.contentType] || FileText
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 group hover:border-brand-200 transition-colors">
      <span className={`w-6 h-6 rounded flex items-center justify-center ${contentTypeColors[topic.contentType] || 'text-gray-500 bg-gray-100'}`}>
        <Icon size={12} />
      </span>
      <span className="flex-1 text-sm truncate">{topic.title}</span>
      {topic.duration && <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={11} />{topic.duration}m</span>}
      <button onClick={() => onEdit(topic)} className="p-1 text-gray-300 hover:text-brand-600 opacity-0 group-hover:opacity-100"><Edit3 size={13} /></button>
      <button onClick={() => onDelete(topic.id)} className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 size={13} /></button>
    </div>
  )
}

/* ── Main Curriculum Editor ── */
export default function CurriculumEditor({ courseId }) {
  const [expandedModules, setExpandedModules] = useState({})
  const [expandedWeeks, setExpandedWeeks] = useState({})
  const [editingModule, setEditingModule] = useState(null)
  const [editingWeek, setEditingWeek] = useState(null)
  const [editingTopic, setEditingTopic] = useState(null)
  const [editingTask, setEditingTask] = useState(null)
  const [editingEnv, setEditingEnv] = useState(null)

  const { data: modules = [], isLoading } = useModules(courseId)

  const createModuleMut = useCreateModule(courseId)
  const updateModuleMut = useUpdateModule()
  const deleteModuleMut = useDeleteModule()

  const createWeekMut = useCreateWeek(courseId)
  const updateWeekMut = useUpdateWeek()
  const deleteWeekMut = useDeleteWeek()

  const createTopicMut = useCreateTopic()
  const updateTopicMut = useUpdateTopic()
  const deleteTopicMut = useDeleteTopic()
  const togglePublishMut = useTogglePublish()

  const createTaskMut = useCreateTask()
  const updateTaskMut = useUpdateTask()
  const deleteTaskMut = useDeleteTask()

  const createEnvMut = useCreateExternalEnv()
  const updateEnvMut = useUpdateExternalEnv()
  const deleteEnvMut = useDeleteExternalEnv()

  /* ── Module Handlers ── */
  const addModule = () => setEditingModule({})
  const saveModule = (form) => {
    const mut = form.id ? updateModuleMut : createModuleMut
    mut.mutate(form.id ? { moduleId: form.id, ...form } : form, {
      onSuccess: () => { setEditingModule(null); toast.success('Module saved') },
      onError: () => toast.error('Failed to save module'),
    })
  }
  const deleteModule = (id) => {
    if (!confirm('Delete this module and all its weeks/topics?')) return
    deleteModuleMut.mutate(id, { onSuccess: () => toast.success('Module deleted') })
  }

  /* ── Week Handlers ── */
  const addWeek = (moduleId) => setEditingWeek({ moduleId })
  const saveWeek = (form) => {
    const isUpdate = form.id
    const mut = isUpdate ? updateWeekMut : createWeekMut
    const payload = isUpdate
      ? { weekId: form.id, title: form.title, description: form.description, objectives: form.objectives, estimatedHours: form.estimatedHours }
      : { title: form.title, description: form.description, objectives: form.objectives, estimatedHours: form.estimatedHours, moduleId: form.moduleId }
    mut.mutate(payload, {
      onSuccess: () => { setEditingWeek(null); toast.success('Week saved') },
      onError: () => toast.error('Failed to save week'),
    })
  }
  const deleteWeek = (id) => {
    if (!confirm('Delete this week and all its content?')) return
    deleteWeekMut.mutate(id, { onSuccess: () => toast.success('Week deleted') })
  }

  /* ── Topic Handlers ── */
  const addTopic = (weekId) => setEditingTopic({ weekId, id: null, title: '', contentType: 'theory', content: {}, duration: '' })
  const saveTopic = (form) => {
    const mut = form.id ? updateTopicMut : createTopicMut
    const payload = form.id
      ? { topicId: form.id, title: form.title, contentType: form.contentType, content: form.content, duration: form.duration || undefined }
      : { weekId: form.weekId, title: form.title, contentType: form.contentType, content: form.content, duration: form.duration || undefined }
    mut.mutate(payload, {
      onSuccess: () => { setEditingTopic(null); toast.success('Topic saved') },
      onError: () => toast.error('Failed to save topic'),
    })
  }
  const deleteTopic = (id) => {
    if (!confirm('Delete this topic?')) return
    deleteTopicMut.mutate(id, { onSuccess: () => toast.success('Topic deleted') })
  }
  const togglePublish = (week) => {
    togglePublishMut.mutate(
      { weekId: week.id, status: week.status === 'published' ? 'draft' : 'published' },
      { onSuccess: () => toast.success('Week updated') },
    )
  }

  /* ── Task Handlers ── */
  const addTask = (weekId) => setEditingTask({ weekId })
  const saveTask = (form) => {
    const mut = form.id ? updateTaskMut : createTaskMut
    const payload = form.id
      ? { taskId: form.id, title: form.title, description: form.description, dueDate: form.dueDate || undefined }
      : { weekId: form.weekId, title: form.title, description: form.description, dueDate: form.dueDate || undefined }
    mut.mutate(payload, {
      onSuccess: () => { setEditingTask(null); toast.success('Task saved') },
      onError: () => toast.error('Failed to save task'),
    })
  }
  const deleteTask = (id) => {
    if (!confirm('Delete this task?')) return
    deleteTaskMut.mutate(id, { onSuccess: () => toast.success('Task deleted') })
  }

  /* ── Environment Handlers ── */
  const addEnv = (weekId) => setEditingEnv({ weekId })
  const saveEnv = (form) => {
    const mut = form.id ? updateEnvMut : createEnvMut
    const payload = form.id
      ? { envId: form.id, title: form.title, platform: form.platform, url: form.url, description: form.description, instructions: form.instructions }
      : { weekId: form.weekId, title: form.title, platform: form.platform, url: form.url, description: form.description, instructions: form.instructions }
    mut.mutate(payload, {
      onSuccess: () => { setEditingEnv(null); toast.success('Environment saved') },
      onError: () => toast.error('Failed to save environment'),
    })
  }
  const deleteEnv = (id) => {
    if (!confirm('Delete this environment?')) return
    deleteEnvMut.mutate(id, { onSuccess: () => toast.success('Environment deleted') })
  }

  if (isLoading) return <div className="text-center py-8 text-gray-400 text-sm">Loading curriculum...</div>

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">Curriculum Builder</h3>
        <button onClick={addModule} className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700">
          <Plus size={16} /> Add Module
        </button>
      </div>

      {modules.length === 0 && (
        <div className="text-center py-16 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
          <Layout size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">No modules yet</p>
          <p className="text-sm mt-1">Start by creating a module, then add weeks and learning content</p>
          <button onClick={addModule} className="mt-4 px-5 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700">
            <Plus size={16} className="inline mr-1" /> Create First Module
          </button>
        </div>
      )}

      {/* Module List */}
      <div className="space-y-3">
        {modules.map((mod, mi) => {
          const modExpanded = expandedModules[mod.id]
          return (
            <div key={mod.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
              {/* Module Header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                <span className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 flex items-center justify-center text-xs font-bold shrink-0">
                  M{mi + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold">{mod.title}</span>
                  {mod.estimatedDuration && (
                    <span className="ml-2 text-xs text-gray-400">~{mod.estimatedDuration}h</span>
                  )}
                  <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full ${
                    mod.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}>{mod.status}</span>
                </div>
                <button onClick={() => { setEditingModule({ id: mod.id, title: mod.title, description: mod.description, objectives: mod.objectives, estimatedDuration: mod.estimatedDuration }) }}
                  className="p-1.5 text-gray-400 hover:text-brand-600"><Edit3 size={14} /></button>
                <button onClick={() => deleteModule(mod.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                <button onClick={() => setExpandedModules(p => ({ ...p, [mod.id]: !modExpanded }))} className="p-1.5 text-gray-400">
                  {modExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>

              {/* Module Content */}
              {modExpanded && (
                <div className="p-4 space-y-4">
                  {/* Description */}
                  {mod.description && <p className="text-xs text-gray-500">{mod.description}</p>}

                  {/* Weeks */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Weeks ({mod.weeks?.length || 0})</span>
                      <button onClick={() => addWeek(mod.id)} className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1">
                        <Plus size={12} /> Add Week
                      </button>
                    </div>

                    {(!mod.weeks || mod.weeks.length === 0) && (
                      <p className="text-xs text-gray-400 text-center py-3">No weeks yet in this module.</p>
                    )}

                    {mod.weeks?.map((week) => {
                      const wkExpanded = expandedWeeks[week.id]
                      return (
                        <div key={week.id} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                          {/* Week Header */}
                          <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 dark:bg-gray-800/30">
                            <span className="w-6 h-6 rounded bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 flex items-center justify-center text-[10px] font-bold">
                              W{week.weekNumber}
                            </span>
                            <span className="flex-1 text-sm font-medium truncate">{week.title}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                              week.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                            }`}>{week.status === 'published' ? 'Pub' : 'Draft'}</span>
                            <button onClick={() => togglePublish(week)} className="p-1 text-gray-400 hover:text-brand-600">
                              {week.status === 'published' ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                            <button onClick={() => { setEditingWeek({ id: week.id, title: week.title, description: week.description, objectives: week.objectives, estimatedHours: week.estimatedHours }) }}
                              className="p-1 text-gray-400 hover:text-brand-600"><Edit3 size={13} /></button>
                            <button onClick={() => deleteWeek(week.id)} className="p-1 text-gray-400 hover:text-red-500"><Trash2 size={13} /></button>
                            <button onClick={() => setExpandedWeeks(p => ({ ...p, [week.id]: !wkExpanded }))} className="p-1 text-gray-400">
                              {wkExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </button>
                          </div>

                          {/* Week Content */}
                          {wkExpanded && (
                            <div className="p-3 space-y-3">
                              {/* Topics */}
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[11px] font-medium text-gray-500 flex items-center gap-1"><BookOpen size={12} /> Topics</span>
                                  <button onClick={() => addTopic(week.id)} className="text-[11px] text-brand-600 flex items-center gap-0.5"><Plus size={11} /> Add</button>
                                </div>
                                {week.topics?.length > 0 ? (
                                  <div className="space-y-1">
                                    {week.topics.map((topic) => (
                                      <TopicRow key={topic.id} topic={topic}
                                        onEdit={(t) => setEditingTopic({ ...t, weekId: week.id })}
                                        onDelete={deleteTopic} />
                                    ))}
                                  </div>
                                ) : <p className="text-xs text-gray-400 text-center py-2">No topics</p>}
                              </div>

                              {/* Daily Tasks */}
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[11px] font-medium text-gray-500 flex items-center gap-1"><ListChecks size={12} /> Daily Tasks</span>
                                  <button onClick={() => addTask(week.id)} className="text-[11px] text-brand-600 flex items-center gap-0.5"><Plus size={11} /> Add</button>
                                </div>
                                {week.dailyTasks?.length > 0 ? (
                                  <div className="space-y-1">
                                    {week.dailyTasks.map((task) => (
                                      <div key={task.id} className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200 dark:border-amber-800/30 group">
                                        <Target size={13} className="text-amber-600 shrink-0" />
                                        <span className="flex-1 text-sm truncate">{task.title}</span>
                                        {task.dueDate && <span className="text-[10px] text-gray-400">{new Date(task.dueDate).toLocaleDateString()}</span>}
                                        <button onClick={() => { setEditingTask({ id: task.id, title: task.title, description: task.description, dueDate: task.dueDate }) }}
                                          className="p-1 text-gray-300 hover:text-brand-600 opacity-0 group-hover:opacity-100"><Edit3 size={12} /></button>
                                        <button onClick={() => deleteTask(task.id)} className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 size={12} /></button>
                                      </div>
                                    ))}
                                  </div>
                                ) : <p className="text-xs text-gray-400 text-center py-2">No daily tasks</p>}
                              </div>

                              {/* External Environments */}
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[11px] font-medium text-gray-500 flex items-center gap-1"><Globe size={12} /> Learning Environments</span>
                                  <button onClick={() => addEnv(week.id)} className="text-[11px] text-brand-600 flex items-center gap-0.5"><Plus size={11} /> Add</button>
                                </div>
                                {week.externalEnvs?.length > 0 ? (
                                  <div className="space-y-1">
                                    {week.externalEnvs.map((env) => (
                                      <div key={env.id} className="flex items-center gap-2 px-3 py-2 bg-cyan-50 dark:bg-cyan-900/10 rounded-lg border border-cyan-200 dark:border-cyan-800/30 group">
                                        <Globe size={13} className="text-cyan-600 shrink-0" />
                                        <span className="flex-1 text-sm truncate">{env.title}</span>
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-700">{env.platform}</span>
                                        <button onClick={() => { setEditingEnv({ id: env.id, title: env.title, platform: env.platform, url: env.url, description: env.description, instructions: env.instructions }) }}
                                          className="p-1 text-gray-300 hover:text-brand-600 opacity-0 group-hover:opacity-100"><Edit3 size={12} /></button>
                                        <button onClick={() => deleteEnv(env.id)} className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 size={12} /></button>
                                      </div>
                                    ))}
                                  </div>
                                ) : <p className="text-xs text-gray-400 text-center py-2">No environments</p>}
                              </div>

                              {/* Resources */}
                              {week.resources?.length > 0 && (
                                <div>
                                  <span className="text-[11px] font-medium text-gray-500 flex items-center gap-1 mb-1.5"><FileText size={12} /> Resources ({week.resources.length})</span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {week.resources.map((r) => (
                                      <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-gray-100 dark:bg-gray-800 rounded hover:bg-gray-200">
                                        {r.type} - {r.title}
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Modals */}
      {editingModule && <ModuleForm module={editingModule.id ? editingModule : null} onSave={saveModule} onClose={() => setEditingModule(null)} />}
      {editingWeek && <WeekForm week={editingWeek.id ? editingWeek : null} onSave={saveWeek} onClose={() => setEditingWeek(null)} />}
      {editingTopic && <ContentEditor topic={editingTopic} onSave={saveTopic} onClose={() => setEditingTopic(null)} />}
      {editingTask && <TaskForm task={editingTask.id ? editingTask : null} onSave={saveTask} onClose={() => setEditingTask(null)} />}
      {editingEnv && <EnvForm env={editingEnv.id ? editingEnv : null} onSave={saveEnv} onClose={() => setEditingEnv(null)} />}
    </div>
  )
}
