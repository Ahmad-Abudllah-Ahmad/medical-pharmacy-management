'use client'

import { useState, useEffect } from 'react'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  BuildingStorefrontIcon,
  DocumentTextIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Switch } from '@headlessui/react'

// Custom Rupee Sign Icon
const RupeeSignIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    {...props}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 8.25H9m6 3H9m3 6-3-3h1.5a3 3 0 1 0 0-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
    />
  </svg>
)

// Types
interface Supplier {
  id: string
  name: string
  contactPerson: string
  phone: string
  email?: string
  address?: string
  gstNumber?: string
  paymentTerms?: string
  creditDays?: number
  status: 'ACTIVE' | 'INACTIVE'
  createdAt: Date
  updatedAt: Date
  totalPurchases?: number
  totalOutstanding?: number
  lastPurchaseDate?: Date
  purchaseCount?: number
}

interface Purchase {
  id: string
  invoiceNo: string
  date: Date
  totalAmount: number
  balanceAmount: number
  paymentStatus: 'PENDING' | 'PARTIAL' | 'PAID'
  supplier?: Supplier
}

interface SupplierFormData {
  name: string
  contactPerson: string
  phone: string
  email: string
  address: string
  gstNumber: string
  paymentTerms: string
  creditDays: number
}

const getPaymentStatusInfo = (status: string) => {
  switch (status) {
    case 'PAID':
      return { color: 'text-green-600 bg-green-50', icon: CheckCircleIcon, label: 'Paid' }
    case 'PARTIAL':
      return { color: 'text-yellow-600 bg-yellow-50', icon: ClockIcon, label: 'Partial' }
    case 'PENDING':
      return { color: 'text-red-600 bg-red-50', icon: ExclamationTriangleIcon, label: 'Pending' }
    default:
      return { color: 'text-gray-600 bg-gray-50', icon: ClockIcon, label: 'Unknown' }
  }
}

