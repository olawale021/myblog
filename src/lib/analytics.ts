'use client'

import { v4 as uuidv4 } from 'uuid'

function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  let sessionId = sessionStorage.getItem('session_id')
  if (!sessionId) {
    sessionId = uuidv4()
    sessionStorage.setItem('session_id', sessionId)
  }
  return sessionId
}

function getDeviceType(): string {
  if (typeof window === 'undefined') return 'unknown'
  const width = window.innerWidth
  if (width < 768) return 'mobile'
  if (width < 1024) return 'tablet'
  return 'desktop'
}

function getUTMParams() {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  return {
    utm_source: params.get('utm_source'),
    utm_medium: params.get('utm_medium'),
    utm_campaign: params.get('utm_campaign'),
  }
}

export async function trackEvent(
  eventType: string,
  metadata?: Record<string, unknown>
) {
  const utm = getUTMParams()

  try {
    await fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: eventType,
        page_path: typeof window !== 'undefined' ? window.location.pathname : null,
        referrer: typeof document !== 'undefined' ? document.referrer : null,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        device_type: getDeviceType(),
        session_id: getSessionId(),
        utm_source: utm.utm_source,
        utm_medium: utm.utm_medium,
        utm_campaign: utm.utm_campaign,
        metadata: metadata || null,
      }),
    })
  } catch {
    // Analytics tracking is non-critical
  }
}

export async function trackPageView(pagePath?: string) {
  await trackEvent('page_view', { path: pagePath || window.location.pathname })
}

export async function trackClick(buttonId: string) {
  await trackEvent('click', { button_id: buttonId })
}

export async function trackDownload(resourceId: string, fileName: string) {
  await trackEvent('download', { resource_id: resourceId, file_name: fileName })
}

export async function trackScroll(depth: number) {
  await trackEvent('scroll', { scroll_depth: depth })
}
