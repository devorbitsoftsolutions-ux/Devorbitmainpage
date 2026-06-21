import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useMyCertificate, useDownloadCertificate, useBuyCertificate } from '../../hooks/useCertificate'
import { Award, Download, Linkedin, Lock, Loader2, ExternalLink, CheckCircle, XCircle, CreditCard, FileText, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'

export default function EarnCertificate({ activeCourseId }) {
  const { user } = useAuth()
  const { data, isLoading, refetch } = useMyCertificate(activeCourseId)
  const downloadMutation = useDownloadCertificate()
  const buyMutation = useBuyCertificate()
  const [downloading, setDownloading] = useState(false)
  const [buying, setBuying] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('paid') === 'true' && params.get('courseId')) {
      refetch()
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [refetch])

  const cert = data?.certificate
  const isEligible = cert?.eligibilityStatus === 'eligible'
  const isIssued = cert?.eligibilityStatus === 'issued'
  const isNotEligible = !cert || cert?.eligibilityStatus === 'not_eligible'
  const canDownload = isIssued || (isEligible && cert?.pdfUrl)

  const handleDownload = async () => {
    if (!activeCourseId) return toast.error('Select a course first')
    setDownloading(true)
    try {
      const res = await downloadMutation.mutateAsync(activeCourseId)
      const blob = new Blob([res], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `certificate-${cert?.certId || 'completion'}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Certificate downloaded')
      refetch()
    } catch {
      toast.error('Download failed. Try generating a new certificate.')
    } finally {
      setDownloading(false)
    }
  }

  const handleBuy = async () => {
    if (!activeCourseId) return toast.error('Select a course first')
    setBuying(true)
    try {
      const res = await buyMutation.mutateAsync(activeCourseId)
      if (res.url) {
        window.location.href = res.url
      } else {
        toast.success('Certificate purchased successfully!')
        refetch()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Purchase failed')
    } finally {
      setBuying(false)
    }
  }

  const handleGenerateAndDownload = async () => {
    if (!activeCourseId) return toast.error('Select a course first')
    setDownloading(true)
    try {
      const res = await downloadMutation.mutateAsync(activeCourseId)
      const blob = new Blob([res], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `certificate-${cert?.certId || 'completion'}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Certificate generated and downloaded')
      refetch()
    } catch {
      toast.error('Failed to generate certificate')
    } finally {
      setDownloading(false)
    }
  }

  const linkedinUrl = isIssued
    ? `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(data?.courseName || 'Course')}&organizationName=DevOrbit&issueYear=${cert?.issuedAt ? new Date(cert.issuedAt).getFullYear() : new Date().getFullYear()}&issueMonth=${cert?.issuedAt ? new Date(cert.issuedAt).getMonth() + 1 : new Date().getMonth() + 1}&certUrl=${encodeURIComponent(window.location.origin + '/verify/' + (cert?.certId || ''))}&certId=${cert?.certId || ''}`
    : null

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  const statusBadge = (() => {
    if (isIssued) return { label: 'Certificate Issued', color: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400 border-green-200 dark:border-green-800', icon: CheckCircle }
    if (isEligible) return { label: 'Eligible', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-800', icon: ShieldCheck }
    return { label: 'Not Eligible', color: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700', icon: XCircle }
  })()
  const StatusIcon = statusBadge.icon

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto text-center py-16">
        <Loader2 size={32} className="animate-spin mx-auto text-brand-600" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
            <Award size={22} className="text-brand-600" />
            Earn Certificate
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">Track your certificate progress and download your credential</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border ${statusBadge.color}`}>
          <StatusIcon size={14} />
          {statusBadge.label}
        </span>
      </div>

      {/* Certificate Preview Card */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
        <div className="relative">
          <div className={`p-8 lg:p-12 text-center transition-all ${isNotEligible ? 'opacity-40' : ''}`}>
            {/* Certificate Preview */}
            <div className="max-w-lg mx-auto">
              <div className={`bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-8 border-double border-gray-300 dark:border-gray-600 rounded-lg p-6 lg:p-8 shadow-inner ${isNotEligible ? 'blur-sm' : ''}`}>
                <div className="text-xs uppercase tracking-widest text-gray-400 mb-1 font-bold">DevOrbit</div>
                <div className="text-3xl text-brand-600 mb-1">&#127891;</div>
                <h3 className="text-lg font-serif font-bold text-gray-800 dark:text-gray-100 mb-1">Certificate of Completion</h3>
                <div className="w-12 h-0.5 bg-brand-500 mx-auto mb-3 rounded-full" />
                <p className="text-xl font-bold text-gray-900 dark:text-white mb-1">{user?.name}</p>
                <p className="text-xs text-gray-500 mb-3">{data?.courseName || 'Course'}</p>
                <div className="flex items-center justify-center gap-3 text-[10px] text-gray-400">
                  <span>Mentor: {data?.mentorName || 'Mentor'}</span>
                  <span className="w-0.5 h-0.5 rounded-full bg-gray-300" />
                  <span>Issued: {cert?.issuedAt ? new Date(cert.issuedAt).toLocaleDateString() : '—'}</span>
                </div>
                {cert?.certId && (
                  <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px] font-mono text-gray-400">
                    ID: {cert.certId}
                  </div>
                )}
              </div>
            </div>

            {/* Certificate Fields */}
            {isIssued && cert && (
              <div className="mt-6 max-w-md mx-auto space-y-2 text-left">
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-gray-400">Certificate ID</span>
                      <p className="font-mono text-xs font-medium dark:text-gray-200 mt-0.5">{cert.certId}</p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-gray-400">Issue Date</span>
                      <p className="text-xs font-medium dark:text-gray-200 mt-0.5">
                        {cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions Row */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {isNotEligible ? (
          <>
            <div className="text-center px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 max-w-md">
              <Lock size={20} className="mx-auto mb-2 text-gray-400" />
              <p className="text-sm text-gray-600 dark:text-gray-400">
                You are not currently eligible to receive a certificate for this course.
              </p>
            </div>
            <div className="w-full text-center">
              <button
                onClick={handleBuy}
                disabled={buying}
                className="px-8 py-3 bg-brand-600 text-white font-bold rounded-lg hover:bg-brand-700 transition-colors active:scale-95 disabled:opacity-50 inline-flex items-center gap-2"
              >
                {buying ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
                {buying ? 'Processing...' : 'Buy Certificate ($9.99)'}
              </button>
              <p className="text-xs text-gray-400 mt-2">Purchase your certificate if your mentor has not granted eligibility</p>
            </div>
          </>
        ) : isEligible && !isIssued ? (
          <>
            <button
              onClick={handleGenerateAndDownload}
              disabled={downloading}
              className="px-6 py-2.5 bg-gray-800 dark:bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors active:scale-95 disabled:opacity-50 flex items-center gap-2"
            >
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? 'Generating...' : 'Download Certificate'}
            </button>
            <p className="text-xs text-gray-400 w-full text-center">Your mentor has granted certificate eligibility. Download to generate your certificate.</p>
          </>
        ) : (
          <>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="px-6 py-2.5 bg-gray-800 dark:bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors active:scale-95 disabled:opacity-50 flex items-center gap-2"
            >
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? 'Downloading...' : 'Download Certificate'}
            </button>
            <button
              onClick={() => linkedinUrl && window.open(linkedinUrl, '_blank')}
              className="px-6 py-2.5 bg-blue-700 text-white rounded-lg font-medium hover:bg-blue-800 transition-colors active:scale-95 flex items-center gap-2"
            >
              <Linkedin size={16} /> Add to LinkedIn
            </button>
            {cert?.verificationUrl && (
              <button
                onClick={() => window.open(cert.verificationUrl, '_blank')}
                className="px-6 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors active:scale-95 flex items-center gap-2"
              >
                <ExternalLink size={16} /> Verify Certificate
              </button>
            )}
          </>
        )}
      </div>

      {/* Verification notice */}
      {(isIssued || isEligible) && cert?.certId && (
        <div className="text-center">
          <p className="text-xs text-gray-400">
            This certificate can be verified at <span className="font-mono text-brand-600">{window.location.origin}/verify/{cert.certId}</span>
          </p>
        </div>
      )}
    </div>
  )
}
