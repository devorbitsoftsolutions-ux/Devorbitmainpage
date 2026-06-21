import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { mentorAPI, certificateAPI } from '../../api'
import { getSocket } from '../../utils/socket'
import {
  Users, Search, CheckCircle, XCircle, AlertTriangle,
  RotateCcw, Trash2, Loader2,
  ShieldCheck, ShieldOff, Clock, Award,
} from 'lucide-react'

const statusColors = {
  approved: 'text-green-700 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
  active: 'text-green-700 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
  applied: 'text-blue-700 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
  suspended: 'text-amber-700 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
  removed: 'text-red-700 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
}

const certStatusColors = {
  issued: 'text-green-700 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
  eligible: 'text-blue-700 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
  not_eligible: 'text-gray-500 bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700',
}

export default function InternManagement({ courseId }) {
  const [interns, setInterns] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [actionLoading, setActionLoading] = useState(null)

  const fetchInterns = useCallback(async () => {
    if (!courseId) return
    setLoading(true)
    try {
      const res = search.trim()
        ? await mentorAPI.searchInterns(courseId, search)
        : await mentorAPI.getInterns(courseId)
      setInterns(res.data)
    } catch (err) {
      toast.error('Failed to load interns')
    } finally {
      setLoading(false)
    }
  }, [courseId, search])

  useEffect(() => {
    fetchInterns()
  }, [fetchInterns])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const refresh = () => fetchInterns()
    const onSync = (data) => {
      if (data.type === 'deletion-rejected') {
        toast('Deletion request was rejected by admin', { icon: 'ℹ️' })
      }
      fetchInterns()
    }
    socket.on('enrollment-sync', onSync)
    return () => socket.off('enrollment-sync', onSync)
  }, [fetchInterns])

  const handleAction = async (enrollmentId, action, actionFn) => {
    setActionLoading(`${action}:${enrollmentId}`)
    try {
      const res = await actionFn(enrollmentId)
      if (res.data?.pending) {
        toast.success('Deletion request sent for admin approval')
      } else {
        toast.success(`Intern ${action} successful`)
      }
      fetchInterns()
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} intern`)
    } finally {
      setActionLoading(null)
    }
  }

  const handleCertAction = async (enrollmentId, action, actionFn) => {
    setActionLoading(`${action}:${enrollmentId}`)
    try {
      await actionFn(enrollmentId)
      toast.success(`Certificate ${action} successful`)
      fetchInterns()
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action}`)
    } finally {
      setActionLoading(null)
    }
  }

  const filtered = search.trim() ? interns : interns

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
            <Users size={20} className="text-brand-600" />
            Manage Your Interns
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage approved interns, control course access, certificate eligibility, and enrollment status.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Intern ID"
          className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-gray-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Users size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">No interns found</p>
            <p className="text-sm mt-1">
              {search ? 'No interns match your search' : 'No interns are currently enrolled in this course.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Intern ID</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Name</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Email</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Course Access</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Certificate Access</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Enrolled</th>
                  <th className="text-right px-3 py-3 font-semibold text-gray-600 dark:text-gray-400 text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map((intern) => {
                  const isApproved = intern.status === 'approved'
                  const isSuspended = intern.status === 'suspended'
                  const isRemoved = intern.status === 'removed'
                  const certStatus = intern.certificate?.eligibilityStatus || 'not_eligible'
                  const isCertIssued = certStatus === 'issued'
                  const isCertEligible = certStatus === 'eligible'
                  const isCertNotEligible = certStatus === 'not_eligible'

                  const courseLoading = actionLoading?.includes(intern.id) && !actionLoading?.includes('cert:')
                  const certLoading = actionLoading?.includes('cert:') && actionLoading?.includes(intern.id)

                  return (
                    <tr key={intern.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-3 py-3">
                        <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/20 px-2 py-0.5 rounded">
                          {intern.internId || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-medium dark:text-gray-200">{intern.name}</td>
                      <td className="px-3 py-3 text-gray-500 dark:text-gray-400">{intern.email}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border ${statusColors[intern.status] || 'text-gray-500 bg-gray-100 border-gray-200'}`}>
                          {intern.status === 'approved' && <CheckCircle size={11} />}
                          {intern.status === 'suspended' && <AlertTriangle size={11} />}
                          {intern.status === 'removed' && <XCircle size={11} />}
                          {intern.status.charAt(0).toUpperCase() + intern.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border ${certStatusColors[certStatus] || certStatusColors.not_eligible}`}>
                          <Award size={11} />
                          {certStatus === 'issued' ? 'Certificate Issued' : certStatus === 'eligible' ? 'Eligible' : 'Not Eligible'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-400">
                        <div className="flex items-center gap-1">
                          <Clock size={11} />
                          {new Date(intern.enrolledAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex items-center justify-end gap-1 flex-wrap">
                          {/* Course Access Actions */}
                          {!isApproved && !isRemoved && (
                            <button
                              onClick={() => handleAction(intern.id, 'approved', () => mentorAPI.approveIntern(intern.id))}
                              disabled={courseLoading}
                              className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors disabled:opacity-30"
                              title="Approve Access"
                            >
                              {courseLoading ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                            </button>
                          )}
                          {isApproved && (
                            <button
                              onClick={() => handleAction(intern.id, 'suspended', () => mentorAPI.suspendIntern(intern.id))}
                              disabled={courseLoading}
                              className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors disabled:opacity-30"
                              title="Suspend Access"
                            >
                              {courseLoading ? <Loader2 size={15} className="animate-spin" /> : <ShieldOff size={15} />}
                            </button>
                          )}
                          {isSuspended && (
                            <button
                              onClick={() => handleAction(intern.id, 'reactivated', () => mentorAPI.reactivateIntern(intern.id))}
                              disabled={courseLoading}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors disabled:opacity-30"
                              title="Reactivate Access"
                            >
                              {courseLoading ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                            </button>
                          )}
                          {!isRemoved && (
                            <button
                              onClick={() => {
                                if (confirm(`Remove ${intern.name} from this course?`)) {
                                  handleAction(intern.id, 'removed', () => mentorAPI.removeIntern(intern.id))
                                }
                              }}
                              disabled={courseLoading}
                              className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-30"
                              title="Remove From Course"
                            >
                              {courseLoading ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                            </button>
                          )}

                          {/* Divider */}
                          <span className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-1" />

                          {/* Certificate Actions */}
                          {isApproved && isCertNotEligible && (
                            <button
                              onClick={() => handleCertAction(`cert:${intern.id}`, 'granted certificate eligibility', () => certificateAPI.grantEligibility(intern.id))}
                              disabled={certLoading}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors disabled:opacity-30"
                              title="Grant Certificate Eligibility"
                            >
                              {certLoading ? <Loader2 size={15} className="animate-spin" /> : <Award size={15} />}
                            </button>
                          )}
                          {isApproved && isCertEligible && (
                            <>
                              <button
                                onClick={() => handleCertAction(`cert:${intern.id}`, 'revoked certificate eligibility', () => certificateAPI.revokeEligibility(intern.id))}
                                disabled={certLoading}
                                className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors disabled:opacity-30"
                                title="Revoke Certificate Eligibility"
                              >
                                {certLoading ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
                              </button>
                              <button
                                onClick={() => handleCertAction(`cert:${intern.id}`, 'marked certificate issued', () => certificateAPI.markIssued(intern.id))}
                                disabled={certLoading}
                                className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors disabled:opacity-30"
                                title="Issue Certificate"
                              >
                                {certLoading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle size={15} />}
                              </button>
                            </>
                          )}
                          {isApproved && isCertIssued && (
                            <>
                              <button
                                onClick={() => handleCertAction(`cert:${intern.id}`, 'revoked certificate eligibility', () => certificateAPI.revokeEligibility(intern.id))}
                                disabled={certLoading}
                                className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors disabled:opacity-30"
                                title="Revoke Certificate"
                              >
                                {certLoading ? <Loader2 size={15} className="animate-spin" /> : <AlertTriangle size={15} />}
                              </button>
                              <span className="text-[10px] text-gray-400 font-mono" title={`Issued: ${intern.certificate?.issuedAt ? new Date(intern.certificate.issuedAt).toLocaleDateString() : '—'}`}>
                                {intern.certificate?.downloadedAt ? 'Downloaded' : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
