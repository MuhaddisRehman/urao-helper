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

    const recentRuns = await db.getRecentScrapeRuns(10)
    const latestRun = await db.getLatestScrapeRun()
    const isRunning = await db.hasScrapeRunning()

    return NextResponse.json(
      {
        is_running: isRunning,
        latest_run: latestRun,
        recent_runs: recentRuns,
      },
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    )
  } catch (error) {
    console.error('Error fetching scraper status:', error)
    return NextResponse.json(
      { error: 'Failed to fetch scraper status' },
      { status: 500 }
    )
  }
}
