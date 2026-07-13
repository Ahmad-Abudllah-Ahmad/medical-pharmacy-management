'use client'

import { useState, useEffect } from 'react'
import {
  ArrowPathIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  ShoppingCartIcon
} from '@heroicons/react/24/outline'

interface CustomerReturn {
  id: string
  type: 'SALE_RETURN'
  saleId: string
  reason: string
  quantity: number
  amount: number
  date: string
  sale?: {
    id: string
    invoiceNo: string
    totalAmount: number
    customer?: {
      name: string
    }
    saleItems: {
      id: string
      quantity: number
      rate: number
      medicine: {
        name: string
        salt: string
      }
      batch: {
        batchNo: string
        expiryDate: string
      }
    }[]
  }
}

export default function ReturnsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [returns, setReturns] = useState<CustomerReturn[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch customer returns from database
  const fetchReturns = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/returns')
      if (response.ok) {
        const data = await response.json()
        setReturns(data.returns || [])
      } else {
        console.error('Failed to fetch returns')
      }
    } catch (error) {
      console.error('Error fetching returns:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReturns()
  }, [])

  // Filter returns based on search term
  const filteredReturns = returns.filter(returnItem => {
    const customerName = returnItem.sale?.customer?.name || 'Unknown Customer'
    const invoiceNo = returnItem.sale?.invoiceNo || ''
    const medicines = returnItem.sale?.saleItems?.map(item => item.medicine.name).join(' ') || ''
    
    const searchText = `${customerName} ${invoiceNo} ${medicines} ${returnItem.reason}`.toLowerCase()
    return searchText.includes(searchTerm.toLowerCase())
  })

  const totalReturns = returns.length
  const totalRefundAmount = returns.reduce((sum, r) => sum + r.amount, 0)

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Returns & Refunds</h1>
        <p className="text-gray-600">Customer returns and refund management</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <DocumentTextIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Returns</p>
              <p className="text-2xl font-bold text-gray-900">{totalReturns}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-white">Total Refund Amount</h3>
              <p className="text-3xl font-bold text-white">PKR {totalRefundAmount.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <CurrencyDollarIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 max-w-md">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Returns
              </label>
              <div className="relative">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Search by customer, invoice, medicine..."
                />
              </div>
            </div>
            <button
              onClick={fetchReturns}
              className="ml-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium flex items-center"
            >
              <ArrowPathIcon className="h-4 w-4 mr-2" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Returns Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="text-center py-12">
            <ArrowPathIcon className="mx-auto h-8 w-8 text-gray-400 animate-spin" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Loading returns...</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Return Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Medicines
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Reason
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredReturns.map((returnItem) => (
                  <tr key={returnItem.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="p-2 bg-blue-100 rounded-lg mr-3">
                          <ShoppingCartIcon className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            Return to Supplier
                          </div>
                          <div className="text-sm text-gray-500">
                            {new Date(returnItem.date).toLocaleDateString()}
                          </div>
                          <div className="text-sm text-gray-500">
                            Invoice: {returnItem.sale?.invoiceNo || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {returnItem.sale?.customer?.name || 'Unknown Customer'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {returnItem.sale?.saleItems?.map((item, idx) => (
                          <div key={idx} className="mb-1">
                            <span className="font-medium">{item.medicine.name}</span>
                            {item.medicine.salt && (
                              <span className="text-gray-500"> ({item.medicine.salt})</span>
                            )}
                            <div className="text-xs text-gray-500">
                              Batch: {item.batch.batchNo} | Qty: {returnItem.quantity}
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        PKR {returnItem.amount.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {returnItem.reason}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        
        {!loading && filteredReturns.length === 0 && (
          <div className="text-center py-12">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No returns found</h3>
            <p className="mt-1 text-sm text-gray-500">
              No customer returns match your search criteria.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
