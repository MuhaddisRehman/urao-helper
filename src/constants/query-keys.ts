// TanStack Query keys - CompliFi AI pattern
export const QUERY_KEYS = {
  // Auth
  auth: {
    session: ['auth', 'session'] as const,
  },

  // Items
  items: {
    all: ['items'] as const,
    lists: () => [...QUERY_KEYS.items.all, 'list'] as const,
    list: (filters: { page: number; limit: number; search?: string }) =>
      [...QUERY_KEYS.items.lists(), filters] as const,
    details: () => [...QUERY_KEYS.items.all, 'detail'] as const,
    detail: (id: number) => [...QUERY_KEYS.items.details(), id] as const,
    history: (id: number, days: number) =>
      [...QUERY_KEYS.items.detail(id), 'history', days] as const,
    stats: ['items', 'stats'] as const,
  },

  // Scraper
  scraper: {
    all: ['scraper'] as const,
    status: ['scraper', 'status'] as const,
    recentRuns: (limit: number) => ['scraper', 'runs', limit] as const,
  },
} as const
