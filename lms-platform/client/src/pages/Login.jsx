import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { GraduationCap, User, ShieldCheck, ArrowLeft, Eye, EyeOff, Key, Lock, Smartphone, Mail, CheckCircle, RefreshCw } from 'lucide-react'
import { authAPI } from '../api'

export default function Login() {
  const [selectedRole, setSelectedRole] = useState(null)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Recovery state
  const [showRecovery, setShowRecovery] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState(1) // 1=enter ID, 2=OTP, 3=new password, 4=success
  const [recIdentifier, setRecIdentifier] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpMethod, setOtpMethod] = useState('')
  const [otpMessage, setOtpMessage] = useState('')
  const [recoveryToken, setRecoveryToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const { loginWithId } = useAuth()

  const isIntern = selectedRole === 'intern'
  const role = isIntern
    ? { label: 'Intern', icon: User, gradient: 'from-blue-500 to-cyan-500', shadow: 'shadow-blue-500/20', idLabel: 'User ID', idPlaceholder: 'e.g. INT7K4M9X', desc: 'Access courses, track progress, submit assignments', expectedRole: 'intern' }
    : { label: 'Mentor', icon: ShieldCheck, gradient: 'from-emerald-500 to-teal-500', shadow: 'shadow-emerald-500/20', idLabel: 'User ID', idPlaceholder: 'e.g. MEN3Q8L2Z', desc: 'Manage batches, review work, guide interns', expectedRole: 'mentor' }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await loginWithId(identifier, password, role.expectedRole)
    } catch (err) {
      const msg = err?.response?.data?.message || 'Invalid User ID or Password. Please try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  // --- Recovery Flow ---
  const startRecovery = () => {
    setShowRecovery(true)
    setRecoveryStep(1)
    setRecIdentifier('')
    setOtpCode('')
    setOtpMethod('')
    setOtpMessage('')
    setRecoveryToken('')
    setNewPassword('')
    setConfirmPassword('')
    setError('')
  }

  const handleRequestOtp = async (e) => {
    e.preventDefault()
    if (!recIdentifier.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await authAPI.requestOtp({ identifier: recIdentifier.trim(), role: selectedRole })
      setOtpMethod(res.data.method)
      setOtpMessage(res.data.message)
      setRecoveryStep(2)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send verification code')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!otpCode.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await authAPI.verifyOtp({ identifier: recIdentifier.trim(), code: otpCode.trim(), role: selectedRole })
      setRecoveryToken(res.data.recoveryToken)
      setRecoveryStep(3)
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError('')
    try {
      await authAPI.resetPassword({ recoveryToken, newPassword })
      setRecoveryStep(4)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password')
    } finally {
      setLoading(false)
    }
  }

  // ---------- Selection screen ----------
  if (!selectedRole) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 50%, var(--color-bg-tertiary) 100%)' }}>
        <div className="gradient-orb gradient-orb-1" />
        <div className="gradient-orb gradient-orb-2" />
        <div className="gradient-orb gradient-orb-3" style={{ width: '200px', height: '200px', top: '60%', left: '70%' }} />

        <div className="w-full max-w-lg relative z-10">
          <div className="text-center mb-10 reveal visible">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'linear-gradient(135deg, var(--color-accent) 0%, #7c3aed 100%)', boxShadow: '0 8px 32px var(--color-accent-glow)' }}>
              <GraduationCap size={28} className="text-white" />
            </div>
            <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>LMS Portal</h1>
            <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>Choose your role to continue</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <RoleCard
              icon={User}
              label="Intern"
              gradient="from-blue-500 to-cyan-500"
              shadow="shadow-blue-500/20"
              desc="Access courses, track progress, submit assignments"
              hoverColor="text-blue-600 dark:text-blue-400"
              onSelect={() => { setSelectedRole('intern'); setIdentifier(''); setPassword('') }}
            />
            <RoleCard
              icon={ShieldCheck}
              label="Mentor"
              gradient="from-emerald-500 to-teal-500"
              shadow="shadow-emerald-500/20"
              desc="Manage batches, review work, guide interns"
              hoverColor="text-emerald-600 dark:text-emerald-400"
              onSelect={() => { setSelectedRole('mentor'); setIdentifier(''); setPassword('') }}
            />
          </div>
        </div>
      </div>
    )
  }

  // ---------- Recovery flow ----------
  if (showRecovery) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 50%, var(--color-bg-tertiary) 100%)' }}>
        <div className="gradient-orb gradient-orb-1" />
        <div className="gradient-orb gradient-orb-2" />
        <div className="w-full max-w-sm relative z-10">

          {recoveryStep === 1 && (
            <>
              <div className="text-center mb-8">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${role.gradient} flex items-center justify-center mx-auto mb-4 shadow-lg ${role.shadow}`}>
                  <Lock size={28} className="text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Recover Password</h1>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Enter your User ID to receive a verification code</p>
              </div>

              <form onSubmit={handleRequestOtp} className="rounded-2xl p-6 space-y-4 glass" style={{ boxShadow: 'var(--elevation-3)' }}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{role.idLabel}</label>
                  <input
                    type="text"
                    required
                    value={recIdentifier}
                    onChange={(e) => setRecIdentifier(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 outline-none text-sm transition-shadow focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={role.idPlaceholder}
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">{error}</div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-medium rounded-xl hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-blue-500/20"
                >
                  {loading ? 'Sending...' : 'Send Verification Code'}
                </button>
              </form>
            </>
          )}

          {recoveryStep === 2 && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20">
                  {otpMethod === 'WHATSAPP' ? <Smartphone size={28} className="text-white" /> : <Mail size={28} className="text-white" />}
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verify Identity</h1>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{otpMessage}</p>
              </div>

              <form onSubmit={handleVerifyOtp} className="rounded-2xl p-6 space-y-4 glass" style={{ boxShadow: 'var(--elevation-3)' }}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">6-Digit Verification Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 outline-none text-2xl tracking-[0.5em] font-mono text-center transition-shadow focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="000000"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">{error}</div>
                )}

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium rounded-xl hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-amber-500/20"
                >
                  {loading ? 'Verifying...' : 'Verify Code'}
                </button>

                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="w-full text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 bg-transparent border-0 cursor-pointer flex items-center justify-center gap-1"
                >
                  <RefreshCw size={12} /> Resend code
                </button>
              </form>
            </>
          )}

          {recoveryStep === 3 && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
                  <Key size={28} className="text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create New Password</h1>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Must be at least 6 characters</p>
              </div>

              <form onSubmit={handleResetPassword} className="rounded-2xl p-6 space-y-4 glass" style={{ boxShadow: 'var(--elevation-3)' }}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">New Password</label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2.5 pr-10 border border-gray-300 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 outline-none text-sm transition-shadow focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter new password"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Confirm Password</label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2.5 pr-10 border border-gray-300 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 outline-none text-sm transition-shadow focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Re-enter your password"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">{error}</div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-medium rounded-xl hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-blue-500/20"
                >
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </>
          )}

          {recoveryStep === 4 && (
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/20">
                <CheckCircle size={40} className="text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Password Updated!</h1>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-8">
                Your password has been successfully updated. Please log in using your new password.
              </p>
              <button
                onClick={() => { setShowRecovery(false); setIdentifier(recIdentifier); setPassword(''); setShowPass(false) }}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-medium rounded-xl hover:opacity-90 transition-all shadow-lg shadow-blue-500/20 cursor-pointer border-0"
              >
                Go to Login
              </button>
            </div>
          )}

          {recoveryStep < 4 && (
            <button
              onClick={() => setShowRecovery(false)}
              className="mt-6 flex items-center justify-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors mx-auto cursor-pointer border-0 bg-transparent"
            >
              <ArrowLeft size={14} />
              Back to login
            </button>
          )}
        </div>
      </div>
    )
  }

  // ---------- Login form ----------
  const Icon = role.icon
  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 50%, var(--color-bg-tertiary) 100%)' }}>
      <div className="gradient-orb gradient-orb-1" />
      <div className="gradient-orb gradient-orb-2" />

      <div className="w-full max-w-sm relative z-10">
        <div className="text-center mb-8 reveal visible">
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${role.gradient} flex items-center justify-center mx-auto mb-4 shadow-lg ${role.shadow}`}
            style={{ boxShadow: `0 8px 32px ${role.shadow === 'shadow-emerald-500/20' ? 'rgba(16,185,129,0.25)' : 'rgba(59,130,246,0.25)'}` }}>
            <Icon size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{role.label} Login</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Enter your User ID and Password</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl p-6 space-y-4 glass" style={{ boxShadow: 'var(--elevation-3)' }}>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{role.idLabel}</label>
            <div className="relative">
              <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
                className={`w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 outline-none text-sm transition-shadow ${isIntern ? 'focus:ring-2 focus:ring-blue-500' : 'focus:ring-2 focus:ring-emerald-500'} focus:border-transparent`}
                placeholder={role.idPlaceholder}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-3 py-2.5 pr-10 border border-gray-300 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 outline-none text-sm transition-shadow ${isIntern ? 'focus:ring-2 focus:ring-blue-500' : 'focus:ring-2 focus:ring-emerald-500'} focus:border-transparent`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer border-0 bg-transparent"
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 bg-gradient-to-r ${role.gradient} text-white font-medium rounded-xl hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg ${role.shadow}`}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={startRecovery}
              className="text-xs text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors bg-transparent border-0 cursor-pointer"
            >
              Recover Password
            </button>
          </div>
        </form>

        <button
          onClick={() => { setSelectedRole(null); setIdentifier(''); setPassword('') }}
          className="mt-6 flex items-center justify-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors mx-auto cursor-pointer border-0 bg-transparent"
        >
          <ArrowLeft size={14} />
          Back to role selection
        </button>
      </div>
    </div>
  )
}

function RoleCard({ icon: Icon, label, gradient, shadow, desc, hoverColor, onSelect }) {
  return (
    <button
      onClick={onSelect}
      className="group relative rounded-2xl p-6 text-left transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer glass card-lift"
    >
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110`}
        style={{ boxShadow: `0 8px 24px ${shadow === 'shadow-emerald-500/20' ? 'rgba(16,185,129,0.25)' : 'rgba(59,130,246,0.25)'}` }}>
        <Icon size={22} className="text-white" />
      </div>
      <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{label}</h3>
      <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
      <div className={`mt-4 text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity ${hoverColor}`}>
        Click to sign in →
      </div>
    </button>
  )
}
