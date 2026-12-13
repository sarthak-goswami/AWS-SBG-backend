export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// mongoose.isValidObjectId also accepts any 12-character string, so use a strict check
export const isObjectId = (s) => /^[a-f\d]{24}$/i.test(s)
export const byIdOrSlug = (key) => (isObjectId(key) ? { _id: key } : { slug: key.toLowerCase() })
