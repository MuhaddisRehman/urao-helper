// API route constants - CompliFi AI pattern
export const API_ROUTES = {
  auth: {
    login: '/api/auth/login',
    logout: '/api/auth/logout',
    session: '/api/auth/session',
  },
  items: {
    list: '/api/items',
    detail: (id: number) => `/api/items/${id}`,
    history: (id: number) => `/api/items/${id}/history`,
  },
  scraper: {
    status: '/api/scraper/status',
    trigger: '/api/scraper/trigger',
  },
} as const
