import ApiError from '../utils/ApiError.js'

// validate({ params, query, body }) - parsed (and stripped/coerced) values replace the originals.
export const validate = (schemas) => (req, _res, next) => {
  const errors = []
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue
    const result = schemas[part].safeParse(req[part])
    if (result.success) req[part] = result.data
    else errors.push(...result.error.issues.map((i) => ({ field: [part === 'body' ? null : part, ...i.path].filter(Boolean).join('.') || part, message: i.message })))
  }
  next(errors.length ? new ApiError(400, 'Validation failed', errors) : undefined)
}
