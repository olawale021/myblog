'use client'

import { useEffect, useState } from 'react'

interface AnalyticsEvent {
  event_type: string
  page_path: string
  session_id: string
  utm_source: string
  device_type: string
  created_at: string
}

interface Stats {
  totalViews: number
  uniqueSessions: number
  subscribers: number
  downloads: number
  topPages: { path: string; count: number }[]
  topSources: { source: string; count: number }[]
  deviceBreakdown: { device: string; count: number }[]
  recentEvents: { event_type: string; page_path: string; created_at: string }[]
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<Stats>({
    totalViews: 0,
    uniqueSessions: 0,
    subscribers: 0,
    downloads: 0,
    topPages: [],
    topSources: [],
    deviceBreakdown: [],
    recentEvents: [],
  })
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('7d')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadAnalytics() {
      setLoading(true)

      try {
        const res = await fetch(`/api/analytics?period=${period}`)
        const { events, subscriberCount } = await res.json()

        const allEvents: AnalyticsEvent[] = events || []

        // Calculate stats
        const pageViews = allEvents.filter((e) => e.event_type === 'page_view')
        const sessions = new Set(allEvents.map((e) => e.session_id).filter(Boolean))
        const downloads = allEvents.filter((e) => e.event_type === 'download')

        // Top pages
        const pageCounts: Record<string, number> = {}
        pageViews.forEach((e) => {
          const path = e.page_path || 'unknown'
          pageCounts[path] = (pageCounts[path] || 0) + 1
        })
        const topPages = Object.entries(pageCounts)
          .map(([path, count]) => ({ path, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10)

        // Top sources
        const sourceCounts: Record<string, number> = {}
        allEvents.forEach((e) => {
          const source = e.utm_source || 'direct'
          sourceCounts[source] = (sourceCounts[source] || 0) + 1
        })
        const topSources = Object.entries(sourceCounts)
          .map(([source, count]) => ({ source, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)

        // Device breakdown
        const deviceCounts: Record<string, number> = {}
        allEvents.forEach((e) => {
          const device = e.device_type || 'unknown'
          deviceCounts[device] = (deviceCounts[device] || 0) + 1
        })
        const deviceBreakdown = Object.entries(deviceCounts)
          .map(([device, count]) => ({ device, count }))
          .sort((a, b) => b.count - a.count)

        setStats({
          totalViews: pageViews.length,
          uniqueSessions: sessions.size,
          subscribers: subscriberCount || 0,
          downloads: downloads.length,
          topPages,
          topSources,
          deviceBreakdown,
          recentEvents: allEvents.slice(0, 20),
        })
      } catch {
        // Analytics not available yet
      }

      setLoading(false)
    }

    loadAnalytics()
  }, [period])

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">Analytics</h1>
        <div className="flex items-center gap-1 bg-[var(--surface)] border border-[var(--border)] rounded-lg p-1">
          {(['7d', '30d', 'all'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                period === p ? 'bg-gold text-black' : 'text-muted-light hover:text-foreground'
              }`}
            >
              {p === 'all' ? 'All Time' : p === '7d' ? '7 Days' : '30 Days'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-[var(--surface)] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <StatCard label="Page Views" value={stats.totalViews} />
            <StatCard label="Unique Sessions" value={stats.uniqueSessions} />
            <StatCard label="Subscribers" value={stats.subscribers} accent />
            <StatCard label="Downloads" value={stats.downloads} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Pages */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-gold mb-4 uppercase tracking-wider">
                Top Pages
              </h3>
              {stats.topPages.length === 0 ? (
                <p className="text-sm text-muted">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {stats.topPages.map((page) => (
                    <div key={page.path} className="flex items-center justify-between">
                      <span className="text-sm text-foreground truncate mr-4">{page.path}</span>
                      <span className="text-sm text-gold font-[family-name:var(--font-display)] flex-shrink-0">{page.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Traffic Sources */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-gold mb-4 uppercase tracking-wider">
                Traffic Sources
              </h3>
              {stats.topSources.length === 0 ? (
                <p className="text-sm text-muted">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {stats.topSources.map((source) => {
                    const total = stats.topSources.reduce((s, x) => s + x.count, 0)
                    const pct = total > 0 ? Math.round((source.count / total) * 100) : 0
                    return (
                      <div key={source.source}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-foreground capitalize">{source.source}</span>
                          <span className="text-xs text-muted">{pct}%</span>
                        </div>
                        <div className="h-1.5 bg-[var(--surface-elevated)] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gold rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Device Breakdown */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-gold mb-4 uppercase tracking-wider">
                Devices
              </h3>
              {stats.deviceBreakdown.length === 0 ? (
                <p className="text-sm text-muted">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {stats.deviceBreakdown.map((d) => (
                    <div key={d.device} className="flex items-center justify-between">
                      <span className="text-sm text-foreground capitalize">{d.device}</span>
                      <span className="text-sm text-gold font-[family-name:var(--font-display)]">{d.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-gold mb-4 uppercase tracking-wider">
                Recent Activity
              </h3>
              {stats.recentEvents.length === 0 ? (
                <p className="text-sm text-muted">No activity yet</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {stats.recentEvents.map((event, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        event.event_type === 'page_view' ? 'bg-blue-500/10 text-blue-400' :
                        event.event_type === 'subscribe' ? 'bg-green-500/10 text-green-400' :
                        event.event_type === 'download' ? 'bg-purple-500/10 text-purple-400' :
                        'bg-gold/10 text-gold'
                      }`}>
                        {event.event_type}
                      </span>
                      <span className="text-muted truncate">{event.page_path}</span>
                      <span className="text-muted flex-shrink-0 ml-auto">
                        {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`bg-[var(--surface)] border rounded-xl p-5 ${accent ? 'border-gold/30' : 'border-[var(--border)]'}`}>
      <p className="text-xs text-muted uppercase tracking-wider mb-1 font-[family-name:var(--font-display)]">{label}</p>
      <p className={`text-2xl font-bold font-[family-name:var(--font-display)] ${accent ? 'text-gold' : 'text-foreground'}`}>
        {value.toLocaleString()}
      </p>
    </div>
  )
}
