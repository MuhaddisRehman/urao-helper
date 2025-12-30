'use client'

import { LoginForm } from '@/components/molecules/login-form'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/atoms/card'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">uRAO Helper</CardTitle>
          <CardDescription>
            Enter your invite code to access the market price tracker
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />

          <div className="mt-6 text-center text-sm text-muted-foreground">
            <p>Friends-only access</p>
            <p className="mt-1">Contact the admin for an invite code</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
