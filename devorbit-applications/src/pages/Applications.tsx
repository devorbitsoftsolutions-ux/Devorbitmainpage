import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Application, ApplicationStatus } from '../types'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  REVIEWING: 'bg-blue-100 text-blue-800',
  ACCEPTED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
}

export default function Applications() {
  const [applications, setApplications] = useState<Application[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [nextApplicantId, setNextApplicantId] = useState('')
  const [downloading, setDownloading] = useState(false)
  const limit = 20

  const [activeTab, setActiveTab] = useState<'applications' | 'send-message'>('applications')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<string | null>(null)
  const [showMessageModal, setShowMessageModal] = useState(false)
  const [messageType, setMessageType] = useState<'selection' | 'approved' | 'rejection' | 'custom'>('selection')
  const [customText, setCustomText] = useState('')
  const [customSubject, setCustomSubject] = useState('')
  const [reason, setReason] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [sendingMessages, setSendingMessages] = useState(false)

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(t)
    }
  }, [toast])

  useEffect(() => {
    setLoading(true)
    api.get<{ data: Application[]; total: number; page: number }>('/applications', {
      page, limit, search: search || undefined, status: statusFilter || undefined,
    })
      .then(res => { setApplications(res.data); setTotal(res.total) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [page, search, statusFilter])

  useEffect(() => {
    api.get<{ nextApplicantId: string }>('/applications/next-id')
      .then(res => setNextApplicantId(res.nextApplicantId))
      .catch(() => {})
  }, [])

  const totalPages = Math.ceil(total / limit)

  const filteredForMassage = applications.filter(app => {
    const q = search.toLowerCase()
    const matchesSearch = !search ||
      (app.candidateName?.toLowerCase().includes(q)) ||
      (app.email?.toLowerCase().includes(q))
    const matchesStatus = !statusFilter || app.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const allFilteredSelected = filteredForMassage.length > 0 &&
    filteredForMassage.every(a => selectedIds.has(a.id))

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set([...selectedIds].filter(id => !filteredForMassage.some(a => a.id === id))))
    } else {
      const next = new Set(selectedIds)
      filteredForMassage.forEach(a => next.add(a.id))
      setSelectedIds(next)
    }
  }

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
  }

  const handleOpenModal = () => {
    if (selectedIds.size === 0) {
      setToast('Please select at least one applicant.')
      return
    }
    setMessageType('selection')
    setCustomText('')
    setCustomSubject('')
    setReason('')
    setShowPreview(false)
    setShowMessageModal(true)
  }

  const confirmSend = async () => {
    if (!reason.trim()) {
      setToast('Please enter a reason for sending this message.')
      return
    }
    setSendingMessages(true)
    try {
      const res = await api.post<{ sent: number; failed: number; errors?: string[] }>('/applications/send-message', {
        applicantIds: Array.from(selectedIds),
        messageType,
        customText: messageType === 'custom' ? customText : undefined,
        customSubject: messageType === 'custom' && customSubject.trim() ? customSubject.trim() : undefined,
        reason: reason.trim(),
        recipientType: 'applicant',
      })
      setToast(`Message sent to ${res.sent} applicant(s)${res.failed > 0 ? `, ${res.failed} failed` : ''}!`)
      if (res.errors?.length) console.error('Send errors:', res.errors)
      setSelectedIds(new Set())
      setShowMessageModal(false)
    } catch (err) {
      setToast('Failed to send messages: ' + (err as Error).message)
    } finally {
      setSendingMessages(false)
    }
  }

  const downloadPdf = useCallback(async () => {
    setDownloading(true)
    try {
      const all = await api.get<{ data: Application[]; total: number }>('/applications', {
        page: 1, limit: 10000, search: search || undefined, status: statusFilter || undefined,
      })

      if (!all.data || all.data.length === 0) {
        alert('No applications match the current filter.')
        return
      }

      const doc = new jsPDF()
      const pageWidth = doc.internal.pageSize.getWidth()

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(18)
      doc.setTextColor(63, 114, 175)
      doc.text('DevOrbit', pageWidth / 2, 20, { align: 'center' })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(14)
      doc.setTextColor(17, 45, 78)
      doc.text('Applications Report', pageWidth / 2, 29, { align: 'center' })

      const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      doc.setFontSize(10)
      doc.setTextColor(63, 114, 175)
      doc.text(`Generated: ${dateStr}`, pageWidth / 2, 36, { align: 'center' })

      if (statusFilter || search) {
        const parts: string[] = []
        if (statusFilter) parts.push(`Status: ${statusFilter}`)
        if (search) parts.push(`Search: "${search}"`)
        doc.text(`Filter: ${parts.join(' | ')}`, pageWidth / 2, 42, { align: 'center' })
      }

      const rows = all.data.map((app, i) => [
        String(i + 1),
        app.candidateName || '-',
        app.email || '-',
        app.status,
        app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '-',
      ])

      autoTable(doc, {
        startY: statusFilter || search ? 48 : 44,
        head: [['#', 'Name', 'Email', 'Status', 'Submitted']],
        body: rows,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [63, 114, 175], textColor: [249, 247, 247], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [249, 247, 247] },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          3: { cellWidth: 28, halign: 'center' },
          4: { cellWidth: 28, halign: 'center' },
        },
      })

      const finalY = (doc as any).lastAutoTable?.finalY || 50
      doc.setFontSize(10)
      doc.setTextColor(63, 114, 175)
      doc.text(`Total: ${all.total} applications`, pageWidth / 2, finalY + 10, { align: 'center' })

      const filename = `devorbit-applications-${new Date().toISOString().slice(0, 10)}.pdf`
      doc.save(filename)
    } catch (err) {
      alert('Failed to download PDF: ' + (err as Error).message)
    } finally {
      setDownloading(false)
    }
  }, [search, statusFilter])

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Applications" />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-6 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('applications')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'applications'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Applications
          </button>
          <button
            onClick={() => setActiveTab('send-message')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'send-message'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Send Message
          </button>
        </div>

        {/* Applicant ID Info Section */}
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center text-primary-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800">Auto-Generated Applicant IDs</p>
              <p className="text-xs text-slate-500">
                Each applicant receives a unique ID (<strong>APR-XXXXXX</strong>). Next available: <strong className="text-primary-600">{nextApplicantId || '...'}</strong>
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Total: <strong>{total}</strong> applicants</p>
            <p className="text-xs text-slate-400">With ID: <strong>{applications.filter(a => a.applicantId).length}</strong></p>
          </div>
        </div>

        {activeTab === 'applications' && (
          <>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <input
                type="text"
                placeholder="Search by name or email..."
                className="input-field flex-1"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
              />
              <select
                className="input-field w-44"
                value={statusFilter}
                onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="REVIEWING">Reviewing</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="REJECTED">Rejected</option>
              </select>
              <button
                onClick={downloadPdf}
                disabled={downloading}
                className="btn-primary text-sm !py-2 !px-4 whitespace-nowrap"
              >
                {downloading ? 'Downloading...' : 'Download PDF'}
              </button>
            </div>

            {/* Table */}
            <div className="card overflow-hidden !p-0">
              {loading ? (
                <div className="p-12 text-center text-slate-400">Loading...</div>
              ) : applications.length === 0 ? (
                <div className="p-12 text-center text-slate-400">No applications found</div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="w-12 px-4 py-3">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Applicant ID</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Name</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Email</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Status</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Submitted</th>
                      <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.map(app => (
                      <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                        <td className="w-12 px-4 py-3">
                          <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            checked={selectedIds.has(app.id)}
                            onChange={() => toggleSelect(app.id)}
                          />
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-primary-600 font-medium">{app.applicantId || <span className="text-slate-300">—</span>}</td>
                        <td className="px-4 py-3 text-sm font-medium text-slate-900">{app.candidateName || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-500">{app.email || '-'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[app.status as ApplicationStatus] || STATUS_COLORS.PENDING}`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '-'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link to={`/admin/applications/${app.id}`} className="btn-ghost text-xs">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <span className="text-sm text-slate-500">Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm !py-2 !px-4">Previous</button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm !py-2 !px-4">Next</button>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'send-message' && (
          <>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <input
                type="text"
                placeholder="Search by name or email..."
                className="input-field flex-1"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
              />
              <select
                className="input-field w-44"
                value={statusFilter}
                onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="REVIEWING">Reviewing</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="REJECTED">Rejected</option>
              </select>
              <button
                onClick={handleOpenModal}
                disabled={sendingMessages}
                className="btn-primary text-sm !py-2 !px-4 whitespace-nowrap"
              >
                {sendingMessages ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </span>
                ) : (
                  'Send Message'
                )}
              </button>
              {selectedIds.size > 0 && (
                <span className="inline-flex items-center text-sm text-slate-500 whitespace-nowrap">
                  {selectedIds.size} selected
                </span>
              )}
            </div>

            {/* Table */}
            <div className="card overflow-hidden !p-0">
              {loading ? (
                <div className="p-12 text-center text-slate-400">Loading...</div>
              ) : filteredForMassage.length === 0 ? (
                <div className="p-12 text-center text-slate-400">No applicants found matching your criteria.</div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="w-12 px-4 py-3">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Applicant ID</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Name</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Email</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Status</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Submitted</th>
                      <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredForMassage.map(app => (
                      <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                        <td className="w-12 px-4 py-3">
                          <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            checked={selectedIds.has(app.id)}
                            onChange={() => toggleSelect(app.id)}
                          />
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-primary-600 font-medium">{app.applicantId || <span className="text-slate-300">—</span>}</td>
                        <td className="px-4 py-3 text-sm font-medium text-slate-900">{app.candidateName || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-500">{app.email || '-'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[app.status as ApplicationStatus] || STATUS_COLORS.PENDING}`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '-'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link to={`/admin/applications/${app.id}`} className="btn-ghost text-xs">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <span className="text-sm text-slate-500">Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm !py-2 !px-4">Previous</button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm !py-2 !px-4">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Message Type Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 overflow-y-auto py-12" onClick={() => setShowMessageModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-xl mx-4 my-auto" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Send Message</h3>
            <p className="text-sm text-slate-500 mb-4">
              Sending to <strong>{selectedIds.size}</strong> applicant(s). All fields marked * are required.
            </p>

            {/* Message Type Selection */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Message Type *</label>
              <div className="space-y-2">
                {([
                  { value: 'selection', label: 'Selection Update', desc: 'Inform applicants they are shortlisted for the next round.' },
                  { value: 'approved', label: 'Approved', desc: 'Notify applicants of final approval.' },
                  { value: 'rejection', label: 'Rejection', desc: 'Send a polite rejection notice.' },
                  { value: 'custom', label: 'Custom Message', desc: 'Write your own message.' },
                ] as const).map(opt => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      messageType === opt.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="messageType"
                      className="mt-0.5 w-4 h-4 text-primary-600 focus:ring-primary-500"
                      checked={messageType === opt.value}
                      onChange={() => { setMessageType(opt.value as typeof messageType); setShowPreview(false) }}
                    />
                    <div>
                      <div className="text-sm font-medium text-slate-900">{opt.label}</div>
                      <div className="text-xs text-slate-500">{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Custom Message Fields */}
            {messageType === 'custom' && (
              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Custom Subject</label>
                  <input
                    type="text"
                    className="input-field w-full"
                    placeholder="Enter email subject..."
                    value={customSubject}
                    onChange={e => setCustomSubject(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Message Body *</label>
                  <textarea
                    className="input-field w-full"
                    rows={4}
                    placeholder="Type your message here..."
                    value={customText}
                    onChange={e => setCustomText(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Reason Field */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Reason for Sending *</label>
              <textarea
                className="input-field w-full"
                rows={2}
                placeholder="Why is this message being sent? (e.g., Interview feedback, status update)"
                value={reason}
                onChange={e => setReason(e.target.value)}
              />
              <p className="text-xs text-slate-400 mt-1">This will appear in the email details table.</p>
            </div>

            {/* Preview Toggle */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium border-0 bg-transparent cursor-pointer flex items-center gap-1"
              >
                <span>{showPreview ? '▼' : '▶'}</span>
                <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
              </button>
            </div>

            {/* Preview Section */}
            {showPreview && (
              <div className="mb-4 border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">EMAIL PREVIEW</span>
                  <span className="text-xs text-slate-400">Sample using first selected applicant</span>
                </div>
                <div className="p-0" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  <div
                    className="email-preview-content"
                    dangerouslySetInnerHTML={{
                      __html: (() => {
                        const first = applications.find(a => selectedIds.has(a.id))
                        const sampleName = first?.candidateName || 'Sample Recipient'
                        const sampleId = first?.applicantId || first?.id || 'APR-000001'
                        const now = new Date()
                        const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                        const templates: Record<string, { subject: string; body: string }> = {
                          selection: { subject: 'Selection Update – Shortlisted', body: 'Congratulations. We are pleased to inform you that you have been shortlisted for the next stage of our evaluation process. Further instructions will be communicated shortly.' },
                          approved: { subject: 'Congratulations – Application Approved', body: 'Congratulations. Your application/process has been successfully approved. We appreciate your efforts and look forward to your continued association with the organization.' },
                          rejection: { subject: 'Application Update – Status', body: 'Thank you for your interest and participation. After careful review, we regret to inform you that your application was not selected at this time. We encourage you to apply again in the future.' },
                          custom: { subject: customSubject || 'Message from DevOrbit', body: customText || '[Message body]' },
                        }
                        const tpl = templates[messageType] || templates.custom
                        const msgLabel: Record<string, string> = { selection: 'Selection Update', approved: 'Approved', rejection: 'Rejection', custom: 'Custom Message' }

                        const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')

                        return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>body{margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f1f5f9}table{border-collapse:collapse}</style></head><body>
<div style="max-width:600px;margin:20px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1)">
  <div style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:35px 40px;text-align:center">
    <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700">DevOrbit</h1>
    <p style="color:#bfdbfe;margin:4px 0 0;font-size:14px">Innovation &amp; Excellence</p>
  </div>
  <div style="padding:40px">
    <p style="color:#94a3b8;font-size:13px;margin:0 0 20px">${dateStr} at ${timeStr}</p>
    <h2 style="color:#0f172a;font-size:20px;margin:0 0 20px;padding-bottom:12px;border-bottom:2px solid #e2e8f0">${esc(tpl.subject)}</h2>
    <p style="color:#334155;font-size:15px;line-height:1.6">Dear <strong>${esc(sampleName)}</strong>,</p>
    <p style="color:#475569;font-size:14px;line-height:1.6">This message is regarding your application/employment record.</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;background:#f8fafc;border-radius:8px;overflow:hidden">
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600;width:120px">Name</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${esc(sampleName)}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600">Applicant ID</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${esc(sampleId)}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600">Message Type</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${msgLabel[messageType] || messageType}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600">Reason</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${reason ? esc(reason) : 'N/A'}</td></tr>
      <tr><td style="padding:12px 16px;color:#64748b;font-size:13px;font-weight:600">Date</td>
          <td style="padding:12px 16px;color:#0f172a;font-size:14px">${dateStr}</td></tr>
    </table>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
    <p style="color:#334155;font-size:15px;line-height:1.7">${esc(tpl.body)}</p>
  </div>
  <div style="background:#f8fafc;padding:30px 40px;text-align:center;border-top:1px solid #e2e8f0">
    <p style="color:#0f172a;font-weight:600;margin:0 0 4px;font-size:15px">HR Department</p>
    <p style="color:#64748b;font-size:13px;margin:2px 0">DevOrbit</p>
    <p style="color:#3b82f6;font-size:13px;margin:2px 0">contact@devorbit.com</p>
    <p style="color:#94a3b8;font-size:11px;margin:12px 0 0">This is an automated message from the DevOrbit administration system.</p>
  </div>
</div>
</body></html>`
                      })()
                    }}
                  />
                </div>
              </div>
            )}

            {/* Recipients Summary */}
            <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-1">Recipients ({selectedIds.size})</p>
              <div className="max-h-24 overflow-y-auto text-xs text-slate-600 space-y-1">
                {applications.filter(a => selectedIds.has(a.id)).map(a => (
                  <div key={a.id} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-400 shrink-0" />
                    <span>{a.candidateName || 'Unknown'} &lt;{a.email || 'no email'}&gt;</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end border-t border-slate-200 pt-4">
              <button
                onClick={() => setShowMessageModal(false)}
                disabled={sendingMessages}
                className="btn-secondary text-sm !py-2 !px-4"
              >
                Cancel
              </button>
              <button
                onClick={confirmSend}
                disabled={sendingMessages || (messageType === 'custom' && !customText.trim()) || !reason.trim()}
                className="btn-primary text-sm !py-2 !px-4"
              >
                {sendingMessages ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </span>
                ) : (
                  'Send Message'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 bg-slate-900 text-white px-4 py-3 rounded-xl text-sm shadow-lg animate-fade-in z-50">
          {toast}
        </div>
      )}
    </div>
  )
}

function AdminHeader({ title: _title }: { title: string }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/admin" className="flex items-center gap-3">
            <img src="/logo.png" className="w-8 h-8" alt="DevOrbit" />
            <span className="font-display font-semibold text-lg text-slate-900">Applications Admin</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link to="/admin/form-builder" className="btn-ghost text-sm">Form Builder</Link>
            <Link to="/admin/applications" className="btn-ghost text-sm">Applications</Link>
          </nav>
        </div>
        <button
          onClick={() => { api.clearToken(); window.location.href = '/login' }}
          className="btn-ghost text-sm"
        >
          Logout
        </button>
      </div>
    </header>
  )
}

export { AdminHeader }
