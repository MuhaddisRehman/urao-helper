'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { authApi } from '@/apis/auth.api'
import { QUERY_KEYS } from '@/constants/query-keys'
import { useAuthStore } from '@/stores/auth.store'
import { toast } from 'sonner'

// Session Query
export function useSessionQuery() {
  const setAuth = useAuthStore((state) => state.setAuth)

  return useQuery({
    queryKey: QUERY_KEYS.auth.session,
    queryFn: async () => {
      const session = await authApi.getSession()
      setAuth(!!session, session)
      return session
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: false, // Don't retry if session check fails
  })
}

// Login Mutation
export function useLoginMutation() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)

  return useMutation({
    mutationFn: (code: string) => authApi.login(code),
    onSuccess: (data) => {
      setAuth(true, data.session)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auth.session })
      toast.success('Login successful!')
      router.push('/items')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Login failed')
    },
  })
}

// Logout Mutation
export function useLogoutMutation() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const clearAuth = useAuthStore((state) => state.clearAuth)

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      clearAuth()
      queryClient.clear() // Clear all cached data on logout
      toast.success('Logged out successfully')
      router.push('/login')
    },
    onError: (error) => {
      console.error('Logout error:', error)
      toast.error('Failed to logout')
    },
  })
}
