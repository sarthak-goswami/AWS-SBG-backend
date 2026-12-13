import asyncHandler from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import * as events from '../services/event.service.js'

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await events.listEvents(req.query, req.user)
  sendSuccess(res, { message: 'Events fetched successfully', data: items, meta })
})
export const get = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Event fetched successfully', data: await events.getEvent(req.params.idOrSlug, req.user) }))
export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, { status: 201, message: 'Event created successfully', data: await events.createEvent(req.body, req.user) }))
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Event updated successfully', data: await events.updateEvent(req.params.id, req.body, req.user) }))
export const setStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: 'Event status updated', data: await events.setEventStatus(req.params.id, req.body.status, req.user) }))
export const remove = asyncHandler(async (req, res) => {
  await events.deleteEvent(req.params.id)
  sendSuccess(res, { message: 'Event deleted successfully' })
})
