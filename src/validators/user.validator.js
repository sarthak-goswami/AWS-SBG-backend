import { z } from 'zod'
import { ALL_ROLES } from '../constants/roles.js'
export const changeRoleSchema = z.object({ role: z.enum(ALL_ROLES) }).strict()
