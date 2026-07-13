'use client'

import { useState, useEffect } from 'react'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  TruckIcon,
  DocumentTextIcon,
  CalendarIcon,
  BanknotesIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  TrashIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'

// Types
interface Supplier {
  id: string
  name: string
  contactPerson: string
  phone: string
  email?: string
  address?: string
  gstNumber?: string
  createdAt: Date
  updatedAt: Date
}

interface Medicine {
  id: string
  name: string
  salt?: string
  type: string
  companyId: string
  categoryId: string
  minStock: number
  rackNo?: string
  description?: string
  company?: { name: string }
  category?: { name: string }
}

interface Purchase {
  id: string
  invoiceNo: string
  date: Date
  supplierId: string
  subtotal: number
  gstAmount: number
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  paymentStatus: 'PENDING' | 'PARTIAL' | 'PAID'
  notes?: string
  createdAt: Date
  updatedAt: Date
  supplier?: Supplier
  items?: PurchaseItemDB[]
}

interface PurchaseItemDB {
  id: string
  purchaseId: string
  medicineId: string
  batchNo: string
  expiryDate: Date
  quantity: number
  rate: number
  total: number
  medicine?: Medicine
}

interface PurchaseItem {
  id?: string
  medicineId: string
  medicineName: string
  batchNo: string
  expiryDate: string
  quantity: number
  rate: number
  total?: number
  isNew?: boolean
  hasDetails?: boolean
  // Additional medicine fields for new medicines
  salt?: string
  type?: string
  companyId?: string
  categoryId?: string
  minStock?: number
  rackNo?: string
}

interface Category {
  id: string
  name: string
}

interface Company {
  id: string
  name: string
}

