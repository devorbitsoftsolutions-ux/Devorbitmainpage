import { useParams } from 'react-router-dom'
import { useVerifyCertificate } from '../hooks/useCertificate'
import { Award, CheckCircle, XCircle, Loader2, ShieldCheck } from 'lucide-react'

export default function CertificateVerify() {
  const { certId } = useParams()
  const { data, isLoading, error } = useVerifyCertificate(certId)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">&#127891;</div>
          <h1 className="text-xl font-bold dark:text-white">Certificate Verification</h1>
          <p className="text-sm text-gray-500">Verify the authenticity of a DevOrbit certificate</p>
        </div>

        {isLoading ? (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-8 text-center shadow-sm">
            <Loader2 size={28} className="animate-spin mx-auto text-brand-600" />
            <p className="text-sm text-gray-400 mt-3">Verifying certificate...</p>
          </div>
        ) : error || !data ? (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-red-200 dark:border-red-800 p-8 text-center shadow-sm">
            <XCircle size={40} className="mx-auto text-red-500 mb-3" />
            <h2 className="text-lg font-bold dark:text-white mb-1">Invalid Certificate</h2>
            <p className="text-sm text-gray-500">This certificate could not be verified. The ID may be incorrect or the certificate does not exist.</p>
          </div>
        ) : (
          <div className={`rounded-xl border p-8 shadow-sm text-center ${
            data.valid
              ? 'bg-white dark:bg-gray-900 border-green-200 dark:border-green-800'
              : 'bg-white dark:bg-gray-900 border-red-200 dark:border-red-800'
          }`}>
            {data.valid ? (
              <>
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-4">
                  <ShieldCheck size={32} className="text-green-600" />
                </div>
                <h2 className="text-lg font-bold text-green-700 dark:text-green-400 mb-1">Valid Certificate</h2>
                <p className="text-xs text-gray-400 mb-4">This certificate has been verified as authentic</p>

                <div className="space-y-3 text-left bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Certificate Holder</span>
                    <span className="text-sm font-medium dark:text-gray-200">{data.holderName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Course</span>
                    <span className="text-sm font-medium dark:text-gray-200">{data.courseName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Mentor</span>
                    <span className="text-sm font-medium dark:text-gray-200">{data.mentorName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Completion Date</span>
                    <span className="text-sm font-medium dark:text-gray-200">
                      {data.completionDate ? new Date(data.completionDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Status</span>
                    <span className="text-sm font-medium text-green-600">{data.certificateStatus}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Issuing Organization</span>
                    <span className="text-sm font-medium dark:text-gray-200">{data.issuingOrganization}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-400">Certificate ID</span>
                    <span className="text-sm font-mono font-medium text-brand-600">{data.certId}</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <XCircle size={40} className="mx-auto text-red-500 mb-3" />
                <h2 className="text-lg font-bold text-red-700 dark:text-red-400 mb-1">Invalid Certificate</h2>
                <p className="text-sm text-gray-500">This certificate is not valid or has been revoked.</p>
              </>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-gray-400">
            Powered by <span className="font-bold text-brand-600">DevOrbit</span>
          </p>
        </div>
      </div>
    </div>
  )
}
