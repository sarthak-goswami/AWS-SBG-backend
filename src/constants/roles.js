export const ROLES = Object.freeze({
  MEMBER: 'member',
  EVENT_MANAGER: 'event_manager',
  PROJECT_MANAGER: 'project_manager',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin'
})
export const ALL_ROLES = Object.values(ROLES)
export const ADMINS = [ROLES.ADMIN, ROLES.SUPER_ADMIN]
export const EVENT_STAFF = [ROLES.EVENT_MANAGER, ...ADMINS]
export const PROJECT_STAFF = [ROLES.PROJECT_MANAGER, ...ADMINS]
