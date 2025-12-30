import { NextResponse } from 'next/server'
import { SessionManager } from '@/lib/auth/session'

export async function GET(request: Request) {
  try {
    const session = await SessionManager.validateSession(request)

    if (!session) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      )
    }

    return NextResponse.json({
      authenticated: true,
      session: {
        created_at: session.created_at,
        expires_at: session.expires_at,
      },
    })
  } catch (error) {
    console.error('Session check error:', error)
    return NextResponse.json(
      { error: 'An error occurred while checking session' },
      { status: 500 }
    )
  }
}
