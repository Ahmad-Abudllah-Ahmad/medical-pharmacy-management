'use client'

import { useState, useEffect, useRef } from 'react'
import { MagnifyingGlassIcon, ClockIcon, UserIcon, CubeIcon, DocumentTextIcon } from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'

interface SearchResult {
  id: number
  type: 'invoice' | 'customer' | 'medicine'
  [key: string]: any
}

interface SearchResults {
  invoices: SearchResult[]
  customers: SearchResult[]
  medicines: SearchResult[]
}

export function SearchDropdown() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults>({ invoices: [], customers: [], medicines: [] })
  const [isLoading, setIsLoading] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (query.length >= 2) {
        setIsLoading(true)
        try {
          const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&type=all`)
          const data = await response.json()
          setResults(data.results || { invoices: [], customers: [], medicines: [] })
          setShowResults(true)
        } catch (error) {
          console.error('Search error:', error)
          setResults({ invoices: [], customers: [], medicines: [] })
        }
        setIsLoading(false)
      } else {
        setResults({ invoices: [], customers: [], medicines: [] })
        setShowResults(false)
      }
    }, 300)

    return () => clearTimeout(searchTimeout)
  }, [query])

  const handleResultClick = (result: SearchResult) => {
    setShowResults(false)
    setQuery('')
    
    switch (result.type) {
      case 'invoice':
        router.push(`/sales?invoice=${result.invoiceNo}`)
        break
      case 'customer':
        router.push(`/customers?id=${result.id}`)
        break
      case 'medicine':
        router.push(`/inventory?id=${result.id}`)
        break
    }
  }

  const formatCurrency = (amount: number) => `PKR ${amount.toLocaleString()}`

  const getStockStatus = (medicine: any) => {
    if (medicine.totalStock === 0) return { text: 'Out of Stock', color: 'text-red-600' }
    if (medicine.isLowStock) return { text: 'Low Stock', color: 'text-orange-600' }
    return { text: 'In Stock', color: 'text-green-600' }
  }

  const getExpiryStatus = (medicine: any) => {
    if (!medicine.daysToExpiry) return null
    if (medicine.daysToExpiry < 0) return { text: 'Expired', color: 'text-red-600' }
    if (medicine.daysToExpiry <= 7) return { text: `${medicine.daysToExpiry}d left`, color: 'text-red-600' }
    if (medicine.daysToExpiry <= 30) return { text: `${medicine.daysToExpiry}d left`, color: 'text-orange-600' }
    return { text: `${medicine.daysToExpiry}d left`, color: 'text-gray-500' }
  }

  const totalResults = results.invoices.length + results.customers.length + results.medicines.length

  return (
    <div ref={searchRef} className="relative flex-1 max-w-md">
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search medicines, customers, invoices..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900 placeholder-gray-500"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
          </div>
        )}
      </div>

      {/* Search Results Dropdown */}
      {showResults && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          {totalResults === 0 && !isLoading ? (
            <div className="p-4 text-center text-gray-500">No results found for "{query}"</div>
          ) : (
            <div className="py-2">
              {/* Invoices */}
              {results.invoices.length > 0 && (
                <div className="px-3 py-2">
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Invoices
                  </h4>
                  {results.invoices.map((invoice) => (
                    <button
                      key={`invoice-${invoice.id}`}
                      onClick={() => handleResultClick(invoice)}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b border-gray-50 last:border-b-0"
                    >
                      <DocumentTextIcon className="h-5 w-5 text-blue-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          Invoice #{invoice.invoiceNo}
                        </p>
                        <p className="text-xs text-gray-500">
                          {invoice.customerName} • {formatCurrency(invoice.totalAmount)}
                        </p>
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(invoice.date).toLocaleDateString()}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Customers */}
              {results.customers.length > 0 && (
                <div className="px-3 py-2">
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                    Customers
                  </h4>
                  {results.customers.map((customer) => (
                    <button
                      key={`customer-${customer.id}`}
                      onClick={() => handleResultClick(customer)}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md flex items-center space-x-3"
                    >
                      <UserIcon className="h-5 w-5 text-green-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {customer.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {customer.phone} • {customer.tier}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Medicines */}
              {results.medicines.length > 0 && (
                <div className="px-3 py-2">
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                    Medicines
                  </h4>
                  {results.medicines.map((medicine) => {
                    const stockStatus = getStockStatus(medicine)
                    const expiryStatus = getExpiryStatus(medicine)
                    
                    return (
                      <button
                        key={`medicine-${medicine.id}`}
                        onClick={() => handleResultClick(medicine)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md flex items-center space-x-3"
                      >
                        <CubeIcon className="h-5 w-5 text-purple-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {medicine.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {medicine.company} • Rack: {medicine.rack || 'N/A'}
                          </p>
                          <div className="flex items-center space-x-3 mt-1">
                            <span className={`text-xs font-medium ${stockStatus.color}`}>
                              {stockStatus.text} ({medicine.totalStock})
                            </span>
                            {expiryStatus && (
                              <span className={`text-xs ${expiryStatus.color}`}>
                                {expiryStatus.text}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
