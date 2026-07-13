'use client'

import { useState, useEffect } from 'react'
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  TruckIcon,
  ClockIcon,
  ShoppingCartIcon,
  PlusCircleIcon,
  BeakerIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link'
import { useDashboardData } from '@/hooks/useDashboardData'
import { useAuth } from '@/context/AuthContext'

// Helper function to format time ago
function timeAgo(date: Date) {
  const now = new Date()
  const diffInMs = now.getTime() - new Date(date).getTime()
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))

  if (diffInMinutes < 1) return 'Just now'
  if (diffInMinutes < 60) return `${diffInMinutes} mins ago`
  if (diffInHours < 24) return `${diffInHours} hours ago`
  return `${diffInDays} days ago`
}

function formatCurrency(amount: number) {
  return `PKR ${amount.toLocaleString()}`;
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}

function StatCard({ title, value, icon: Icon, trend, trendValue, color = 'blue' }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600'
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {trend && (
            <div className="flex items-center mt-2">
              {trend === 'up' ? (
                <ChartBarIcon className="h-4 w-4 text-green-500 mr-1" />
              ) : (
                <ExclamationTriangleIcon className="h-4 w-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm ${
                trend === 'up' ? 'text-green-600' : 'text-red-600'
              }`}>
                {trendValue}
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color as keyof typeof colorClasses]}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [currentTime, setCurrentTime] = useState<Date | null>(null)
  const [mounted, setMounted] = useState(false)
  const { user } = useAuth()
  const { data: dashboardData, loading: dashboardLoading, error: dashboardError, canRetry, refetch } = useDashboardData()

  useEffect(() => {
    setMounted(true)
    setCurrentTime(new Date())
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Show loading state
  if (dashboardLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-20"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Show error state
  if (dashboardError) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-2" />
            <h3 className="text-lg font-medium text-red-800">Dashboard Connection Error</h3>
          </div>
          <p className="text-red-700 mb-4">{dashboardError}</p>
          
          {canRetry ? (
            <button 
              onClick={refetch}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors"
            >
              Retry Connection
            </button>
          ) : (
            <p className="text-red-600 text-sm">
              Please refresh the page or try logging in again.
            </p>
          )}
        </div>
      </div>
    )
  }

  const orgType = user?.organizationType || 'PHARMACY'
  const role = user?.role || 'ADMIN'

  return (
    <div className="space-y-6">
      {/* Dynamic Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {orgType === 'PLATFORM' && 'PharmaNet Central Console'}
            {orgType === 'DISTRIBUTOR' && (role === 'DELIVERY_RIDER' ? 'Rider Gateway' : 'Distributor Dashboard')}
            {orgType === 'PHARMACY' && 'Pharmacy Dashboard'}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {orgType === 'PLATFORM' && `Welcome back, Admin! Global System Overview for ${user?.organizationName || 'PharmaNet'}.`}
            {orgType === 'DISTRIBUTOR' && (role === 'DELIVERY_RIDER' ? `Hello Rider ${user?.name}! Here are your logistics routes.` : `Fulfillment hub for ${user?.organizationName || 'Al-Hafiz Distributors'}.`)}
            {orgType === 'PHARMACY' && `Welcome back! Real-time operation stats for ${user?.organizationName || 'Chugtai Medical Store'}.`}
          </p>
        </div>
        <div className="text-right">
          {mounted && currentTime ? (
            <>
              <p className="text-sm text-gray-500 dark:text-gray-400">{currentTime.toLocaleDateString()}</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {currentTime.toLocaleTimeString()}
              </p>
            </>
          ) : (
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-2"></div>
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {orgType === 'PLATFORM' && (
          <>
            <Link href="/users" className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
              <ChartBarIcon className="h-6 w-6" />
              <span className="font-medium">System Users</span>
            </Link>
            <Link href="/alerts" className="bg-red-600 hover:bg-red-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
              <ExclamationTriangleIcon className="h-6 w-6" />
              <span className="font-medium">Publish Drug Recall Alert</span>
            </Link>
            <Link href="/network" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
              <GlobeAltIcon className="h-6 w-6" />
              <span className="font-medium">Verify Network Links</span>
            </Link>
          </>
        )}

        {orgType === 'DISTRIBUTOR' && (
          role === 'DELIVERY_RIDER' ? (
            <>
              <Link href="/network" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow col-span-2">
                <TruckIcon className="h-6 w-6" />
                <span className="font-medium">My Assigned Logistics Routes & Confirm Deliveries</span>
              </Link>
              <Link href="/settings" className="bg-gray-600 hover:bg-gray-750 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <PlusCircleIcon className="h-6 w-6" />
                <span className="font-medium">My Profile</span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/network" className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <ShoppingCartIcon className="h-6 w-6" />
                <span className="font-medium">Fulfill Pharmacy Demands</span>
              </Link>
              <Link href="/inventory" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <PlusCircleIcon className="h-6 w-6" />
                <span className="font-medium">Warehouse Inventory</span>
              </Link>
              <Link href="/expiry" className="bg-red-600 hover:bg-red-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <ExclamationTriangleIcon className="h-6 w-6" />
                <span className="font-medium">Warehouse Expiries</span>
              </Link>
            </>
          )
        )}

        {orgType === 'PHARMACY' && (
          role === 'SALESMAN' || role === 'CASHIER' ? (
            <>
              <Link href="/sales" className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow col-span-2">
                <ShoppingCartIcon className="h-6 w-6" />
                <span className="font-medium">New Sale (POS Cash Register)</span>
              </Link>
              <Link href="/customers" className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <PlusCircleIcon className="h-6 w-6" />
                <span className="font-medium">Manage Customers</span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/sales" className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <ShoppingCartIcon className="h-6 w-6" />
                <span className="font-medium">New Sale</span>
              </Link>
              <Link href="/purchases" className="bg-green-600 hover:bg-green-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <TruckIcon className="h-6 w-6" />
                <span className="font-medium">New Purchase Invoice</span>
              </Link>
              <Link href="/inventory" className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg p-4 flex items-center space-x-3 transition-colors shadow">
                <PlusCircleIcon className="h-6 w-6" />
                <span className="font-medium">Add Medicine Stock</span>
              </Link>
            </>
          )
        )}
      </div>

      {/* Dynamic Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {orgType === 'PLATFORM' && (
          <>
            <StatCard title="Pharmacies Registered" value={dashboardData?.stats.totalCategories.toString() || '0'} icon={ChartBarIcon} color="blue" />
            <StatCard title="Distributors Registered" value={dashboardData?.stats.totalCompanies.toString() || '0'} icon={BeakerIcon} color="green" />
            <StatCard title="System Demands Volume" value={dashboardData?.stats.totalSuppliers.toString() || '0'} icon={TruckIcon} color="yellow" />
            <StatCard title="Active Recalls notices" value={dashboardData?.stats.expiringItems.toString() || '0'} icon={ExclamationTriangleIcon} color="red" />
          </>
        )}

        {orgType === 'DISTRIBUTOR' && (
          role === 'DELIVERY_RIDER' ? (
            <>
              <StatCard title="Routes Assigned" value={dashboardData?.stats.totalCategories.toString() || '0'} icon={TruckIcon} color="blue" />
              <StatCard title="Dispatched Orders" value={dashboardData?.stats.totalCustomers.toString() || '0'} icon={ClockIcon} color="yellow" />
              <StatCard title="Completed Routes" value={dashboardData?.stats.totalSuppliers.toString() || '0'} icon={BeakerIcon} color="green" />
              <StatCard title="Service Area" value="Rawalpindi/ISB" icon={ChartBarIcon} color="purple" />
            </>
          ) : (
            <>
              <StatCard title="Warehouse Stock Items" value={dashboardData?.stats.totalMedicines.toString() || '0'} icon={ChartBarIcon} color="blue" />
              <StatCard title="Today's Fulfillment Vol" value={formatCurrency(dashboardData?.stats.todaySales || 0)} icon={CurrencyDollarIcon} color="green" />
              <StatCard title="Warehouse Low Stock" value={dashboardData?.stats.lowStockItems.toString() || '0'} icon={ExclamationTriangleIcon} color="yellow" />
              <StatCard title="Warehouse Expiries" value={dashboardData?.stats.expiringItems.toString() || '0'} icon={ClockIcon} color="red" />
            </>
          )
        )}

        {orgType === 'PHARMACY' && (
          <>
            <StatCard title="Total Formulations" value={dashboardData?.stats.totalMedicines.toLocaleString() || '0'} icon={ChartBarIcon} color="blue" />
            <StatCard
              title="Today's Sales"
              value={formatCurrency(dashboardData?.stats.todaySales || 0)}
              icon={CurrencyDollarIcon}
              trend={dashboardData?.stats.trendDirection || 'neutral'}
              trendValue={dashboardData?.stats.trendDirection === 'neutral' ? '0%' : 
                `${dashboardData?.stats.trendDirection === 'up' ? '+' : ''}${dashboardData?.stats.salesTrend || 0}%`}
              color="green"
            />
            <StatCard title="Low Stock Items" value={dashboardData?.stats.lowStockItems.toString() || '0'} icon={ExclamationTriangleIcon} color="yellow" />
            <StatCard title="Expiring Soon" value={dashboardData?.stats.expiringItems.toString() || '0'} icon={ClockIcon} color="red" />
          </>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Double Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main List */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {orgType === 'PLATFORM' && 'System-wide Transactions Log'}
                {orgType === 'DISTRIBUTOR' && (role === 'DELIVERY_RIDER' ? 'Your Assigned Delivery Shifts' : 'Incoming Demands Ledger')}
                {orgType === 'PHARMACY' && "Today's Invoices"}
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {dashboardData?.recentSales && dashboardData.recentSales.length > 0 ? (
                  dashboardData.recentSales.map((sale) => (
                    <div key={sale.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                      <div>
                        <p className="font-bold text-gray-950 text-sm font-mono">{sale.id}</p>
                        <p className="text-sm text-gray-600">{sale.customer}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {orgType === 'DISTRIBUTOR' && role === 'DELIVERY_RIDER' ? `${sale.amount} km` : formatCurrency(sale.amount)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {orgType === 'DISTRIBUTOR' ? `Status: ${sale.paymentMethod}` : timeAgo(new Date(sale.time))}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>No recent items found</p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link
                  href={orgType === 'DISTRIBUTOR' || orgType === 'PLATFORM' ? "/network" : "/sales"}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  {orgType === 'DISTRIBUTOR' || orgType === 'PLATFORM' ? 'Fulfill or View Network Portal →' : 'View POS history →'}
                </Link>
              </div>
            </div>
          </div>

          {/* Sub List (Top selling or Alert Summary) */}
          {orgType !== 'DISTRIBUTOR' && orgType !== 'PLATFORM' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center space-x-2">
                  <ChartBarIcon className="h-5 w-5 text-yellow-500" />
                  <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
                </div>
              </div>
              <div className="p-6">
                {dashboardData?.topSellingMedicines && dashboardData.topSellingMedicines.length > 0 ? (
                  <div className="space-y-4">
                    {dashboardData.topSellingMedicines.map((product, index) => (
                      <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                              index === 0 ? 'bg-yellow-100 text-yellow-800' :
                              index === 1 ? 'bg-gray-100 text-gray-800' :
                              index === 2 ? 'bg-orange-100 text-orange-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {index + 1}
                            </div>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{product.name}</p>
                            <p className="text-sm text-gray-600">{product.company}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{formatCurrency(product.revenue)}</p>
                          <p className="text-sm text-gray-500">{product.quantity} units sold</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>No sales data available</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Stats/Alerts Panel */}
        <div className="space-y-6">
          {/* Expiring items */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {orgType === 'PLATFORM' ? 'Active Drug Recalls' : 'Expiring Soon'}
              </h3>
            </div>
            <div className="p-4">
              <div className="space-y-3">
                {dashboardData?.expiringMedicines && dashboardData.expiringMedicines.length > 0 ? (
                  dashboardData.expiringMedicines.map((medicine, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{medicine.name}</p>
                        <p className="text-xs text-gray-500">
                          {orgType === 'PLATFORM' ? `Reason: ${medicine.company}` : `Company: ${medicine.company}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-red-600">
                          {orgType === 'PLATFORM' ? 'RECALLED' : `${medicine.daysLeft} days`}
                        </p>
                        <p className="text-xs text-gray-500">Qty: {medicine.quantity}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <p>No records found</p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link
                  href={orgType === 'PLATFORM' ? "/alerts" : "/expiry"}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  View all →
                </Link>
              </div>
            </div>
          </div>

          {/* Low Stock items */}
          {orgType !== 'PLATFORM' && role !== 'DELIVERY_RIDER' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  {orgType === 'DISTRIBUTOR' ? 'Warehouse Stock Alerts' : 'Low Stock'}
                </h3>
              </div>
              <div className="p-4">
                <div className="space-y-3">
                  {dashboardData?.lowStockMedicines && dashboardData.lowStockMedicines.length > 0 ? (
                    dashboardData.lowStockMedicines.map((medicine, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{medicine.name}</p>
                          <p className="text-xs text-gray-500">Scope: {medicine.company}</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-semibold ${
                            medicine.status === 'critical' ? 'text-red-600' : 'text-yellow-600'
                          }`}>
                            {medicine.currentStock} left
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      <p>All stock levels are optimal</p>
                    </div>
                  )}
                </div>
                <div className="mt-4">
                  <Link
                    href={orgType === 'DISTRIBUTOR' ? "/inventory" : "/inventory/replenish"}
                    className="text-yellow-600 hover:text-yellow-800 text-sm font-medium"
                  >
                    Manage replenishment →
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
