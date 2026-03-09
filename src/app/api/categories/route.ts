import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET() {
  try {
    const data = await query('SELECT * FROM categories ORDER BY name')
    return NextResponse.json(data)
  } catch (err) {
    console.error('Categories error:', err)
    return NextResponse.json([])
  }
}
