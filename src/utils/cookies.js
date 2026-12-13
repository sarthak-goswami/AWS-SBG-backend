import { env } from '../config/env.js'

export const REFRESH_COOKIE = 'sbg_refresh'
const options = { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAME_SITE, path: '/api/v1/auth' }

export const setRefreshCookie = (res, token, expiresAt) => res.cookie(REFRESH_COOKIE, token, { ...options, expires: expiresAt })
// clearCookie only works when the options match those used to set it
export const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, options)
