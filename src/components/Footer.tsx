import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)] mt-24">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-gold flex items-center justify-center text-black font-bold font-[family-name:var(--font-display)] text-xs">
                OF
              </div>
              <span className="font-[family-name:var(--font-display)] font-bold text-foreground">
                Olawale Filani
              </span>
            </div>
            <p className="text-sm text-muted leading-relaxed">
              Claude Code tutorials, AI insights, and automation guides. Subscribe for free access.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-[family-name:var(--font-display)] text-sm font-bold text-gold mb-4 tracking-wider uppercase">Navigate</h4>
            <div className="flex flex-col gap-2">
              <Link href="/" className="text-sm text-muted-light hover:text-gold transition-colors">Home</Link>
              <Link href="/blog" className="text-sm text-muted-light hover:text-gold transition-colors">Articles</Link>
              <Link href="/resources" className="text-sm text-muted-light hover:text-gold transition-colors">Resources</Link>
              <Link href="/subscribe" className="text-sm text-muted-light hover:text-gold transition-colors">Subscribe</Link>
            </div>
          </div>

          {/* Social */}
          <div>
            <h4 className="font-[family-name:var(--font-display)] text-sm font-bold text-gold mb-4 tracking-wider uppercase">Connect</h4>
            <div className="flex flex-col gap-2">
              <a href="#" className="text-sm text-muted-light hover:text-gold transition-colors">TikTok</a>
              <a href="#" className="text-sm text-muted-light hover:text-gold transition-colors">Instagram</a>
              <a href="#" className="text-sm text-muted-light hover:text-gold transition-colors">YouTube</a>
              <a href="#" className="text-sm text-muted-light hover:text-gold transition-colors">Twitter / X</a>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border)] mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted">
            &copy; {new Date().getFullYear()} Olawale Filani. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Link href="#" className="text-xs text-muted hover:text-muted-light transition-colors">Privacy</Link>
            <Link href="#" className="text-xs text-muted hover:text-muted-light transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
