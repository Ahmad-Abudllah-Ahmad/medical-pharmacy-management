'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  HomeIcon,
  CubeIcon,
  ShoppingCartIcon,
  ChatBubbleLeftRightIcon,
  TruckIcon,
  BanknotesIcon,
  ArrowPathIcon,
  UserGroupIcon,
  BuildingOfficeIcon,
  ExclamationTriangleIcon,
  DocumentChartBarIcon,
  UserIcon,
  CogIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GlobeAltIcon,
  CameraIcon,
  ArrowTrendingUpIcon,
  BellAlertIcon
} from '@heroicons/react/24/outline'
import { useDashboardData } from '@/hooks/useDashboardData'
import { useStore } from '@/components/Providers'
import { useAuth } from '@/context/AuthContext'

const navigation = [
  { name: 'Dashboard', href: '/', icon: HomeIcon },
  { name: 'PharmaNet Network', href: '/network', icon: GlobeAltIcon },
  { name: 'AI Invoice Scanner', href: '/purchases/ocr', icon: CameraIcon },
  { name: 'Smart Replenishment', href: '/inventory/replenish', icon: ArrowTrendingUpIcon },
  { name: 'Drug Recall Center', href: '/alerts', icon: BellAlertIcon },
  { name: 'Inventory', href: '/inventory', icon: CubeIcon },
  { name: 'Sales (POS)', href: '/sales', icon: ShoppingCartIcon },
  { name: 'WhatsApp Portal', href: '/whatsapp', icon: ChatBubbleLeftRightIcon },
  { name: 'Purchases', href: '/purchases', icon: TruckIcon },
  { name: 'Expenses', href: '/expenses', icon: BanknotesIcon },
  { name: 'Customers', href: '/customers', icon: UserGroupIcon },
  { name: 'Suppliers', href: '/suppliers', icon: BuildingOfficeIcon },
  { name: 'Expiry Management', href: '/expiry', icon: ExclamationTriangleIcon },
  { name: 'Returns & Refunds', href: '/returns', icon: ArrowPathIcon },
  { name: 'Reports', href: '/reports', icon: DocumentChartBarIcon },
  { name: 'Users', href: '/users', icon: UserIcon },
  { name: 'Settings', href: '/settings', icon: CogIcon },
]

function classNames(...classes: string[]) {
  return classes.filter(Boolean).join(' ')
}

export function Sidebar() {
  const pathname = usePathname()
  const { data: dashboardData } = useDashboardData()
  const { sidebarOpen, setSidebarOpen } = useStore()
  const { user } = useAuth()

  // Dynamic Navigation Filtering based on Role and Organization Type (Data Isolation)
  const getFilteredNavigation = () => {
    if (!user) return [navigation[0]] // Just Dashboard if not loaded

    const role = user.role
    const orgType = user.organizationType

    if (orgType === 'PLATFORM') {
      return [
        { name: 'Platform Dashboard', href: '/', icon: HomeIcon },
        { name: 'Drug Recall Center', href: '/alerts', icon: BellAlertIcon },
        { name: 'Settings', href: '/settings', icon: CogIcon },
      ]
    }

    if (orgType === 'DISTRIBUTOR') {
      if (role === 'DELIVERY_RIDER') {
        return [
          { name: 'Rider Dashboard', href: '/', icon: HomeIcon },
          { name: 'PharmaNet Network', href: '/network', icon: GlobeAltIcon },
          { name: 'Settings', href: '/settings', icon: CogIcon },
        ]
      }
      // Distributor Admin / Manager
      return [
        { name: 'Distributor Dashboard', href: '/', icon: HomeIcon },
        { name: 'PharmaNet Network', href: '/network', icon: GlobeAltIcon },
        { name: 'Warehouse Stock', href: '/inventory', icon: CubeIcon },
        { name: 'Expiry Management', href: '/expiry', icon: ExclamationTriangleIcon },
        { name: 'Returns & Refunds', href: '/returns', icon: ArrowPathIcon },
        { name: 'Reports', href: '/reports', icon: DocumentChartBarIcon },
        { name: 'Users', href: '/users', icon: UserIcon },
        { name: 'Settings', href: '/settings', icon: CogIcon },
      ]
    }

    // Pharmacy Organization Scope
    if (role === 'SALESMAN' || role === 'CASHIER') {
      return [
        { name: 'Dashboard', href: '/', icon: HomeIcon },
        { name: 'Sales (POS)', href: '/sales', icon: ShoppingCartIcon },
        { name: 'WhatsApp Portal', href: '/whatsapp', icon: ChatBubbleLeftRightIcon },
        { name: 'Customers', href: '/customers', icon: UserGroupIcon },
      ]
    }

    if (role === 'PHARMACIST') {
      return [
        { name: 'Dashboard', href: '/', icon: HomeIcon },
        { name: 'Drug Recall Center', href: '/alerts', icon: BellAlertIcon },
        { name: 'Inventory', href: '/inventory', icon: CubeIcon },
        { name: 'Sales (POS)', href: '/sales', icon: ShoppingCartIcon },
        { name: 'Expiry Management', href: '/expiry', icon: ExclamationTriangleIcon },
        { name: 'Returns & Refunds', href: '/returns', icon: ArrowPathIcon },
      ]
    }

    // Default Pharmacy Admin / Full Access Pharmacy roles
    return navigation
  }

  const filteredNavigation = getFilteredNavigation()

  // Dynamic branding text based on organization
  const getBrandingText = () => {
    if (!user) return { name: 'Chugtai', sub: 'Medical Store' }
    
    if (user.organizationType === 'DISTRIBUTOR') {
      return { name: 'Al-Hafiz', sub: 'Distributors' }
    }
    if (user.organizationType === 'PLATFORM') {
      return { name: 'PharmaNet', sub: 'Central Console' }
    }
    return { name: user.organizationName ? user.organizationName.split(' ')[0] : 'Chugtai', sub: user.organizationName ? user.organizationName.split(' ').slice(1).join(' ') : 'Medical Store' }
  }

  const branding = getBrandingText()

  return (
    <div className={classNames(
      sidebarOpen ? 'w-64' : 'w-16',
      'bg-white shadow-lg transition-all duration-300 ease-in-out flex flex-col'
    )}>
      {/* Logo and Toggle */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        {sidebarOpen && (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">
                {branding.name[0]}
              </span>
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900 truncate max-w-[140px]">{branding.name}</h1>
              <p className="text-xs text-gray-500 truncate max-w-[140px]">{branding.sub}</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
        >
          {sidebarOpen ? (
            <ChevronLeftIcon className="h-5 w-5" />
          ) : (
            <ChevronRightIcon className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {filteredNavigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={classNames(
                isActive
                  ? 'bg-blue-50 border-r-2 border-blue-600 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                'group flex items-center px-3 py-2 text-sm font-medium rounded-l-md transition-colors duration-200'
              )}
            >
              <item.icon
                className={classNames(
                  isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-500',
                  'mr-3 flex-shrink-0 h-5 w-5'
                )}
                aria-hidden="true"
              />
              {sidebarOpen && item.name}
            </Link>
          )
        })}
      </nav>

      {/* Quick Stats */}
      {sidebarOpen && (
        <div className="p-4 border-t border-gray-200">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mr-2" />
              <div>
                <p className="text-xs font-medium text-yellow-800">Alerts</p>
                <p className="text-xs text-yellow-600">
                  {dashboardData?.stats.expiringItems || 0} items expiring soon
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
