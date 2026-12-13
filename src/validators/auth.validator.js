import { z } from 'zod'
import { YEARS } from '../constants/enums.js'

const password = z.string()
  .min(8, 'Password must be at least 8 characters')
  .refine((p) => Buffer.byteLength(p) <= 72, 'Password is too long (bcrypt limit is 72 bytes)')
  .refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p), 'Password needs an uppercase letter, a lowercase letter and a number')
export const passwordRule = password

const name = z.string().trim().min(2).max(80)
const branch = z.string().trim().min(2).max(60)
const year = z.enum(YEARS)
const phone = z.string().trim().regex(/^\+?[0-9]{7,15}$/, 'Invalid phone number')

// .strict() rejects unknown keys, so `role`, `isActive` etc. can never be mass-assigned.
export const registerSchema = z.object({
  name,
  email: z.string().trim().toLowerCase().email().max(254),
  password,
  rollno: z.string().trim().min(3).max(30),
  branch,
  year
}).strict().transform(({ rollno, ...rest }) => ({ ...rest, rollNo: rollno }))

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(72)
}).strict()

export const updateProfileSchema = z.object({ name: name.optional(), phone: phone.optional(), branch: branch.optional(), year: year.optional() })
  .strict().refine((o) => Object.keys(o).length > 0, 'Provide at least one field to update')

export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(72), newPassword: password }).strict()
  .refine((o) => o.currentPassword !== o.newPassword, { message: 'New password must differ from the current one', path: ['newPassword'] })
