import { apiClient } from './axios-instance'
import { API_ROUTES } from '@/constants/api-routes'

interface LoginResponse {
  success: boolean
  session: {
    id: string
    user_id: number
    expires_at: string
  }
}

interface SessionResponse {
  id: string
  user_id: number
  expires_at: string
}

export const authApi = {
  login: async (code: string): Promise<LoginResponse> => {
    const response = await apiClient.post(API_ROUTES.auth.login, { code })
    return response.data
  },

  logout: async (): Promise<{ success: boolean }> => {
    const response = await apiClient.post(API_ROUTES.auth.logout)
    return response.data
  },

  getSession: async (): Promise<SessionResponse | null> => {
    try {
      const response = await apiClient.get(API_ROUTES.auth.session)
      return response.data
    } catch (error: any) {
      if (error.response?.status === 401) {
        return null
      }
      throw error
    }
  },
}
