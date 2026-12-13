import bcrypt from 'bcrypt'
import crypto from 'node:crypto'
import User from '../models/User.js'
import RefreshToken from '../models/RefreshToken.js'
import ApiError from '../utils/ApiError.js'
import { env } from '../config/env.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken, tokenExpiry } from '../utils/generateToken.js'

// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', env.BCRYPT_ROUNDS)
const revokeFamily = (familyId) => RefreshToken.updateMany({ familyId, revokedAt: null }, { revokedAt: new Date() })

async function createSession(user, familyId = crypto.randomUUID()) {
  const refreshToken = signRefreshToken(user._id, familyId)
  await RefreshToken.create({ user: user._id, familyId, tokenHash: hashToken(refreshToken), expiresAt: tokenExpiry(refreshToken) })
  return { accessToken: signAccessToken(user), refreshToken, refreshExpiresAt: tokenExpiry(refreshToken) }
}

export async function register(data) {
  if (await User.exists({ $or: [{ email: data.email }, { rollNo: data.rollNo }] }))
    throw new ApiError(409, 'An account with this email or roll number already exists')
  const password = await bcrypt.hash(data.password, env.BCRYPT_ROUNDS)
  return User.create({ ...data, password }) // role defaults to "member"
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password')
  const valid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH)
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password')
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated')
  return { user, ...(await createSession(user)) }
}

export async function refresh(token) {
  if (!token) throw new ApiError(401, 'Session expired. Please log in again.', [], 'NO_REFRESH_TOKEN')
  try { verifyRefreshToken(token) } catch { throw new ApiError(401, 'Session expired. Please log in again.') }

  const tokenHash = hashToken(token)
  // Atomic: only one request can ever claim a given refresh token.
  const record = await RefreshToken.findOneAndUpdate({ tokenHash, revokedAt: null }, { revokedAt: new Date() })
  if (!record) {
    const reused = await RefreshToken.findOne({ tokenHash })
    if (reused) await revokeFamily(reused.familyId) // an already-used token came back: assume theft, end the whole chain
    throw new ApiError(401, 'Session expired. Please log in again.')
  }
  const user = await User.findById(record.user)
  if (!user || !user.isActive) { await revokeFamily(record.familyId); throw new ApiError(401, 'Session expired. Please log in again.') }
  return { user, ...(await createSession(user, record.familyId)) }
}

export async function logout(token) {
  if (!token) return
  const record = await RefreshToken.findOne({ tokenHash: hashToken(token) })
  if (record) await revokeFamily(record.familyId)
}

export const updateProfile = (userId, data) => User.findByIdAndUpdate(userId, data, { new: true, runValidators: true })

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password')
  if (!(await bcrypt.compare(currentPassword, user.password))) throw new ApiError(400, 'Current password is incorrect')
  user.password = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS)
  user.tokenVersion += 1 // invalidates every outstanding access token
  await user.save()
  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() })
  return { user, ...(await createSession(user)) } // keep this device signed in with a fresh session
}
