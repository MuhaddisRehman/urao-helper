import { z } from 'zod'

export const loginSchema = z.object({
  code: z.string().min(1, 'Invite code is required').trim(),
})

export type LoginFormData = z.infer<typeof loginSchema>
