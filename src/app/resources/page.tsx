'use client'

import { useEffect, useState } from 'react'
import { trackDownload } from '@/lib/analytics'
import SubscribeModal from '@/components/SubscribeModal'
import type { Resource } from '@/lib/types'

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([])
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sub = localStorage.getItem('subscribed')
    if (sub === 'true') setIsSubscribed(true)

    async function loadResources() {
      try {
        const res = await fetch('/api/resources')
        const data = await res.json()
        if (Array.isArray(data)) setResources(data)
      } catch {
        // Resources not available
      }
      setLoading(false)
    }
    loadResources()
  }, [])

  async function handleDownload(resource: Resource) {
    if (!isSubscribed && resource.is_gated) {
      setShowModal(true)
      return
    }

    await trackDownload(resource.id, resource.title)

    // Increment download count
    await fetch('/api/resources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: resource.id }),
    })

    window.open(resource.file_url, '_blank')
  }

  const fileIcons: Record<string, string> = {
    pdf: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z',
    zip: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    template: 'M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm0 8a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zm12 0a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z',
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="mb-10">
        <span className="inline-block font-[family-name:var(--font-display)] text-xs tracking-[0.3em] uppercase text-gold mb-4">
          Free Downloads
        </span>
        <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mb-4">
          Resources
        </h1>
        <p className="text-muted-light text-lg max-w-xl">
          Free PDFs, templates, and guides to help you master AI tools and Claude Code.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 bg-[var(--surface)] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="text-center py-20 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
          <h3 className="font-[family-name:var(--font-display)] text-lg font-bold mb-2">Resources coming soon</h3>
          <p className="text-sm text-muted">Subscribe to get notified when new resources are available.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resources.map((resource) => (
            <div
              key={resource.id}
              className="card-gold bg-[var(--surface-elevated)] rounded-xl p-6 hover:bg-[var(--surface-hover)] transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center flex-shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.5">
                    <path d={fileIcons[resource.file_type || 'pdf'] || fileIcons.pdf} />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-foreground mb-1">
                    {resource.title}
                  </h3>
                  {resource.description && (
                    <p className="text-sm text-muted-light leading-relaxed mb-3">{resource.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted uppercase">{resource.file_type || 'PDF'} &middot; {resource.download_count} downloads</span>
                    <button
                      onClick={() => handleDownload(resource)}
                      className="px-4 py-1.5 bg-gold text-black text-sm font-semibold rounded-lg hover:bg-[#ffe066] transition-colors"
                    >
                      Download
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SubscribeModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => {
          setIsSubscribed(true)
          setShowModal(false)
        }}
      />
    </div>
  )
}
