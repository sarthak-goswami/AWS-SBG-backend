import { z } from 'zod'

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id')
export const idParam = z.object({ id: objectId })
export const idOrSlugParam = z.object({ idOrSlug: z.string().min(1).max(160).regex(/^[a-zA-Z0-9-]+$/, 'Invalid id or slug') })

// Blocks javascript:, data: etc. Only http(s) links are accepted.
export const httpUrl = z.string().trim().max(500).url().refine((u) => /^https?:\/\//i.test(u), 'Must be an http(s) URL')

export const pagination = {
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
}
export const nonEmpty = (o) => Object.keys(o).length > 0
