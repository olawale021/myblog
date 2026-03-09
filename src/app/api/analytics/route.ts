import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

export async function GET(req: NextRequest) {
  const period = req.nextUrl.searchParams.get('period') || '7d'

  try {
    let dateFilter = ''
    const params: unknown[] = []

    if (period === '7d') {
      dateFilter = `WHERE ae.created_at >= NOW() - INTERVAL '7 days'`
    } else if (period === '30d') {
      dateFilter = `WHERE ae.created_at >= NOW() - INTERVAL '30 days'`
    }

    const events = await query(
      `SELECT * FROM analytics_events ae ${dateFilter} ORDER BY ae.created_at DESC LIMIT 1000`,
      params
    )

    const subCount = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM subscribers`
    )

    return NextResponse.json({
      events,
      subscriberCount: parseInt(subCount?.count || '0'),
    })
  } catch (err) {
    console.error('Analytics GET error:', err)
    return NextResponse.json({ events: [], subscriberCount: 0 })
  }
}

const BOT_PATTERN = /bot|crawl|spider|slurp|bingpreview|mediapartners|facebookexternalhit|linkedinbot|twitterbot|whatsapp|telegram|pingdom|uptimerobot|googleother|gptbot|chatgpt|claude|perplexity|bytespider|yandex|baidu|semrush|ahrefs|mj12bot|dotbot|petalbot|headlesschrome|phantomjs|puppeteer|lighthouse/i

function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true
  return BOT_PATTERN.test(userAgent)
}

export async function POST(req: NextRequest) {
  try {
    const event = await req.json()

    if (isBot(event.user_agent)) {
      return NextResponse.json({ success: true })
    }

    if (event.page_path?.startsWith('/dashboard')) {
      return NextResponse.json({ success: true })
    }

    await queryOne(
      `INSERT INTO analytics_events (event_type, page_path, post_id, referrer, user_agent, device_type, session_id, utm_source, utm_medium, utm_campaign, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        event.event_type,
        event.page_path,
        event.post_id || null,
        event.referrer,
        event.user_agent,
        event.device_type,
        event.session_id,
        event.utm_source,
        event.utm_medium,
        event.utm_campaign,
        event.metadata ? JSON.stringify(event.metadata) : null,
      ]
    )

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Analytics POST error:', err)
    return NextResponse.json({ error: 'Failed to log event' }, { status: 500 })
  }
}
