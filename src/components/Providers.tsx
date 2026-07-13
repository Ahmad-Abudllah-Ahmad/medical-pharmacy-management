'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

// Auth Context
interface User {
  id: string
  email: string
  name: string
  role: string
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Store Context for global state
interface Notification {
  id: number
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
  timestamp: Date
}

interface StoreContextType {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  notifications: Notification[]
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void
}

const StoreContext = createContext<StoreContextType | undefined>(undefined)

export function useStore() {
  const context = useContext(StoreContext)
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider')
  }
  return context
}

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [notifications, setNotifications] = useState<Notification[]>([])

  const login = async (email: string) => {
    setIsLoading(true)
    try {
      // TODO: Implement actual login logic
      console.log('Login attempt:', email)
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      setUser({ id: '1', email, name: 'Admin User', role: 'ADMIN' })
    } catch (error) {
      console.error('Login failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
  }

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    setNotifications(prev => [...prev, { 
      ...notification, 
      id: Date.now(), 
      timestamp: new Date() 
    }])
  }

  const authValue = {
    user,
    login,
    logout,
    isLoading
  }

  const storeValue = {
    sidebarOpen,
    setSidebarOpen,
    notifications,
    addNotification
  }

  return (
    <AuthContext.Provider value={authValue}>
      <StoreContext.Provider value={storeValue}>
        {children}
      </StoreContext.Provider>
    </AuthContext.Provider>
  )
}