export default function SuppliersPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [recentPurchases, setRecentPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [savingSupplier, setSavingSupplier] = useState(false)
  const [deletingSupplier, setDeletingSupplier] = useState(false)
  
  const [formData, setFormData] = useState<SupplierFormData>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    gstNumber: '',
    paymentTerms: 'NET_30',
    creditDays: 30
  })

  const fetchSuppliers = async () => {
    try {
      // Add status filter to the API request if not 'all'
      const url = selectedStatus !== 'all' 
        ? `/api/suppliers?status=${selectedStatus}` 
        : '/api/suppliers'
      
      console.log('Fetching suppliers from:', url)
      const response = await fetch(url)
      console.log('Response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('Suppliers data:', data)
        setSuppliers(data.suppliers || [])
        console.log('Suppliers set in state:', data.suppliers?.length || 0)
      } else {
        console.error('Failed to fetch suppliers:', await response.text())
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error)
    }
  }

  const fetchRecentPurchases = async () => {
    try {
      const response = await fetch('/api/purchases?limit=10')
      if (response.ok) {
        const data = await response.json()
        setRecentPurchases(data.purchases || [])
      }
    } catch (error) {
      console.error('Error fetching recent purchases:', error)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([fetchSuppliers(), fetchRecentPurchases()])
      setLoading(false)
    }
    loadData()
  }, [])

  const saveSupplier = async () => {
    if (!formData.name || !formData.contactPerson || !formData.phone) {
      alert('Please fill in all required fields')
      return
    }

    setSavingSupplier(true)
    try {
      const url = selectedSupplier ? `/api/suppliers?id=${selectedSupplier.id}` : '/api/suppliers'
      const method = selectedSupplier ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...formData, 
          status: selectedSupplier ? selectedSupplier.status : 'ACTIVE' 
        })
      })
      
      if (response.ok) {
        await fetchSuppliers()
        alert(`Supplier ${selectedSupplier ? 'updated' : 'added'} successfully!`)
        resetForm()
        setShowAddModal(false)
        setShowEditModal(false)
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error saving supplier:', error)
      alert('Failed to save supplier')
    } finally {
      setSavingSupplier(false)
    }
  }

  const deleteSupplier = async (supplierId: string) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return
    
    try {
      const response = await fetch(`/api/suppliers?id=${supplierId}`, { method: 'DELETE' })
      if (response.ok) {
        await fetchSuppliers()
        alert('Supplier deleted successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error deleting supplier:', error)
      alert('Failed to delete supplier')
    }
  }

  const editSupplier = (supplier: Supplier) => {
    setSelectedSupplier(supplier)
    setFormData({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email || '',
      address: supplier.address || '',
      gstNumber: supplier.gstNumber || '',
      paymentTerms: supplier.paymentTerms || 'NET_30',
      creditDays: supplier.creditDays || 30
    })
    setShowEditModal(true)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      gstNumber: '',
      paymentTerms: 'NET_30',
      creditDays: 30
    })
    setSelectedSupplier(null)
  }

  const viewSupplierDetails = (supplier: Supplier) => {
    setSelectedSupplier(supplier)
    setShowDetailsModal(true)
  }

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         supplier.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = selectedStatus === 'all' || supplier.status.toLowerCase() === selectedStatus
    return matchesSearch && matchesStatus
  })

  const totalSuppliers = suppliers.length
  const totalPurchases = suppliers.reduce((sum: number, supplier: Supplier) => sum + (supplier.totalPurchases || 0), 0)
  const totalOutstanding = suppliers.reduce((sum: number, supplier: Supplier) => sum + (supplier.totalOutstanding || 0), 0)
  const activeSuppliers = suppliers.filter((supplier: Supplier) => supplier.status === 'ACTIVE').length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading suppliers...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Supplier Management</h1>
          <p className="text-gray-600">Manage your suppliers and track purchase relationships</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
        >
          <PlusIcon className="h-5 w-5" />
          <span>Add Supplier</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Suppliers</p>
              <p className="text-2xl font-bold text-gray-900">{totalSuppliers}</p>
            </div>
            <BuildingStorefrontIcon className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Purchases</p>
              <div className="text-xl font-semibold text-gray-900">PKR {totalPurchases.toLocaleString()}</div>
            </div>
            <RupeeSignIcon className="h-8 w-8 text-green-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Outstanding</p>
              <div className="text-xl font-semibold text-gray-900">PKR {totalOutstanding.toLocaleString()}</div>
            </div>
            <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Suppliers</p>
              <p className="text-2xl font-bold text-blue-600">{activeSuppliers}</p>
            </div>
            <CheckCircleIcon className="h-8 w-8 text-blue-600" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center space-x-4">
          <div className="flex-1">
            <div className="relative">
              <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search suppliers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Supplier
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Purchase Summary
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <BuildingStorefrontIcon className="h-5 w-5 text-blue-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{supplier.name}</div>
                        <div className="text-sm text-gray-500">{supplier.purchaseCount || 0} purchases</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{supplier.contactPerson}</div>
                      <div className="text-sm text-gray-500">{supplier.phone}</div>
                      <div className="text-sm text-gray-500">{supplier.email || 'N/A'}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">PKR {(supplier.totalPurchases || 0).toLocaleString()}</div>
                      <div className="text-sm text-gray-500">Last: {supplier.lastPurchaseDate ? new Date(supplier.lastPurchaseDate).toLocaleDateString() : 'N/A'}</div>
                      {(supplier.totalOutstanding || 0) > 0 && (
                        <div className="text-sm text-red-600">Due: PKR {(supplier.totalOutstanding || 0).toLocaleString()}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <Switch
                    checked={supplier.status === 'ACTIVE'}
                    onChange={async (checked: boolean) => {
                       try {
                        // Only send the necessary fields for status update
                        const response = await fetch(`/api/suppliers?id=${supplier.id}`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            id: supplier.id,
                            name: supplier.name,
                            contactPerson: supplier.contactPerson,
                            phone: supplier.phone,
                            email: supplier.email,
                            address: supplier.address,
                            gstNumber: supplier.gstNumber,
                            paymentTerms: supplier.paymentTerms,
                            creditDays: supplier.creditDays,
                            status: checked ? 'ACTIVE' : 'INACTIVE'
                          })
                        })
                        
                        if (response.ok) {
                          // Update local state
                          setSuppliers(suppliers.map(s => 
                            s.id === supplier.id ? {...s, status: checked ? 'ACTIVE' : 'INACTIVE'} : s
                          ))
                          console.log('Supplier status updated successfully')
                        } else {
                          const errorData = await response.json()
                          console.error('Failed to update supplier status:', errorData)
                          alert(`Failed to update supplier status: ${errorData.error || 'Unknown error'}`)
                        }
                      } catch (error) {
                        console.error('Error updating supplier status:', error)
                        alert('Failed to update supplier status: ' + (error as Error).message)
                      }
                    }}
                    className={`${
                      supplier.status === 'ACTIVE' ? 'bg-green-600' : 'bg-gray-200'
                    } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2`}
                  >
                    <span className="sr-only">Toggle status</span>
                    <span
                      className={`${
                        supplier.status === 'ACTIVE' ? 'translate-x-6' : 'translate-x-1'
                      } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                    />
                  </Switch>
                  <span className={`ml-2 inline-block text-xs font-semibold ${supplier.status === 'ACTIVE' ? 'text-green-600' : 'text-red-600'}`}>
                    {supplier.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </span>
                  <div className="text-xs text-gray-500 mt-1">
                    GST: {supplier.gstNumber || 'N/A'}
                  </div>
                </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => viewSupplierDetails(supplier)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View Details"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => editSupplier(supplier)}
                        className="text-green-600 hover:text-green-900"
                        title="Edit Supplier"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => deleteSupplier(supplier.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete Supplier"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Purchases */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Purchases</h3>
        <div className="space-y-3">
          {recentPurchases.slice(0, 5).map((purchase: Purchase) => {
            const statusInfo = getPaymentStatusInfo(purchase.paymentStatus)
            const StatusIcon = statusInfo.icon
            return (
              <div key={purchase.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <DocumentTextIcon className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{purchase.invoiceNo}</p>
                    <p className="text-xs text-gray-500">{purchase.supplier?.name || 'Unknown Supplier'}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">PKR {purchase.totalAmount.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{new Date(purchase.date).toLocaleDateString()}</p>
                  </div>
                  <span className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.color}`}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {statusInfo.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Add/Edit Supplier Modal */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{selectedSupplier ? 'Edit Supplier' : 'Add New Supplier'}</h3>
              <button
                onClick={() => {
                  setShowAddModal(false)
                  setShowEditModal(false)
                  resetForm()
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); saveSupplier(); }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Company name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Person *</label>
                <input
                  type="text"
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Contact person name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="+92-300-1234567"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="supplier@company.com"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                  placeholder="Company address"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">GST Number</label>
                <input
                  type="text"
                  value={formData.gstNumber}
                  onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="GST123456789"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
                <select 
                  value={formData.paymentTerms}
                  onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value, creditDays: e.target.value === 'CASH' ? 0 : parseInt(e.target.value.split('_')[1]) || 30 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="CASH">Cash on Delivery</option>
                  <option value="NET_15">Net 15 days</option>
                  <option value="NET_30">Net 30 days</option>
                  <option value="NET_45">Net 45 days</option>
                  <option value="NET_60">Net 60 days</option>
                </select>
              </div>
              <div className="md:col-span-2 flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={savingSupplier}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded-lg flex items-center justify-center"
                >
                  {savingSupplier ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {selectedSupplier ? 'Updating...' : 'Adding...'}
                    </>
                  ) : (
                    selectedSupplier ? 'Update Supplier' : 'Add Supplier'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false)
                    setShowEditModal(false)
                    resetForm()
                  }}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Details Modal */}
      {showDetailsModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Supplier Details</h3>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Company Name</label>
                <p className="text-sm text-gray-900">{selectedSupplier.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Contact Person</label>
                <p className="text-sm text-gray-900">{selectedSupplier.contactPerson}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <p className="text-sm text-gray-900">{selectedSupplier.phone}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="text-sm text-gray-900">{selectedSupplier.email || 'N/A'}</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <p className="text-sm text-gray-900">{selectedSupplier.address || 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">GST Number</label>
                <p className="text-sm text-gray-900">{selectedSupplier.gstNumber || 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Payment Terms</label>
                <p className="text-sm text-gray-900">{selectedSupplier.paymentTerms || 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Total Purchases</label>
                <p className="text-sm text-gray-900">PKR {(selectedSupplier?.totalPurchases || 0).toLocaleString()}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Outstanding</label>
                <p className="text-sm text-gray-900">PKR {(selectedSupplier?.totalOutstanding || 0).toLocaleString()}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Purchase</label>
                <p className="text-sm text-gray-900">{selectedSupplier.lastPurchaseDate ? new Date(selectedSupplier.lastPurchaseDate).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Status</label>
                <span className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${
                  selectedSupplier.status === 'ACTIVE' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'
                }`}>
                  {selectedSupplier.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowDetailsModal(false)
                  editSupplier(selectedSupplier)
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg"
              >
                Edit Supplier
              </button>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
