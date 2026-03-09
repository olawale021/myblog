import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET() {
  try {
    const data = await query('SELECT * FROM subscribers ORDER BY subscribed_at DESC')
    return NextResponse.json(data)
  } catch (err) {
    console.error('Subscribers error:', err)
    return NextResponse.json([])
  }
}
