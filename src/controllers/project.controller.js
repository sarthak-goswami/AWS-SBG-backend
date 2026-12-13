import asyncHandler from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import * as projects from '../services/project.service.js'

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await projects.listProjects(req.query, req.user)
  sendSuccess(res, { message: 'Projects fetched successfully', data: items, meta })
})
export const get = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Project fetched successfully', data: await projects.getProject(req.params.idOrSlug, req.user) }))
export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, { status: 201, message: 'Project submitted for review', data: await projects.createProject(req.body, req.user) }))
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Project updated successfully', data: await projects.updateProject(req.params.id, req.body, req.user) }))
export const setStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Project status updated', data: await projects.setProjectStatus(req.params.id, req.body, req.user) }))
export const remove = asyncHandler(async (req, res) => {
  await projects.deleteProject(req.params.id, req.user)
  sendSuccess(res, { message: 'Project deleted successfully' })
})
