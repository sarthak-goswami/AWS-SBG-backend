
import { Router } from 'express'
import mongoose from 'mongoose'

import Event from '../models/Event.js'
import Registration from '../models/Registration.js'

import { requireAuth } from '../middleware/auth.middleware.js'
import { authorizeRoles } from '../middleware/role.middleware.js'
import { EVENT_STAFF } from '../constants/roles.js'

import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/ApiResponse.js'


const r = Router()



// Convert the event's date + startTime into an actual IST datetime.
const getEventStartAt = (event) => {
  const date = new Date(event.date)
  const [hours, minutes] = event.startTime.split(':').map(Number)

  // event.date represents the calendar date.
  // Convert the event's IST start time to UTC.
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      hours,
      minutes
    ) - 330 * 60 * 1000
  )
}

// Check whether registration is still open.
const checkRegistrationOpen = (event) => {
  if (event.status !== 'published') {
    throw new ApiError(400, 'This event is not open for registration')
  }

  const now = new Date()
  const eventStartAt = getEventStartAt(event)
  const registrationClosesAt = event.registrationDeadline
    ? new Date(event.registrationDeadline)
    : eventStartAt

  if (now >= eventStartAt) {
    throw new ApiError(400, 'This event has already started')
  }

  if (now >= registrationClosesAt) {
    throw new ApiError(400, 'Registration for this event is closed')
  }
}


// REGISTER FOR EVENT
r.post(
  '/:eventId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { eventId } = req.params
    const userId = req.user._id

    if (!mongoose.isValidObjectId(eventId)) {
      throw new ApiError(400, 'Invalid event ID')
    }

    const event = await Event.findById(eventId)

    if (!event) {
      throw new ApiError(404, 'Event not found')
    }

    checkRegistrationOpen(event)

    const existing = await Registration.findOne({
      event: eventId,
      user: userId
    })

    if (existing) {
      if (existing.status === 'registered' || existing.status === 'attended') {
        throw new ApiError(409, 'You are already registered for this event')
      }

      // Allow a previously cancelled registration to be restored.
      existing.status = 'registered'
      existing.registeredAt = new Date()

      await existing.save()

      return sendSuccess(res, {
        message: 'Registration successful',
        data: existing
      })
    }

    try {
      const registration = await Registration.create({
        event: eventId,
        user: userId
      })

      return sendSuccess(res, {
        status: 201,
        message: 'Successfully registered for the event',
        data: registration
      })
    } catch (error) {
      // Handle simultaneous duplicate registration requests.
      if (error.code === 11000) {
        throw new ApiError(409, 'You are already registered for this event')
      }

      throw error
    }
  })
)


// CANCEL REGISTRATION
r.delete(
  '/:eventId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { eventId } = req.params
    const userId = req.user._id

    if (!mongoose.isValidObjectId(eventId)) {
      throw new ApiError(400, 'Invalid event ID')
    }

    const event = await Event.findById(eventId)

    if (!event) {
      throw new ApiError(404, 'Event not found')
    }

    if (new Date() >= getEventStartAt(event)) {
  throw new ApiError(400, 'Registration can no longer be cancelled')
}

    const registration = await Registration.findOne({
      event: eventId,
      user: userId,
      status: 'registered'
    })

    if (!registration) {
      throw new ApiError(404, 'Active registration not found')
    }

    registration.status = 'cancelled'
    await registration.save()

    sendSuccess(res, {
      message: 'Registration cancelled successfully',
      data: registration
    })
  })
)


// GET MY REGISTRATIONS
r.get(
  '/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const registrations = await Registration.find({
      user: req.user._id
    })
      .populate(
        'event',
        'title slug date startTime endTime venue bannerImage category status'
      )
      .sort({ registeredAt: -1 })
      .lean()

    sendSuccess(res, {
      message: 'Your registrations fetched successfully',
      data: registrations
    })
  })
)


// CHECK REGISTRATION STATUS FOR AN EVENT
r.get(
  '/status/:eventId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { eventId } = req.params

    if (!mongoose.isValidObjectId(eventId)) {
      throw new ApiError(400, 'Invalid event ID')
    }

    const registration = await Registration.findOne({
      event: eventId,
      user: req.user._id
    }).select('status registeredAt')

    sendSuccess(res, {
      message: 'Registration status fetched',
      data: {
        isRegistered: registration?.status === 'registered' ||
          registration?.status === 'attended',
        status: registration?.status || 'not_registered',
        registeredAt: registration?.registeredAt || null
      }
    })
  })
)


// GET ALL REGISTRATIONS FOR AN EVENT (EVENT STAFF ONLY)
r.get(
  '/event/:eventId',
  requireAuth,
  authorizeRoles(...EVENT_STAFF),
  asyncHandler(async (req, res) => {
    const { eventId } = req.params

    if (!mongoose.isValidObjectId(eventId)) {
      throw new ApiError(400, 'Invalid event ID')
    }

    const event = await Event.findById(eventId).select('title date')

    if (!event) {
      throw new ApiError(404, 'Event not found')
    }

    const registrations = await Registration.find({
      event: eventId
    })
      .populate('user', 'name email rollNo branch year')
      .sort({ registeredAt: -1 })
      .lean()

    sendSuccess(res, {
      message: 'Event registrations fetched successfully',
      data: {
        event,
        total: registrations.length,
        registrations
      }
    })
  })
)

export default r
