import { apiClient } from './axios-instance'
import { API_ROUTES } from '@/constants/api-routes'
import type { ItemWithPrice, PriceHistoryPoint } from '@/lib/db/types'

interface GetItemsParams {
  page: number
  limit: number
  search?: string
}

interface GetItemsResponse {
  items: ItemWithPrice[]
  total: number
  page: number
  limit: number
}

interface MarketStats {
  total_items: number
  lowest_price_item: ItemWithPrice | null
  latest_update: Date | null
  total_listings_last_scrape: number
}

export const itemsApi = {
  getItems: async (params: GetItemsParams): Promise<GetItemsResponse> => {
    const response = await apiClient.get(API_ROUTES.items.list, { params })
    return response.data
  },

  getItemById: async (id: number): Promise<ItemWithPrice | null> => {
    const response = await apiClient.get(API_ROUTES.items.detail(id))
    return response.data
  },

  getPriceHistory: async (id: number, days: number = 30): Promise<PriceHistoryPoint[]> => {
    const response = await apiClient.get(API_ROUTES.items.history(id), {
      params: { days },
    })
    return response.data
  },

  // Note: Market stats will remain server-side only for now
  // to be used by Server Components with direct DB queries
}
