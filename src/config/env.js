import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1),
  FRONTEND_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0)
})
  .refine((e) => e.JWT_ACCESS_SECRET !== e.JWT_REFRESH_SECRET, { message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ' })
  .refine((e) => e.COOKIE_SAME_SITE !== 'none' || e.COOKIE_SECURE, { message: 'COOKIE_SAME_SITE=none requires COOKIE_SECURE=true' })
  .refine((e) => e.NODE_ENV !== 'production' || e.COOKIE_SECURE, { message: 'COOKIE_SECURE must be true in production' })

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:')
  for (const i of parsed.error.issues) console.error(`  - ${i.path.join('.') || 'env'}: ${i.message}`)
  process.exit(1)
}
export const env = parsed.data
