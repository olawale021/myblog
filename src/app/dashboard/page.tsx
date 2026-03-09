'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Post } from '@/lib/types'

export default function DashboardPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadPosts() {
      try {
        const res = await fetch('/api/posts')
        const data = await res.json()
        if (Array.isArray(data)) setPosts(data)
      } catch {
        // No posts yet
      }
      setLoading(false)
    }
    loadPosts()
  }, [])

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">Posts</h1>
        <Link
          href="/dashboard/editor"
          className="px-5 py-2.5 bg-gold text-black font-semibold rounded-lg hover:bg-[#ffe066] transition-colors text-sm"
        >
          + New Post
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-[var(--surface)] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
          <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2">
              <path d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <h3 className="font-[family-name:var(--font-display)] text-lg font-bold mb-2">No posts yet</h3>
          <p className="text-sm text-muted mb-6">Create your first article to get started.</p>
          <Link
            href="/dashboard/editor"
            className="inline-block px-6 py-2.5 bg-gold text-black font-semibold rounded-lg hover:bg-[#ffe066] transition-colors text-sm"
          >
            Write Your First Post
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/dashboard/editor?id=${post.id}`}
              className="flex items-center justify-between p-4 bg-[var(--surface)] border border-[var(--border)] rounded-lg hover:bg-[var(--surface-hover)] transition-colors group"
            >
              <div className="flex items-center gap-4 min-w-0">
                {post.cover_image ? (
                  <img src={post.cover_image} alt="" className="w-12 h-12 rounded object-cover flex-shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded bg-[var(--surface-elevated)] flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <h3 className="font-medium text-foreground group-hover:text-gold transition-colors truncate">
                    {post.title}
                  </h3>
                  <p className="text-xs text-muted mt-1">
                    {post.category?.name && <span>{post.category.name} &middot; </span>}
                    {new Date(post.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                post.status === 'published'
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                  : post.status === 'archived'
                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                  : 'bg-gold/10 text-gold border border-gold/20'
              }`}>
                {post.status}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
