import { createContext, useContext } from 'react'
import type { User } from './types'

export interface Session { user: User; signOut: () => void }

export const SessionContext = createContext<Session | null>(null)
/** null when login is not configured. */
export const useSession = () => useContext(SessionContext)
