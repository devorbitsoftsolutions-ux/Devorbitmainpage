import { useState, useEffect, useCallback, useMemo } from 'react'
import { api } from '../lib/api'
import type { FormSection } from '../types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_RE = /^https?:\/\/.+\..+/
const PHONE_RE = /^[\d\s\-\+\(\)]{7,20}$/
const YEAR_RE = /^(19[5-9]\d|20[0-3]\d)$/

const STORAGE_KEY = 'devorbit_app_draft'

function validateField(question: FormSection['questions'][0], value: string, customValue?: string): string {
  const val = value.trim()

  if (question.required && !val) {
    if (question.fieldType === 'checkbox') return 'Please check this box to continue'
    return 'This field is required'
  }

  if (!val) return ''

  if (val === '__other__') {
    if (!customValue?.trim()) return 'Please specify a value'
    return ''
  }

  if (question.fieldType === 'email' && !EMAIL_RE.test(val)) return 'Please enter a valid email address'
  if (question.fieldType === 'url' && !URL_RE.test(val)) return 'Please enter a valid URL (include https://)'
  if (question.fieldType === 'tel' && !PHONE_RE.test(val)) return 'Please enter a valid phone number'

  if (question.fieldName === 'graduationYear' && !YEAR_RE.test(val)) return 'Please enter a valid year (1950-2039)'

  return ''
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200 ${className || ''}`} />
}

export default function Landing() {
  const [sections, setSections] = useState<FormSection[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640)
  const [draftRestored, setDraftRestored] = useState(false)
  const [showDraftToast, setShowDraftToast] = useState(false)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)
  const [internshipRoles, setInternshipRoles] = useState<string[]>([])

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    Promise.all([
      api.get<FormSection[]>('/applications/sections/active'),
      api.get<string[]>('/applications/internship-roles').catch(() => [] as string[]),
    ])
      .then(([sectionsData, roles]) => {
        setInternshipRoles(roles)
        if (roles.length > 0) {
          for (const section of sectionsData) {
            for (const q of section.questions) {
              if (q.fieldName === 'internshipRole' || q.fieldName === 'areaOfInterest') {
                q.options = roles
              }
            }
          }
        }
        setSections(sectionsData)
      })
      .catch(() => setError('Failed to load application form'))
      .finally(() => setLoading(false))
  }, [])

  // Draft restore
  useEffect(() => {
    if (!loading && sections.length > 0 && !draftRestored) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved) {
          const parsed = JSON.parse(saved) as { answers: Record<string, string>; customInputs: Record<string, string>; step: number }
          if (parsed.answers && Object.keys(parsed.answers).length > 0) {
            setAnswers(parsed.answers)
            setCustomInputs(parsed.customInputs || {})
            setCurrentStep(parsed.step || 0)
            setShowDraftToast(true)
          }
        }
      } catch { /* ignore corrupt data */ }
      setDraftRestored(true)
    }
  }, [loading, sections, draftRestored])

  // Draft save
  useEffect(() => {
    if (!draftRestored) return
    const timeout = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, customInputs, step: currentStep }))
    }, 500)
    return () => clearTimeout(timeout)
  }, [answers, customInputs, currentStep, draftRestored])

  const hasRoleQuestion = useMemo(() =>
    sections.some(s => s.questions.some(q =>
      q.fieldName === 'internshipRole' || q.fieldName === 'areaOfInterest'
    )),
    [sections]
  )

  const visibleSections = useMemo(() => {
    const base = sections.filter(s => s.questions.some(() => true))
    if (internshipRoles.length > 0 && !hasRoleQuestion) {
      base.push({
        id: '__internship_role__',
        title: 'Area of Interest / Internship Role',
        description: 'Select your preferred internship role',
        displayOrder: base.length,
        isActive: true,
        questions: [{
          id: '__internship_role_q__',
          sectionId: '__internship_role__',
          questionText: 'Which internship role are you interested in?',
          fieldName: 'internshipRole',
          fieldType: 'select',
          placeholder: 'Select a role',
          helpText: null,
          required: true,
          isActive: true,
          displayOrder: 0,
          options: internshipRoles,
          validationRules: null,
          createdAt: '',
          updatedAt: '',
        }],
        createdAt: '',
        updatedAt: '',
      })
    }
    return base
  }, [sections, internshipRoles, hasRoleQuestion])

  const isReviewStep = currentStep === visibleSections.length
  const currentSection = isReviewStep ? null : visibleSections[currentStep]
  const totalSteps = visibleSections.length + 1
  const isFirstStep = currentStep === 0
  const isLastFormStep = currentStep === visibleSections.length - 1
  const progressPercent = totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0

  const handleAnswer = useCallback((fieldName: string, value: string) => {
    setAnswers(prev => ({ ...prev, [fieldName]: value }))
    setErrors(prev => {
      const next = { ...prev }
      delete next[fieldName]
      return next
    })
  }, [])

  const handleCustomInput = useCallback((fieldName: string, value: string) => {
    setCustomInputs(prev => ({ ...prev, [fieldName]: value }))
  }, [])

  const resolveValue = (fieldName: string) => {
    const val = answers[fieldName] || ''
    if (val === '__other__') {
      const custom = customInputs[fieldName] || ''
      return custom ? `Other: ${custom}` : '__other__'
    }
    return val
  }

  const validateSection = (step: number): boolean => {
    const section = visibleSections[step]
    if (!section) return true

    const newErrors: Record<string, string> = {}
    for (const q of section.questions) {
      const val = answers[q.fieldName] || ''
      const custom = customInputs[q.fieldName] || ''
      const err = validateField(q, val, custom)
      if (err) newErrors[q.fieldName] = err
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return false

    return true
  }

  const handleNext = () => {
    if (!validateSection(currentStep)) return
    if (currentStep < totalSteps - 1) {
      setCurrentStep(prev => prev + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError('')

    const finalAnswers: Record<string, string> = {}
    for (const [fieldName, answer] of Object.entries(answers)) {
      if (fieldName === 'confirmation') continue
      if (answer === '__other__') {
        const custom = customInputs[fieldName] || ''
        if (!custom.trim()) {
          setError('Please fill in all custom values before submitting')
          setSubmitting(false)
          return
        }
        finalAnswers[fieldName] = `Other: ${custom}`
      } else {
        finalAnswers[fieldName] = answer
      }
    }

    const allQuestions = sections.flatMap(s => s.questions)
    const answerEntries = Object.entries(finalAnswers)
      .map(([fieldName, answer]) => {
        const question = allQuestions.find(q => q.fieldName === fieldName)
        if (!question || question.id.startsWith('__')) return null
        return { questionId: question.id, answer }
      })
      .filter((a): a is { questionId: string; answer: string } => a !== null && a.questionId !== '')

    try {
      await api.post('/applications', {
        candidateName: answers.fullName || null,
        email: answers.email || null,
        answers: answerEntries,
      })
      localStorage.removeItem(STORAGE_KEY)
      setSubmitted(true)
    } catch (err) {
      setError((err as Error).message || 'Failed to submit application')
    } finally {
      setSubmitting(false)
    }
  }

  // ----  Loading skeleton ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-primary-50">
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <SkeletonBlock className="w-8 h-8 rounded-lg" />
              <SkeletonBlock className="h-5 w-28" />
            </div>
            <SkeletonBlock className="h-4 w-24" />
          </div>
        </header>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <SkeletonBlock className="h-4 w-full mb-2" />
          <SkeletonBlock className="h-2 w-full mb-8" />
          <SkeletonBlock className="h-10 w-full mb-8" />
          <SkeletonBlock className="h-8 w-64 mb-2" />
          <SkeletonBlock className="h-4 w-96 mb-6" />
          <SkeletonBlock className="h-12 w-full mb-4" />
          <SkeletonBlock className="h-12 w-full mb-4" />
          <SkeletonBlock className="h-24 w-full mb-4" />
          <SkeletonBlock className="h-12 w-full mb-4" />
        </div>
      </div>
    )
  }

  // ----  Success page ----
  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-primary-50 p-4">
        <div className="card max-w-lg w-full text-center py-12 px-8">
          <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-primary-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold font-display text-slate-900 mb-3">Thank You!</h1>
          <p className="text-slate-600 mb-2">Your application has been submitted successfully.</p>
          <p className="text-slate-500 text-sm mb-8">
            Our team at DevOrbit will review your application carefully. We appreciate your interest and will get back to you as soon as possible. Please allow us some time to process your application.
          </p>
          <a
            href="http://localhost:3000/"
            className="btn-primary inline-flex"
          >
            OK
          </a>
        </div>
      </div>
    )
  }

  // ----  Draft toast ----
  const dismissToast = () => {
    setShowDraftToast(false)
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-primary-50">
      {showDraftToast && (
        <div className="fixed top-4 right-4 z-[60] max-w-sm animate-fade-in">
          <div className="bg-white border border-primary-200 rounded-xl shadow-lg p-4 flex items-start gap-3">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">Draft restored</p>
              <p className="text-xs text-slate-500 mt-0.5">Resumed from your last session.</p>
            </div>
            <button onClick={dismissToast} className="btn-ghost !px-2 !py-1 text-xs shrink-0">Dismiss</button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <img src="/logo.png" className="w-8 h-8" alt="DevOrbit" />
          <span className="font-display font-semibold text-lg text-slate-900">DevOrbit</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 relative">
        <button
          onClick={() => setShowCloseConfirm(true)}
          style={{ position: 'absolute', top: 16, right: 16, zIndex: 10 }}
          className="text-sm text-slate-500 hover:text-primary-600 transition-colors cursor-pointer bg-transparent border-none"
        >
          Close
        </button>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-600">
              {isReviewStep ? 'Review & Confirm' : `Step ${currentStep + 1} of ${totalSteps - 1}`}
            </span>
            <span className="text-sm text-slate-400">{Math.round(progressPercent)}% complete</span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-primary-600 rounded-full transition-all duration-500 ease-out" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Step indicators - desktop */}
        {!isMobile && (
          <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
            {visibleSections.map((section, idx) => (
              <button
                key={section.id}
                onClick={() => { if (validateSection(currentStep)) setCurrentStep(idx) }}
                className="flex items-center gap-2 shrink-0"
              >
                <span className={`step-indicator ${idx === currentStep ? 'step-active' : idx < currentStep ? 'step-completed' : 'step-inactive'}`}>
                  {idx < currentStep ? (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  ) : idx + 1}
                </span>
                <span className={`text-xs font-medium hidden sm:block ${idx === currentStep ? 'text-primary-600' : 'text-slate-400'}`}>
                  {section.title}
                </span>
                {idx < visibleSections.length - 1 && <div className="w-6 h-px bg-slate-300 hidden sm:block" />}
              </button>
            ))}
            <button
              onClick={() => { if (validateSection(currentStep)) setCurrentStep(visibleSections.length) }}
              className="flex items-center gap-2 shrink-0"
            >
              <span className={`step-indicator ${isReviewStep ? 'step-active' : 'step-inactive'}`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              <span className={`text-xs font-medium hidden sm:block ${isReviewStep ? 'text-primary-600' : 'text-slate-400'}`}>
                Review
              </span>
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {error}
          </div>
        )}

        {internshipRoles.length === 0 && hasRoleQuestion && !loading && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
            No internship roles available at this time
          </div>
        )}

        {/* ---- Review Step ---- */}
        {isReviewStep ? (
          <div className="space-y-4 mb-6">
            <div className="card">
              <h2 className="text-xl font-bold font-display text-slate-900 mb-1">Review Your Application</h2>
              <p className="text-slate-500 text-sm">Please review all your answers before submitting.</p>
            </div>
            {visibleSections.map((section, idx) => {
              const sectionAnswers = section.questions
                .filter(q => q.fieldType !== 'heading')
                .map(q => ({ question: q, answer: resolveValue(q.fieldName) }))
              if (sectionAnswers.every(a => !a.answer)) return null
              return (
                <div key={section.id} className="card relative">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">{section.title}</h3>
                      {section.description && <p className="text-xs text-slate-400">{section.description}</p>}
                    </div>
                    <button
                      onClick={() => { setCurrentStep(idx); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                      className="btn-ghost !px-3 !py-1 text-xs text-primary-600"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="space-y-2">
                    {sectionAnswers.filter(a => a.answer).map(({ question, answer }) => (
                      <div key={question.id} className="text-sm border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                        <span className="text-slate-500">{question.questionText}: </span>
                        <span className="text-slate-900 font-medium">{answer}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
            <div className="card bg-primary-50 border-primary-200">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={answers.confirmation === 'true'}
                  onChange={e => handleAnswer('confirmation', e.target.checked ? 'true' : '')}
                  className="w-4 h-4 mt-0.5 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium text-slate-900">I confirm that all information provided is accurate</span>
                  {errors.confirmation && <p className="text-xs text-red-600 mt-0.5">{errors.confirmation}</p>}
                </div>
              </label>
            </div>
          </div>
        ) : (
          /* ---- Section Form ---- */
          currentSection && (
            <div className="card mb-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold font-display text-slate-900">{currentSection.title}</h2>
                {currentSection.description && (
                  <p className="text-slate-500 text-sm mt-1">{currentSection.description}</p>
                )}
              </div>

              <div className="space-y-5">
                {currentSection.questions.map(question => (
                  <FormField
                    key={question.id}
                    question={question}
                    value={resolveValue(question.fieldName)}
                    onChange={(val) => handleAnswer(question.fieldName, val)}
                    customValue={customInputs[question.fieldName] || ''}
                    onCustomChange={(val) => handleCustomInput(question.fieldName, val)}
                    error={errors[question.fieldName]}
                  />
                ))}
              </div>
            </div>
          )
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={handlePrev}
            disabled={isFirstStep && !isReviewStep}
            className="btn-secondary"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            Previous
          </button>

          {isReviewStep ? (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Application
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                  </svg>
                </>
              )}
            </button>
          ) : isLastFormStep ? (
            <button onClick={() => { if (validateSection(currentStep)) { setCurrentStep(prev => prev + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) } }} className="btn-primary">
              Review & Confirm
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          ) : (
            <button onClick={handleNext} className="btn-primary">
              Next
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {showCloseConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setShowCloseConfirm(false)}
        >
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-slate-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900">Leave Application?</h3>
              <p className="text-slate-500 text-sm mt-2">Your progress is saved as a draft. You can continue later.</p>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowCloseConfirm(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => { window.location.href = 'http://localhost:3000/' }} className="btn-primary flex-1">Leave</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ---- FormField ----

function FormField({
  question,
  value,
  onChange,
  customValue,
  onCustomChange,
  error,
}: {
  question: FormSection['questions'][0]
  value: string
  onChange: (val: string) => void
  customValue?: string
  onCustomChange?: (val: string) => void
  error?: string
}) {
  const fieldType = question.fieldType

  const commonProps = {
    id: question.fieldName,
    placeholder: question.placeholder || '',
    className: `input-field ${error ? '!border-red-400 !ring-[#3F72AF]' : ''}`,
  }

  const renderLabel = () => (
    <label htmlFor={question.fieldName} className="label">
      {question.questionText}
      {question.required && <span className="text-red-500 ml-1">*</span>}
    </label>
  )

  const renderHelp = () =>
    question.helpText && !error && (
      <p className="text-xs text-slate-400 mt-1">{question.helpText}</p>
    )

  const renderError = () =>
    error && <p className="text-xs text-red-600 mt-1">{error}</p>

  if (fieldType === 'heading') {
    return (
      <div>
        <h3 className="text-lg font-semibold text-slate-800">{question.questionText}</h3>
        {renderHelp()}
      </div>
    )
  }

  if (fieldType === 'textarea') {
    return (
      <div>
        {renderLabel()}
        <textarea
          {...commonProps}
          rows={4}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
        {renderError()}
        {renderHelp()}
      </div>
    )
  }

  if (fieldType === 'select' && question.options) {
    return (
      <div>
        {renderLabel()}
        <select
          {...commonProps}
          value={value === '__other__' ? '__other__' : value}
          onChange={e => onChange(e.target.value)}
        >
          <option value="">Select an option</option>
          {question.options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
          <option value="__other__">Other (please specify)</option>
        </select>
        {value === '__other__' && (
          <input
            type="text"
            className={`input-field mt-2 ${error ? '!border-red-400 !ring-[#3F72AF]' : ''}`}
            placeholder="Type your custom option..."
            value={customValue || ''}
            onChange={e => onCustomChange?.(e.target.value)}
            autoFocus
          />
        )}
        {renderError()}
        {renderHelp()}
      </div>
    )
  }

  if (fieldType === 'multiselect' && question.options) {
    const allValues = value ? value.split(', ').filter(Boolean) : []
    const otherIndex = allValues.findIndex(s => s.startsWith('Other:'))
    const hasOther = otherIndex !== -1
    const otherText = hasOther ? allValues[otherIndex].replace('Other:', '').trim() : ''

    const toggleOption = (opt: string) => {
      const current = value ? value.split(', ').filter(Boolean) : []
      const idx = current.indexOf(opt)
      const next = idx !== -1 ? current.filter(s => s !== opt) : [...current, opt]
      onChange(next.join(', '))
    }

    const toggleOther = () => {
      const withoutOther = allValues.filter(s => !s.startsWith('Other:'))
      if (hasOther) {
        onChange(withoutOther.join(', '))
        onCustomChange?.('')
      } else {
        onChange([...withoutOther, 'Other:'].join(', '))
      }
    }

    const updateOtherText = (text: string) => {
      onCustomChange?.(text)
      const withoutOther = allValues.filter(s => !s.startsWith('Other:'))
      if (text.trim()) {
        onChange([...withoutOther, `Other: ${text}`].join(', '))
      } else {
        onChange([...withoutOther, 'Other:'].join(', '))
      }
    }

    return (
      <div>
        {renderLabel()}
        <div className="flex flex-wrap gap-2">
          {question.options.map(opt => {
            const isSelected = allValues.includes(opt)
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleOption(opt)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                  isSelected
                    ? 'bg-primary-50 border-primary-300 text-primary-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {opt}
              </button>
            )
          })}
          <button
            type="button"
            onClick={toggleOther}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
              hasOther
                ? 'bg-primary-50 border-primary-300 text-primary-700'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            Other
          </button>
        </div>
        {hasOther && (
          <input
            type="text"
            className={`input-field mt-2 ${error ? '!border-red-400 !ring-[#3F72AF]' : ''}`}
            placeholder="Type your custom option..."
            value={otherText}
            onChange={e => updateOtherText(e.target.value)}
            autoFocus
          />
        )}
        {renderError()}
        {renderHelp()}
      </div>
    )
  }

  if (fieldType === 'radio' && question.options) {
    return (
      <div>
        {renderLabel()}
        <div className="space-y-2">
          {question.options.map(opt => (
            <label key={opt} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="radio"
                name={question.fieldName}
                value={opt}
                checked={value === opt}
                onChange={e => onChange(e.target.value)}
                className="w-4 h-4 text-primary-600 border-slate-300 focus:ring-primary-500"
              />
              <span className="text-sm text-slate-700 group-hover:text-slate-900">{opt}</span>
            </label>
          ))}
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="radio"
              name={question.fieldName}
              value="__other__"
              checked={value === '__other__'}
              onChange={e => onChange(e.target.value)}
              className="w-4 h-4 text-primary-600 border-slate-300 focus:ring-primary-500"
            />
            <span className="text-sm text-slate-700 group-hover:text-slate-900">Other (please specify)</span>
          </label>
        </div>
        {value === '__other__' && (
          <input
            type="text"
            className={`input-field mt-2 ${error ? '!border-red-400 !ring-[#3F72AF]' : ''}`}
            placeholder="Type your custom option..."
            value={customValue || ''}
            onChange={e => onCustomChange?.(e.target.value)}
            autoFocus
          />
        )}
        {renderError()}
        {renderHelp()}
      </div>
    )
  }

  if (fieldType === 'checkbox' && question.options) {
    return (
      <div>
        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={value === 'true'}
            onChange={e => onChange(e.target.checked ? 'true' : '')}
            className="w-4 h-4 mt-0.5 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
          />
          <div>
            <span className="text-sm text-slate-700 group-hover:text-slate-900">
              {question.questionText}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </span>
            {renderError()}
            {renderHelp()}
          </div>
        </label>
      </div>
    )
  }

  if (fieldType === 'file') {
    return (
      <div>
        {renderLabel()}
        <label className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-all">
          <svg className="w-8 h-8 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <span className="text-sm text-slate-500 font-medium">Click to upload</span>
          <span className="text-xs text-slate-400 mt-1">{question.helpText || 'Accepted formats: PDF, DOCX'}</span>
          <input type="file" className="hidden" />
        </label>
        {renderError()}
        {renderHelp()}
      </div>
    )
  }

  return (
    <div>
      {renderLabel()}
      <input
        {...commonProps}
        type={fieldType === 'email' ? 'email' : fieldType === 'tel' ? 'tel' : fieldType === 'url' ? 'url' : fieldType === 'number' ? 'number' : 'text'}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      {renderError()}
      {renderHelp()}
    </div>
  )
}
