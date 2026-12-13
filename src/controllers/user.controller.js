import asyncHandler from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import * as users from '../services/user.service.js'

export const changeRole = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Role updated', data: { user: await users.changeRole(req.user, req.params.id, req.body.role) } }))
