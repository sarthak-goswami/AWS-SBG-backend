import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { env } from '../src/config/env.js'

beforeAll(async () => {
  const dbName = env.MONGODB_URI.match(/\/([^/?]+)(\?|$)/)?.[1]
  if (!dbName?.endsWith('_test')) throw new Error('Refusing to run tests: database name must end in _test')
  await connectDB()
})
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})))
})
afterAll(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
