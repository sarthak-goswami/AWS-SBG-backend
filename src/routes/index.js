import { Router } from 'express'
import mongoose from 'mongoose'
import authRoutes from './auth.routes.js'
import eventRoutes from './event.routes.js'
import projectRoutes from './project.routes.js'
import userRoutes from './user.routes.js'

const r = Router()
r.get('/health', (_req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  res.status(database === 'connected' ? 200 : 503).json({ success: true, message: 'OK', data: { status: 'ok', database, uptime: Math.round(process.uptime()) } })
})
r.use('/auth', authRoutes)
r.use('/events', eventRoutes)
r.use('/projects', projectRoutes)
r.use('/users', userRoutes)
export default r
