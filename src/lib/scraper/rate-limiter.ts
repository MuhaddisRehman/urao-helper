export class RateLimiter {
  private lastRequestTime = 0
  private minDelay: number

  constructor(delayMs: number = 2000) {
    this.minDelay = delayMs
  }

  async throttle(): Promise<void> {
    const now = Date.now()
    const timeSinceLastRequest = now - this.lastRequestTime

    if (timeSinceLastRequest < this.minDelay) {
      const waitTime = this.minDelay - timeSinceLastRequest
      await new Promise((resolve) => setTimeout(resolve, waitTime))
    }

    this.lastRequestTime = Date.now()
  }

  async withRetry<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    backoffMs = 5000
  ): Promise<T> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await fn()
      } catch (error) {
        if (attempt === maxRetries - 1) {
          throw error
        }

        const waitTime = backoffMs * (attempt + 1)
        console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${waitTime}ms`)
        await new Promise((resolve) => setTimeout(resolve, waitTime))
      }
    }

    throw new Error('Max retries exceeded')
  }
}
