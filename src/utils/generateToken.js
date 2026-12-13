import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import { env } from '../config/env.js'

const base = { algorithm: 'HS256', issuer: 'aws-sbg-api', audience: 'aws-sbg-web' }
const verifyOpts = { algorithms: ['HS256'], issuer: base.issuer, audience: base.audience }

// Role is deliberately NOT in the token: it is always loaded from the database.
export const signAccessToken = (user) =>
  jwt.sign({ sub: String(user._id), tv: user.tokenVersion ?? 0 }, env.JWT_ACCESS_SECRET, { ...base, expiresIn: env.JWT_ACCESS_EXPIRES_IN })

export const signRefreshToken = (userId, familyId) =>
  jwt.sign({ sub: String(userId), fid: familyId, jti: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, { ...base, expiresIn: env.JWT_REFRESH_EXPIRES_IN })

export const verifyAccessToken = (t) => jwt.verify(t, env.JWT_ACCESS_SECRET, verifyOpts)
export const verifyRefreshToken = (t) => jwt.verify(t, env.JWT_REFRESH_SECRET, verifyOpts)
export const tokenExpiry = (t) => new Date(jwt.decode(t).exp * 1000)
export const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex')
