import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import useDarkMode from '../../hooks/useDarkMode'
import { notificationAPI } from '../../api'
import { Bell, Sun, Moon, LogOut, ExternalLink } from 'lucide-react'

export default function Topbar({ tabName }) {
  const { user, logout } = useAuth()
  const { dark, toggle } = useDarkMode()
  const [notifications, setNotifications] = useState([])
  const [showNotif, setShowNotif] = useState(false)
  const notifRef = useRef(null)

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const openNotif = async () => {
    setShowNotif(!showNotif)
    if (!showNotif) {
      try {
        const { data } = await notificationAPI.list()
        setNotifications(data || [])
        await notificationAPI.markRead()
      } catch {}
    }
  }

  const unread = notifications.filter((n) => !n.read).length
  const tabLabels = { dashboard: 'Dashboard', learning: 'My Learning', discussion: 'Discussion', certificate: 'Earn Certificate', feedback: 'Feedback' }
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  return (
    <header className="fixed left-[60px] right-0 top-0 h-16 z-30 glass"
      style={{ borderBottom: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)' }}>
      <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{tabLabels[tabName] || 'Dashboard'}</h2>
      <div className="flex items-center gap-5">
        <button onClick={toggle} className="transition-all duration-200" style={{ color: 'var(--text-muted)' }}>
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <a
          href={import.meta.env.VITE_APPLICANT_PORTAL_URL || 'http://localhost:4580'}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 hover:scale-[1.02]"
          style={{ color: 'var(--color-accent)', background: 'var(--color-accent-soft)' }}
        >
          <ExternalLink size={14} />
          Applicant Portal
        </a>
        <div className="relative" ref={notifRef}>
          <button onClick={openNotif} className="transition-all duration-200 relative" style={{ color: 'var(--text-muted)' }}>
            <Bell size={20} />
            {unread > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2" style={{ background: '#ef4444', borderColor: 'var(--color-bg)' }} />}
          </button>
          {showNotif && (
            <div className="absolute right-0 top-10 w-80 z-50 overflow-hidden rounded-xl"
              style={{ background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', border: '1px solid var(--glass-border)', boxShadow: 'var(--elevation-4)' }}>
              <div className="p-3 flex justify-between items-center" style={{ borderBottom: '1px solid var(--border-color, var(--glass-border))', background: 'var(--color-bg-tertiary)' }}>
                <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Notifications</span>
                <span className="text-xs cursor-pointer transition-colors" style={{ color: 'var(--color-accent)' }} onClick={() => notificationAPI.markRead()}>Mark read</span>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 && (
                  <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No notifications</p>
                )}
                {notifications.map((n) => (
                  <div key={n.id} className={`p-4 text-sm transition-colors`}
                    style={{ borderBottom: '1px solid var(--border-color, var(--glass-border))', background: !n.read ? 'var(--color-accent-soft)' : 'transparent' }}>
                    <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{n.message}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{new Date(n.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-transform duration-200 hover:scale-105"
          style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
          {initials}
        </div>
        <button onClick={logout} className="transition-all duration-200 ml-1 hover:scale-105" style={{ color: 'var(--text-muted)' }}>
          <LogOut size={16} />
        </button>
      </div>
    </header>
  )
}
