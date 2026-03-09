'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[var(--background)]/80 backdrop-blur-xl border-b border-[var(--border)]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-full bg-gold flex items-center justify-center text-black font-bold font-[family-name:var(--font-display)] text-sm">
            OF
          </div>
          <span className="font-[family-name:var(--font-display)] font-bold text-foreground tracking-tight hidden sm:block">
            Olawale Filani
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <Link href="/" className="text-sm text-muted-light hover:text-gold transition-colors">
            Home
          </Link>
          <Link href="/blog" className="text-sm text-muted-light hover:text-gold transition-colors">
            Articles
          </Link>
          <Link href="/resources" className="text-sm text-muted-light hover:text-gold transition-colors">
            Resources
          </Link>
          <Link
            href="/subscribe"
            className="px-5 py-2 bg-gold text-black text-sm font-semibold rounded-full hover:bg-[#ffe066] transition-colors"
          >
            Subscribe
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden text-foreground p-2"
          aria-label="Toggle menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <path d="M3 12h18M3 6h18M3 18h18" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--background)]">
          <div className="px-6 py-4 flex flex-col gap-4">
            <Link href="/" onClick={() => setMobileOpen(false)} className="text-muted-light hover:text-gold transition-colors">Home</Link>
            <Link href="/blog" onClick={() => setMobileOpen(false)} className="text-muted-light hover:text-gold transition-colors">Articles</Link>
            <Link href="/resources" onClick={() => setMobileOpen(false)} className="text-muted-light hover:text-gold transition-colors">Resources</Link>
            <Link
              href="/subscribe"
              onClick={() => setMobileOpen(false)}
              className="px-5 py-2 bg-gold text-black text-sm font-semibold rounded-full text-center hover:bg-[#ffe066] transition-colors"
            >
              Subscribe
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}
