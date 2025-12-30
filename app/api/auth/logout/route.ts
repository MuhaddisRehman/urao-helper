import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SessionManager } from '@/lib/auth/session'

export async function POST() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('session_token')?.value

    if (token) {
      await SessionManager.deleteSession(token)
    }

    await SessionManager.clearSessionCookie()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { error: 'An error occurred during logout' },
      { status: 500 }
    )
  }
}
