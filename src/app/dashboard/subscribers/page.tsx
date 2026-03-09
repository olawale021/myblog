'use client'

import { useEffect, useState } from 'react'
import type { Subscriber } from '@/lib/types'

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadSubscribers() {
      try {
        const res = await fetch('/api/subscribers')
        const data = await res.json()
        if (Array.isArray(data)) setSubscribers(data)
      } catch {
        // Not available
      }
      setLoading(false)
    }
    loadSubscribers()
  }, [])

  function exportCSV() {
    const headers = ['Email', 'Source', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Subscribed At']
    const rows = subscribers.map((s) => [
      s.email,
      s.source || '',
      s.utm_source || '',
      s.utm_medium || '',
      s.utm_campaign || '',
      new Date(s.subscribed_at).toLocaleDateString(),
    ])
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `subscribers-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">Subscribers</h1>
          <p className="text-sm text-muted mt-1">{subscribers.length} total subscribers</p>
        </div>
        <button
          onClick={exportCSV}
          disabled={subscribers.length === 0}
          className="px-5 py-2.5 bg-[var(--surface-elevated)] border border-[var(--border)] text-foreground font-medium rounded-lg hover:bg-[var(--surface-hover)] transition-colors text-sm disabled:opacity-50"
        >
          Export CSV
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-14 bg-[var(--surface)] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : subscribers.length === 0 ? (
        <div className="text-center py-20 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
          <h3 className="font-[family-name:var(--font-display)] text-lg font-bold mb-2">No subscribers yet</h3>
          <p className="text-sm text-muted">Share your site to start growing your list.</p>
        </div>
      ) : (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="text-left text-xs font-[family-name:var(--font-display)] text-gold uppercase tracking-wider px-5 py-3">Email</th>
                <th className="text-left text-xs font-[family-name:var(--font-display)] text-gold uppercase tracking-wider px-5 py-3 hidden md:table-cell">Source</th>
                <th className="text-left text-xs font-[family-name:var(--font-display)] text-gold uppercase tracking-wider px-5 py-3 hidden lg:table-cell">Campaign</th>
                <th className="text-right text-xs font-[family-name:var(--font-display)] text-gold uppercase tracking-wider px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((sub) => (
                <tr key={sub.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)] transition-colors">
                  <td className="px-5 py-3 text-sm text-foreground">{sub.email}</td>
                  <td className="px-5 py-3 text-sm text-muted-light capitalize hidden md:table-cell">{sub.source || 'direct'}</td>
                  <td className="px-5 py-3 text-sm text-muted-light hidden lg:table-cell">{sub.utm_campaign || '—'}</td>
                  <td className="px-5 py-3 text-sm text-muted text-right">
                    {new Date(sub.subscribed_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
