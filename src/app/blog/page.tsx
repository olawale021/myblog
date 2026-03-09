'use client'

import { useEffect, useState } from 'react'
import type { Post, Category } from '@/lib/types'
import PostCard from '@/components/PostCard'
import CategoryTabs from '@/components/CategoryTabs'

export default function BlogPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      const [postsRes, catsRes] = await Promise.all([
        fetch('/api/posts?status=published').then((r) => r.json()),
        fetch('/api/categories').then((r) => r.json()),
      ])

      if (Array.isArray(postsRes)) setPosts(postsRes)
      if (Array.isArray(catsRes)) setCategories(catsRes)
      setLoading(false)
    }
    loadData()
  }, [])

  const filteredPosts = activeCategory
    ? posts.filter((p) => p.category?.slug === activeCategory)
    : posts

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="mb-10">
        <span className="inline-block font-[family-name:var(--font-display)] text-xs tracking-[0.3em] uppercase text-gold mb-4">
          Blog
        </span>
        <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mb-4">
          All Articles
        </h1>
        <p className="text-muted-light text-lg max-w-xl">
          Claude Code tutorials, AI tool reviews, automation guides, and more.
        </p>
      </div>

      <CategoryTabs
        categories={categories}
        activeSlug={activeCategory}
        onSelect={setActiveCategory}
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-[var(--surface)] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      {!loading && filteredPosts.length === 0 && (
        <div className="text-center py-20 text-muted">
          <p>No articles found.</p>
        </div>
      )}
    </div>
  )
}
