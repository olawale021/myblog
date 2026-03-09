import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 })
    }

    const url = new URL(req.url)
    const utm_source = url.searchParams.get('utm_source')
    const utm_medium = url.searchParams.get('utm_medium')
    const utm_campaign = url.searchParams.get('utm_campaign')

    await queryOne(
      `INSERT INTO subscribers (email, source, utm_source, utm_medium, utm_campaign)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET
         utm_source = COALESCE(EXCLUDED.utm_source, subscribers.utm_source),
         utm_medium = COALESCE(EXCLUDED.utm_medium, subscribers.utm_medium),
         utm_campaign = COALESCE(EXCLUDED.utm_campaign, subscribers.utm_campaign)
       RETURNING *`,
      [
        email.toLowerCase().trim(),
        utm_source || 'direct',
        utm_source,
        utm_medium,
        utm_campaign,
      ]
    )

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Subscribe error:', err)
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
  }
}
