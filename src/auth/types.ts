export const ROLES = ['admin', 'manager', 'florista', 'conductor'] as const
export type Role = (typeof ROLES)[number]

export interface User {
  id: string
  username: string
  full_name: string
  role: Role
}

export const ROLE_LABEL: Record<Role, string> = { admin: 'Admin', manager: 'Manager', florista: 'Florista', conductor: 'Conductor' }
