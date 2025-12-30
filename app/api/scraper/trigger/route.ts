import { NextResponse } from 'next/server'
import { SessionManager } from '@/lib/auth/session'
import { scraper } from '@/lib/scraper'
import * as db from '@/lib/db/queries'

export async function POST(request: Request) {
  try {
    // Validate session
    const session = await SessionManager.validateSession(request)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if scrape is already running
    const isRunning = await db.hasScrapeRunning()
    if (isRunning) {
      return NextResponse.json(
        { error: 'Scrape is already in progress' },
        { status: 409 }
      )
    }

    // Start scrape in background (don't await)
    scraper.run().catch((error) => {
      console.error('Background scrape failed:', error)
    })

    return NextResponse.json({ status: 'started', message: 'Scrape has been triggered' })
  } catch (error) {
    console.error('Error triggering scrape:', error)
    return NextResponse.json(
      { error: 'Failed to trigger scrape' },
      { status: 500 }
    )
  }
}
