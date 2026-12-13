import { Router } from 'express'
import * as c from '../controllers/project.controller.js'
import { validate } from '../middleware/validate.middleware.js'
import { requireAuth, optionalAuth } from '../middleware/auth.middleware.js'
import { authorizeRoles } from '../middleware/role.middleware.js'
import { PROJECT_STAFF } from '../constants/roles.js'
import { idParam, idOrSlugParam } from '../validators/common.js'
import { createProjectSchema, updateProjectSchema, projectStatusSchema, listProjectsQuery } from '../validators/project.validator.js'

const r = Router()
// Ownership rules (own pending projects only) are enforced in the service layer.
r.get('/', optionalAuth, validate({ query: listProjectsQuery }), c.list)
r.get('/:idOrSlug', optionalAuth, validate({ params: idOrSlugParam }), c.get)
r.post('/', requireAuth, validate({ body: createProjectSchema }), c.create)
r.patch('/:id', requireAuth, validate({ params: idParam, body: updateProjectSchema }), c.update)
r.patch('/:id/status', requireAuth, authorizeRoles(...PROJECT_STAFF), validate({ params: idParam, body: projectStatusSchema }), c.setStatus)
r.delete('/:id', requireAuth, validate({ params: idParam }), c.remove)
export default r
