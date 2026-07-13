'use client'

import { useState } from 'react'
import {
  UserCircleIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'
import { useAuth } from '@/context/AuthContext'
import { useDashboardData } from '@/hooks/useDashboardData'
import { SearchDropdown } from '@/components/SearchDropdown'
import { NotificationsDropdown } from '@/components/NotificationsDropdown'

export function Header() {
  const { user, logout } = useAuth()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { data: dashboardData, refetch } = useDashboardData()
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'failed'>('synced')

  const handleSync = async () => {
    setIsSyncing(true)
    setSyncStatus('syncing')
    try {
      await refetch()
      // Simulate contact with other branches & central warehouse database
      setTimeout(() => {
        setIsSyncing(false)
        setSyncStatus('synced')
      }, 1500)
    } catch (error) {
      console.error('Sync failed:', error)
      setIsSyncing(false)
      setSyncStatus('failed')
    }
  }

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="flex items-center justify-between px-6 py-4">
        {/* Search Bar */}
        <SearchDropdown />

        {/* Right side - Notifications, User Menu */}
        <div className="flex items-center space-x-4">
          {/* Visual Cloud Sync Status */}
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-lg py-1.5 px-3 space-x-2 text-xs">
            <span className={`w-2 h-2 rounded-full ${
              syncStatus === 'synced' ? 'bg-green-500 animate-pulse' :
              syncStatus === 'syncing' ? 'bg-blue-500 animate-ping' :
              'bg-red-500'
            }`} />
            <span className="font-medium text-gray-700">
              {syncStatus === 'synced' ? 'DB: Synced' :
               syncStatus === 'syncing' ? 'DB: Syncing...' :
               'DB: Out of Sync'}
            </span>
            <button
              onClick={handleSync}
              disabled={isSyncing}
              title="Sync Store Stock & Transactions"
              className="text-gray-400 hover:text-blue-600 disabled:text-gray-300 transition-colors p-0.5 rounded hover:bg-gray-100"
            >
              <ArrowPathIcon className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>

          {/* Quick Stats */}
          {user?.organizationType !== 'PLATFORM' && (
            <div className="hidden lg:flex items-center space-x-6 text-sm">
              <div className="text-center">
                <p className="text-gray-500">
                  {user?.organizationType === 'DISTRIBUTOR' ? "Today's Orders Vol" : "Today's Sales"}
                </p>
                <p className="font-semibold text-green-600">
                  PKR {dashboardData?.stats.todaySales.toLocaleString() || '0'}
                </p>
              </div>
              <div className="text-center">
                <p className="text-gray-500">
                  {user?.organizationType === 'DISTRIBUTOR' ? "Warehouse Low Stock" : "Low Stock"}
                </p>
                <p className="font-semibold text-orange-600">
                  {dashboardData?.stats.lowStockItems || 0} items
                </p>
              </div>
              <div className="text-center">
                <p className="text-gray-500">
                  {user?.organizationType === 'DISTRIBUTOR' ? "Warehouse Expiry" : "Expiring Soon"}
                </p>
                <p className="font-semibold text-red-600">
                  {dashboardData?.stats.expiringItems || 0} items
                </p>
              </div>
            </div>
          )}

          {user?.organizationType === 'PLATFORM' && (
            <div className="hidden lg:flex items-center space-x-6 text-sm">
              <div className="text-center">
                <p className="text-gray-500">Pharmacies Registered</p>
                <p className="font-semibold text-blue-600">
                  {dashboardData?.stats.totalCategories || 0}
                </p>
              </div>
              <div className="text-center">
                <p className="text-gray-500">Distributors Registered</p>
                <p className="font-semibold text-indigo-600">
                  {dashboardData?.stats.totalCompanies || 0}
                </p>
              </div>
              <div className="text-center">
                <p className="text-gray-500">System Demands Vol</p>
                <p className="font-semibold text-green-600">
                  {dashboardData?.stats.totalSuppliers || 0} orders
                </p>
              </div>
            </div>
          )}



          {/* Notifications */}
          <NotificationsDropdown />

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center space-x-2 p-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              <UserCircleIcon className="h-8 w-8 text-gray-400" />
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-gray-900">{user?.name || 'Admin User'}</p>
                <p className="text-xs text-gray-500">{user?.role || 'Administrator'}</p>
              </div>
            </button>

            {/* Dropdown Menu */}
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                <a
                  href="/profile"
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <UserCircleIcon className="h-4 w-4 mr-2" />
                  Profile
                </a>
                <a
                  href="/settings"
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <Cog6ToothIcon className="h-4 w-4 mr-2" />
                  Settings
                </a>
                <hr className="my-1 border-gray-200" />
                <button
                  onClick={logout}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <ArrowRightOnRectangleIcon className="h-4 w-4 mr-2" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
