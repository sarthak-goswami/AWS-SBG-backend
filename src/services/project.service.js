import Project from '../models/Project.js'
import ApiError from '../utils/ApiError.js'
import { PROJECT_STAFF, ADMINS } from '../constants/roles.js'
import { PUBLIC_PROJECT_STATUSES } from '../constants/enums.js'
import { uniqueSlug } from '../utils/slugify.js'
import { escapeRegex, byIdOrSlug } from '../utils/helpers.js'

const isReviewer = (u) => !!u && PROJECT_STAFF.includes(u.role)
const isOwner = (p, u) => !!u && String(p.createdBy) === String(u._id)

export async function listProjects(q, user) {
  const filter = {}
  if (q.mine) {
    if (!user) throw new ApiError(401, 'Authentication required')
    filter.createdBy = user._id
    if (q.status) filter.status = q.status
  } else if (isReviewer(user)) { if (q.status) filter.status = q.status }
  else filter.status = { $in: PUBLIC_PROJECT_STATUSES }
  if (q.category) filter.category = q.category
  if (q.technology) filter.technologies = { $regex: `^${escapeRegex(q.technology)}$`, $options: 'i' }
  if (q.search) filter.title = { $regex: escapeRegex(q.search), $options: 'i' }
  const sort = `${q.sort || '-createdAt'} _id`
  const [items, total] = await Promise.all([
    Project.find(filter).sort(sort).skip((q.page - 1) * q.limit).limit(q.limit).select('-__v').lean(),
    Project.countDocuments(filter)
  ])
  return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } }
}

export async function getProject(key, user) {
  const project = await Project.findOne(byIdOrSlug(key)).select('-__v')
  const visible = project && (PUBLIC_PROJECT_STATUSES.includes(project.status) || isReviewer(user) || isOwner(project, user))
  if (!visible) throw new ApiError(404, 'Project not found')
  return project
}

export async function createProject(data, user) {
  const slug = await uniqueSlug(Project, data.title)
  return Project.create({ ...data, slug, status: 'pending', createdBy: user._id, updatedBy: user._id })
}

async function findOrFail(id) {
  const project = await Project.findById(id)
  if (!project) throw new ApiError(404, 'Project not found')
  return project
}

export async function updateProject(id, data, user) {
  const project = await findOrFail(id)
  const allowed = isReviewer(user) || (isOwner(project, user) && project.status === 'pending')
  if (!allowed) throw new ApiError(isOwner(project, user) ? 403 : 404, isOwner(project, user) ? 'Only pending submissions can be edited' : 'Project not found')
  project.set(data)
  project.updatedBy = user._id
  return project.save()
}

export async function setProjectStatus(id, { status, reviewNote }, user) {
  const project = await findOrFail(id)
  project.status = status
  project.reviewNote = reviewNote
  project.updatedBy = user._id
  return project.save()
}

export async function deleteProject(id, user) {
  const project = await findOrFail(id)
  const allowed = ADMINS.includes(user.role) || (isOwner(project, user) && project.status === 'pending')
  if (!allowed) throw new ApiError(isOwner(project, user) ? 403 : 404, isOwner(project, user) ? 'Only pending submissions can be deleted' : 'Project not found')
  await project.deleteOne()
}
