'use client'

import { useFormContext } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface RHFInputProps {
  name: string
  label?: string
  placeholder?: string
  type?: string
  disabled?: boolean
}

export function RHFInput({ name, label, placeholder, type = 'text', disabled }: RHFInputProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext()

  const error = errors[name]?.message as string | undefined

  return (
    <div className="space-y-2">
      {label && <Label htmlFor={name}>{label}</Label>}
      <Input
        id={name}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        {...register(name)}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
