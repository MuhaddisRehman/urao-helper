import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { scraperApi } from '@/apis/scraper.api'
import { QUERY_KEYS } from '@/constants/query-keys'
import { toast } from 'sonner'

// Scraper Status Query with intelligent polling
export function useScraperStatusQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.scraper.status,
    queryFn: () => scraperApi.getStatus(),
    refetchInterval: (query) => {
      // Poll every 5s if scraper is running, otherwise 30s
      const data = query.state.data
      return data?.is_running ? 5000 : 30000
    },
    staleTime: 0, // Always fetch fresh status
  })
}

// Trigger Scraper Mutation
export function useTriggerScraperMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => scraperApi.trigger(),
    onSuccess: () => {
      // Invalidate scraper status to refresh immediately
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.scraper.status })
      toast.success('Scrape started successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to start scrape')
    },
  })
}
