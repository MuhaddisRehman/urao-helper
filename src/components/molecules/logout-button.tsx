'use client'

import { useLogoutMutation } from '@/queries/auth.queries'
import { Button } from '@/components/atoms/button'

export function LogoutButton() {
  const { mutate: logout, isPending } = useLogoutMutation()

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => logout()}
      disabled={isPending}
    >
      {isPending ? 'Logging out...' : 'Logout'}
    </Button>
  )
}
