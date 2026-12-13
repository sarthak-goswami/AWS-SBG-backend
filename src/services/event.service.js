import Event from '../models/Event.js'
import ApiError from '../utils/ApiError.js'
import { EVENT_STAFF } from '../constants/roles.js'
import { uniqueSlug } from '../utils/slugify.js'
import { escapeRegex, byIdOrSlug } from '../utils/helpers.js'

const isStaff = (u) => !!u && EVENT_STAFF.includes(u.role)
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }

export async function listEvents(q, user) {
  const filter = {}
  if (isStaff(user)) { if (q.status) filter.status = q.status } else filter.status = 'published' // public never sees drafts
  if (q.category) filter.category = q.category
  if (q.search) filter.title = { $regex: escapeRegex(q.search), $options: 'i' }
  if (q.when === 'upcoming') filter.date = { $gte: startOfToday() }
  if (q.when === 'past') filter.date = { $lt: startOfToday() }
  const sort = `${q.sort || (q.when === 'past' ? '-date' : 'date')} _id`
  const [items, total] = await Promise.all([
    Event.find(filter).sort(sort).skip((q.page - 1) * q.limit).limit(q.limit).select('-__v').lean(),
    Event.countDocuments(filter)
  ])
  return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } }
}

export async function getEvent(key, user) {
  const event = await Event.findOne(byIdOrSlug(key)).select('-__v')
  if (!event || (event.status !== 'published' && !isStaff(user))) throw new ApiError(404, 'Event not found')
  return event
}

export async function createEvent(data, user) {
  const slug = await uniqueSlug(Event, data.title)
  return Event.create({ ...data, slug, createdBy: user._id, updatedBy: user._id })
}

async function findOrFail(id) {
  const event = await Event.findById(id)
  if (!event) throw new ApiError(404, 'Event not found')
  return event
}

export async function updateEvent(id, data, user) {
  const event = await findOrFail(id)
  event.set(data) // slug is kept stable on title edits so shared links keep working
  event.updatedBy = user._id
  return event.save()
}

export async function setEventStatus(id, status, user) {
  const event = await findOrFail(id)
  event.status = status
  event.updatedBy = user._id
  return event.save()
}

export async function deleteEvent(id) {
  if (!(await Event.findByIdAndDelete(id))) throw new ApiError(404, 'Event not found')
}
