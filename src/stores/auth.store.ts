import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Session {
  id: string
  user_id: number
  expires_at: string
}

interface AuthState {
  isAuthenticated: boolean
  session: Session | null
  setAuth: (isAuthenticated: boolean, session: Session | null) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      session: null,
      setAuth: (isAuthenticated, session) => set({ isAuthenticated, session }),
      clearAuth: () => set({ isAuthenticated: false, session: null }),
    }),
    {
      name: 'auth-storage', // localStorage key
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        // Don't persist full session for security, just auth state
      }),
    }
  )
)
