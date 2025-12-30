import { cookies } from 'next/headers'
import * as db from '../db/queries'
import type { Session } from '../db/types'

const SESSION_COOKIE_NAME = 'session_token'
const SESSION_EXPIRE_DAYS = parseInt(process.env.SESSION_EXPIRE_DAYS || '30')

export class SessionManager {
  static async validateInviteCode(code: string): Promise<boolean> {
    const inviteCode = await db.getInviteCode(code)

    if (!inviteCode || !inviteCode.is_active) {
      return false
    }

    // Check expiration
    if (inviteCode.expires_at && inviteCode.expires_at < new Date()) {
      return false
    }

    // Check max uses
    if (inviteCode.max_uses !== null && inviteCode.used_count >= inviteCode.max_uses) {
      return false
    }

    return true
  }

  static async createSession(code: string): Promise<string> {
    const inviteCode = await db.getInviteCode(code)

    if (!inviteCode) {
      throw new Error('Invalid invite code')
    }

    // Generate session token
    const sessionToken = crypto.randomUUID()

    // Calculate expiry
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRE_DAYS)

    // Create session in database
    await db.createSession({
      session_token: sessionToken,
      invite_code_id: inviteCode.id,
      expires_at: expiresAt,
    })

    // Increment code usage
    await db.incrementCodeUsage(inviteCode.id)

    return sessionToken
  }

  static async getSession(token: string): Promise<Session | null> {
    return await db.getSession(token)
  }

  static async deleteSession(token: string): Promise<void> {
    await db.deleteSession(token)
  }

  static async validateSession(request: Request): Promise<Session | null> {
    const cookieStore = await cookies()
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value

    if (!token) {
      return null
    }

    const session = await this.getSession(token)

    if (!session || session.expires_at < new Date()) {
      return null
    }

    return session
  }

  static async setSessionCookie(token: string): Promise<void> {
    const cookieStore = await cookies()
    const maxAge = SESSION_EXPIRE_DAYS * 24 * 60 * 60 // in seconds

    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge,
      path: '/',
    })
  }

  static async clearSessionCookie(): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.delete(SESSION_COOKIE_NAME)
  }

  static async cleanupExpiredSessions(): Promise<void> {
    await db.cleanupExpiredSessions()
  }
}
