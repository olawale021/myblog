'use client'

import { useState } from 'react'
import { trackEvent } from '@/lib/analytics'

export default function SubscribePage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      if (res.ok) {
        setStatus('success')
        localStorage.setItem('subscribed', 'true')
        localStorage.setItem('subscriber_email', email)
        await trackEvent('subscribe', { email_source: 'subscribe_page' })
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="max-w-lg w-full text-center">
        {/* Gold glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[radial-gradient(ellipse_at_center,rgba(253,198,0,0.06)_0%,transparent_70%)] pointer-events-none" />

        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center mx-auto mb-8">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.5">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mb-4">
            Get <span className="text-gold">free access</span>
          </h1>
          <p className="text-muted-light text-lg leading-relaxed mb-10 max-w-md mx-auto">
            Subscribe to read all articles, download resources, and get Claude Code tutorials delivered to your inbox.
          </p>

          {status === 'success' ? (
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-8">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" className="mx-auto mb-4">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-green-400 mb-2">
                You&apos;re subscribed!
              </h2>
              <p className="text-muted-light">You now have full access to all content.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 max-w-sm mx-auto">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full px-5 py-4 bg-[var(--surface)] border border-[var(--border)] rounded-xl text-foreground text-lg placeholder:text-muted focus:outline-none focus:border-gold/50 focus:ring-2 focus:ring-gold/20 transition-all"
              />

              {status === 'error' && (
                <p className="text-sm text-red-400">Something went wrong. Try again.</p>
              )}

              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full py-4 bg-gold text-black text-lg font-bold rounded-xl hover:bg-[#ffe066] transition-colors disabled:opacity-50"
              >
                {status === 'loading' ? 'Subscribing...' : 'Subscribe — It\'s Free'}
              </button>

              <p className="text-xs text-muted">
                No spam. Unsubscribe anytime. Your email is safe.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
