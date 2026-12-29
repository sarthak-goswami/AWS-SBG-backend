import { z } from 'zod'
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../constants/enums.js'
import { httpUrl, pagination, nonEmpty } from './common.js'

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:mm')
const tags = z.array(z.string().trim().min(1).max(30)).max(10)

const base = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(10000),
  shortDescription: z.string().trim().max(300),
  bannerImage: httpUrl,
  category: z.enum(EVENT_CATEGORIES),
  date: z.coerce.date(),
  startTime: time,
  endTime: time,
  venue: z.string().trim().min(2).max(200),
  registrationLink: httpUrl,
  registrationDeadline: z.coerce.date(),
  speaker: z.string().trim().max(120),
  tags
})

const crossChecks = (e, ctx) => {
  if (e.startTime && e.endTime && e.endTime <= e.startTime) {
    ctx.addIssue({
      code: 'custom',
      path: ['endTime'],
      message: 'endTime must be after startTime'
    })
  }

  if (e.date && e.startTime && e.registrationDeadline) {
    const [hours, minutes] = e.startTime.split(':').map(Number)

    const eventStartAt = new Date(
      Date.UTC(
        e.date.getUTCFullYear(),
        e.date.getUTCMonth(),
        e.date.getUTCDate(),
        hours,
        minutes
      ) - 330 * 60 * 1000
    )

    if (e.registrationDeadline > eventStartAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['registrationDeadline'],
        message: 'Registration deadline must not be after event start time'
      })
    }
  }
}
// status is intentionally absent: it only changes through PATCH /:id/status
export const createEventSchema = base.required({ title: true, description: true, category: true, date: true, startTime: true, venue: true })
  .partial({ shortDescription: true, bannerImage: true, endTime: true, registrationLink: true, registrationDeadline: true, speaker: true, tags: true })
  .strict().superRefine(crossChecks)

export const updateEventSchema = base.partial().strict().superRefine(crossChecks).refine(nonEmpty, 'Provide at least one field to update')
export const eventStatusSchema = z.object({ status: z.enum(EVENT_STATUSES) }).strict()

export const listEventsQuery = z.object({
  ...pagination,
  search: z.string().trim().max(100).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
  when: z.enum(['upcoming', 'past']).optional(),
  sort: z.enum(['date', '-date', 'createdAt', '-createdAt']).optional()
})
