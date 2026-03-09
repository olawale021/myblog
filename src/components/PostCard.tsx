import Link from 'next/link'
import type { Post } from '@/lib/types'

interface PostCardProps {
  post: Post
  featured?: boolean
}

export default function PostCard({ post, featured = false }: PostCardProps) {
  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <article className={`card-gold bg-[var(--surface-elevated)] rounded-lg overflow-hidden transition-all hover:bg-[var(--surface-hover)] ${featured ? 'md:flex' : ''}`}>
        {/* Cover Image */}
        {post.cover_image && (
          <div className={`relative overflow-hidden ${featured ? 'md:w-1/2' : 'aspect-video'}`}>
            <img
              src={post.cover_image}
              alt={post.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface-elevated)] to-transparent opacity-40" />
          </div>
        )}

        {/* Content */}
        <div className={`p-5 ${featured ? 'md:w-1/2 md:p-8 md:flex md:flex-col md:justify-center' : ''}`}>
          {/* Category */}
          {post.category && (
            <span className="inline-block text-xs font-[family-name:var(--font-display)] text-gold uppercase tracking-widest mb-2">
              {post.category.name}
            </span>
          )}

          <h3 className={`font-[family-name:var(--font-display)] font-bold text-foreground group-hover:text-gold transition-colors leading-tight ${featured ? 'text-xl md:text-2xl' : 'text-base'}`}>
            {post.title}
          </h3>

          {post.excerpt && (
            <p className={`text-muted-light mt-2 leading-relaxed ${featured ? 'text-sm md:text-base' : 'text-sm line-clamp-2'}`}>
              {post.excerpt}
            </p>
          )}

          <div className="flex items-center gap-3 mt-4 text-xs text-muted">
            {post.published_at && (
              <time>{new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time>
            )}
            <span>&middot;</span>
            <span>{post.reading_time} min read</span>
          </div>
        </div>
      </article>
    </Link>
  )
}
