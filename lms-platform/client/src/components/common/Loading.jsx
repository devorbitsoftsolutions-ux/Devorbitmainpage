export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-transparent" style={{ borderTopColor: 'var(--color-accent)', animation: 'spin 0.8s linear infinite' }} />
          <div className="absolute inset-1 rounded-full border-2 border-transparent" style={{ borderTopColor: 'var(--color-accent)', opacity: 0.3, animation: 'spin 1.2s linear infinite reverse' }} />
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background: 'var(--color-accent)',
                opacity: 0.3,
                animation: `typing 1.4s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
