export default function Card({ children, className = '', onClick, hover = false, glow = false }) {
  return (
    <div
      onClick={onClick}
      className={`bg-surface dark:bg-gray-900 rounded-xl border border-gray-200/60 dark:border-gray-800/60 ${
        hover
          ? 'card-lift cursor-pointer hover:border-gray-300 dark:hover:border-gray-700'
          : ''
      } ${
        glow ? 'glow-accent' : ''
      } ${className}`}
      style={{ boxShadow: 'var(--elevation-1)' }}
    >
      {children}
    </div>
  )
}
