import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { verifyAccessToken } from '../utils/generateToken.js'

const bearer = (req) => {
  const [scheme, token] = (req.get('authorization') || '').split(' ')
  return scheme === 'Bearer' && token ? token : null
}

async function loadUser(token) {
  const payload = verifyAccessToken(token)
  const user = await User.findById(payload.sub)
  if (!user || !user.isActive || user.tokenVersion !== payload.tv) throw new ApiError(401, 'Invalid access token')
  return user
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = bearer(req)
  if (!token) throw new ApiError(401, 'Authentication required')
  try {
    req.user = await loadUser(token)
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new ApiError(401, 'Access token expired', [], 'TOKEN_EXPIRED')
    if (err instanceof ApiError) throw err
    throw new ApiError(401, 'Invalid access token')
  }
  next()
})

// For public endpoints that show more to staff. A missing or bad token simply means "anonymous".
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = bearer(req)
  if (token) { try { req.user = await loadUser(token) } catch { /* treat as anonymous */ } }
  next()
})
