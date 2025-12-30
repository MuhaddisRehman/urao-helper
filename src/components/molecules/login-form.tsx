'use client'

import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema, type LoginFormData } from '@/schemas/auth.schema'
import { useLoginMutation } from '@/queries/auth.queries'
import { RHFInput } from '@/components/rhf/rhf-input'
import { Button } from '@/components/atoms/button'

export function LoginForm() {
  const { mutate: login, isPending } = useLoginMutation()

  const methods = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      code: '',
    },
  })

  const onSubmit = (data: LoginFormData) => {
    login(data.code)
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-4">
        <RHFInput
          name="code"
          label="Invite Code"
          placeholder="Enter your invite code"
          disabled={isPending}
        />

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Logging in...' : 'Login'}
        </Button>
      </form>
    </FormProvider>
  )
}
