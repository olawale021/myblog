import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

export async function GET() {
  try {
    const data = await query('SELECT * FROM resources ORDER BY created_at DESC')
    return NextResponse.json(data)
  } catch (err) {
    console.error('Resources error:', err)
    return NextResponse.json([])
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id } = await req.json()
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    await queryOne(
      'UPDATE resources SET download_count = download_count + 1 WHERE id = $1',
      [id]
    )
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Resources PATCH error:', err)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
