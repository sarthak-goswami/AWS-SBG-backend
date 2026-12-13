import jwt from 'jsonwebtoken'
import { api, makeUser, cookieOf } from './helpers.js'
import { env } from '../src/config/env.js'
import User from '../src/models/User.js'

const reg = { name: 'Student', email: 'Student@Example.com', password: 'StrongPassword123', rollno: '24011001104', branch: 'CSE', year: '2nd Year' }

describe('registration', () => {
  it('registers a member and never returns the password', async () => {
    const res = await api().post('/api/v1/auth/register').send(reg)
    expect(res.status).toBe(201)
    expect(res.body.data.user.role).toBe('member')
    expect(res.body.data.user.email).toBe('student@example.com')
    expect(JSON.stringify(res.body)).not.toMatch(/password/i)
    expect((await User.findOne({ email: 'student@example.com' }).select('+password')).password).not.toBe(reg.password)
  })
  it('rejects a role in the body (mass assignment)', async () => {
    const res = await api().post('/api/v1/auth/register').send({ ...reg, role: 'super_admin' })
    expect(res.status).toBe(400)
  })
  it('rejects duplicate email and weak passwords', async () => {
    await api().post('/api/v1/auth/register').send(reg)
    expect((await api().post('/api/v1/auth/register').send({ ...reg, rollno: 'other' })).status).toBe(409)
    expect((await api().post('/api/v1/auth/register').send({ ...reg, email: 'x@y.com', password: 'weak' })).status).toBe(400)
  })
})

describe('login and tokens', () => {
  it('logs in, returns an access token and sets an HttpOnly refresh cookie', async () => {
    const u = await makeUser()
    const res = await api().post('/api/v1/auth/login').send({ email: u.email, password: u.password })
    expect(res.status).toBe(200)
    expect(res.body.data.accessToken).toBeTruthy()
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i)
  })
  it('gives the same generic error for wrong password and unknown email', async () => {
    const u = await makeUser()
    const a = await api().post('/api/v1/auth/login').send({ email: u.email, password: 'WrongPassword123' })
    const b = await api().post('/api/v1/auth/login').send({ email: 'nobody@test.com', password: 'WrongPassword123' })
    expect(a.status).toBe(401); expect(b.status).toBe(401)
    expect(a.body.message).toBe(b.body.message)
  })
  it('blocks inactive accounts', async () => {
    const u = await makeUser()
    await User.updateOne({ _id: u.user._id }, { isActive: false })
    expect((await api().post('/api/v1/auth/login').send({ email: u.email, password: u.password })).status).toBe(403)
    expect((await api().get('/api/v1/auth/me').set(u.auth)).status).toBe(401)
  })
  it('protects /me and rejects invalid and expired tokens', async () => {
    const u = await makeUser()
    expect((await api().get('/api/v1/auth/me')).status).toBe(401)
    expect((await api().get('/api/v1/auth/me').set('Authorization', 'Bearer nonsense')).status).toBe(401)
    const expired = jwt.sign({ sub: String(u.user._id), tv: 0 }, env.JWT_ACCESS_SECRET, { algorithm: 'HS256', issuer: 'aws-sbg-api', audience: 'aws-sbg-web', expiresIn: -10 })
    const res = await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${expired}`)
    expect(res.status).toBe(401); expect(res.body.code).toBe('TOKEN_EXPIRED')
    const ok = await api().get('/api/v1/auth/me').set(u.auth)
    expect(ok.status).toBe(200); expect(ok.body.data.user.email).toBe(u.email)
  })
})

describe('refresh rotation and logout', () => {
  it('rotates the refresh token and revokes the family when an old one is reused', async () => {
    const u = await makeUser()
    const first = await api().post('/api/v1/auth/refresh').set('Cookie', u.cookie)
    expect(first.status).toBe(200)
    const newCookie = cookieOf(first)
    expect(newCookie).not.toBe(u.cookie)
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', u.cookie)).status).toBe(401) // reuse
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', newCookie)).status).toBe(401) // family revoked
  })
  it('logout revokes the session', async () => {
    const u = await makeUser()
    expect((await api().post('/api/v1/auth/logout').set('Cookie', u.cookie)).status).toBe(200)
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', u.cookie)).status).toBe(401)
  })
})

describe('profile and password', () => {
  it('updates allowed fields only', async () => {
    const u = await makeUser()
    expect((await api().patch('/api/v1/auth/me').set(u.auth).send({ phone: '9876543210', year: '3rd Year' })).status).toBe(200)
    expect((await api().patch('/api/v1/auth/me').set(u.auth).send({ role: 'admin' })).status).toBe(400)
  })
  it('changes the password and invalidates old sessions', async () => {
    const u = await makeUser()
    const res = await api().patch('/api/v1/auth/change-password').set(u.auth).send({ currentPassword: u.password, newPassword: 'NewStrongPass456' })
    expect(res.status).toBe(200)
    expect((await api().get('/api/v1/auth/me').set(u.auth)).status).toBe(401) // old access token
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', u.cookie)).status).toBe(401) // old refresh token
    expect((await api().post('/api/v1/auth/login').send({ email: u.email, password: 'NewStrongPass456' })).status).toBe(200)
    expect((await api().patch('/api/v1/auth/change-password').set({ Authorization: `Bearer ${res.body.data.accessToken}` }).send({ currentPassword: 'wrong', newPassword: 'AnotherPass789' })).status).toBe(400)
  })
})
