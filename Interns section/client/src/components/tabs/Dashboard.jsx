import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { messageAPI, notificationAPI } from '../../api'
import { useInternStats } from '../../hooks/useCurriculum'
import { BookOpen, BarChart3, CheckCircle, TrendingUp, Award, Calendar, Send, Bell, MessageSquare, UserCheck, Info, MailQuestion, ChevronRight, Megaphone, Pin, FileText, Video, ExternalLink, Bookmark, Loader2 } from 'lucide-react'

function useReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    )
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}

export default function Dashboard({ onTabChange, onCourseChange, activeCourseId }) {
  const { user } = useAuth()
  const { data: s, isLoading } = useInternStats(activeCourseId || undefined)
  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [sending, setSending] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [mentorContent, setMentorContent] = useState(null)
  const [contentLoading, setContentLoading] = useState(true)
  const chatEnd = useRef(null)

  useEffect(() => {
    if (s?.mentor?.id) {
      messageAPI.conversation(s.mentor.id).then((r) => setMessages(r.data || [])).catch(() => {})
    }
  }, [s?.mentor?.id])

  useEffect(() => {
    notificationAPI.list().then((r) => setNotifications(r.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!s?.enrollment?.batchId) return
    fetch(`/api/announcements/batches/${s.enrollment.batchId}/announcements`)
      .then(r => r.json())
      .then(data => setAnnouncements(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [s?.enrollment?.batchId])

  useEffect(() => {
    if (!s?.activeCourseId) return
    setContentLoading(true)
    fetch(`/api/intern/mentor-content?courseId=${s.activeCourseId}`)
      .then(r => r.json())
      .then(data => { setMentorContent(data); setContentLoading(false) })
      .catch(() => setContentLoading(false))
  }, [s?.activeCourseId])

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const total = s?.curriculumTopics || 0
  const done = s?.topicsCompleted || 0
  const progress = total ? Math.round((done / total) * 100) : 0
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  const greet = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const daysSinceEnrolled = s?.course?.startDate
    ? Math.floor((new Date() - new Date(s.course.startDate)) / (1000 * 60 * 60 * 24))
    : null

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!chatInput.trim() || !s?.mentor?.id || sending) return
    setSending(true)
    const text = chatInput.trim()
    setChatInput('')
    setMessages((prev) => [...prev, { id: 'temp', senderId: user.id, text, createdAt: new Date().toISOString() }])
    try {
      const { data: msg } = await messageAPI.send({ receiverId: s.mentor.id, text })
      setMessages((prev) => prev.map((m) => (m.id === 'temp' ? msg : m)))
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== 'temp'))
    } finally {
      setSending(false)
    }
  }

  const markAllRead = () => {
    notificationAPI.markRead().then(() => {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    }).catch(() => {})
  }

  const notificationIcon = (type) => {
    switch (type) {
      case 'message': return { icon: MessageSquare, bg: 'bg-blue-50 dark:bg-blue-900/20', fg: 'text-blue-600' }
      case 'mention': return { icon: UserCheck, bg: 'bg-purple-50 dark:bg-purple-900/20', fg: 'text-purple-600' }
      case 'review': return { icon: Award, bg: 'bg-amber-50 dark:bg-amber-900/20', fg: 'text-amber-600' }
      case 'info': return { icon: Info, bg: 'bg-gray-50 dark:bg-gray-800', fg: 'text-gray-600' }
      default: return { icon: Bell, bg: 'bg-brand-50 dark:bg-brand-900/20', fg: 'text-brand-600' }
    }
  }

  const formatTime = (dateStr) => {
    const d = new Date(dateStr)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`
    return d.toLocaleDateString()
  }

  const unreadCount = notifications.filter((n) => !n.read).length
  useReveal()

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in">

      {/* ── Section 1: Hero Greeting (always visible) ── */}
      <div className="relative overflow-hidden rounded-2xl p-8 text-white reveal visible"
        style={{ background: 'linear-gradient(135deg, var(--color-accent) 0%, #1e40af 50%, #6d28d9 100%)', boxShadow: '0 8px 40px rgba(2,132,199,0.3)' }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.1) 0%, transparent 50%)' }} />
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/3 translate-x-1/3" />
        <div className="absolute bottom-0 left-1/4 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold ring-2 ring-white/30"
              style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
              {initials}
            </div>
            <div>
              <p className="text-sm font-medium tracking-wide uppercase" style={{ color: 'rgba(255,255,255,0.7)' }}>{greet()}</p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">{user?.name}</h1>
              <p className="text-sm mt-1 max-w-lg" style={{ color: 'rgba(255,255,255,0.75)' }}>
                Keep pushing forward — every step you take brings you closer to your goals.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-lg px-4 py-2.5 text-center" style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)' }}>
              <p className="text-2xl font-bold tabular-nums">{progress}%</p>
              <p className="text-[10px] font-medium uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.7)' }}>Complete</p>
            </div>
          </div>
        </div>
        <div className="relative mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
            <span className="flex items-center gap-1.5">
              <BookOpen size={12} />
              {s?.course?.title || 'Full Stack Development'}
            </span>
            <span>{done}/{total} topics done</span>
          </div>
          <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.2)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)' }}>
            <div
              className="h-full rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #ffffff, rgba(255,255,255,0.8))', boxShadow: '0 0 10px rgba(255,255,255,0.4)' }}
            />
          </div>
        </div>
        {daysSinceEnrolled !== null && (
          <p className="relative mt-3 text-xs flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
            <Calendar size={11} />
            Enrolled {daysSinceEnrolled} days ago
          </p>
        )}
      </div>

      {/* ── Section 2: Course Completion ── */}
      <div className="rounded-xl p-6 reveal reveal-delay-1 card-lift"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Circular Progress */}
          <div className="relative w-24 h-24 shrink-0">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8"
                style={{ color: 'var(--color-bg-tertiary)' }} />
              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 42}`}
                strokeDashoffset={`${2 * Math.PI * 42 * (1 - progress / 100)}`}
                strokeLinecap="round"
                style={{ color: 'var(--color-accent)', transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{progress}%</span>
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Course Completion</h3>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              You've completed <strong style={{ color: 'var(--color-accent)' }}>{done}</strong> of{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{total}</strong> topics
              {s?.curriculumWeeks > 0 && (
                <> &middot; <strong style={{ color: 'var(--color-accent)' }}>{s?.topicsCompleted || 0}</strong> across{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{s?.curriculumWeeks}</strong> weeks</>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span style={{ color: 'var(--text-secondary)' }}>{done} completed</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--color-bg-tertiary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>{Math.max(0, total - done)} remaining</span>
              </div>
            </div>
            <button
              onClick={() => onTabChange('learning')}
              className="mt-4 px-5 py-2 text-white text-sm font-medium rounded-lg transition-all duration-200 active:scale-[0.97]"
              style={{ background: 'var(--color-accent)', boxShadow: '0 4px 14px var(--color-accent-glow)' }}
            >
              Continue Learning
            </button>
          </div>
        </div>
      </div>

      {/* ── Section 3: Progress Report ── */}
      <div className="reveal reveal-delay-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Progress Report</h2>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ color: 'var(--text-muted)', background: 'var(--color-bg-tertiary)' }}>
            {total} total topics
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="group rounded-xl p-5 card-lift transition-all duration-200"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
                <TrendingUp size={22} />
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ color: 'var(--color-accent)', background: 'var(--color-accent-soft)' }}>{progress}%</span>
            </div>
            <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{done}/{total}</p>
            <p className="text-sm mt-0.5 font-medium" style={{ color: 'var(--text-secondary)' }}>Topics Completed</p>
            <div className="w-full h-2 mt-3 rounded-full overflow-hidden" style={{ background: 'var(--color-bg-tertiary)' }}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${progress}%`, background: 'var(--color-accent)' }} />
            </div>
          </div>

          <div className="group rounded-xl p-5 card-lift transition-all duration-200"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: 'rgba(147,51,234,0.1)', color: '#a855f7' }}>
                <BarChart3 size={22} />
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ color: '#a855f7', background: 'rgba(147,51,234,0.1)' }}>{s?.totalQuizzes || 0} total</span>
            </div>
            <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{s?.quizzesDone || 0}</p>
            <p className="text-sm mt-0.5 font-medium" style={{ color: 'var(--text-secondary)' }}>Quizzes Done</p>
            <div className="flex items-center gap-2 mt-3">
              <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-bg-tertiary)' }}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${s?.totalQuizzes ? Math.round((s.quizzesDone / s.totalQuizzes) * 100) : 0}%`, background: '#a855f7' }} />
              </div>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{s?.totalQuizzes ? Math.round((s.quizzesDone / s.totalQuizzes) * 100) : 0}%</span>
            </div>
          </div>

          <div className="group rounded-xl p-5 card-lift transition-all duration-200"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
                <CheckCircle size={22} />
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)' }}>Submitted</span>
            </div>
            <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{s?.projectsSubmitted || 0}</p>
            <p className="text-sm mt-0.5 font-medium" style={{ color: 'var(--text-secondary)' }}>Projects Submitted</p>
            <div className="flex items-center gap-2 mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Award size={13} style={{ color: '#f59e0b' }} />
              <span>{s?.projectsSubmitted > 0 ? 'Great progress!' : 'Start your first project'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 4: Mentor Details & Chat ── */}
      <div className="reveal reveal-delay-3">
      {isLoading ? (
        <div className="rounded-xl overflow-hidden animate-pulse" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="p-6 pb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg skeleton" />
              <div className="h-5 w-28 skeleton" />
            </div>
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-full skeleton shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-40 skeleton" />
                <div className="h-4 w-56 skeleton" />
                <div className="h-4 w-64 skeleton" />
              </div>
            </div>
          </div>
        </div>
      ) : s?.mentor ? (
        <div className="rounded-xl overflow-hidden card-lift" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="p-6 pb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
                <Award size={18} />
              </div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Your Mentor</h2>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-lg font-bold ring-2 shrink-0"
                style={{ background: 'linear-gradient(135deg, #a855f7, #7c3aed)', boxShadow: '0 4px 14px rgba(168,85,247,0.3)' }}>
                {s.mentor.name?.[0] || 'M'}
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{s.mentor.name}</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{s.mentor.qualification || 'Senior Software Engineer'}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.mentor.profession || 'Full Stack Developer | Mentor at DevOrbit'}</p>
                <p className="text-xs mt-2 leading-relaxed max-w-lg" style={{ color: 'var(--text-muted)' }}>
                  {s.mentor.bio || 'Your mentor is here to guide you through the program. Reach out for help with modules, projects, or career advice.'}
                </p>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)' }} />

          <div className="px-6 py-4 max-h-64 overflow-y-auto space-y-3">
            {messages.length === 0 && (
              <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>No messages yet. Start a conversation with your mentor.</p>
            )}
            {messages.map((msg) => {
              const isMine = msg.senderId === user.id
              return (
                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    isMine
                      ? 'text-white rounded-br-md'
                      : 'rounded-bl-md'
                  }`} style={{
                    background: isMine ? 'var(--color-accent)' : 'var(--color-bg-tertiary)',
                    color: isMine ? '#fff' : 'var(--text-primary)'
                  }}>
                    <p>{msg.text}</p>
                    <p className={`text-[10px] mt-1 opacity-60 ${isMine ? 'text-right' : 'text-left'}`}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              )
            })}
            <div ref={chatEnd} />
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)' }}>
            <div className="px-6 py-4">
              <form onSubmit={sendMessage} className="flex gap-3">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--text-primary)' }}
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || sending}
                  className="px-5 py-2.5 text-white rounded-xl transition-all duration-200 disabled:opacity-50 active:scale-[0.97] flex items-center gap-2 text-sm font-medium"
                  style={{ background: 'var(--color-accent)' }}
                >
                  <Send size={16} />
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-bg-tertiary)', color: 'var(--text-muted)' }}>
                <Award size={18} />
              </div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Your Mentor</h2>
            </div>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ background: 'var(--color-bg-tertiary)' }}>
                <MailQuestion size={28} style={{ color: 'var(--text-muted)' }} />
              </div>
              <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>No mentor assigned yet</p>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Please contact the admin for mentor assignment.</p>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* ── Section 5: Notifications ── */}
      <div className="rounded-xl overflow-hidden reveal reveal-delay-3 card-lift"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
        <div className="p-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
              <Bell size={18} />
            </div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Notifications</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-bold text-white rounded-full pulse-dot" style={{ background: 'var(--color-accent)' }}>{unreadCount}</span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="text-xs font-medium transition-colors" style={{ color: 'var(--color-accent)' }}
            >
              Mark all read
            </button>
          )}
        </div>

        <div style={{ borderTop: '1px solid var(--color-border)' }} />

        <div style={{ borderTop: '1px solid var(--color-border)' }}>
          {notifications.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10" style={{ color: 'var(--text-muted)' }}>
              <Bell size={32} className="mb-2 opacity-30" />
              <p className="text-sm font-medium">No notifications yet</p>
              <p className="text-xs mt-0.5">Updates from your mentor, discussions, and more will appear here.</p>
            </div>
          )}
          {notifications.map((n) => {
            const { icon: Icon, bg, fg } = notificationIcon(n.type)
            return (
              <div
                key={n.id}
                className="flex items-start gap-4 px-6 py-4 transition-colors"
                style={{ borderBottom: '1px solid var(--color-border-light)', background: !n.read ? 'var(--color-accent-soft)' : 'transparent' }}
              >
                <div className={`w-9 h-9 rounded-lg ${bg} ${fg} flex items-center justify-center shrink-0 mt-0.5`}>
                  <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm" style={{ fontWeight: !n.read ? '600' : '400', color: !n.read ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                      {n.message}
                    </p>
                    {!n.read && <span className="w-2 h-2 rounded-full shrink-0 mt-1.5 pulse-dot" style={{ background: 'var(--color-accent)' }} />}
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{formatTime(n.createdAt)}</p>
                </div>
                <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0 mt-2" />
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Announcements ── */}
      {announcements.length > 0 && (
        <div className="rounded-xl overflow-hidden reveal reveal-delay-4 card-lift"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="p-6 pb-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
              <Megaphone size={18} />
            </div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Announcements</h2>
          </div>
          <div style={{ borderTop: '1px solid var(--color-border)' }}>
            {announcements.map(a => (
              <div key={a.id} className="px-6 py-4" style={{ borderBottom: '1px solid var(--color-border-light)', background: a.pinned ? 'rgba(245,158,11,0.05)' : 'transparent' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      {a.pinned && <Pin size={12} style={{ color: '#f59e0b' }} />}
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{a.title}</h3>
                    </div>
                    <p className="text-sm mt-1 whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{a.content}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      {a.author?.name} &middot; {formatTime(a.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Mentor's Content & Resources ── */}
      {contentLoading ? (
        <div className="rounded-xl overflow-hidden animate-pulse p-6 reveal reveal-delay-4"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="h-5 w-40 skeleton mb-4" />
          <div className="space-y-3">
            <div className="h-16 skeleton rounded" />
            <div className="h-16 skeleton rounded" />
          </div>
        </div>
      ) : mentorContent && (mentorContent.resources?.length > 0 || mentorContent.liveSessions?.length > 0 || mentorContent.course) ? (
        <div className="rounded-xl overflow-hidden reveal reveal-delay-4 card-lift"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="p-6 pb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
                <Bookmark size={18} />
              </div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {mentorContent.mentor ? `${mentorContent.mentor.name}'s Content` : 'Course Materials'}
              </h2>
              {mentorContent.mentor?.batchName && (
                <span className="text-xs px-2.5 py-0.5 rounded-full font-medium" style={{ color: 'var(--text-muted)', background: 'var(--color-bg-tertiary)' }}>
                  {mentorContent.mentor.batchName}
                </span>
              )}
            </div>

            {/* Learning Resources */}
            {mentorContent.resources?.length > 0 && (
              <>
                <h3 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>Learning Resources</h3>
                <div className="space-y-2">
                  {mentorContent.resources.map(r => (
                    <a
                      key={r.id}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-lg transition-colors group"
                      style={{ background: 'var(--color-bg-tertiary)' }}
                    >
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
                        {r.type === 'pdf' ? <FileText size={16} /> :
                         r.type === 'video' ? <Video size={16} /> :
                         <ExternalLink size={16} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{r.title}</p>
                        {r.description && <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{r.description}</p>}
                      </div>
                      <span className="text-[10px] font-medium uppercase px-2 py-0.5 rounded shrink-0" style={{ color: 'var(--text-muted)', background: 'var(--color-surface)' }}>{r.type}</span>
                    </a>
                  ))}
                </div>
              </>
            )}

            {/* Live Sessions */}
            {mentorContent.liveSessions?.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>Live Sessions</h3>
                <div className="space-y-2">
                  {mentorContent.liveSessions.map(s => (
                    <div key={s.id} className="flex items-center gap-3 p-3 rounded-lg transition-colors" style={{ background: 'var(--color-bg-tertiary)' }}>
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7' }}>
                        <Video size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{s.title}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {s.platform} &middot; {new Date(s.scheduledAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => window.open(s.url, '_blank', 'noopener,noreferrer')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors"
                        style={{ color: 'var(--color-accent)', background: 'var(--color-accent-soft)' }}
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : !contentLoading && (
        <div className="rounded-xl overflow-hidden"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--elevation-1)' }}>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-bg-tertiary)', color: 'var(--text-muted)' }}>
                <Bookmark size={18} />
              </div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Course Materials</h2>
            </div>
            <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>No content has been uploaded yet for your batch.</p>
          </div>
        </div>
      )}

    </div>
  )
}
