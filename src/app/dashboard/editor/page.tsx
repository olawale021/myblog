'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import TiptapEditor from '@/components/editor/TiptapEditor'
import type { Category } from '@/lib/types'

export default function EditorPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-96 bg-[var(--surface)] rounded-xl" />}>
      <EditorContent />
    </Suspense>
  )
}

function EditorContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const editId = searchParams.get('id')

  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [content, setContent] = useState<Record<string, unknown> | undefined>()
  const [categories, setCategories] = useState<Category[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch('/api/categories')
        const data = await res.json()
        if (Array.isArray(data)) setCategories(data)
      } catch {
        // Categories not available
      }
    }
    loadCategories()
  }, [])

  useEffect(() => {
    if (!editId) return
    async function loadPost() {
      const res = await fetch(`/api/posts`)
      const posts = await res.json()
      const post = Array.isArray(posts) ? posts.find((p: { id: string }) => p.id === editId) : null
      if (post) {
        setTitle(post.title)
        setExcerpt(post.excerpt || '')
        setCoverImage(post.cover_image || '')
        setCategoryId(post.category_id || '')
        const postContent = typeof post.content === 'string' ? JSON.parse(post.content) : post.content
        setContent(postContent)
      }
    }
    loadPost()
  }, [editId])

  async function handleSave(status: 'draft' | 'published') {
    if (!title.trim()) return alert('Title is required')
    setSaving(true)

    try {
      const body = {
        ...(editId ? { id: editId } : {}),
        title,
        excerpt,
        cover_image: coverImage,
        category_id: categoryId || null,
        content,
        status,
        reading_time: Math.max(1, Math.ceil((JSON.stringify(content).length || 0) / 1500)),
      }

      const res = await fetch('/api/posts', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
        if (!editId) {
          const data = await res.json()
          router.push(`/dashboard/editor?id=${data.id}`)
        }
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to save')
      }
    } catch {
      alert('Failed to save')
    }
    setSaving(false)
  }

  async function handleCoverUpload() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      const localUrl = URL.createObjectURL(file)
      setCoverImage(localUrl)

      const formData = new FormData()
      formData.append('file', file)
      formData.append('bucket', 'covers')

      try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData })
        const data = await res.json()
        if (data.url) setCoverImage(data.url)
        if (data.error) console.warn('Cover upload failed:', data.error)
      } catch {
        console.warn('Cover upload failed, using local preview')
      }
    }
    input.click()
  }

  return (
    <div>
      {/* Sticky top bar */}
      <div className="sticky top-16 z-30 -mx-6 px-6 py-3 bg-[var(--background)]/80 backdrop-blur-md border-b border-[var(--border)] mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="bg-transparent border border-[var(--border)] rounded-lg px-3 py-1.5 text-xs text-muted-light focus:outline-none focus:border-gold/50 appearance-none"
          >
            <option value="">Category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          {saved && (
            <span className="text-xs text-green-400 flex items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Saved
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSave('draft')}
            disabled={saving}
            className="px-4 py-1.5 text-sm text-muted-light hover:text-foreground transition-colors disabled:opacity-50"
          >
            Save draft
          </button>
          <button
            onClick={() => handleSave('published')}
            disabled={saving}
            className="px-5 py-1.5 bg-gold text-black text-sm font-semibold rounded-full hover:bg-[#ffe066] transition-colors disabled:opacity-50"
          >
            {saving ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Writing area — Substack-style centered column */}
      <div className="max-w-[680px] mx-auto">
        {/* Cover image */}
        {coverImage ? (
          <div className="relative mb-8 group">
            <img
              src={coverImage}
              alt="Cover"
              className="w-full rounded-lg"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 rounded-lg">
              <button
                onClick={handleCoverUpload}
                className="px-4 py-2 bg-white/90 text-black text-sm font-medium rounded-full hover:bg-white transition-colors"
              >
                Replace
              </button>
              <button
                onClick={() => setCoverImage('')}
                className="px-4 py-2 bg-red-500/90 text-white text-sm font-medium rounded-full hover:bg-red-500 transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6 flex items-center gap-3">
            <button
              onClick={handleCoverUpload}
              className="flex items-center gap-2 text-sm text-muted hover:text-gold transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              Add cover image
            </button>
            <span className="text-muted text-xs">or</span>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="paste image URL"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none border-b border-transparent focus:border-gold/50 py-1"
            />
          </div>
        )}

        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full text-[2.25rem] md:text-[2.75rem] font-[family-name:var(--font-display)] font-bold bg-transparent border-none outline-none text-foreground placeholder:text-[var(--border)] leading-[1.15] tracking-tight mb-2"
        />

        {/* Subtitle / excerpt */}
        <textarea
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Write a subtitle..."
          rows={1}
          className="w-full text-xl bg-transparent border-none outline-none text-muted-light placeholder:text-[var(--border)] leading-relaxed resize-none mb-8"
        />

        {/* Divider before content */}
        <div className="border-t border-[var(--border)] mb-8" />
      </div>

      {/* Editor */}
      <TiptapEditor content={content} onChange={setContent} onTitleGenerated={setTitle} />
    </div>
  )
}
