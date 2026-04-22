'use client'

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: '#FFF5E6', color: '#111827', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '24px', textAlign: 'center', padding: '16px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: 0 }}>Something went wrong</h1>
          <p style={{ color: '#6B7280', margin: 0 }}>A critical error occurred. Please refresh the page.</p>
          <button
            onClick={reset}
            style={{ padding: '10px 20px', borderRadius: '12px', background: '#FAD4C0', color: '#7C3A1A', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
