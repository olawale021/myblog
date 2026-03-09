import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug')
  const status = req.nextUrl.searchParams.get('status')

  try {
    if (slug) {
      const post = await queryOne(
        `SELECT p.*, row_to_json(c.*) as category
         FROM posts p LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.slug = $1 AND p.status = 'published'`,
        [slug]
      )
      if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(post)
    }

    let sql = `SELECT p.*, row_to_json(c.*) as category
               FROM posts p LEFT JOIN categories c ON p.category_id = c.id`
    const params: unknown[] = []

    if (status) {
      sql += ` WHERE p.status = $1`
      params.push(status)
    }

    sql += ` ORDER BY p.created_at DESC`

    const data = await query(sql, params)
    return NextResponse.json(data)
  } catch (err) {
    console.error('Posts GET error:', err)
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    const slug = body.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')

    const data = await queryOne(
      `INSERT INTO posts (title, slug, excerpt, content, cover_image, category_id, status, is_featured, reading_time, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        body.title,
        slug,
        body.excerpt || null,
        body.content ? JSON.stringify(body.content) : null,
        body.cover_image || null,
        body.category_id || null,
        body.status || 'draft',
        body.is_featured || false,
        body.reading_time || 1,
        body.status === 'published' ? new Date().toISOString() : null,
      ]
    )

    return NextResponse.json(data)
  } catch (err) {
    console.error('Posts POST error:', err)
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: 'Post ID required' }, { status: 400 })
    }

    if (updates.status === 'published' && !updates.published_at) {
      updates.published_at = new Date().toISOString()
    }

    // Build dynamic UPDATE
    const fields: string[] = []
    const values: unknown[] = []
    let idx = 1

    const allowedFields = ['title', 'excerpt', 'content', 'cover_image', 'category_id', 'status', 'is_featured', 'reading_time', 'published_at']
    for (const key of allowedFields) {
      if (key in updates) {
        fields.push(`${key} = $${idx}`)
        values.push(key === 'content' && updates[key] ? JSON.stringify(updates[key]) : updates[key])
        idx++
      }
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    values.push(id)
    const data = await queryOne(
      `UPDATE posts SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    )

    return NextResponse.json(data)
  } catch (err) {
    console.error('Posts PUT error:', err)
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
