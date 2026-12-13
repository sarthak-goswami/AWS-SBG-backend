import { Router } from 'express'
import * as c from '../controllers/user.controller.js'
import { validate } from '../middleware/validate.middleware.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { authorizeRoles } from '../middleware/role.middleware.js'
import { ADMINS } from '../constants/roles.js'
import { idParam } from '../validators/common.js'
import { changeRoleSchema } from '../validators/user.validator.js'

const r = Router()
r.patch('/:id/role', requireAuth, authorizeRoles(...ADMINS), validate({ params: idParam, body: changeRoleSchema }), c.changeRole)
export default r
