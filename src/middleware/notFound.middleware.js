import ApiError from '../utils/ApiError.js'
export default (req, _res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl.split('?')[0]}`))
