import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

const make = (windowMs, limit, message, extra = {}) => rateLimit({
  windowMs, limit, standardHeaders: true, legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, res) => res.status(429).json({ success: false, message, errors: [] }),
  ...extra
})
export const loginLimiter = make(15 * 60_000, 10, 'Too many login attempts. Try again in a few minutes.', { skipSuccessfulRequests: true })
export const registerLimiter = make(60 * 60_000, 5, 'Too many registrations from this address. Try again later.')
export const refreshLimiter = make(15 * 60_000, 60, 'Too many refresh requests. Try again later.')
