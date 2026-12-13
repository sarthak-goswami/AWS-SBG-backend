import { Router } from 'express'
import * as c from '../controllers/event.controller.js'
import { validate } from '../middleware/validate.middleware.js'
import { requireAuth, optionalAuth } from '../middleware/auth.middleware.js'
import { authorizeRoles } from '../middleware/role.middleware.js'
import { ADMINS, EVENT_STAFF } from '../constants/roles.js'
import { idParam, idOrSlugParam } from '../validators/common.js'
import { createEventSchema, updateEventSchema, eventStatusSchema, listEventsQuery } from '../validators/event.validator.js'

const r = Router()
const staff = [requireAuth, authorizeRoles(...EVENT_STAFF)]

r.get('/', optionalAuth, validate({ query: listEventsQuery }), c.list)
r.get('/:idOrSlug', optionalAuth, validate({ params: idOrSlugParam }), c.get)
r.post('/', ...staff, validate({ body: createEventSchema }), c.create)
r.patch('/:id', ...staff, validate({ params: idParam, body: updateEventSchema }), c.update)
r.patch('/:id/status', ...staff, validate({ params: idParam, body: eventStatusSchema }), c.setStatus)
r.delete('/:id', requireAuth, authorizeRoles(...ADMINS), validate({ params: idParam }), c.remove)
export default r
