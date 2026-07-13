import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'

interface DashboardStats {
  totalMedicines: number
  totalCategories: number
  totalCompanies: number
  totalCustomers: number
  totalSuppliers: number
  todaySales: number
  todayTransactions: number
  yesterdaySales: number
  salesTrend: number
  trendDirection: 'up' | 'down' | 'neutral'
  weeklySales: number
  weeklyTransactions: number
  monthlySales: number
  monthlyTransactions: number
  lowStockItems: number
  expiringItems: number
}

interface RecentSale {
  id: string
  customer: string
  amount: number
  time: Date
  paymentMethod: string
}

interface ExpiringMedicine {
  name: string
  company: string
  batch: string
  expiry: Date
  quantity: number
  daysLeft: number
}

interface LowStockMedicine {
  name: string
  company: string
  currentStock: number
  minStock: number
  status: 'critical' | 'low'
}

interface TopSellingMedicine {
  name: string
  company: string
  quantity: number
  revenue: number
}

interface DashboardData {
  stats: DashboardStats
  recentSales: RecentSale[]
  expiringMedicines: ExpiringMedicine[]
  lowStockMedicines: LowStockMedicine[]
  topSellingMedicines: TopSellingMedicine[]
}

export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [hasTriedOnce, setHasTriedOnce] = useState(false)
  const { user } = useAuth()

  const fetchDashboardData = async (isRetry = false) => {
    // Prevent infinite retries - max 2 attempts
    if (isRetry && retryCount >= 2) {
      setError('Unable to connect to database. Please check your environment variables.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      if (!isRetry) {
        setError(null)
      }
      
      let url = '/api/dashboard'
      if (user) {
        url += `?role=${user.role}&orgId=${user.organizationId}&orgType=${user.organizationType || ''}`
      }
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        // Add timeout to prevent hanging requests
        signal: AbortSignal.timeout(10000) // 10 second timeout
      })
      
      if (!response.ok) {
        if (response.status === 500) {
          throw new Error('Database connection failed. Please check environment variables.')
        }
        throw new Error(`HTTP ${response.status}: Failed to fetch dashboard data`)
      }
      
      const result = await response.json()
      
      if (result.success) {
        setData(result.data)
        setRetryCount(0) // Reset retry count on success
      } else {
        throw new Error(result.error || 'Failed to fetch dashboard data')
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch dashboard data'
      
      if (isRetry) {
        setRetryCount(prev => prev + 1)
      }
      
      // Only set error if we've tried at least once or this is a retry
      if (hasTriedOnce || isRetry) {
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
      setHasTriedOnce(true)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  return {
    data,
    loading,
    error,
    retryCount,
    canRetry: retryCount < 2,
    refetch: () => fetchDashboardData(true)
  }
}
