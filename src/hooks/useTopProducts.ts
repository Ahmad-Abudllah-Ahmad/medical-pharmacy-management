import { useState, useEffect } from 'react'

export interface TopProduct {
  id: string
  name: string
  company: string
  category: string
  totalQuantitySold: string
  totalRevenue: string
  totalTransactions: string
  displayName: string
  displayCompany: string
  displayQuantity: number
  displayRevenue: number
  displayTransactions: number
}

export interface TopProductsResponse {
  success: boolean
  data: TopProduct[]
  encrypted: boolean
  timestamp: string
  error?: string
}

export function useTopProducts() {
  const [data, setData] = useState<TopProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTopProducts = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/dashboard/top-products')
        const result: TopProductsResponse = await response.json()

        if (result.success) {
          setData(result.data)
          setError(null)
        } else {
          setError(result.error || 'Failed to fetch top products')
        }
      } catch (err) {
        setError('Network error while fetching top products')
        console.error('Error fetching top products:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchTopProducts()
  }, [])

  return { data, loading, error }
}
