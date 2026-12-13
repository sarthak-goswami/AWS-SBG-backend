import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'
import { ADMINS, ROLES } from '../constants/roles.js'

export async function changeRole(actor, targetId, role) {
  if (String(actor._id) === targetId) throw new ApiError(403, 'You cannot change your own role')
  const target = await User.findById(targetId)
  if (!target) throw new ApiError(404, 'User not found')
  // Only a super admin may grant or remove admin-level roles.
  if ((ADMINS.includes(role) || ADMINS.includes(target.role)) && actor.role !== ROLES.SUPER_ADMIN)
    throw new ApiError(403, 'Only a super admin can grant or change admin roles')
  target.role = role
  return target.save()
}
