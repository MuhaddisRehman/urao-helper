/**
 * uARO Control Panel Authentication
 * Handles login and session management for accessing protected pages
 *
 * Supports two authentication modes:
 * 1. Cookie file: Read session cookies from .uaro-cookies file (recommended)
 * 2. Login: Attempt to login (will fail if CAPTCHA is required)
 */

import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

export interface UaroAuthConfig {
  username: string
  password: string
  baseUrl: string
  cookieFile?: string // Optional path to cookie file
}

export class UaroAuth {
  private config: UaroAuthConfig
  private cookies: string[] = []
  private isAuthenticated = false
  private usingCookieFile = false

  constructor(config: UaroAuthConfig) {
    this.config = {
      ...config,
      cookieFile: config.cookieFile || join(process.cwd(), '.uaro-cookies')
    }

    // Try to load cookies from file on initialization
    this.loadCookiesFromFile()
  }

  /**
   * Load cookies from .uaro-cookies file if it exists
   */
  private loadCookiesFromFile(): void {
    if (!this.config.cookieFile) return

    try {
      if (existsSync(this.config.cookieFile)) {
        const content = readFileSync(this.config.cookieFile, 'utf-8')
        const lines = content.split('\n')

        for (const line of lines) {
          const trimmed = line.trim()
          // Skip empty lines and comments
          if (!trimmed || trimmed.startsWith('#')) continue

          // Parse cookie line (format: name=value)
          if (trimmed.includes('=')) {
            this.cookies.push(trimmed)
          }
        }

        if (this.cookies.length > 0) {
          this.isAuthenticated = true
          this.usingCookieFile = true
          console.log(`✓ Loaded ${this.cookies.length} cookie(s) from ${this.config.cookieFile}`)
        }
      }
    } catch (error) {
      console.warn(`Warning: Could not load cookies from ${this.config.cookieFile}:`, error)
    }
  }

  /**
   * Login to uARO control panel
   * Note: This will fail if CAPTCHA is required. Use cookie file instead.
   */
  async login(): Promise<void> {
    // If using cookie file, skip login
    if (this.usingCookieFile) {
      console.log('Using cookies from file, skipping login')
      return
    }

    console.log('Logging in to uARO...')

    try {
      // Step 1: Get login page to retrieve any necessary tokens/cookies
      const loginPageUrl = `${this.config.baseUrl}/cp/?module=account&action=login`
      const loginPageResponse = await fetch(loginPageUrl, {
        headers: this.getHeaders(),
      })

      // Store initial cookies
      this.storeCookies(loginPageResponse)

      // Step 2: Submit login form
      const loginUrl = `${this.config.baseUrl}/cp/?module=account&action=login`

      // Create form data
      const formData = new URLSearchParams({
        username: this.config.username,
        password: this.config.password,
        server: 'Uaro', // Based on hidden field in login form
      })

      const loginResponse = await fetch(loginUrl, {
        method: 'POST',
        headers: {
          ...this.getHeaders(),
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: this.getCookieHeader(),
        },
        body: formData.toString(),
        redirect: 'follow', // Follow redirects to complete login
      })

      // Store session cookies
      this.storeCookies(loginResponse)

      // Debug: Log cookies received
      if (process.env.NODE_ENV === 'development') {
        console.log('Cookies after login:', this.cookies)
        console.log('Login response status:', loginResponse.status)
        console.log('Login response URL:', loginResponse.url)
      }

      // Check if login was successful by examining the response body
      const responseText = await loginResponse.text()

      // If response contains login form, login failed
      if (responseText.includes('name="password"') && responseText.includes('name="username"')) {
        // Check for specific error messages
        if (responseText.includes('Invalid username') || responseText.includes('Invalid password')) {
          throw new Error('Login failed: Invalid credentials')
        } else if (responseText.includes('Security Code') || responseText.includes('g-recaptcha')) {
          const helpMessage = [
            'Login failed: CAPTCHA required',
            '',
            'To fix this:',
            '1. Login manually at https://uaro.net/cp/',
            '2. Open browser DevTools (F12) → Application → Cookies',
            '3. Copy cookies that start with "flux" or contain "sess"',
            '4. Create file .uaro-cookies in project root with format:',
            '   cookie_name=cookie_value',
            '',
            'See CAPTCHA_WORKAROUND.md for detailed instructions'
          ].join('\n')
          throw new Error(helpMessage)
        } else {
          throw new Error('Login failed: Still on login page after POST')
        }
      }

      // Login successful if we have session cookie
      const hasSessionCookie = this.cookies.some(
        (cookie) => cookie.toLowerCase().includes('flux') || cookie.toLowerCase().includes('sess')
      )

      if (hasSessionCookie) {
        this.isAuthenticated = true
        console.log('✓ Successfully logged in to uARO')
      } else {
        throw new Error('Login failed: No session cookie received')
      }
    } catch (error) {
      this.isAuthenticated = false
      throw error
    }
  }

  /**
   * Fetch a page with authentication
   */
  async fetch(url: string, options: RequestInit = {}): Promise<Response> {
    if (!this.isAuthenticated) {
      await this.login()
    }

    const cookieHeader = this.getCookieHeader()

    if (process.env.NODE_ENV === 'development') {
      console.log('Fetching with cookies:', cookieHeader)
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers,
        Cookie: cookieHeader,
      },
    })

    // Check response
    if (process.env.NODE_ENV === 'development') {
      console.log('Response URL:', response.url)
      console.log('Response status:', response.status)
    }

    // If we get redirected to login, session expired
    if (response.url.includes('module=account&action=login')) {
      console.log('Session expired, re-authenticating...')
      this.isAuthenticated = false
      await this.login()

      const newCookieHeader = this.getCookieHeader()

      if (process.env.NODE_ENV === 'development') {
        console.log('Retrying with new cookies:', newCookieHeader)
      }

      // Retry the request
      return await fetch(url, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers,
          Cookie: newCookieHeader,
        },
      })
    }

    return response
  }

  /**
   * Store cookies from response
   */
  private storeCookies(response: Response): void {
    const setCookies = response.headers.getSetCookie()

    for (const cookie of setCookies) {
      // Parse cookie name
      const cookieName = cookie.split('=')[0]

      // Remove existing cookie with same name
      this.cookies = this.cookies.filter(
        (c) => !c.startsWith(cookieName + '=')
      )

      // Add new cookie
      this.cookies.push(cookie.split(';')[0]) // Only keep name=value part
    }
  }

  /**
   * Get cookie header string
   */
  private getCookieHeader(): string {
    return this.cookies.join('; ')
  }

  /**
   * Get common headers for requests
   */
  private getHeaders(): Record<string, string> {
    return {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate, br',
      Connection: 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
    }
  }

  /**
   * Check if authenticated
   */
  isLoggedIn(): boolean {
    return this.isAuthenticated
  }

  /**
   * Logout (clear session)
   */
  logout(): void {
    this.cookies = []
    this.isAuthenticated = false
  }
}
