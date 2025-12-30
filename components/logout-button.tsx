'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { IconLogout } from '@tabler/icons-react'

export function LogoutButton() {
  const router = useRouter()

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' })
      if (res.ok) {
        router.push('/login')
        router.refresh()
      }
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handleLogout}>
      <IconLogout className="mr-2 h-4 w-4" />
      Logout
    </Button>
  )
}
