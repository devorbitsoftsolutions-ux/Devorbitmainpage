import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { certificateTemplateAPI } from '../api'
import {
  Award, Plus, Save, Eye, Send, Trash2, CheckCircle, XCircle,
  Loader2, FileText, ToggleLeft, ToggleRight, LogOut,
} from 'lucide-react'
import toast from 'react-hot-toast'

const defaultHtml = `<!DOCTYPE html>
<html>
<head>
  <style>
    @page { margin: 0; size: landscape; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Georgia', serif; }
    .certificate {
      width: 1100px; height: 780px; margin: auto;
      background: linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%);
      border: 20px solid #1a365d; position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 60px;
    }
    .border-inner { position: absolute; inset: 15px; border: 2px solid #c5a55a; }
    h1 { font-size: 48px; color: #1a365d; letter-spacing: 6px; margin-bottom: 10px; font-weight: 700; }
    .subtitle { font-size: 20px; color: #6b7280; letter-spacing: 3px; margin-bottom: 30px; }
    .name { font-size: 42px; color: #1a365d; font-weight: bold; margin-bottom: 10px; }
    .course-name { font-size: 24px; color: #1a365d; font-weight: bold; margin-bottom: 25px; }
    .details { display: flex; gap: 60px; font-size: 14px; color: #4b5563; margin-bottom: 30px; }
    .details .label { font-weight: bold; color: #1a365d; }
    .org-logo { font-size: 14px; color: #1a365d; font-weight: bold; letter-spacing: 2px; }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="border-inner"></div>
    <div class="org-logo">DEVORBIT</div>
    <div class="seal">&#127891;</div>
    <h1>CERTIFICATE</h1>
    <div class="subtitle">OF COMPLETION</div>
    <div class="presented">Presented to</div>
    <div class="name">{{student_name}}</div>
    <div class="statement">For successfully completing</div>
    <div class="course-name">{{course_name}}</div>
    <div class="details">
      <div><div class="label">Mentor</div>{{mentor_name}}</div>
      <div><div class="label">Date</div>{{completion_date}}</div>
    </div>
    <div class="cert-id">Certificate ID: {{certificate_id}}</div>
  </div>
</body>
</html>`

const defaultConfig = {
  colors: { primary: '#1a365d', accent: '#c5a55a', text: '#4b5563' },
  fonts: { heading: 'Georgia, serif', body: 'Georgia, serif' },
  qrPlacement: 'bottom-right',
}

