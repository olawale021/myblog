export interface Post {
  id: string
  title: string
  slug: string
  excerpt: string | null
  content: Record<string, unknown> | null
  cover_image: string | null
  category_id: string | null
  status: 'draft' | 'published' | 'archived'
  is_featured: boolean
  reading_time: number
  created_at: string
  updated_at: string
  published_at: string | null
  category?: Category
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
}

export interface Subscriber {
  id: string
  email: string
  source: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  is_active: boolean
  subscribed_at: string
}

export interface AnalyticsEvent {
  id: string
  event_type: string
  page_path: string | null
  post_id: string | null
  subscriber_id: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  referrer: string | null
  user_agent: string | null
  device_type: string | null
  session_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface Resource {
  id: string
  title: string
  description: string | null
  file_url: string
  file_type: string | null
  download_count: number
  is_gated: boolean
  created_at: string
}

// AI types
export type ModelId = 'claude-sonnet-4-20250514' | 'gpt-4o' | 'gemini-2.5-flash'
export type AIAction = 'generate' | 'tutorial' | 'rewrite' | 'expand' | 'summarize' | 'fix_grammar' | 'continue' | 'formal' | 'casual'
