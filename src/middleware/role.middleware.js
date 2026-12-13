import ApiError from '../utils/ApiError.js'
export const authorizeRoles = (...roles) => (req, _res, next) =>
  next(req.user && roles.includes(req.user.role) ? undefined : new ApiError(403, 'You do not have permission to perform this action'))
