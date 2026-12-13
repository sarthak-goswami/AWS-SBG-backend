import { env } from './env.js'
import ApiError from '../utils/ApiError.js'

export const allowedOrigins = env.FRONTEND_URL.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean)

export const corsOptions = {
  origin(origin, cb) {
    // No Origin header = non-browser client (curl, server to server): CORS does not apply.
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
    cb(new ApiError(403, 'Origin not allowed'))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600
}
