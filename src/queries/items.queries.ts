import { useQuery, useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { itemsApi } from '@/apis/items.api'
import { QUERY_KEYS } from '@/constants/query-keys'
import type { ItemWithPrice, PriceHistoryPoint } from '@/lib/db/types'

// Items List Query
export function useItemsQuery(params: {
  page: number
  limit: number
  search?: string
}) {
  return useQuery({
    queryKey: QUERY_KEYS.items.list(params),
    queryFn: () => itemsApi.getItems(params),
    staleTime: 5 * 60 * 1000, // 5 minutes (more frequent for items list)
  })
}

// Infinite Items Query (for scroll pagination)
export function useInfiniteItemsQuery(params: {
  limit: number
  search?: string
}) {
  return useInfiniteQuery({
    queryKey: [...QUERY_KEYS.items.lists(), 'infinite', params.search || ''],
    queryFn: ({ pageParam = 1 }) =>
      itemsApi.getItems({ page: pageParam as number, limit: params.limit, search: params.search }),
    getNextPageParam: (lastPage, allPages) => {
      const totalPages = Math.ceil(lastPage.total / params.limit)
      const nextPage = allPages.length + 1
      return nextPage <= totalPages ? nextPage : undefined
    },
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
  })
}

// Item Detail Query
export function useItemDetailQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.items.detail(id),
    queryFn: () => itemsApi.getItemById(id),
    enabled,
    staleTime: 10 * 60 * 1000, // 10 minutes (details change less frequently)
  })
}

// Price History Query
export function usePriceHistoryQuery(id: number, days = 30) {
  return useQuery({
    queryKey: QUERY_KEYS.items.history(id, days),
    queryFn: () => itemsApi.getPriceHistory(id, days),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

// Market Stats Query - Note: This uses server-side data
// Will be populated via initialData from Server Components
export function useMarketStatsQuery(initialData?: any) {
  return useQuery({
    queryKey: QUERY_KEYS.items.stats,
    queryFn: async () => {
      // This will be populated from Server Component initial data
      // or use the API route directly if needed
      throw new Error('Market stats should be loaded via Server Component')
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: false, // Disabled by default, only use with initialData
    ...(initialData && { initialData }),
  })
}