export default function PurchasesPage() {
  // State management
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list')
  const [searchTerm, setSearchTerm] = useState('')
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [savingPurchase, setSavingPurchase] = useState(false)
  const [deletingPurchase, setDeletingPurchase] = useState(false)
  const [syncingSuppliers, setSyncingSuppliers] = useState(false)
  
  // New purchase form state
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
  const [invoiceNo, setInvoiceNo] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0])
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([])
  const [notes, setNotes] = useState('')
  const [showSupplierModal, setShowSupplierModal] = useState(false)
  const [showNewMedicineModal, setShowNewMedicineModal] = useState(false)
  const [currentItemIndex, setCurrentItemIndex] = useState(-1)
  const [showPurchaseDetailsModal, setShowPurchaseDetailsModal] = useState(false)
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null)

  // Fetch data functions
  const fetchPurchases = async () => {
    try {
      const response = await fetch('/api/purchases')
      if (response.ok) {
        const data = await response.json()
        setPurchases(data.purchases || [])
      }
    } catch (error) {
      console.error('Error fetching purchases:', error)
    }
  }

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (response.ok) {
        const data = await response.json()
        setSuppliers(data.suppliers || [])
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error)
    }
  }

  const fetchMedicines = async () => {
    try {
      const response = await fetch('/api/medicines')
      if (response.ok) {
        const data = await response.json()
        setMedicines(data.data || [])
      }
    } catch (error) {
      console.error('Error fetching medicines:', error)
    }
  }

  const createDefaultCategory = async () => {
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'General' })
      })
      if (response.ok) {
        const newCategory = await response.json()
        setCategories(prev => [...prev, newCategory])
        return newCategory
      }
    } catch (error) {
      console.error('Error creating default category:', error)
    }
    return null
  }
  
  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories')
      if (response.ok) {
        const data = await response.json()
        console.log('Categories data:', data)
        
        // Handle different response formats
        if (Array.isArray(data)) {
          if (data.length === 0) {
            await createDefaultCategory()
          } else {
            setCategories(data)
          }
        } else {
          setCategories(data || [])
          if ((data || []).length === 0) {
            await createDefaultCategory()
          }
        }
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
      // If we can't fetch, create a default
      await createDefaultCategory()
    }
  }

  const createDefaultCompany = async () => {
    try {
      const response = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Unknown Manufacturer' })
      })
      if (response.ok) {
        const newCompany = await response.json()
        setCompanies(prev => [...prev, newCompany])
        return newCompany
      }
    } catch (error) {
      console.error('Error creating default company:', error)
    }
    return null
  }

  const fetchCompanies = async () => {
    try {
      const response = await fetch('/api/companies')
      if (response.ok) {
        const data = await response.json()
        console.log('Companies data:', data)
        
        // Handle different response formats
        if (Array.isArray(data)) {
          if (data.length === 0) {
            await createDefaultCompany()
          } else {
            setCompanies(data)
          }
        } else {
          setCompanies(data || [])
          if ((data || []).length === 0) {
            await createDefaultCompany()
          }
        }
      }
    } catch (error) {
      console.error('Error fetching companies:', error)
      // If we can't fetch, create a default
      await createDefaultCompany()
    }
  }

  // Create a company from a supplier to ensure suppliers are available in company dropdown
  const createCompanyFromSupplier = async (supplier: Supplier) => {
    try {
      const response = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: supplier.name,
          contactPerson: supplier.contactPerson,
          phone: supplier.phone,
          email: supplier.email,
          address: supplier.address,
          gstNumber: supplier.gstNumber
        })
      })
      if (response.ok) {
        const newCompany = await response.json()
        setCompanies(prev => [...prev, newCompany])
        return newCompany
      }
    } catch (error) {
      console.error('Error creating company from supplier:', error)
    }
    return null
  }

  // Sync all suppliers with companies (only when manually triggered)
  const syncSuppliersToCompanies = async () => {
    try {
      // Get all company names for comparison (case insensitive)
      const companyNames = companies.map(c => c.name.toLowerCase().trim())
      
      // Find suppliers that don't have a matching company
      const suppliersToSync = suppliers.filter(s => 
        s.name && !companyNames.includes(s.name.toLowerCase().trim())
      )
      
      if (suppliersToSync.length === 0) {
        return // No sync needed
      }
      
      // Create companies from those suppliers
      const createdCompanies: any[] = []
      for (const supplier of suppliersToSync) {
        const newCompany = await createCompanyFromSupplier(supplier)
        if (newCompany) {
          createdCompanies.push(newCompany)
        }
      }
      
      // If we created any companies, fetch all companies again to ensure dropdown is updated
      if (createdCompanies.length > 0) {
        await fetchCompanies()
        console.log(`Successfully synced ${createdCompanies.length} suppliers to companies`)
      }
    } catch (error) {
      console.error('Error syncing suppliers to companies:', error)
    }
  }

  // Force sync suppliers to companies
  const forceSyncSuppliersToCompanies = async () => {
    console.log('Force syncing suppliers to companies...')
    // First, fetch the latest suppliers and companies
    await Promise.all([
      fetchSuppliers(),
      fetchCompanies()
    ])
    // Then sync them
    await syncSuppliersToCompanies()
    console.log('Force sync complete')
  }

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([
        fetchPurchases(),
        fetchSuppliers(),
        fetchMedicines(),
        fetchCategories(),
        fetchCompanies()
      ])
      setLoading(false)
    }
    loadData()
  }, [])

  // Filter purchases
  const filteredPurchases = purchases.filter(purchase =>
    purchase.invoiceNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (purchase.supplier?.name.toLowerCase().includes(searchTerm.toLowerCase()) || false)
  )

  const addPurchaseItem = () => {
    // Set default expiry date to 1 year from now
    const defaultExpiryDate = new Date()
    defaultExpiryDate.setFullYear(defaultExpiryDate.getFullYear() + 1)
    
    setPurchaseItems([...purchaseItems, {
      medicineId: `temp-${Date.now()}`, // Temporary ID until medicine is selected
      medicineName: '',
      batchNo: '',
      expiryDate: defaultExpiryDate.toISOString().split('T')[0], // YYYY-MM-DD format
      quantity: 1,
      rate: 0,
      total: 0,
      isNew: false
    }])
  }

  const updatePurchaseItem = (index: number, field: keyof PurchaseItem, value: any) => {
    const updatedItems = [...purchaseItems]
    updatedItems[index] = { ...updatedItems[index], [field]: value }
    
    if (field === 'quantity' || field === 'rate') {
      // Ensure we have valid numbers, default to 0 if NaN
      const quantity = isNaN(updatedItems[index].quantity) ? 0 : updatedItems[index].quantity
      const rate = isNaN(updatedItems[index].rate) ? 0 : updatedItems[index].rate
      updatedItems[index].total = quantity * rate
    }
    
    // If medicine name is being updated and it's not in our existing medicines list,
    // mark it as new and potentially show the medicine details modal
    if (field === 'medicineName') {
      const medicineName = value.trim()
      if (medicineName) {
        // Check if this medicine name exists
        const existingMedicine = medicines.find(m => 
          m.name.toLowerCase() === medicineName.toLowerCase()
        )
        
        if (existingMedicine) {
          // Use existing medicine ID
          updatedItems[index].medicineId = existingMedicine.id
          updatedItems[index].isNew = false
        } else {
          // This is potentially a new medicine
          updatedItems[index].isNew = true
        }
      }
    }
    
    setPurchaseItems(updatedItems)
  }
  
  const openMedicineDetailsModal = (index: number) => {
    setCurrentItemIndex(index)
    setShowNewMedicineModal(true)
  }

  const removePurchaseItem = (index: number) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== index))
  }

  const subtotal = purchaseItems.reduce((sum, item) => sum + (item.total && !isNaN(item.total) ? item.total : 0), 0)
  const gstAmount = subtotal * 0.18 // 18% GST
  const grandTotal = subtotal + gstAmount

  // CRUD operations
  const savePurchase = async () => {
    if (!selectedSupplier || purchaseItems.length === 0 || !invoiceNo) {
      alert('Please fill all required fields')
      return
    }

    // Validate purchase items
    for (let i = 0; i < purchaseItems.length; i++) {
      const item = purchaseItems[i]
      if (!item.medicineName.trim()) {
        alert(`Please enter medicine name for item ${i + 1}`)
        return
      }
      if (!item.batchNo.trim()) {
        alert(`Please enter batch number for item ${i + 1}`)
        return
      }
      if (!item.expiryDate) {
        alert(`Please enter expiry date for item ${i + 1}`)
        return
      }
      if (item.quantity <= 0) {
        alert(`Please enter valid quantity for item ${i + 1}`)
        return
      }
      if (item.rate <= 0) {
        alert(`Please enter valid rate for item ${i + 1}`)
        return
      }
    }

    setSavingPurchase(true)
    try {
      // If this is a new medicine and we don't have company/category info, ask user to complete it
      for (let i = 0; i < purchaseItems.length; i++) {
        const item = purchaseItems[i]
        if (item.isNew && (!item.companyId || !item.categoryId)) {
          alert(`Please provide complete details for new medicine: ${item.medicineName}`)
          openMedicineDetailsModal(i)
          setSavingPurchase(false)
          return
        }
      }
      const purchaseData = {
        invoiceNo,
        date: invoiceDate,
        supplierId: selectedSupplier.id,
        paidAmount: 0,
        paymentStatus: 'PENDING' as const,
        remarks: notes,
        items: purchaseItems.map(item => ({
          medicineId: item.medicineId.startsWith('temp-') ? `medicine-${item.medicineName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}` : item.medicineId,
          medicineName: item.medicineName,
          batchNo: item.batchNo,
          expiryDate: item.expiryDate,
          quantity: item.quantity,
          rate: item.rate,
          salePrice: item.rate * 1.2, // Default 20% markup
          
          // Include medicine details if it's a new medicine
          ...(item.isNew && {
            salt: item.salt || '',
            type: item.type || 'TABLET',
            companyId: item.companyId,
            categoryId: item.categoryId,
            minStock: item.minStock || 10,
            rackNo: item.rackNo || ''
          })
        }))
      }
      
      const response = await fetch('/api/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(purchaseData)
      })
      
      if (response.ok) {
        await fetchPurchases() // Refresh the list
        alert('Purchase saved successfully!')
        
        // Reset form
        setInvoiceNo('')
        setSelectedSupplier(null)
        setPurchaseItems([])
        setNotes('')
        setActiveTab('list')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error saving purchase:', error)
      alert('Failed to save purchase')
    } finally {
      setSavingPurchase(false)
    }
  }

  const deletePurchase = async (purchaseId: string) => {
    if (!confirm('Are you sure you want to delete this purchase?')) return
    
    try {
      const response = await fetch(`/api/purchases?id=${purchaseId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        await fetchPurchases()
        alert('Purchase deleted successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error deleting purchase:', error)
      alert('Failed to delete purchase')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return 'text-green-600 bg-green-50'
      case 'PARTIAL': return 'text-yellow-600 bg-yellow-50'
      case 'PENDING': return 'text-red-600 bg-red-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PAID': return CheckCircleIcon
      case 'PARTIAL': return ClockIcon
      case 'PENDING': return ExclamationTriangleIcon
      default: return ClockIcon
    }
  }
  
  const viewPurchase = (purchase: Purchase) => {
    setSelectedPurchase(purchase)
    setShowPurchaseDetailsModal(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading purchases...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Purchase Management</h1>
          <p className="text-gray-600">Manage supplier purchases and inventory procurement</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'list'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Purchase List
          </button>
          <button
            onClick={() => setActiveTab('new')}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'new'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            New Purchase
          </button>
        </div>
      </div>

      {activeTab === 'list' ? (
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Purchases</p>
                  <p className="text-2xl font-bold text-gray-900">{purchases.length}</p>
                </div>
                <TruckIcon className="h-8 w-8 text-blue-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Amount</p>
                  <p className="text-2xl font-bold text-green-600">
                    PKR {purchases.reduce((sum: number, p: Purchase) => sum + p.totalAmount, 0).toLocaleString()}
                  </p>
                </div>
                <BanknotesIcon className="h-8 w-8 text-green-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Outstanding</p>
                  <p className="text-2xl font-bold text-red-600">
                    PKR {purchases.reduce((sum: number, p: Purchase) => sum + p.balanceAmount, 0).toLocaleString()}
                  </p>
                </div>
                <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">This Month</p>
                  <p className="text-2xl font-bold text-purple-600">
                    PKR {purchases.filter((p: Purchase) => new Date(p.date).getMonth() === new Date().getMonth())
                      .reduce((sum: number, p: Purchase) => sum + p.totalAmount, 0).toLocaleString()}
                  </p>
                </div>
                <CalendarIcon className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <div className="relative">
                  <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search purchases..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Purchases Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Invoice Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Supplier
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Items
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPurchases.map((purchase: Purchase) => {
                    const StatusIcon = getStatusIcon(purchase.paymentStatus)
                    return (
                      <tr key={purchase.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{purchase.invoiceNo}</div>
                            <div className="text-sm text-gray-500">{new Date(purchase.date).toLocaleDateString()}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{purchase.supplier?.name || 'Unknown Supplier'}</div>
                            <div className="text-sm text-gray-500">{purchase.supplier?.contactPerson || 'N/A'}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">PKR {purchase.totalAmount.toLocaleString()}</div>
                            <div className="text-sm text-gray-500">Paid: PKR {purchase.paidAmount.toLocaleString()}</div>
                            {purchase.balanceAmount > 0 && (
                              <div className="text-sm text-red-600">Due: PKR {purchase.balanceAmount.toLocaleString()}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(purchase.paymentStatus)}`}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {purchase.paymentStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {purchase.items?.length || 0} item(s)
                            <div className="text-xs text-gray-500 mt-1">
                              {purchase.items?.slice(0, 2).map((item: any, idx: number) => (
                                <div key={`${purchase.id}-item-${idx}`}>{item.medicine?.name || item.medicineName || 'Unknown Medicine'} (Qty: {item.quantity})</div>
                              ))}
                              {(purchase.items?.length || 0) > 2 && (
                                <div>+{(purchase.items?.length || 0) - 2} more...</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button 
                              onClick={() => viewPurchase(purchase)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Purchase"
                            >
                              <DocumentTextIcon className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => deletePurchase(purchase.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete Purchase"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* New Purchase Form */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Create New Purchase</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {/* Invoice Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Number</label>
                <input
                  type="text"
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="PUR-001"
                />
              </div>

              {/* Invoice Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Supplier Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Supplier</label>
                {selectedSupplier ? (
                  <div className="bg-blue-50 p-3 rounded border border-blue-200">
                    <p className="font-medium text-blue-900">{selectedSupplier.name}</p>
                    <p className="text-sm text-blue-700">{selectedSupplier.contactPerson} • {selectedSupplier.phone}</p>
                    <button
                      onClick={() => setSelectedSupplier(null)}
                      className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                    >
                      Change Supplier
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowSupplierModal(true)}
                    className="w-full border-2 border-dashed border-gray-300 rounded-lg p-3 text-gray-500 hover:border-gray-400"
                  >
                    + Select Supplier
                  </button>
                )}
              </div>
            </div>

            {/* Purchase Items */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-md font-medium text-gray-900">Purchase Items</h4>
                <button
                  onClick={addPurchaseItem}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm flex items-center space-x-1"
                >
                  <PlusIcon className="h-4 w-4" />
                  <span>Add Item</span>
                </button>
              </div>

              {purchaseItems.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-200 rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Batch No</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Expiry</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Rate</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {purchaseItems.map((item, index) => (
                        <tr key={index}>
                          <td className="px-4 py-3 relative">
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={item.medicineName}
                                onChange={(e) => updatePurchaseItem(index, 'medicineName', e.target.value)}
                                className={`w-full px-2 py-1 border rounded focus:ring focus:ring-blue-200 focus:outline-none ${item.isNew ? 'border-yellow-400 bg-yellow-50' : ''}`}
                                placeholder="Medicine name"
                                list="medicineNamesList"
                              />
                              {item.isNew && (
                                <button 
                                  type="button"
                                  onClick={() => openMedicineDetailsModal(index)}
                                  className="flex-shrink-0 ml-1 bg-yellow-500 hover:bg-yellow-600 text-white px-2 py-1 rounded text-xs font-medium"
                                  title="Complete medicine details"
                                >
                                  Details
                                </button>
                              )}
                            </div>
                            <datalist id="medicineNamesList">
                              {medicines.map(medicine => (
                                <option key={medicine.id} value={medicine.name} />
                              ))}
                            </datalist>
                            {item.isNew && (
                              <div className="absolute top-full left-0 mt-1 text-xs text-yellow-600 bg-yellow-50 p-1 rounded shadow-sm border border-yellow-200">
                                New medicine - click Details to add more information
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              value={item.batchNo}
                              onChange={(e) => updatePurchaseItem(index, 'batchNo', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              placeholder="Batch"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="date"
                              value={item.expiryDate}
                              onChange={(e) => updatePurchaseItem(index, 'expiryDate', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min="1"
                              value={isNaN(item.quantity) ? '' : item.quantity}
                              onChange={(e) => updatePurchaseItem(index, 'quantity', parseInt(e.target.value || '0') || 0)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={isNaN(item.rate) ? '' : item.rate}
                              onChange={(e) => updatePurchaseItem(index, 'rate', parseFloat(e.target.value) || 0)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                            />
                          </td>
                          <td className="px-4 py-2 font-medium">
                            PKR {(item.total && !isNaN(item.total) ? item.total : 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-2">
                            <button
                              onClick={() => removePurchaseItem(index)}
                              className="text-red-600 hover:text-red-800"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 border border-gray-200 rounded-lg bg-gray-50">
                  <p className="text-gray-500">No items added yet. Click &quot;Add Item&quot; to start.</p>
                </div>
              )}
            </div>

            {/* Totals */}
            {purchaseItems.length > 0 && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">Subtotal:</span>
                  <span className="font-medium">PKR {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">GST (18%):</span>
                  <span className="font-medium">PKR {gstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold border-t border-gray-300 pt-2">
                  <span>Grand Total:</span>
                  <span>PKR {grandTotal.toFixed(2)}</span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex space-x-4 mt-6">
              <button
                onClick={savePurchase}
                disabled={!selectedSupplier || purchaseItems.length === 0 || !invoiceNo || savingPurchase}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white px-6 py-2 rounded-lg font-medium flex items-center justify-center"
              >
                {savingPurchase ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  'Save Purchase'
                )}
              </button>
              <button
                onClick={() => setActiveTab('list')}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Selection Modal */}
      {showSupplierModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Select Supplier</h3>
              <button
                onClick={() => setShowSupplierModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-2">
              {suppliers.map((supplier: Supplier) => (
                <button
                  key={supplier.id}
                  onClick={() => {
                    setSelectedSupplier(supplier)
                    setShowSupplierModal(false)
                  }}
                  className="w-full text-left p-3 border border-gray-200 rounded hover:bg-gray-50"
                >
                  <p className="font-medium">{supplier.name}</p>
                  <p className="text-sm text-gray-600">{supplier.contactPerson} • {supplier.phone}</p>
                  <p className="text-xs text-gray-500">GST: {supplier.gstNumber || 'N/A'}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 flex space-x-2">
              <button
                onClick={() => setShowSupplierModal(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Purchase Details Modal */}
      {showPurchaseDetailsModal && selectedPurchase && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Purchase Details</h3>
                <button onClick={() => setShowPurchaseDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Invoice Details</h4>
                  <div className="mt-2 space-y-1">
                    <p><span className="font-medium">Invoice No:</span> {selectedPurchase.invoiceNo}</p>
                    <p><span className="font-medium">Date:</span> {new Date(selectedPurchase.date).toLocaleDateString()}</p>
                    <p><span className="font-medium">Status:</span> 
                      <span className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ml-1 ${getStatusColor(selectedPurchase.paymentStatus)}`}>
                        {selectedPurchase.paymentStatus}
                      </span>
                    </p>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Supplier Details</h4>
                  <div className="mt-2 space-y-1">
                    <p><span className="font-medium">Name:</span> {selectedPurchase.supplier?.name || 'Unknown Supplier'}</p>
                    <p><span className="font-medium">Contact:</span> {selectedPurchase.supplier?.contactPerson || 'N/A'}</p>
                    <p><span className="font-medium">Phone:</span> {selectedPurchase.supplier?.phone || 'N/A'}</p>
                  </div>
                </div>
              </div>
              
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-500 mb-2">Payment Details</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Total Amount</p>
                    <p className="text-lg font-semibold">PKR {selectedPurchase.totalAmount.toLocaleString()}</p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Paid Amount</p>
                    <p className="text-lg font-semibold">PKR {selectedPurchase.paidAmount.toLocaleString()}</p>
                  </div>
                  <div className="bg-red-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Balance Amount</p>
                    <p className="text-lg font-semibold">PKR {selectedPurchase.balanceAmount.toLocaleString()}</p>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">Purchase Items ({selectedPurchase.items?.length || 0})</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch No</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rate</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedPurchase.items?.map((item, idx) => (
                        <tr key={`${selectedPurchase.id}-detail-item-${idx}`} className="hover:bg-gray-50">
                          <td className="px-3 py-2 whitespace-nowrap text-sm">
                            {item.medicine?.name || (item as any).medicineName || 'Unknown Medicine'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">{item.batchNo || (item as any).batch?.batchNo || 'N/A'}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">
                            {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : 
                             (item as any).batch?.expiryDate ? new Date((item as any).batch.expiryDate).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">{item.quantity}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">PKR {item.rate.toLocaleString()}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">PKR {item.total.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setShowPurchaseDetailsModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={async () => {
                    console.log('Print purchase invoice clicked')
                    
                    // Use requestAnimationFrame to prevent blocking the UI
                    requestAnimationFrame(async () => {
                      try {
                        // Pre-format data
                        const formattedDate = new Date(selectedPurchase.date).toLocaleDateString()
                        const supplierName = selectedPurchase.supplier?.name || 'Unknown Supplier'
                        const supplierContact = selectedPurchase.supplier?.contactPerson || 'N/A'
                        const supplierPhone = selectedPurchase.supplier?.phone || 'N/A'
                        
                        // Build items table efficiently
                        const itemsRows = (selectedPurchase.items || []).map((item: any) => {
                          // Extract batch number using same logic as display table
                          const batchNo = item.batchNo || item.batch?.batchNo || 'N/A'
                          
                          // Extract expiry date using same logic as display table
                          const expiryDate = item.expiryDate 
                            ? new Date(item.expiryDate).toLocaleDateString()
                            : item.batch?.expiryDate 
                              ? new Date(item.batch.expiryDate).toLocaleDateString()
                              : 'N/A'
                          
                          return `<tr>
                            <td style="border:1px solid #000;padding:8px">${item.medicine?.name || item.medicineName || 'N/A'}</td>
                            <td style="border:1px solid #000;padding:8px">${batchNo}</td>
                            <td style="border:1px solid #000;padding:8px">${expiryDate}</td>
                            <td style="border:1px solid #000;padding:8px;text-align:right">${item.quantity}</td>
                            <td style="border:1px solid #000;padding:8px;text-align:right">PKR ${item.rate.toLocaleString()}</td>
                            <td style="border:1px solid #000;padding:8px;text-align:right">PKR ${item.total.toLocaleString()}</td>
                          </tr>`
                        }).join('')
                        
                        // Create minimal HTML for faster rendering
                        const html = `<!DOCTYPE html><html><head><title>Purchase Invoice</title><style>body{font-family:Arial;margin:20px;color:#000}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{border:1px solid #000;padding:8px}th{background:#f5f5f5;font-weight:bold}.status{padding:4px 8px;border-radius:12px;font-size:12px;font-weight:bold}.pending{background:#fef3c7;color:#92400e}.paid{background:#d1fae5;color:#065f46}.partial{background:#ddd6fe;color:#5b21b6}@media print{@page{margin:0.5in}}</style></head><body>
                          <div style="text-align:center;margin-bottom:30px;border-bottom:2px solid #000;padding-bottom:20px">
                            <h1 style="color:#2563eb;margin:0">CHUGTAI MEDICAL STORE</h1>
                            <p style="margin:10px 0">Purchase Invoice</p>
                            <p style="margin:0;font-size:14px">Phone: +92-300-1234567</p>
                          </div>
                          
                          <div style="display:flex;justify-content:space-between;margin-bottom:30px">
                            <div>
                              <h3>Invoice Details</h3>
                              <p><strong>Invoice No:</strong> ${selectedPurchase.invoiceNo}</p>
                              <p><strong>Date:</strong> ${formattedDate}</p>
                              <p><strong>Status:</strong> <span class="status ${selectedPurchase.paymentStatus.toLowerCase()}">${selectedPurchase.paymentStatus}</span></p>
                            </div>
                            <div>
                              <h3>Supplier Details</h3>
                              <p><strong>Name:</strong> ${supplierName}</p>
                              <p><strong>Contact:</strong> ${supplierContact}</p>
                              <p><strong>Phone:</strong> ${supplierPhone}</p>
                            </div>
                          </div>
                          
                          <div style="margin-bottom:30px">
                            <h3>Payment Details</h3>
                            <div style="display:flex;justify-content:space-between;margin-bottom:10px">
                              <span><strong>Total Amount:</strong></span>
                              <span>PKR ${selectedPurchase.totalAmount.toLocaleString()}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;margin-bottom:10px">
                              <span><strong>Paid Amount:</strong></span>
                              <span>PKR ${selectedPurchase.paidAmount.toLocaleString()}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;font-weight:bold;border-top:1px solid #000;padding-top:10px">
                              <span>Balance Amount:</span>
                              <span>PKR ${(selectedPurchase.totalAmount - selectedPurchase.paidAmount).toLocaleString()}</span>
                            </div>
                          </div>
                          
                          <div style="margin-bottom:30px">
                            <h3>Purchase Items (${(selectedPurchase.items || []).length})</h3>
                            <table>
                              <thead>
                                <tr>
                                  <th>Medicine</th>
                                  <th>Batch No</th>
                                  <th>Expiry</th>
                                  <th>Qty</th>
                                  <th>Rate</th>
                                  <th>Total</th>
                                </tr>
                              </thead>
                              <tbody>${itemsRows}</tbody>
                            </table>
                          </div>
                          
                          <div style="text-align:center;margin-top:40px;border-top:1px solid #000;padding-top:20px;font-size:14px">
                            <p>Thank you for your business!</p>
                            <p>Generated on: ${new Date().toLocaleDateString()}</p>
                          </div>
                        </body></html>`
                        
                        // Open window and write content quickly
                        const printWindow = window.open('', '_blank', 'width=800,height=600')
                        if (printWindow) {
                          printWindow.document.write(html)
                          printWindow.document.close()
                          
                          // Use shorter timeout for faster response
                          setTimeout(() => {
                            printWindow.focus()
                            printWindow.print()
                          }, 100)
                        } else {
                          alert('Unable to open print window. Please check your browser settings.')
                        }
                      } catch (error) {
                        console.error('Print error:', error)
                        alert('Print failed. Please try again.')
                      }
                    })
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
                >
                  <DocumentTextIcon className="h-4 w-4 mr-1" /> Print Invoice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* New Medicine Details Modal */}
      {showNewMedicineModal && currentItemIndex >= 0 && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Medicine Details</h3>
                <button onClick={() => setShowNewMedicineModal(false)} className="text-gray-500 hover:text-gray-700">
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Medicine Name</label>
                  <input 
                    type="text" 
                    value={purchaseItems[currentItemIndex]?.medicineName || ''}
                    onChange={(e) => updatePurchaseItem(currentItemIndex, 'medicineName', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salt/Generic Name</label>
                  <input 
                    type="text" 
                    value={purchaseItems[currentItemIndex]?.salt || ''}
                    onChange={(e) => updatePurchaseItem(currentItemIndex, 'salt', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. Paracetamol"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    value={purchaseItems[currentItemIndex]?.type || 'TABLET'}
                    onChange={(e) => updatePurchaseItem(currentItemIndex, 'type', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="TABLET">Tablet</option>
                    <option value="CAPSULE">Capsule</option>
                    <option value="SYRUP">Syrup</option>
                    <option value="INJECTION">Injection</option>
                    <option value="CREAM">Cream</option>
                    <option value="DROPS">Drops</option>
                    <option value="INHALER">Inhaler</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-gray-700">Company</label>
                    <button 
                      type="button"
                      onClick={() => forceSyncSuppliersToCompanies()}
                      className="text-xs text-blue-600 hover:text-blue-800 flex items-center"
                      title="Sync suppliers as companies"
                    >
                      <ArrowPathIcon className="h-3 w-3 mr-1" /> Sync Suppliers
                    </button>
                  </div>
                  {companies.length === 0 ? (
                    <div className="text-sm text-amber-600 mb-2">
                      No companies found. Click &quot;Sync Suppliers&quot; to convert suppliers to companies.
                    </div>
                  ) : null}
                  <div className="relative">
                    <select
                      value={purchaseItems[currentItemIndex]?.companyId || ''}
                      onChange={(e) => updatePurchaseItem(currentItemIndex, 'companyId', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Company</option>
                      {companies.map(company => (
                        <option key={company.id} value={company.id}>{company.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select
                    value={purchaseItems[currentItemIndex]?.categoryId || ''}
                    onChange={(e) => updatePurchaseItem(currentItemIndex, 'categoryId', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Stock Level</label>
                  <input 
                    type="number" 
                    value={purchaseItems[currentItemIndex]?.minStock || 10}
                    onChange={(e) => updatePurchaseItem(currentItemIndex, 'minStock', parseInt(e.target.value || '10') || 10)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rack Number</label>
                  <input 
                    type="text" 
                    value={purchaseItems[currentItemIndex]?.rackNo || ''}
                    onChange={(e) => updatePurchaseItem(currentItemIndex, 'rackNo', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. R-12"
                  />
                </div>
              </div>
              
              <div className="mt-6 flex space-x-3">
                <button
                  onClick={() => setShowNewMedicineModal(false)}
                  className="flex-1 bg-white border border-gray-300 text-gray-700 py-2 px-4 rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    // Mark the item as having complete details
                    const updatedItems = [...purchaseItems];
                    updatedItems[currentItemIndex].hasDetails = true;
                    setPurchaseItems(updatedItems);
                    setShowNewMedicineModal(false);
                  }}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
                >
                  Save Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
