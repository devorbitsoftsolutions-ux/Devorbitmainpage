import { LayoutDashboard, BookOpen, MessageSquare, Award, MessageCircle, Briefcase } from 'lucide-react'

const navItems = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { key: 'learning', icon: BookOpen, label: 'My Learning' },
  { key: 'assignments', icon: Briefcase, label: 'Assignments' },
  { key: 'discussion', icon: MessageSquare, label: 'Discussion' },
  { key: 'certificate', icon: Award, label: 'Earn Certificate' },
  { key: 'feedback', icon: MessageCircle, label: 'Feedback' },
]

export default function Sidebar({ activeTab, onTabChange }) {
  return (
    <aside className="fixed left-0 top-0 h-screen w-[60px] z-40 flex flex-col justify-center glass-strong"
      style={{ borderRight: '1px solid var(--glass-border)' }}>
      {/* Accent gradient line on active indicator */}
      <div className="absolute left-0 top-0 bottom-0 w-0.5 overflow-hidden">
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-b from-brand-400 via-brand-600 to-purple-500 transition-all duration-500 ease-out-expo"
          style={{
            transform: `translateY(${navItems.findIndex(i => i.key === activeTab) * 100}%)`,
            opacity: activeTab ? 1 : 0,
          }} />
      </div>
      {navItems.map(({ key, icon: Icon, label }) => {
        const isActive = activeTab === key
        return (
          <button
            key={key}
            onClick={() => onTabChange(key)}
            title={label}
            className={`relative flex items-center justify-center w-full h-[60px] transition-all duration-[250ms] cubic-bezier(0.16,1,0.3,1) group ${
              isActive
                ? 'text-brand-600 dark:text-brand-400'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            {/* Active pill indicator */}
            <div className={`absolute inset-2 rounded-xl transition-all duration-[250ms] cubic-bezier(0.16,1,0.3,1) ${
              isActive
                ? 'bg-brand-50 dark:bg-brand-900/20 scale-100'
                : 'bg-transparent scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 group-hover:bg-gray-100 dark:group-hover:bg-gray-800'
            }`} />
            <Icon size={20} className="relative z-10" />
            {/* Tooltip */}
            <span className="absolute left-[60px] bg-gray-900 dark:bg-gray-700 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 ml-2 whitespace-nowrap z-50 shadow-lg"
              style={{ transform: 'translateX(-4px)', transition: 'opacity 0.2s, transform 0.2s' }}>
              {label}
            </span>
          </button>
        )
      })}
    </aside>
  )
}
