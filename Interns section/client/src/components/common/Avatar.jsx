export default function Avatar({ name, src, size = 'md', className = '' }) {
  const sizeMap = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg' }
  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  if (src) {
    return <img src={src} alt={name} className={`${sizeMap[size]} rounded-full object-cover ${className}`} />
  }

  return (
    <div className={`${sizeMap[size]} rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-300 flex items-center justify-center font-bold ${className}`}>
      {initials}
    </div>
  )
}
