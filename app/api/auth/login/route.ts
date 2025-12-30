import { NextResponse } from 'next/server'
import { SessionManager } from '@/lib/auth/session'

export async function POST(request: Request) {
  try {
    const { code } = await request.json()

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Invite code is required' },
        { status: 400 }
      )
    }

    // Validate invite code
    const isValid = await SessionManager.validateInviteCode(code)

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid or expired invite code' },
        { status: 401 }
      )
    }

    // Create session
    const sessionToken = await SessionManager.createSession(code)

    // Set session cookie
    await SessionManager.setSessionCookie(sessionToken)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'An error occurred during login' },
      { status: 500 }
    )
  }
}
