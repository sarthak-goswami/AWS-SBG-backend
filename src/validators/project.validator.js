import { z } from 'zod'
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../constants/enums.js'
import { httpUrl, pagination, nonEmpty } from './common.js'

const githubUrl = httpUrl.refine((u) => ['github.com', 'www.github.com'].includes(new URL(u).hostname), 'Must be a github.com URL')
const contributor = z.object({
  name: z.string().trim().min(1).max(80),
  rollNo: z.string().trim().max(30).optional(),
  githubUsername: z.string().trim().regex(/^[a-zA-Z0-9-]{1,39}$/, 'Invalid GitHub username').optional()
}).strict()

const base = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(10000),
  shortDescription: z.string().trim().max(300),
  thumbnail: httpUrl,
  technologies: z.array(z.string().trim().min(1).max(40)).min(1).max(15),
  githubUrl,
  liveDemoUrl: httpUrl,
  contributors: z.array(contributor).max(10),
  category: z.enum(PROJECT_CATEGORIES)
})

// status/createdBy are never accepted from the client on create or update.
export const createProjectSchema = base.required({ title: true, description: true, technologies: true, category: true })
  .partial({ shortDescription: true, thumbnail: true, githubUrl: true, liveDemoUrl: true, contributors: true }).strict()
export const updateProjectSchema = base.partial().strict().refine(nonEmpty, 'Provide at least one field to update')
export const projectStatusSchema = z.object({ status: z.enum(PROJECT_STATUSES), reviewNote: z.string().trim().max(500).optional() }).strict()

export const listProjectsQuery = z.object({
  ...pagination,
  search: z.string().trim().max(100).optional(),
  technology: z.string().trim().max(40).optional(),
  category: z.enum(PROJECT_CATEGORIES).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  mine: z.enum(['true', 'false']).optional().transform((v) => v === 'true'),
  sort: z.enum(['createdAt', '-createdAt', 'title', '-title']).optional()
})
