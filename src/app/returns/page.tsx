'use client'

import { useState, useEffect } from 'react'
import {
  ArrowPathIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  ShoppingCartIcon,
  PlusIcon,
  XMarkIcon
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
  const [submittingReturn, setSubmittingReturn] = useState(false)
  const [updatingReturn, setUpdatingReturn] = useState(false)
  const [showAddReturnModal, setShowAddReturnModal] = useState(false)
  const [showEditReturnModal, setShowEditReturnModal] = useState(false)
  const [editingReturn, setEditingReturn] = useState<CustomerReturn | null>(null)
  
  // Add Return form states
  const [newReturn, setNewReturn] = useState({
    type: 'SALE_RETURN' as 'SALE_RETURN' | 'PURCHASE_RETURN',
    saleId: '',
    purchaseId: '',
    medicineName: '',
    reason: '',
    quantity: 1,
    amount: 0
  })
  const [medicineSearchTerm, setMedicineSearchTerm] = useState('')
  const [medicineSuggestions, setMedicineSuggestions] = useState<any[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)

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

  // Search medicines based on return type
  const searchMedicines = async (searchTerm: string) => {
    if (searchTerm.length < 2) {
      setMedicineSuggestions([])
      setShowSuggestions(false)
      return
    }

    try {
      let endpoint = ''
      if (newReturn.type === 'SALE_RETURN') {
        // For customer returns, search from sold medicines (sales data)
        endpoint = `/api/medicines/search?q=${encodeURIComponent(searchTerm)}&type=sold`
      } else {
        // For supplier returns, search from purchased medicines (inventory)
        endpoint = `/api/medicines/search?q=${encodeURIComponent(searchTerm)}&type=purchased`
      }
      
      console.log('Searching medicines with endpoint:', endpoint)
      const response = await fetch(endpoint)
      
      if (response.ok) {
        const data = await response.json()
        console.log('Medicine search results:', data)
        
        if (data.medicines && data.medicines.length > 0) {
          setMedicineSuggestions(data.medicines)
          setShowSuggestions(true)
        } else {
          setMedicineSuggestions([])
          setShowSuggestions(false)
          
          // Show message if no medicines found for customer returns
          if (newReturn.type === 'SALE_RETURN' && searchTerm.length >= 3) {
            console.log('No sold medicines found for:', searchTerm)
          }
        }
      } else {
        console.error('Failed to fetch medicines:', response.status)
        setMedicineSuggestions([])
        setShowSuggestions(false)
      }
    } catch (error) {
      console.error('Error searching medicines:', error)
      setMedicineSuggestions([])
      setShowSuggestions(false)
    }
  }

  // Handle medicine selection
  const selectMedicine = (medicine: any) => {
    setNewReturn({ ...newReturn, medicineName: medicine.name })
    setMedicineSearchTerm(medicine.name)
    setShowSuggestions(false)
  }

  // Handle edit return
  const handleEditReturn = (returnItem: CustomerReturn) => {
    setEditingReturn(returnItem)
    setNewReturn({
      type: returnItem.type,
      saleId: returnItem.sale?.invoiceNo || returnItem.saleId,
      purchaseId: '',
      medicineName: returnItem.sale?.saleItems?.[0]?.medicine?.name || '',
      reason: returnItem.reason,
      quantity: returnItem.quantity,
      amount: returnItem.amount
    })
    setMedicineSearchTerm(returnItem.sale?.saleItems?.[0]?.medicine?.name || '')
    setShowEditReturnModal(true)
  }

  // Handle update return
  const handleUpdateReturn = async () => {
    if (!editingReturn) return
    
    const requiredFieldMissing = newReturn.type === 'SALE_RETURN' 
      ? !newReturn.saleId || !newReturn.reason || !newReturn.medicineName
      : !newReturn.purchaseId || !newReturn.reason || !newReturn.medicineName
    
    if (requiredFieldMissing) {
      alert('Please fill in all required fields')
      return
    }

    try {
      const response = await fetch(`/api/returns/${editingReturn.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reason: newReturn.reason,
          quantity: newReturn.quantity,
          amount: newReturn.amount,
          medicineName: newReturn.medicineName
        })
      })

      if (response.ok) {
        // Reset form and close modal
        setNewReturn({ 
          type: 'SALE_RETURN',
          saleId: '', 
          purchaseId: '',
          medicineName: '',
          reason: '', 
          quantity: 1, 
          amount: 0 
        })
        setMedicineSearchTerm('')
        setMedicineSuggestions([])
        setShowSuggestions(false)
        setShowEditReturnModal(false)
        setEditingReturn(null)
        // Refresh returns list
        fetchReturns()
        alert('Return updated successfully')
      } else {
        alert('Failed to update return')
      }
    } catch (error) {
      console.error('Error updating return:', error)
      alert('Error updating return')
    }
  }

  // Handle new return submission
  const handleSubmitReturn = async () => {
    // Validate required fields based on return type
    const requiredFieldMissing = newReturn.type === 'SALE_RETURN' 
      ? !newReturn.saleId || !newReturn.reason || !newReturn.medicineName
      : !newReturn.purchaseId || !newReturn.reason || !newReturn.medicineName
    
    if (requiredFieldMissing) {
      alert('Please fill in all required fields')
      return
    }

    setSubmittingReturn(true)
    try {
      // For customer returns, validate that the medicine was actually sold
      if (newReturn.type === 'SALE_RETURN') {
        const validateResponse = await fetch(`/api/medicines/search?q=${encodeURIComponent(newReturn.medicineName)}&type=sold`)
        if (validateResponse.ok) {
          const validateData = await validateResponse.json()
          const medicineFound = validateData.medicines?.some((med: any) => 
            med.name.toLowerCase() === newReturn.medicineName.toLowerCase()
          )
          
          if (!medicineFound) {
            alert('No return possible - This medicine was not sold to any customer or not found in sales records.')
            setSubmittingReturn(false)
            return
          }
        }
      }
      // Both return types are customer sale returns, so use the same endpoint
      const requestBody = {
        saleId: newReturn.type === 'SALE_RETURN' ? newReturn.saleId : newReturn.saleId,
        reason: newReturn.reason,
        quantity: newReturn.quantity,
        amount: newReturn.amount,
        medicineName: newReturn.medicineName,
        returnType: newReturn.type // Track if it's direct or via supplier
      }
      
      const response = await fetch('/api/returns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      })

      if (response.ok) {
        // Reset form and close modal
        setNewReturn({ 
          type: 'SALE_RETURN',
          saleId: '', 
          purchaseId: '',
          medicineName: '',
          reason: '', 
          quantity: 1, 
          amount: 0 
        })
        setMedicineSearchTerm('')
        setMedicineSuggestions([])
        setShowSuggestions(false)
        setShowAddReturnModal(false)
        // Refresh returns list
        fetchReturns()
        alert('Return request submitted successfully')
      } else {
        alert('Failed to submit return request')
      }
    } catch (error) {
      console.error('Error submitting return:', error)
      alert('Error submitting return request')
    } finally {
      setSubmittingReturn(false)
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Returns & Refunds</h1>
            <p className="text-gray-600">Customer returns and refund management</p>
          </div>
          <button
            onClick={() => setShowAddReturnModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Return
          </button>
        </div>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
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
                            Customer Return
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
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEditReturn(returnItem)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        Edit
                      </button>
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

      {/* Add Return Modal */}
      {showAddReturnModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Add New Return</h3>
              <button
                onClick={() => setShowAddReturnModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Return Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Return Type *
                </label>
                <select
                  value={newReturn.type}
                  onChange={(e) => {
                    const newType = e.target.value as 'SALE_RETURN' | 'PURCHASE_RETURN'
                    setNewReturn({ ...newReturn, type: newType })
                    // Clear form when switching types
                    setNewReturn({
                      type: newType,
                      saleId: '',
                      purchaseId: '',
                      medicineName: '',
                      reason: '',
                      quantity: 1,
                      amount: 0
                    })
                    setMedicineSearchTerm('')
                    setMedicineSuggestions([])
                    setShowSuggestions(false)
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="SALE_RETURN">Customer Return (Direct)</option>
                  <option value="PURCHASE_RETURN">Customer Return (via Supplier)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {newReturn.type === 'SALE_RETURN' 
                    ? 'Customer returns item directly to store'
                    : 'Customer returns item, store returns to supplier'
                  }
                </p>
              </div>
              
              {/* Reference ID - Changes based on return type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {newReturn.type === 'SALE_RETURN' ? 'Sale/Invoice ID *' : 'Purchase ID *'}
                </label>
                <input
                  type="text"
                  value={newReturn.type === 'SALE_RETURN' ? newReturn.saleId : newReturn.purchaseId}
                  onChange={(e) => {
                    if (newReturn.type === 'SALE_RETURN') {
                      setNewReturn({ ...newReturn, saleId: e.target.value })
                    } else {
                      setNewReturn({ ...newReturn, purchaseId: e.target.value })
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={newReturn.type === 'SALE_RETURN' ? 'Enter sale or invoice ID' : 'Enter purchase ID'}
                />
              </div>
              
              {/* Medicine Name with Autocomplete */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Medicine Name *
                </label>
                <input
                  type="text"
                  value={medicineSearchTerm}
                  onChange={(e) => {
                    setMedicineSearchTerm(e.target.value)
                    setNewReturn({ ...newReturn, medicineName: e.target.value })
                    searchMedicines(e.target.value)
                  }}
                  onFocus={() => {
                    if (medicineSearchTerm.length >= 2) {
                      searchMedicines(medicineSearchTerm)
                    }
                  }}
                  onBlur={() => {
                    // Delay hiding suggestions to allow clicking on them
                    setTimeout(() => setShowSuggestions(false), 200)
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={newReturn.type === 'SALE_RETURN' ? 'Search sold medicines...' : 'Search purchased medicines...'}
                />
                
                {/* Medicine Suggestions Dropdown */}
                {showSuggestions && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {medicineSuggestions.length > 0 ? (
                      medicineSuggestions.map((medicine, index) => (
                        <div
                          key={index}
                          onClick={() => selectMedicine(medicine)}
                          className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <div className="font-medium text-gray-900">{medicine.name}</div>
                          {medicine.salt && (
                            <div className="text-sm text-gray-500">{medicine.salt}</div>
                          )}
                          {medicine.company && (
                            <div className="text-xs text-gray-400">{medicine.company}</div>
                          )}
                          {medicine.batchNo && (
                            <div className="text-xs text-blue-600">Batch: {medicine.batchNo}</div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-gray-500 text-center">
                        {newReturn.type === 'SALE_RETURN' 
                          ? 'No sold medicines found. Only medicines sold to customers can be returned.'
                          : 'No purchased medicines found in inventory.'
                        }
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Return Reason *
                </label>
                <select
                  value={newReturn.reason}
                  onChange={(e) => setNewReturn({ ...newReturn, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select reason</option>
                  <option value="Defective Product">Defective Product</option>
                  <option value="Wrong Medicine">Wrong Medicine</option>
                  <option value="Expired Medicine">Expired Medicine</option>
                  <option value="Customer Changed Mind">Customer Changed Mind</option>
                  <option value="Dosage Issue">Dosage Issue</option>
                  <option value="Side Effects">Side Effects</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              
              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  value={newReturn.quantity}
                  onChange={(e) => setNewReturn({ ...newReturn, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Return Amount (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newReturn.amount}
                  onChange={(e) => setNewReturn({ ...newReturn, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.00"
                />
              </div>
            </div>
            
            {/* Modal Actions */}
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowAddReturnModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReturn}
                disabled={!newReturn.saleId || !newReturn.reason || submittingReturn}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center"
              >
                {submittingReturn ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting...
                  </>
                ) : (
                  'Submit Return'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Return Modal */}
      {showEditReturnModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Edit Return</h3>
              <button
                onClick={() => {
                  setShowEditReturnModal(false)
                  setEditingReturn(null)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              {/* Return Type (Read-only) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Return Type
                </label>
                <input
                  type="text"
                  value={newReturn.type === 'SALE_RETURN' ? 'Customer Return (Direct)' : 'Customer Return (via Supplier)'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  disabled
                />
              </div>

              {/* Sale/Invoice ID (Read-only) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {newReturn.type === 'SALE_RETURN' ? 'Sale/Invoice ID' : 'Purchase ID'}
                </label>
                <input
                  type="text"
                  value={newReturn.type === 'SALE_RETURN' ? newReturn.saleId : newReturn.purchaseId}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  disabled
                />
              </div>

              {/* Medicine Name (Read-only) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Medicine Name
                </label>
                <input
                  type="text"
                  value={newReturn.medicineName}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  disabled
                />
              </div>

              {/* Reason (Editable) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason *
                </label>
                <input
                  type="text"
                  value={newReturn.reason}
                  onChange={(e) => setNewReturn({ ...newReturn, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter reason for return"
                />
              </div>

              {/* Quantity (Editable) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  min="1"
                  value={newReturn.quantity}
                  onChange={(e) => setNewReturn({ ...newReturn, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Amount (Editable) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newReturn.amount}
                  onChange={(e) => setNewReturn({ ...newReturn, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Return amount"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowEditReturnModal(false)
                  setEditingReturn(null)
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateReturn}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                Update Return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