export default function AdminCertificateTemplates() {
  const { user, logout } = useAuth()
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [htmlContent, setHtmlContent] = useState('')
  const [config, setConfig] = useState(JSON.stringify(defaultConfig, null, 2))
  const [saving, setSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  const fetchTemplates = async () => {
    setLoading(true)
    try {
      const res = await certificateTemplateAPI.list()
      setTemplates(res.data)
    } catch {
      toast.error('Failed to load templates')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [])

  const resetForm = () => {
    setName('')
    setHtmlContent(defaultHtml)
    setConfig(JSON.stringify(defaultConfig, null, 2))
    setEditing(null)
  }

  const handleEdit = (tpl) => {
    setEditing(tpl.id)
    setName(tpl.name)
    setHtmlContent(tpl.htmlContent || defaultHtml)
    setConfig(JSON.stringify(tpl.config || defaultConfig, null, 2))
  }

  const handleSave = async () => {
    if (!name.trim()) return toast.error('Template name is required')
    setSaving(true)
    try {
      let parsedConfig
      try { parsedConfig = JSON.parse(config) } catch { parsedConfig = defaultConfig }

      if (editing) {
        await certificateTemplateAPI.update(editing, { name, htmlContent, config: parsedConfig })
        toast.success('Template updated')
      } else {
        await certificateTemplateAPI.create({ name, htmlContent, config: parsedConfig })
        toast.success('Template created')
      }
      resetForm()
      fetchTemplates()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this template?')) return
    try {
      await certificateTemplateAPI.delete(id)
      toast.success('Template deleted')
      fetchTemplates()
    } catch {
      toast.error('Delete failed')
    }
  }

  const handleActivate = async (id) => {
    try {
      await certificateTemplateAPI.activate(id)
      toast.success('Template activated')
      fetchTemplates()
    } catch {
      toast.error('Activation failed')
    }
  }

  const handlePublish = async (id) => {
    try {
      await certificateTemplateAPI.publish(id)
      toast.success('Template published')
      fetchTemplates()
    } catch {
      toast.error('Publish failed')
    }
  }

  const previewHtml = htmlContent
    .replace(/\{\{student_name\}\}/g, user?.name || 'John Doe')
    .replace(/\{\{student_id\}\}/g, 'STU-001')
    .replace(/\{\{course_name\}\}/g, 'Full Stack Development')
    .replace(/\{\{mentor_name\}\}/g, 'Dr. Sarah Chen')
    .replace(/\{\{completion_date\}\}/g, new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }))
    .replace(/\{\{certificate_id\}\}/g, 'CERT-ABC123')

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-300 flex items-center justify-center text-lg font-bold">
              {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A'}
            </div>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <Award size={22} className="text-brand-600" />
                Certificate Template Manager
              </h1>
              <p className="text-sm text-gray-500">Admin: {user?.name}</p>
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-500 transition-colors">
            <LogOut size={16} /> Sign out
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Template List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold dark:text-white">Templates</h2>
              <button
                onClick={resetForm}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700"
              >
                <Plus size={15} /> New Template
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={24} className="animate-spin text-gray-400" />
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-12 text-gray-400 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
                <FileText size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No templates yet. Create your first one.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {templates.map((tpl) => (
                  <div key={tpl.id}
                    className={`bg-white dark:bg-gray-900 rounded-lg border p-4 shadow-sm transition-colors ${
                      tpl.isActive ? 'border-brand-400 dark:border-brand-600 ring-1 ring-brand-400/30' : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium dark:text-gray-200 truncate">{tpl.name}</p>
                          {tpl.isActive && (
                            <span className="px-1.5 py-0.5 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-[10px] font-medium rounded">Active</span>
                          )}
                          {tpl.isDraft && (
                            <span className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-[10px] font-medium rounded">Draft</span>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-400 mt-0.5">Created {new Date(tpl.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button onClick={() => handleEdit(tpl)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors" title="Edit">
                          <FileText size={14} />
                        </button>
                        {!tpl.isActive && !tpl.isDraft && (
                          <button onClick={() => handleActivate(tpl.id)} className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors" title="Set Active">
                            <ToggleRight size={14} />
                          </button>
                        )}
                        {tpl.isDraft && (
                          <button onClick={() => handlePublish(tpl.id)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors" title="Publish">
                            <Send size={14} />
                          </button>
                        )}
                        <button onClick={() => handleDelete(tpl.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors" title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Editor */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold dark:text-white">
              {editing ? 'Edit Template' : 'New Template'}
            </h2>

            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Template Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="Default Template"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  HTML Template
                  <span className="text-[10px] text-gray-400 ml-2">Use variables: {'{{student_name}}'}, {'{{course_name}}'}, {'{{mentor_name}}'}, {'{{completion_date}}'}, {'{{certificate_id}}'}</span>
                </label>
                <textarea
                  value={htmlContent}
                  onChange={(e) => setHtmlContent(e.target.value)}
                  className="w-full h-64 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-mono dark:bg-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Config (JSON)</label>
                <textarea
                  value={config}
                  onChange={(e) => setConfig(e.target.value)}
                  className="w-full h-24 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-mono dark:bg-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50"
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {saving ? 'Saving...' : editing ? 'Update' : 'Save Draft'}
                </button>
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <Eye size={15} /> {showPreview ? 'Hide Preview' : 'Preview'}
                </button>
                {editing && (
                  <button onClick={resetForm} className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 px-3 py-2">
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {/* Preview */}
            {showPreview && (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2">
                  <Eye size={15} className="text-brand-600" />
                  <span className="text-sm font-medium">Preview</span>
                </div>
                <div className="p-4 overflow-auto max-h-[500px] bg-gray-100 dark:bg-gray-800">
                  <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
