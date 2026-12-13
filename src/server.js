import mongoose from 'mongoose'
import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import app from './app.js'

try {
  await connectDB()
  console.log('MongoDB connected')
} catch (err) {
  console.error('MongoDB connection failed:', err.message)
  process.exit(1) // never serve traffic without a database
}

const server = app.listen(env.PORT, () => console.log(`API listening on port ${env.PORT} (${env.NODE_ENV})`))

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`)
  server.close(async () => { await mongoose.disconnect(); process.exit(0) })
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('unhandledRejection', (e) => { console.error('Unhandled rejection:', e); shutdown('unhandledRejection') })
