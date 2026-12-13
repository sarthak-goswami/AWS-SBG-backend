import request from 'supertest'
import bcrypt from 'bcrypt'
import app from '../src/app.js'
import User from '../src/models/User.js'

export const api = () => request(app)
export const cookieOf = (res) => res.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')

let n = 0
export async function makeUser(role = 'member') {
  n += 1
  const email = `user${n}@test.com`
  const password = 'StrongPassword123'
  const user = await User.create({ name: `User ${n}`, email, password: await bcrypt.hash(password, 10), rollNo: `R${n}-${Date.now()}`, branch: 'CSE', year: '2nd Year', role })
  const res = await api().post('/api/v1/auth/login').send({ email, password })
  return { user, email, password, cookie: cookieOf(res), auth: { Authorization: `Bearer ${res.body.data.accessToken}` } }
}

export const eventBody = (o = {}) => ({ title: 'Intro to AWS', description: 'A beginner session on cloud.', category: 'Workshop', date: '2030-01-20', startTime: '10:00', venue: 'Auditorium', ...o })
export const projectBody = (o = {}) => ({ title: 'Campus Notice Board', description: 'Serverless notice board for campus.', technologies: ['S3', 'Lambda'], category: 'Serverless', ...o })
