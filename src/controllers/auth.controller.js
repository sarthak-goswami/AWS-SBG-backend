import asyncHandler from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { setRefreshCookie, clearRefreshCookie, REFRESH_COOKIE } from '../utils/cookies.js'
import * as auth from '../services/auth.service.js'

const startSession = (res, s, message, status = 200) => {
  setRefreshCookie(res, s.refreshToken, s.refreshExpiresAt)
  sendSuccess(res, { status, message, data: { user: s.user, accessToken: s.accessToken } })
}

export const register = asyncHandler(async (req, res) =>
  sendSuccess(res, { status: 201, message: 'Registration successful', data: { user: await auth.register(req.body) } }))

export const login = asyncHandler(async (req, res) => startSession(res, await auth.login(req.body), 'Login successful'))
export const refresh = asyncHandler(async (req, res) => {
  try { startSession(res, await auth.refresh(req.cookies[REFRESH_COOKIE]), 'Session refreshed') }
  catch (err) { clearRefreshCookie(res); throw err }
})
export const logout = asyncHandler(async (req, res) => {
  await auth.logout(req.cookies[REFRESH_COOKIE])
  clearRefreshCookie(res)
  sendSuccess(res, { message: 'Logged out' })
})
export const me = (req, res) => sendSuccess(res, { message: 'Profile fetched successfully', data: { user: req.user } })
export const updateMe = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Profile updated successfully', data: { user: await auth.updateProfile(req.user._id, req.body) } }))
export const changePassword = asyncHandler(async (req, res) =>
  startSession(res, await auth.changePassword(req.user._id, req.body), 'Password changed. Other sessions have been signed out.'))
