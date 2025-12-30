import { getItems, getMarketStats } from '@/lib/db/queries'
import { ItemsPageClient } from './items-page-client'

export const revalidate = 300 // Revalidate every 5 minutes (ISR)

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string }>
}) {
  const params = await searchParams
  const page = parseInt(params.page || '1')
  const search = params.search || ''

  // Server-side initial data load (RSC)
  const { items, total } = await getItems({ page, limit: 50, search })
  const stats = await getMarketStats()

  return (
    <ItemsPageClient
      initialData={{ items, total }}
      initialStats={stats}
    />
  )
}
