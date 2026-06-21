/**
 * Simple CSS-based bar chart component.
 * No external dependencies required.
 */
export function BarChart({ data, title, maxValue, color = 'bg-brand-500', height = 'h-32' }) {
  const max = maxValue || Math.max(...Object.values(data), 1)

  return (
    <div className="space-y-2">
      {title && <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>}
      <div className={`flex items-end gap-2 ${height}`}>
        {Object.entries(data).map(([label, value]) => (
          <div key={label} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-[10px] font-medium text-gray-500">{value}</span>
            <div
              className={`w-full rounded-t-md ${color} transition-all duration-300`}
              style={{ height: `${(value / max) * 100}%`, minHeight: value > 0 ? '4px' : '0' }}
            />
            <span className="text-[10px] text-gray-400 truncate w-full text-center">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Simple donut/pie chart using CSS conic-gradient.
 */
export function DonutChart({ data, title, size = 120 }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1
  const colors = ['#10b981', '#ef4444', '#f59e0b', '#6b7280', '#3b82f6', '#8b5cf6']
  let cumulative = 0
  const gradientParts = Object.entries(data).map(([label, value], i) => {
    const start = (cumulative / total) * 360
    cumulative += value
    const end = (cumulative / total) * 360
    return `${colors[i % colors.length]} ${start}deg ${end}deg`
  })

  const gradient = gradientParts.length > 0
    ? `conic-gradient(${gradientParts.join(', ')})`
    : `conic-gradient(#e5e7eb 0deg 360deg)`

  return (
    <div className="flex items-center gap-4">
      <div
        className="rounded-full flex-shrink-0"
        style={{
          width: size,
          height: size,
          background: gradient,
          mask: `radial-gradient(circle at center, transparent ${size * 0.3}px, black ${size * 0.3}px)`,
          WebkitMask: `radial-gradient(circle at center, transparent ${size * 0.3}px, black ${size * 0.3}px)`,
        }}
      />
      <div className="space-y-1">
        {Object.entries(data).map(([label, value], i) => (
          <div key={label} className="flex items-center gap-2 text-xs">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: colors[i % colors.length] }} />
            <span className="text-gray-500">{label}:</span>
            <span className="font-medium">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Stat card component.
 */
export function StatCard({ label, value, icon: Icon, color = 'text-brand-600', subtext }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm">
      <div className={`w-10 h-10 rounded-lg ${color} bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center mb-3`}>
        <Icon size={20} />
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
      {subtext && <p className="text-xs text-gray-400 mt-1">{subtext}</p>}
    </div>
  )
}

/**
 * Progress bar component.
 */
export function ProgressBar({ value, max = 100, color = 'bg-brand-500', showLabel = true }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && <span className="text-xs font-medium text-gray-500 w-8 text-right">{pct}%</span>}
    </div>
  )
}
