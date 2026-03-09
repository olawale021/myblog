'use client'

import type { Category } from '@/lib/types'

interface CategoryTabsProps {
  categories: Category[]
  activeSlug: string | null
  onSelect: (slug: string | null) => void
}

export default function CategoryTabs({ categories, activeSlug, onSelect }: CategoryTabsProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <button
        onClick={() => onSelect(null)}
        className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
          activeSlug === null
            ? 'bg-gold text-black'
            : 'bg-[var(--surface-elevated)] text-muted-light hover:text-foreground hover:bg-[var(--surface-hover)] border border-[var(--border)]'
        }`}
      >
        All
      </button>

      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat.slug)}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
            activeSlug === cat.slug
              ? 'bg-gold text-black'
              : 'bg-[var(--surface-elevated)] text-muted-light hover:text-foreground hover:bg-[var(--surface-hover)] border border-[var(--border)]'
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  )
}
