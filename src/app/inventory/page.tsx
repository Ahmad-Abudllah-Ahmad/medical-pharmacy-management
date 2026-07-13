'use client'

import { useState, useEffect, ChangeEvent } from 'react'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  PencilIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  CubeIcon,
  TagIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'

// Types
interface Medicine {
  id: string
  name: string
  salt?: string
  type: string
  companyId: string
  categoryId: string
  minStock: number
  rackNo?: string
  company: { name: string }
  category: { name: string }
  batches: Batch[]
  totalStock?: number
  stockStatus?: string
}

interface Batch {
  id: string
  batchNo: string
  quantity: number
  purchaseRate: number
  saleRate: number
  expiryDate: string
  status: string
}

interface Category {
  id: string
  name: string
}

interface Company {
  id: string
  name: string
}

interface Supplier {
  id: string
  name: string
}

export default function InventoryPage() {
  // State management
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedCompany, setSelectedCompany] = useState<string>('all')
  const [stockFilter, setStockFilter] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editedMedicine, setEditedMedicine] = useState<any>(null)
  const [editedStock, setEditedStock] = useState<number>(0)
  const [isSyncingSuppliers, setIsSyncingSuppliers] = useState(false)
  const [isCreatingMedicine, setIsCreatingMedicine] = useState(false)
  
  // New medicine form state
  const [newMedicine, setNewMedicine] = useState({
    name: '',
    salt: '',
    type: 'TABLET',
    supplierId: '',
    categoryId: '', // User must select category
    minStock: 10,
    rackNo: '',
    description: ''
  })

  // Fetch data functions
  const fetchMedicines = async () => {
    try {
      const response = await fetch('/api/medicines')
      if (response.ok) {
        const data = await response.json()
        console.log('Medicines API response:', data)
        if (data.success && data.data) {
          setMedicines(data.data || [])
        } else {
          setMedicines([])
          console.error('Invalid medicine data structure:', data)
        }
      }
    } catch (error) {
      console.error('Error fetching medicines:', error)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories')
      if (response.ok) {
        const categories = await response.json() // API returns direct array
        setCategories(categories.map((category: {
          id: string;
          name: string;
        }) => ({
          id: category.id,
          name: category.name
        })))
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchCompanies = async () => {
    try {
      const response = await fetch('/api/companies')
      if (response.ok) {
        const companies = await response.json() // API returns direct array
        setCompanies(companies.map((company: {
          id: string;
          name: string;
        }) => ({
          id: company.id,
          name: company.name
        })))
      }
    } catch (error) {
      console.error('Error fetching companies:', error)
    }
  }

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (response.ok) {
        const data = await response.json()
        // API returns { suppliers: [...] } format
        if (data.suppliers) {
          setSuppliers(data.suppliers.map((supplier: {
            id: string;
            name: string;
          }) => ({
            id: supplier.id,
            name: supplier.name
          })))
        }
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error)
    }
  }

  // Sync suppliers - refresh supplier list from database
  const syncSuppliersToCompanies = async () => {
    setIsSyncingSuppliers(true)
    try {
      const response = await fetch('/api/suppliers/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          // Refresh suppliers list from database
          await fetchSuppliers()
          alert(`Found ${result.syncedCount || 0} suppliers in database!`)
        } else {
          alert('Failed to sync suppliers: ' + (result.error || 'Unknown error'))
        }
      } else {
        alert('Failed to sync suppliers. Please try again.')
      }
    } catch (error) {
      console.error('Error syncing suppliers:', error)
      alert('Error syncing suppliers. Please check your connection and try again.')
    } finally {
      setIsSyncingSuppliers(false)
    }
  }

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        // First, auto-sync suppliers to companies
        await autoSyncSuppliersToCompanies()
        
        // Then load all data
        await Promise.all([
          fetchMedicines(),
          fetchCategories(),
          fetchCompanies(),
          fetchSuppliers()
        ])
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Filter medicines based on search, category, company, and stock status
  const filteredMedicines = medicines.filter(medicine => {
    const matchesSearch = searchTerm === '' || 
      medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (medicine.salt && medicine.salt.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesCategory = selectedCategory === 'all' || medicine.categoryId === selectedCategory
    const matchesCompany = selectedCompany === 'all' || medicine.companyId === selectedCompany
    
    const totalStock = medicine.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0
    let matchesStockFilter = stockFilter === 'all'
    if (stockFilter === 'low') {
      matchesStockFilter = totalStock <= medicine.minStock && totalStock > 0
    } else if (stockFilter === 'out') {
      matchesStockFilter = totalStock === 0
    }
    
    return matchesSearch && matchesCategory && matchesCompany && matchesStockFilter
  })

  // Import/Export functions
  const handleImportCSV = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        if (!event.target || typeof event.target.result !== 'string') return;
        
        const csvData = event.target.result;
        const lines = csvData.split('\n');
        const headers = lines[0].split(',');
        
        // Check if CSV has required headers
        const requiredHeaders = ['name', 'type', 'companyId', 'categoryId', 'minStock'];
        const hasRequiredHeaders = requiredHeaders.every(header => headers.includes(header));
        
        if (!hasRequiredHeaders) {
          alert('CSV file must contain the following headers: name, type, companyId, categoryId, minStock');
          return;
        }
        
        // Process each line
        const medicines: any[] = [];
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          
          const values = lines[i].split(',');
          const medicine: any = {};
          
          headers.forEach((header, index) => {
            medicine[header.trim()] = values[index]?.trim() || '';
          });
          
          // Validate required fields
          if (!medicine.name || !medicine.type || !medicine.companyId || !medicine.categoryId) continue;
          
          medicines.push(medicine);
        }
        
        // Send to API
        const response = await fetch('/api/medicines/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ medicines })
        });
        
        if (response.ok) {
          await fetchMedicines();
          alert(`Successfully imported ${medicines.length} medicines`);
        } else {
          const error = await response.json();
          alert(`Error: ${error.error || 'Failed to import medicines'}`);
        }
      } catch (error) {
        console.error('Error importing CSV:', error);
        alert('Failed to import CSV file');
      }
    };
    
    reader.readAsText(file);
  };
  
  const handleExportCSV = async () => {
    try {
      // Prepare CSV data
      const headers = ['name', 'salt', 'type', 'companyName', 'categoryName', 'minStock', 'rackNo', 'totalStock'];
      const rows = medicines.map(medicine => [
        medicine.name,
        medicine.salt || '',
        medicine.type,
        medicine.company?.name || 'Unknown',
        medicine.category?.name || 'Unknown',
        medicine.minStock,
        medicine.rackNo || '',
        medicine.totalStock || 0
      ]);
      
      // Convert to CSV
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');
      
      // Create download link
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `inventory_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export inventory data');
    }
  };
  
  // Auto-sync suppliers to companies on component load
  const autoSyncSuppliersToCompanies = async () => {
    try {
      const response = await fetch('/api/suppliers/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      
      if (response.ok) {
        const result = await response.json()
        console.log(`Auto-synced ${result.syncedCount} suppliers to companies`)
        // Refresh companies list after auto-sync
        await fetchCompanies()
      }
    } catch (error) {
      console.error('Error auto-syncing suppliers:', error)
    }
  }

  // CRUD operations
  const handleAddMedicine = async () => {
    // Prevent multiple submissions
    if (isCreatingMedicine) {
      return
    }

    try {
      setIsCreatingMedicine(true)
      
      // Validate required fields
      if (!newMedicine.name || !newMedicine.supplierId || !newMedicine.categoryId) {
        alert('Please fill in all required fields (Name, Supplier, Category)')
        return
      }

      // Find the selected supplier
      const selectedSupplier = suppliers.find(supplier => supplier.id === newMedicine.supplierId)
      if (!selectedSupplier) {
        alert('Please select a valid supplier')
        return
      }

      // Auto-sync suppliers to companies to ensure mapping exists
      await autoSyncSuppliersToCompanies()
      
      // Get fresh companies data after sync
      const companiesResponse = await fetch('/api/companies')
      if (!companiesResponse.ok) {
        alert('Failed to fetch companies data')
        return
      }
      
      const freshCompanies = await companiesResponse.json()
      
      // Find matching company by name (case-insensitive)
      const matchingCompany = freshCompanies.find((company: any) => 
        company.name.toLowerCase() === selectedSupplier.name.toLowerCase()
      )
      
      if (!matchingCompany) {
        alert(`No matching company found for supplier: ${selectedSupplier.name}. Please try again.`)
        return
      }

      // Prepare the medicine data for API
      const medicineData = {
        name: newMedicine.name.trim(),
        salt: newMedicine.salt.trim(),
        type: newMedicine.type,
        companyId: matchingCompany.id, // Use the matched company ID
        categoryId: newMedicine.categoryId, // Use selected category ID
        minStock: parseInt(newMedicine.minStock.toString()) || 10,
        rackNo: newMedicine.rackNo.trim(),
        description: newMedicine.description.trim()
      }

      console.log('Creating medicine with data:', medicineData)
      console.log('Selected supplier:', selectedSupplier.name)
      console.log('Matched company:', matchingCompany.name)

      // Create the medicine
      const response = await fetch('/api/medicines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(medicineData)
      })

      if (response.ok) {
        const result = await response.json()
        console.log('Medicine created successfully:', result)
        
        // Refresh medicines list
        await fetchMedicines()
        
        // Close modal and reset form
        setShowAddModal(false)
        setNewMedicine({
          name: '',
          salt: '',
          type: 'TABLET',
          supplierId: '',
          categoryId: '',
          minStock: 10,
          rackNo: '',
          description: ''
        })
        
        alert('Medicine added successfully!')
      } else {
        const errorData = await response.json()
        console.error('Medicine creation failed:', errorData)
        alert(`Failed to create medicine: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error in handleAddMedicine:', error)
      alert('An error occurred while adding the medicine. Please try again.')
    } finally {
      setIsCreatingMedicine(false)
    }
  }

  const handleDeleteMedicine = async (medicineId: string) => {
    if (!confirm('Are you sure you want to delete this medicine?')) return
    
    try {
      const response = await fetch(`/api/medicines?id=${medicineId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        // Remove the medicine from the local state to avoid refetching
        setMedicines(medicines.filter(m => m.id !== medicineId))
        alert('Medicine deleted successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error deleting medicine:', error)
      alert('Failed to delete medicine')
    }
  }

  // Calculate statistics
  const totalMedicines = medicines.length
  const lowStockCount = medicines.filter(m => {
    const totalStock = m.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0
    return totalStock <= m.minStock && totalStock > 0
  }).length
  const outOfStockCount = medicines.filter(m => {
    const totalStock = m.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0
    return totalStock === 0
  }).length

  const getStockStatus = (medicine: Medicine) => {
    const totalStock = medicine.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0
    if (totalStock === 0) return { status: 'Out of Stock', color: 'text-red-600 bg-red-50' }
    if (totalStock <= medicine.minStock) return { status: 'Low Stock', color: 'text-yellow-600 bg-yellow-50' }
    return { status: 'In Stock', color: 'text-green-600 bg-green-50' }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading inventory...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-gray-600">Manage medicines, batches, and stock levels</p>
        </div>
        <div className="flex space-x-3">
          <label className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 cursor-pointer">
            <ArrowDownTrayIcon className="h-5 w-5" />
            <span>Import CSV</span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleImportCSV}
            />
          </label>
          <button 
            onClick={handleExportCSV}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <ArrowUpTrayIcon className="h-5 w-5" />
            <span>Export CSV</span>
          </button>
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <PlusIcon className="h-5 w-5" />
            <span>Add Medicine</span>
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Medicines</p>
              <p className="text-2xl font-bold text-gray-900">{totalMedicines}</p>
            </div>
            <CubeIcon className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Low Stock</p>
              <p className="text-2xl font-bold text-yellow-600">{lowStockCount}</p>
            </div>
            <ExclamationTriangleIcon className="h-8 w-8 text-yellow-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Out of Stock</p>
              <p className="text-2xl font-bold text-red-600">{outOfStockCount}</p>
            </div>
            <TagIcon className="h-8 w-8 text-red-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Categories</p>
              <p className="text-2xl font-bold text-green-600">{categories.length}</p>
            </div>
            <FunnelIcon className="h-8 w-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
            <div className="relative">
              <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search medicines..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Company</label>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Companies</option>
              {companies.map(company => (
                <option key={company.id} value={company.id}>{company.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Stock Status</label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Medicines Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Medicine Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stock Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batches
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMedicines.map((medicine) => {
                const stockInfo = getStockStatus(medicine)
                const totalStock = medicine.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0
                const companyName = medicine.company?.name || 'Unknown'
                const categoryName = medicine.category?.name || 'Unknown'
                
                return (
                  <tr key={medicine.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{medicine.name}</div>
                        <div className="text-sm text-gray-500">{medicine.salt || 'N/A'} • {medicine.type}</div>
                        <div className="text-sm text-gray-500">{companyName} • {categoryName}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {totalStock} / {medicine.minStock}
                        </div>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${stockInfo.color}`}>
                          {stockInfo.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {medicine.batches && medicine.batches.length > 0 ? (
                          medicine.batches.map((batch) => (
                            <div key={batch.id} className="text-xs">
                              <span className="font-medium">{batch.batchNo}</span>
                              <span className="text-gray-500"> • Qty: {batch.quantity}</span>
                              <span className="text-gray-500"> • Exp: {new Date(batch.expiryDate).toLocaleDateString()}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-xs text-gray-500">No batches</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {medicine.rackNo || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => {
                            setSelectedMedicine(medicine)
                            setEditedMedicine({
                              ...medicine,
                              companyId: medicine.companyId,
                              categoryId: medicine.categoryId
                            })
                            setEditedStock(medicine.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0)
                            setShowEditModal(true)
                          }}
                          className="text-blue-600 hover:text-blue-900"
                          title="Edit Medicine"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteMedicine(medicine.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete Medicine"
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

      {/* Pagination */}
      <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6 rounded-lg shadow-sm">
        <div className="flex-1 flex justify-between sm:hidden">
          <button className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
            Previous
          </button>
          <button className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
            Next
          </button>
        </div>
        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-700">
              Showing <span className="font-medium">1</span> to <span className="font-medium">{filteredMedicines.length}</span> of{' '}
              <span className="font-medium">{filteredMedicines.length}</span> results
            </p>
          </div>
          <div>
            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
              <button className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
                Previous
              </button>
              <button className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-blue-50 text-sm font-medium text-blue-600">
                1
              </button>
              <button className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
                Next
              </button>
            </nav>
          </div>
        </div>
      </div>

      {/* Edit Medicine Modal */}
      {showEditModal && selectedMedicine && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit Medicine</h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              
              <form className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Medicine Name *</label>
                  <input
                    type="text"
                    value={editedMedicine.name}
                    onChange={(e) => setEditedMedicine({...editedMedicine, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter medicine name"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salt/Generic Name</label>
                  <input
                    type="text"
                    value={editedMedicine.salt || ''}
                    onChange={(e) => setEditedMedicine({...editedMedicine, salt: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter salt/generic name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                  <select
                    value={editedMedicine.type}
                    onChange={(e) => setEditedMedicine({...editedMedicine, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                  <select
                    value={editedMedicine.companyId}
                    onChange={(e) => setEditedMedicine({...editedMedicine, companyId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select Company</option>
                    {companies.map(company => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    value={editedMedicine.categoryId}
                    onChange={(e) => setEditedMedicine({...editedMedicine, categoryId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="border-t pt-4 mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock Status</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      value={editedStock}
                      onChange={(e) => setEditedStock(parseInt(e.target.value) || 0)}
                      className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                    />
                    <span className="text-gray-500">/</span>
                    <input
                      type="number"
                      value={editedMedicine.minStock}
                      onChange={(e) => setEditedMedicine({...editedMedicine, minStock: parseInt(e.target.value) || 0})}
                      className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                    />
                    <span className="text-sm text-gray-500">(Current / Minimum)</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rack Number</label>
                  <input
                    type="text"
                    value={editedMedicine.rackNo || ''}
                    onChange={(e) => setEditedMedicine({...editedMedicine, rackNo: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., A1, B2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={editedMedicine.description || ''}
                    onChange={(e) => setEditedMedicine({...editedMedicine, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Enter medicine description"
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        // Update medicine details
                        const response = await fetch('/api/medicines', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            id: editedMedicine.id,
                            name: editedMedicine.name,
                            salt: editedMedicine.salt,
                            type: editedMedicine.type,
                            companyId: editedMedicine.companyId,
                            categoryId: editedMedicine.categoryId,
                            minStock: editedMedicine.minStock,
                            rackNo: editedMedicine.rackNo,
                            description: editedMedicine.description
                          })
                        })
                        
                        if (response.ok) {
                          // If stock has changed, update the first batch
                          if (editedStock !== (selectedMedicine.batches?.reduce((sum, batch) => sum + batch.quantity, 0) || 0)) {
                            // Find the first batch or create a new one if none exists
                            const batchId = selectedMedicine.batches && selectedMedicine.batches.length > 0 
                              ? selectedMedicine.batches[0].id 
                              : null
                              
                            if (batchId) {
                              // Update existing batch
                              await fetch('/api/batches', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  id: batchId,
                                  quantity: editedStock
                                })
                              })
                            } else if (editedStock > 0) {
                              // Create a new batch if stock > 0
                              await fetch('/api/batches', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  medicineId: selectedMedicine.id,
                                  batchNo: 'AUTO-' + Date.now(),
                                  quantity: editedStock,
                                  purchaseRate: 0,
                                  saleRate: 0,
                                  expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                                  status: 'ACTIVE'
                                })
                              })
                            }
                          }
                          
                          await fetchMedicines() // Refresh the list
                          setShowEditModal(false)
                          alert('Medicine updated successfully!')
                        } else {
                          const error = await response.json()
                          alert(`Error: ${error.error}`)
                        }
                      } catch (error) {
                        console.error('Error updating medicine:', error)
                        alert('Failed to update medicine')
                      }
                    }}
                    disabled={!editedMedicine.name || !editedMedicine.companyId || !editedMedicine.categoryId}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Update Medicine
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      
      {/* Add Medicine Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Add New Medicine</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              
              <form className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Medicine Name *</label>
                  <input
                    type="text"
                    value={newMedicine.name}
                    onChange={(e) => setNewMedicine({...newMedicine, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter medicine name"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salt/Generic Name</label>
                  <input
                    type="text"
                    value={newMedicine.salt}
                    onChange={(e) => setNewMedicine({...newMedicine, salt: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter salt/generic name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                  <select
                    value={newMedicine.type}
                    onChange={(e) => setNewMedicine({...newMedicine, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700">Supplier *</label>
                    <button
                      type="button"
                      onClick={syncSuppliersToCompanies}
                      disabled={isSyncingSuppliers}
                      className="text-xs bg-green-100 hover:bg-green-200 text-green-700 px-2 py-1 rounded flex items-center space-x-1 disabled:opacity-50"
                      title="Sync suppliers from purchases to companies list"
                    >
                      {isSyncingSuppliers ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-b border-green-700"></div>
                          <span>Syncing...</span>
                        </>
                      ) : (
                        <>
                          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          <span>Sync Suppliers</span>
                        </>
                      )}
                    </button>
                  </div>
                  <select
                    value={newMedicine.supplierId}
                    onChange={(e) => setNewMedicine({...newMedicine, supplierId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Can't find a supplier? Use "Sync Suppliers" to import from purchases.</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    value={newMedicine.categoryId}
                    onChange={(e) => setNewMedicine({...newMedicine, categoryId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Stock Level</label>
                  <input
                    type="number"
                    value={newMedicine.minStock}
                    onChange={(e) => setNewMedicine({...newMedicine, minStock: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="0"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rack Number</label>
                  <input
                    type="text"
                    value={newMedicine.rackNo}
                    onChange={(e) => setNewMedicine({...newMedicine, rackNo: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., A1, B2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={newMedicine.description}
                    onChange={(e) => setNewMedicine({...newMedicine, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Enter medicine description"
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddMedicine}
                    disabled={!newMedicine.name || !newMedicine.supplierId || !newMedicine.categoryId || isCreatingMedicine}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    {isCreatingMedicine ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating...
                      </>
                    ) : (
                      'Add Medicine'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
