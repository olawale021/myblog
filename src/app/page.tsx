'use client'

import { useEffect, useState } from 'react'
import type { Post, Category } from '@/lib/types'
import PostCard from '@/components/PostCard'
import CategoryTabs from '@/components/CategoryTabs'
import Link from 'next/link'

const demoPosts: Post[] = [
  {
    id: '1',
    title: 'Getting Started with Claude Code: The Complete Guide',
    slug: 'getting-started-claude-code',
    excerpt: 'Everything you need to know to start using Claude Code effectively. From installation to your first AI-powered project.',
    content: null,
    cover_image: 'https://images.unsplash.com/photo-1629654297299-c8506221ca97?w=800&q=80',
    category_id: '1',
    status: 'published',
    is_featured: true,
    reading_time: 8,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
    category: { id: '1', name: 'Claude Code', slug: 'claude-code', description: null },
  },
  {
    id: '2',
    title: '10 AI Automation Workflows That Save Hours',
    slug: 'ai-automation-workflows',
    excerpt: 'Automate repetitive tasks with these proven AI workflows. Real examples you can implement today.',
    content: null,
    cover_image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&q=80',
    category_id: '3',
    status: 'published',
    is_featured: false,
    reading_time: 6,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
    category: { id: '3', name: 'Automation', slug: 'automation', description: null },
  },
  {
    id: '3',
    title: 'Build an AI Agent from Scratch with Claude',
    slug: 'build-ai-agent-claude',
    excerpt: 'Step-by-step tutorial on building your first AI agent using Claude\'s API and tool use capabilities.',
    content: null,
    cover_image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
    category_id: '4',
    status: 'published',
    is_featured: false,
    reading_time: 12,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
    category: { id: '4', name: 'Tutorials', slug: 'tutorials', description: null },
  },
  {
    id: '4',
    title: 'The Best AI Tools in 2026: What Actually Works',
    slug: 'best-ai-tools-2026',
    excerpt: 'Cutting through the hype. Here are the AI tools that deliver real results for creators and developers.',
    content: null,
    cover_image: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&q=80',
    category_id: '2',
    status: 'published',
    is_featured: false,
    reading_time: 5,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
    category: { id: '2', name: 'AI Tools', slug: 'ai-tools', description: null },
  },
]

const demoCategories: Category[] = [
  { id: '1', name: 'Claude Code', slug: 'claude-code', description: null },
  { id: '2', name: 'AI Tools', slug: 'ai-tools', description: null },
  { id: '3', name: 'Automation', slug: 'automation', description: null },
  { id: '4', name: 'Tutorials', slug: 'tutorials', description: null },
  { id: '5', name: 'Resources', slug: 'resources', description: null },
]

export default function HomePage() {
  const [posts, setPosts] = useState<Post[]>(demoPosts)
  const [categories, setCategories] = useState<Category[]>(demoCategories)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  useEffect(() => {
    async function loadData() {
      try {
        const [postsRes, catsRes] = await Promise.all([
          fetch('/api/posts?status=published').then((r) => r.json()),
          fetch('/api/categories').then((r) => r.json()),
        ])

        if (Array.isArray(postsRes) && postsRes.length > 0) setPosts(postsRes)
        if (Array.isArray(catsRes) && catsRes.length > 0) setCategories(catsRes)
      } catch {
        // Use demo data if DB not configured
      }
    }
    loadData()
  }, [])

  const filteredPosts = activeCategory
    ? posts.filter((p) => p.category?.slug === activeCategory)
    : posts

  const featuredPost = posts.find((p) => p.is_featured)
  const regularPosts = filteredPosts.filter((p) => p.id !== featuredPost?.id)

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault()
    setSubscribeStatus('loading')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (res.ok) {
        setSubscribeStatus('success')
        localStorage.setItem('subscribed', 'true')
        localStorage.setItem('subscriber_email', email)
      } else {
        setSubscribeStatus('error')
      }
    } catch {
      setSubscribeStatus('error')
    }
  }

  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(var(--gold) 1px, transparent 1px), linear-gradient(90deg, var(--gold) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[radial-gradient(ellipse_at_center,rgba(253,198,0,0.08)_0%,transparent_70%)]" />

        <div className="relative max-w-6xl mx-auto px-6 pt-24 pb-20">
          <div className="max-w-3xl">
            <div className="animate-fade-in-up stagger-1">
              <span className="inline-block font-[family-name:var(--font-display)] text-xs tracking-[0.3em] uppercase text-gold mb-6">
                Claude Code &middot; AI &middot; Automation
              </span>
            </div>

            <h1 className="animate-fade-in-up stagger-2 font-[family-name:var(--font-display)] text-4xl md:text-6xl font-bold leading-[1.1] mb-6">
              Learn AI.<br />
              <span className="text-gold-gradient">Build faster.</span><br />
              Ship more.
            </h1>

            <p className="animate-fade-in-up stagger-3 text-lg md:text-xl text-muted-light max-w-xl leading-relaxed mb-8">
              Practical Claude Code tutorials, AI automation guides, and developer resources. No fluff, just what works.
            </p>

            <div className="animate-fade-in-up stagger-4">
              {subscribeStatus === 'success' ? (
                <div className="flex items-center gap-3 text-gold">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span className="font-medium">You&apos;re in! Check your inbox.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-md">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="flex-1 px-4 py-3 bg-[var(--surface)] border border-[var(--border)] rounded-lg text-foreground placeholder:text-muted focus:outline-none focus:border-gold/50 focus:ring-1 focus:ring-gold/30 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={subscribeStatus === 'loading'}
                    className="px-6 py-3 bg-gold text-black font-semibold rounded-lg hover:bg-[#ffe066] transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {subscribeStatus === 'loading' ? 'Joining...' : 'Subscribe Free'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Post */}
      {featuredPost && (
        <section className="max-w-6xl mx-auto px-6 mb-16">
          <div className="animate-fade-in-up stagger-5">
            <span className="inline-block font-[family-name:var(--font-display)] text-xs tracking-[0.3em] uppercase text-gold mb-4">
              Featured
            </span>
            <PostCard post={featuredPost} featured />
          </div>
        </section>
      )}

      {/* Category Tabs + Posts Grid */}
      <section className="max-w-6xl mx-auto px-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Latest Articles</h2>
          <Link href="/blog" className="text-sm text-gold hover:text-[#ffe066] transition-colors">
            View all &rarr;
          </Link>
        </div>

        <CategoryTabs
          categories={categories}
          activeSlug={activeCategory}
          onSelect={setActiveCategory}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {regularPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>

        {regularPosts.length === 0 && (
          <div className="text-center py-20 text-muted">
            <p>No articles in this category yet.</p>
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="max-w-6xl mx-auto px-6 mt-24">
        <div className="relative bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-10 md:p-16 text-center overflow-hidden">
          <div className="absolute top-0 left-0 w-20 h-20 border-t-2 border-l-2 border-gold/30 rounded-tl-2xl" />
          <div className="absolute bottom-0 right-0 w-20 h-20 border-b-2 border-r-2 border-gold/30 rounded-br-2xl" />

          <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold mb-4">
            Don&apos;t miss the next <span className="text-gold">tutorial</span>
          </h2>
          <p className="text-muted-light max-w-md mx-auto mb-8">
            Join the community. Get free Claude Code guides, AI workflows, and resources delivered to your inbox.
          </p>
          <Link
            href="/subscribe"
            className="inline-block px-8 py-3 bg-gold text-black font-semibold rounded-full hover:bg-[#ffe066] transition-colors"
          >
            Subscribe Free
          </Link>
        </div>
      </section>
    </>
  )
}
