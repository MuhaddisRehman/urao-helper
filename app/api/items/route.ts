import { NextResponse } from 'next/server'
import { SessionManager } from '@/lib/auth/session'
import * as db from '@/lib/db/queries'

export async function GET(request: Request) {
  try {
    // Validate session
    const session = await SessionManager.validateSession(request)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search') || ''

    const { items, total } = await db.getItems({ page, limit, search })

    return NextResponse.json(
      { items, total, page, limit },
      {
        headers: {
          'Cache-Control': 's-maxage=300, stale-while-revalidate=600',
        },
      }
    )
  } catch (error) {
    console.error('Error fetching items:', error)
    return NextResponse.json(
      { error: 'Failed to fetch items' },
      { status: 500 }
    )
  }
}
