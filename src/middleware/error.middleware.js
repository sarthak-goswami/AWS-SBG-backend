import mongoose from 'mongoose'
import ApiError from '../utils/ApiError.js'
import { env } from '../config/env.js'

export default function errorHandler(err, _req, res, _next) {
  let status = 500, message = 'Internal server error', errors = [], code

  if (err instanceof ApiError) ({ statusCode: status, message, errors, code } = err)
  else if (err instanceof mongoose.Error.ValidationError) {
    status = 400; message = 'Validation failed'
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }))
  } else if (err instanceof mongoose.Error.CastError) { status = 400; message = `Invalid value for ${err.path}` }
  else if (err.code === 11000) {
    status = 409
    const field = Object.keys(err.keyPattern || {})[0] || 'value'
    message = `${field} is already in use`
  } else if (err.name === 'TokenExpiredError') { status = 401; message = 'Token expired'; code = 'TOKEN_EXPIRED' }
  else if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') { status = 401; message = 'Invalid token' }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON body' }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request body too large' }

  if (status >= 500 && env.NODE_ENV !== 'test') console.error(err) // server log only, never sent to the client
  res.status(status).json({
    success: false, message, errors, ...(code && { code }),
    ...(env.NODE_ENV === 'development' && status === 500 && { stack: err.stack })
  })
}
