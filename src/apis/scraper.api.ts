import { apiClient } from './axios-instance'
import { API_ROUTES } from '@/constants/api-routes'
import type { ScrapeRun } from '@/lib/db/types'

interface ScraperStatusResponse {
  is_running: boolean
  latest_run: ScrapeRun | null
  recent_runs: ScrapeRun[]
}

interface TriggerScraperResponse {
  success: boolean
  message: string
}

export const scraperApi = {
  getStatus: async (): Promise<ScraperStatusResponse> => {
    const response = await apiClient.get(API_ROUTES.scraper.status)
    return response.data
  },

  trigger: async (): Promise<TriggerScraperResponse> => {
    const response = await apiClient.post(API_ROUTES.scraper.trigger)
    return response.data
  },
}
