import { Router } from 'express'
import * as c from '../controllers/auth.controller.js'
import { validate } from '../middleware/validate.middleware.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { loginLimiter, registerLimiter, refreshLimiter } from '../middleware/rateLimit.middleware.js'
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } from '../validators/auth.validator.js'

const r = Router()
r.post('/register', registerLimiter, validate({ body: registerSchema }), c.register)
r.post('/login', loginLimiter, validate({ body: loginSchema }), c.login)
r.post('/refresh', refreshLimiter, c.refresh)
r.post('/logout', c.logout)
r.get('/me', requireAuth, c.me)
r.patch('/me', requireAuth, validate({ body: updateProfileSchema }), c.updateMe)
r.patch('/change-password', requireAuth, validate({ body: changePasswordSchema }), c.changePassword)
export default r
