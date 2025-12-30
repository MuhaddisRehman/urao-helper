'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { IconRefresh, IconCheck, IconAlertCircle } from '@tabler/icons-react'

export function ScraperStatus() {
  const [status, setStatus] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/scraper/status')
      if (res.ok) {
        const data = await res.json()
        setStatus(data)
      }
    } catch (error) {
      console.error('Failed to fetch scraper status:', error)
    } finally {
      setLoading(false)
    }
  }

  const triggerScrape = async () => {
    setTriggering(true)
    try {
      const res = await fetch('/api/scraper/trigger', { method: 'POST' })
      const data = await res.json()

      if (res.ok) {
        alert('Scrape started! Check back in a few minutes.')
        fetchStatus()
      } else {
        alert(data.error || 'Failed to trigger scrape')
      }
    } catch (error) {
      alert('Failed to trigger scrape')
    } finally {
      setTriggering(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    // Refresh status every 30 seconds
    const interval = setInterval(fetchStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Scraper Status</CardTitle>
          <CardDescription>Loading...</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const latestRun = status?.latest_run

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Scraper Status</CardTitle>
            <CardDescription>
              {status?.is_running ? (
                <Badge variant="default" className="mt-2">
                  <IconRefresh className="mr-1 h-3 w-3 animate-spin" />
                  Running
                </Badge>
              ) : latestRun ? (
                <span className="mt-2 inline-block">
                  Last run: {new Date(latestRun.started_at).toLocaleString()}
                </span>
              ) : (
                'No scrapes yet'
              )}
            </CardDescription>
          </div>
          <Button
            onClick={triggerScrape}
            disabled={triggering || status?.is_running}
            size="sm"
          >
            {triggering ? (
              <>
                <IconRefresh className="mr-2 h-4 w-4 animate-spin" />
                Starting...
              </>
            ) : (
              <>
                <IconRefresh className="mr-2 h-4 w-4" />
                Trigger Scrape
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      {latestRun && (
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status:</span>
              <Badge
                variant={
                  latestRun.status === 'completed'
                    ? 'default'
                    : latestRun.status === 'failed'
                    ? 'destructive'
                    : 'secondary'
                }
              >
                {latestRun.status === 'completed' && <IconCheck className="mr-1 h-3 w-3" />}
                {latestRun.status === 'failed' && <IconAlertCircle className="mr-1 h-3 w-3" />}
                {latestRun.status}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pages Scraped:</span>
              <span>{latestRun.pages_scraped || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Listings Found:</span>
              <span>{latestRun.listings_found?.toLocaleString() || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Items Updated:</span>
              <span>{latestRun.items_updated?.toLocaleString() || 0}</span>
            </div>
            {latestRun.error_message && (
              <div className="mt-2 rounded-md bg-destructive/15 p-2 text-xs text-destructive">
                {latestRun.error_message}
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  )
}
