'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageView, trackScroll } from '@/lib/analytics'

export default function AnalyticsTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname.startsWith('/dashboard')) return
    trackPageView(pathname)
  }, [pathname])

  // Scroll depth tracking
  useEffect(() => {
    let maxScroll = 0
    const thresholds = [25, 50, 75, 100]
    const tracked = new Set<number>()

    function handleScroll() {
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight
      if (scrollHeight <= 0) return
      const scrollPercent = Math.round((window.scrollY / scrollHeight) * 100)

      if (scrollPercent > maxScroll) {
        maxScroll = scrollPercent
        for (const threshold of thresholds) {
          if (scrollPercent >= threshold && !tracked.has(threshold)) {
            tracked.add(threshold)
            trackScroll(threshold)
          }
        }
      }
    }

    if (pathname.startsWith('/dashboard')) return

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [pathname])

  return null
}
