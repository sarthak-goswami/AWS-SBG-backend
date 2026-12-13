import crypto from 'node:crypto'

export const slugify = (text = '') =>
  text.toString().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

// The unique index is the real guarantee; this just avoids hitting it in the common case.
export async function uniqueSlug(Model, text) {
  const base = slugify(text) || 'item'
  if (!(await Model.exists({ slug: base }))) return base
  return `${base}-${crypto.randomBytes(3).toString('hex')}`
}
