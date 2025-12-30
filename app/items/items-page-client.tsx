'use client'

import { DataTable } from '@/components/data-table'
import { ScraperStatusCard } from '@/components/molecules/scraper-status-card'
import { LogoutButton } from '@/components/molecules/logout-button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/atoms/card'

interface ItemsPageClientProps {
  initialData: {
    items: any[]
    total: number
  }
  initialStats: {
    total_items: number
    lowest_price_item: any | null
    latest_update: Date | null
    total_listings_last_scrape: number
  }
}

export function ItemsPageClient({ initialData, initialStats }: ItemsPageClientProps) {
  // For now, we'll use the server-provided initial data
  // In the future, you can add client-side filtering/pagination with React Query
  const items = initialData.items
  const stats = initialStats

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">uRAO Market Tracker</h1>
            <p className="text-muted-foreground">
              Track and analyze market prices for in-game items
            </p>
          </div>
          <LogoutButton />
        </div>

        {/* Scraper Status */}
        <ScraperStatusCard />

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Items</CardDescription>
              <CardTitle className="text-3xl">{stats.total_items.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Lowest Price Item</CardDescription>
              <CardTitle className="text-2xl">
                {stats.lowest_price_item ? (
                  <>
                    <div className="truncate text-lg">{stats.lowest_price_item.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {parseInt(stats.lowest_price_item.current_min_price || '0').toLocaleString()} z
                    </div>
                  </>
                ) : (
                  'No data'
                )}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Latest Update</CardDescription>
              <CardTitle className="text-lg">
                {stats.latest_update ? (
                  new Date(stats.latest_update).toLocaleString()
                ) : (
                  'Never'
                )}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Last Scrape</CardDescription>
              <CardTitle className="text-3xl">
                {stats.total_listings_last_scrape.toLocaleString()}
                <span className="ml-2 text-sm font-normal text-muted-foreground">listings</span>
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Items Table */}
        <Card>
          <CardHeader>
            <CardTitle>Market Items</CardTitle>
            <CardDescription>
              Browse and search {initialData.total.toLocaleString()} tracked items
            </CardDescription>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-muted-foreground">
                  No items found. Run a scrape to populate the database.
                </p>
              </div>
            ) : (
              <DataTable
                data={items.map(item => ({
                  id: item.id,
                  header: item.name,
                  type: `${item.refine_level > 0 ? '+' + item.refine_level + ' ' : ''}${item.slots > 0 ? '[' + item.slots + ']' : ''}`,
                  status: item.current_min_price ? 'Done' : 'In Process',
                  target: item.current_min_price ? parseInt(item.current_min_price).toLocaleString() : '-',
                  limit: item.current_avg_price ? parseInt(item.current_avg_price).toLocaleString() : '-',
                  reviewer: item.last_updated ? new Date(item.last_updated).toLocaleDateString() : 'Never'
                }))}
              />
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>Data automatically updates every 5 minutes via ISR</p>
        </div>
      </div>
    </div>
  )
}
