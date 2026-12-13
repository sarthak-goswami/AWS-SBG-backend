export const sendSuccess = (res, { status = 200, message = 'Success', data = null, meta } = {}) =>
  res.status(status).json({ success: true, message, data, ...(meta && { meta }) })
