'use client'

import { useState, useEffect, useRef } from 'react'
import { 
  BellIcon, 
  ExclamationTriangleIcon, 
  ClockIcon,
  XCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'

interface Notification {
  id: string
  type: 'out-of-stock' | 'low-stock' | 'expired' | 'expiring-critical' | 'expiring-warning' | 'expiring-info'
  priority: 'critical' | 'high' | 'medium' | 'low'
  title: string
  message: string
  medicineId: number
  medicineName: string
  company: string
  createdAt: string
  [key: string]: any
}

interface NotificationSummary {
  total: number
  critical: number
  high: number
  medium: number
  low: number
  outOfStock: number
  lowStock: number
  expired: number
  expiring: number
}

export function NotificationsDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [summary, setSummary] = useState<NotificationSummary | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    fetchNotifications()
    // Refresh notifications every 5 minutes
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const fetchNotifications = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/notifications')
      const data = await response.json()
      setNotifications(data.notifications || [])
      setSummary(data.summary || null)
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    }
    setIsLoading(false)
  }

  const getNotificationIcon = (type: string, priority: string) => {
    const iconClass = "h-5 w-5"
    
    switch (type) {
      case 'out-of-stock':
        return <XCircleIcon className={`${iconClass} text-red-600`} />
      case 'low-stock':
        return <ExclamationTriangleIcon className={`${iconClass} text-orange-600`} />
      case 'expired':
        return <XCircleIcon className={`${iconClass} text-red-600`} />
      case 'expiring-critical':
        return <ClockIcon className={`${iconClass} text-red-600`} />
      case 'expiring-warning':
        return <ClockIcon className={`${iconClass} text-orange-600`} />
      case 'expiring-info':
        return <ClockIcon className={`${iconClass} text-yellow-600`} />
      default:
        return <InformationCircleIcon className={`${iconClass} text-blue-600`} />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'border-l-red-600 bg-red-50 dark:bg-red-900/20'
      case 'high':
        return 'border-l-orange-600 bg-orange-50 dark:bg-orange-900/20'
      case 'medium':
        return 'border-l-yellow-600 bg-yellow-50 dark:bg-yellow-900/20'
      case 'low':
        return 'border-l-blue-600 bg-blue-50 dark:bg-blue-900/20'
      default:
        return 'border-l-gray-600 bg-gray-50 dark:bg-gray-900/20'
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    setShowDropdown(false)
    
    if (notification.type.includes('stock')) {
      router.push(`/inventory?id=${notification.medicineId}`)
    } else if (notification.type.includes('expir')) {
      router.push(`/expiry?medicine=${notification.medicineId}`)
    }
  }

  const getHighPriorityCount = () => {
    if (!summary) return 0
    return summary.critical + summary.high
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <BellIcon className="h-5 w-5" />
        {getHighPriorityCount() > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-medium text-white">
            {getHighPriorityCount() > 99 ? '99+' : getHighPriorityCount()}
          </span>
        )}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                Notifications
              </h3>
              {summary && (
                <span className="text-xs text-gray-500">
                  {summary.total} total
                </span>
              )}
            </div>
            {summary && (
              <div className="flex items-center space-x-4 mt-2 text-xs">
                {summary.critical > 0 && (
                  <span className="text-red-600 font-medium">
                    {summary.critical} critical
                  </span>
                )}
                {summary.high > 0 && (
                  <span className="text-orange-600 font-medium">
                    {summary.high} high
                  </span>
                )}
                {summary.medium > 0 && (
                  <span className="text-yellow-600">
                    {summary.medium} medium
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                <BellIcon className="h-8 w-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                <p className="text-sm">No notifications</p>
              </div>
            ) : (
              <div className="py-2">
                {notifications.slice(0, 20).map((notification) => (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full text-left px-4 py-3 border-l-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${getPriorityColor(notification.priority)}`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0 mt-0.5">
                        {getNotificationIcon(notification.type, notification.priority)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {notification.title}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {notification.company}
                          </span>
                          {notification.batchNumber && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              Batch: {notification.batchNumber}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
                
                {notifications.length > 20 && (
                  <div className="px-4 py-2 text-center border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={() => {
                        setShowDropdown(false)
                        router.push('/expiry')
                      }}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                    >
                      View all {notifications.length} notifications
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
            <div className="flex items-center justify-between text-xs">
              <button
                onClick={fetchNotifications}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
              >
                Refresh
              </button>
              <span className="text-gray-500 dark:text-gray-400">
                Auto-refresh every 5 min
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
