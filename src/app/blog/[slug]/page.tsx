'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { generateHTML } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Youtube from '@tiptap/extension-youtube'
import LinkExtension from '@tiptap/extension-link'
import SubscribeModal from '@/components/SubscribeModal'
import type { Post } from '@/lib/types'

const extensions = [StarterKit, Image, Youtube, LinkExtension]

export default function BlogPostPage() {
  const { slug } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [htmlContent, setHtmlContent] = useState('')
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sub = localStorage.getItem('subscribed')
    if (sub === 'true') setIsSubscribed(true)
  }, [])

  useEffect(() => {
    async function loadPost() {
      try {
        const res = await fetch(`/api/posts?slug=${slug}`)
        if (res.ok) {
          const data = await res.json()
          setPost(data)
          if (data.content) {
            try {
              const content = typeof data.content === 'string' ? JSON.parse(data.content) : data.content
              const html = generateHTML(content, extensions)
              setHtmlContent(html)
            } catch {
              setHtmlContent('<p>Error rendering content.</p>')
            }
          }
        }
      } catch {
        // Post not found
      }
      setLoading(false)
    }
    loadPost()
  }, [slug])

  useEffect(() => {
    if (!isSubscribed && !loading && post) {
      const timer = setTimeout(() => setShowModal(true), 3000)
      return () => clearTimeout(timer)
    }
  }, [isSubscribed, loading, post])

  if (loading) {
    return (
      <div className="max-w-[680px] mx-auto px-6 py-20">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[var(--surface)] rounded w-3/4" />
          <div className="h-4 bg-[var(--surface)] rounded w-1/2" />
          <div className="h-64 bg-[var(--surface)] rounded mt-8" />
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="max-w-[680px] mx-auto px-6 py-20 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold mb-4">Article not found</h1>
        <p className="text-muted">This article doesn&apos;t exist or has been removed.</p>
      </div>
    )
  }

  return (
    <>
      <article className="max-w-[680px] mx-auto px-6 pt-16 pb-20">
        {/* Header — Substack style */}
        <header className="mb-8">
          <h1 className="font-[family-name:var(--font-display)] text-[2.25rem] md:text-[2.75rem] font-bold leading-[1.15] tracking-tight mb-4">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="text-xl text-muted-light leading-relaxed mb-6">{post.excerpt}</p>
          )}

          {/* Author row */}
          <div className="flex items-center justify-between py-4 border-t border-b border-[var(--border)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gold flex items-center justify-center text-black font-bold text-sm font-[family-name:var(--font-display)]">
                OF
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Olawale Filani</p>
                <div className="flex items-center gap-2 text-xs text-muted">
                  {post.published_at && (
                    <time>{new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time>
                  )}
                  {post.category && (
                    <>
                      <span>&middot;</span>
                      <span className="text-gold">{post.category.name}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            {!isSubscribed && (
              <button
                onClick={() => setShowModal(true)}
                className="px-5 py-2 bg-gold text-black text-sm font-semibold rounded-full hover:bg-[#ffe066] transition-colors"
              >
                Subscribe
              </button>
            )}
          </div>
        </header>

        {/* Cover image — full width within column, no border, minimal radius */}
        {post.cover_image && (
          <div className="mb-8 -mx-6 sm:mx-0">
            <img
              src={post.cover_image}
              alt={post.title}
              className="w-full rounded-none sm:rounded-lg"
            />
          </div>
        )}

        {/* Article body — gated if not subscribed */}
        <div className={`relative ${!isSubscribed ? 'max-h-[600px] overflow-hidden' : ''}`}>
          <div
            className="article-body"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
          {!isSubscribed && (
            <div
              className="absolute bottom-0 left-0 right-0 h-[250px] pointer-events-none"
              style={{
                background: 'linear-gradient(to bottom, rgba(10,10,10,0) 0%, rgba(10,10,10,0.95) 70%, rgba(10,10,10,1) 100%)',
              }}
            />
          )}
        </div>

        {/* Share/action bar after article */}
        {isSubscribed && (
          <div className="article-actions">
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href)
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              Copy link
            </button>
            <button
              onClick={() => {
                window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(window.location.href)}`, '_blank')
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
              </svg>
              Share
            </button>
          </div>
        )}

        {/* Subscribe CTA — Substack style */}
        {!isSubscribed && (
          <div className="mt-10 py-10 text-center">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold mb-3">
              Subscribe to Olawale Filani
            </h3>
            <p className="text-muted-light mb-6 max-w-sm mx-auto">
              Claude Code tutorials, AI guides, and resources. Free, straight to your inbox.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="px-8 py-3 bg-gold text-black font-semibold rounded-full hover:bg-[#ffe066] transition-colors text-sm"
            >
              Subscribe
            </button>
            <p className="text-xs text-muted mt-3">Free. No spam. Unsubscribe anytime.</p>
          </div>
        )}

        {/* Post-article subscribe nudge for subscribers */}
        {isSubscribed && (
          <div className="mt-10 pt-8 border-t border-[var(--border)]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gold flex items-center justify-center text-black font-bold text-base font-[family-name:var(--font-display)]">
                OF
              </div>
              <div>
                <p className="font-semibold text-foreground">Olawale Filani</p>
                <p className="text-sm text-muted">Claude Code & AI Tutorials</p>
              </div>
            </div>
          </div>
        )}
      </article>

      <SubscribeModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => {
          setIsSubscribed(true)
          setShowModal(false)
        }}
      />
    </>
  )
}
