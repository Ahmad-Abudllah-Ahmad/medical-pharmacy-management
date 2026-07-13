'use client'

import { useState, useEffect } from 'react'
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  BanknotesIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'

interface Expense {
  id: string
  title: string
  amount: number
  category: string | null
  description: string | null
  date: string
  createdAt: string
  updatedAt: string
}

interface PurchaseInvoice {
  id: string
  invoiceNo: string
  date: string
  supplierName: string
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  paymentStatus: 'PAID' | 'PENDING' | 'PARTIAL' | 'OVERDUE'
  remarks?: string
  supplier: {
    id: string
    name: string
    contactPerson?: string
    phone?: string
  }
}

const categories = [
  'Purchase Invoices', // Special category for outstanding purchase invoices
  'Office Supplies',
  'Utilities',
  'Rent',
  'Marketing',
  'Equipment',
  'Transportation',
  'Communication',
  'Insurance',
  'Professional Services',
  'Maintenance',
  'Other'
]

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingInvoices, setLoadingInvoices] = useState(false)
  const [addingExpense, setAddingExpense] = useState(false)
  const [editingExpense, setEditingExpense] = useState(false)
  const [deletingExpense, setDeletingExpense] = useState(false)
  const [payingInvoice, setPayingInvoice] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [selectedDateRange, setSelectedDateRange] = useState<string>('all')
  const [paymentAmount, setPaymentAmount] = useState('')
  
  // Form data for add/edit
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    category: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  })

  // Payment form data
  const [paymentData, setPaymentData] = useState({
    amount: '',
    remarks: '',
    date: new Date().toISOString().split('T')[0]
  })

  // Fetch expenses from API
  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/expenses')
      if (response.ok) {
        const data = await response.json()
        setExpenses(data.expenses || [])
      } else {
        console.error('Failed to fetch expenses')
        setExpenses([])
      }
    } catch (error) {
      console.error('Error fetching expenses:', error)
      setExpenses([])
    } finally {
      setLoading(false)
    }
  }

  // Fetch outstanding purchase invoices
  const fetchPurchaseInvoices = async () => {
    try {
      setLoadingInvoices(true)
      const response = await fetch('/api/purchases/outstanding')
      if (response.ok) {
        const data = await response.json()
        setPurchaseInvoices(data.invoices || [])
      } else {
        console.error('Failed to fetch purchase invoices')
        setPurchaseInvoices([])
      }
    } catch (error) {
      console.error('Error fetching purchase invoices:', error)
      setPurchaseInvoices([])
    } finally {
      setLoadingInvoices(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
    if (selectedCategory === 'Purchase Invoices') {
      fetchPurchaseInvoices()
    }
  }, [])

  // Fetch purchase invoices when category is selected
  useEffect(() => {
    if (selectedCategory === 'Purchase Invoices') {
      fetchPurchaseInvoices()
    }
  }, [selectedCategory])

  // Add new expense
  const addExpense = async () => {
    if (!formData.title.trim() || !formData.amount) {
      alert('Title and amount are required!')
      return
    }

    setAddingExpense(true)
    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title.trim(),
          amount: parseFloat(formData.amount),
          category: formData.category || null,
          description: formData.description.trim() || null,
          date: new Date(formData.date).toISOString()
        })
      })

      if (response.ok) {
        await fetchExpenses()
        setShowAddModal(false)
        resetForm()
        alert('Expense added successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error || 'Failed to add expense'}`)
      }
    } catch (error) {
      console.error('Error adding expense:', error)
      alert('Failed to add expense')
    } finally {
      setAddingExpense(false)
    }
  }

  // Edit expense
  const editExpense = async () => {
    if (!selectedExpense || !formData.title.trim() || !formData.amount) {
      alert('Title and amount are required!')
      return
    }

    setEditingExpense(true)
    try {
      const response = await fetch(`/api/expenses/${selectedExpense.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title.trim(),
          amount: parseFloat(formData.amount),
          category: formData.category || null,
          description: formData.description.trim() || null,
          date: new Date(formData.date).toISOString()
        })
      })

      if (response.ok) {
        await fetchExpenses()
        setShowEditModal(false)
        setSelectedExpense(null)
        resetForm()
        alert('Expense updated successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error || 'Failed to update expense'}`)
      }
    } catch (error) {
      console.error('Error updating expense:', error)
      alert('Failed to update expense')
    } finally {
      setEditingExpense(false)
    }
  }

  // Delete expense
  const deleteExpense = async (expense: Expense) => {
    const confirmed = confirm(`Are you sure you want to delete "${expense.title}"?`)
    if (!confirmed) return

    setDeletingExpense(true)
    try {
      const response = await fetch(`/api/expenses/${expense.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await fetchExpenses()
        alert('Expense deleted successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error || 'Failed to delete expense'}`)
      }
    } catch (error) {
      console.error('Error deleting expense:', error)
      alert('Failed to delete expense')
    } finally {
      setDeletingExpense(false)
    }
  }

  // Pay purchase invoice (full or partial)
  const payPurchaseInvoice = async () => {
    if (!selectedInvoice || !paymentData.amount) {
      alert('Payment amount is required!')
      return
    }

    const paymentAmount = parseFloat(paymentData.amount)
    if (paymentAmount <= 0 || paymentAmount > selectedInvoice.balanceAmount) {
      alert(`Payment amount must be between 0 and ${selectedInvoice.balanceAmount} (outstanding balance)`)
      return
    }

    setPayingInvoice(true)
    try {
      const response = await fetch(`/api/purchases/${selectedInvoice.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: paymentAmount,
          remarks: paymentData.remarks.trim() || null,
          date: new Date(paymentData.date).toISOString()
        })
      })

      if (response.ok) {
        await fetchPurchaseInvoices() // Refresh invoices list
        setShowPaymentModal(false)
        setSelectedInvoice(null)
        resetPaymentForm()
        alert('Payment recorded successfully!')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error || 'Failed to record payment'}`)
      }
    } catch (error) {
      console.error('Error recording payment:', error)
      alert('Failed to record payment')
    } finally {
      setPayingInvoice(false)
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      amount: '',
      category: '',
      description: '',
      date: new Date().toISOString().split('T')[0]
    })
  }

  const resetPaymentForm = () => {
    setPaymentData({
      amount: '',
      remarks: '',
      date: new Date().toISOString().split('T')[0]
    })
    setPaymentAmount('')
  }

  const openPaymentModal = (invoice: PurchaseInvoice) => {
    setSelectedInvoice(invoice)
    setPaymentData({
      amount: invoice.balanceAmount.toString(), // Default to full payment
      remarks: '',
      date: new Date().toISOString().split('T')[0]
    })
    setPaymentAmount(invoice.balanceAmount.toString())
    setShowPaymentModal(true)
  }

  // Print invoice function
  const printInvoice = (expense: Expense) => {
    // Extract invoice number from expense title
    const invoiceMatch = expense.title.match(/Payment for Invoice (.+)/)
    const invoiceNo = invoiceMatch ? invoiceMatch[1] : 'Unknown'
    
    // Extract supplier name from description
    const supplierMatch = expense.description?.match(/Payment to (.+?) for invoice/)
    const supplierName = supplierMatch ? supplierMatch[1] : 'Unknown Supplier'
    
    // Extract remaining amount info and determine payment status
    let paymentStatus = 'Completed'
    let remainingAmount = '0'
  
    // Check if this is a partial payment by looking for various indicators
    if (expense.description?.includes('Remaining: PKR')) {
      const remainingMatch = expense.description.match(/Remaining: PKR ([\d,]+\.?\d*)/)
      remainingAmount = remainingMatch ? remainingMatch[1] : '0'
      paymentStatus = 'Partial'
    } else if (expense.description?.includes('Partial Payment')) {
      paymentStatus = 'Partial'
      // Try to extract remaining amount from description
      const remainingMatch = expense.description.match(/([\d,]+\.?\d*)\s*remaining/i)
      remainingAmount = remainingMatch ? remainingMatch[1] : '0'
    } else if (expense.description?.includes('partial')) {
      paymentStatus = 'Partial'
      // Try to extract remaining amount from various patterns
      const patterns = [
        /remaining[:\s]*PKR\s*([\d,]+\.?\d*)/i,
        /balance[:\s]*PKR\s*([\d,]+\.?\d*)/i,
        /([\d,]+\.?\d*)\s*still\s*due/i,
        /([\d,]+\.?\d*)\s*pending/i
      ]
      for (const pattern of patterns) {
        const match = expense.description.match(pattern)
        if (match) {
          remainingAmount = match[1]
          break
        }
      }
    } else if (expense.description?.includes('Fully Paid') || expense.description?.includes('Full Payment')) {
      paymentStatus = 'Fully Paid'
      remainingAmount = '0'
    } else {
      // Default logic: if description mentions 'half' or contains remaining amount patterns
      if (expense.description?.includes('half')) {
        paymentStatus = 'Partial'
        // For 'half' payments, find the corresponding invoice to get actual remaining amount
        const invoiceMatch = expense.title.match(/Invoice ([^\s]+)/)
        if (invoiceMatch) {
          const invoiceNo = invoiceMatch[1]
          // Find the invoice in purchaseInvoices to get remaining amount
          const relatedInvoice = purchaseInvoices.find(inv => inv.invoiceNo === invoiceNo)
          if (relatedInvoice && relatedInvoice.balanceAmount > 0) {
            remainingAmount = relatedInvoice.balanceAmount.toLocaleString()
          } else if (relatedInvoice && relatedInvoice.balanceAmount === 0) {
            paymentStatus = 'Fully Paid'
            remainingAmount = '0'
          } else {
            // Fallback: try to estimate from description
            const totalMatch = expense.description.match(/total[:\s]*PKR\s*([\d,]+\.?\d*)/i)
            if (totalMatch) {
              const total = parseFloat(totalMatch[1].replace(/,/g, ''))
              const paid = parseFloat(String(expense.amount))
              remainingAmount = (total - paid).toLocaleString()
            } else {
              remainingAmount = '0' // Default to 0 if we can't determine
            }
          }
        } else {
          // Fallback if we can't extract invoice number
          remainingAmount = '0'
        }
      } else if (expense.description?.match(/remaining|balance/i)) {
        paymentStatus = 'Partial'
        // Extract remaining amount from patterns
        const patterns = [
          /remaining[:\s]*PKR\s*([\d,]+\.?\d*)/i,
          /balance[:\s]*PKR\s*([\d,]+\.?\d*)/i
        ]
        for (const pattern of patterns) {
          const match = expense.description.match(pattern)
          if (match) {
            remainingAmount = match[1]
            break
          }
        }
      } else {
        paymentStatus = 'Completed'
        remainingAmount = '0'
      }
    }
    
    // Create print content
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt - Invoice ${invoiceNo}</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
            .no-print { display: none !important; }
          }
          body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
          .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
          .detail-box { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
          .detail-title { font-weight: bold; color: #333; margin-bottom: 10px; }
          .amount-box { text-align: center; border: 2px solid #007bff; padding: 20px; margin: 20px 0; background-color: #f8f9fa; }
          .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666; }
          .status { padding: 5px 10px; border-radius: 15px; font-weight: bold; display: inline-block; }
          .status.paid { background-color: #d4edda; color: #155724; }
          .status.partial { background-color: #fff3cd; color: #856404; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Chugtai Medical Store</h1>
          <h2>Payment Receipt</h2>
          <p>Invoice: <strong>${invoiceNo}</strong></p>
          <p>Date: ${new Date(expense.date).toLocaleDateString()}</p>
        </div>
        
        <div class="invoice-details">
          <div class="detail-box">
            <div class="detail-title">Payment Details</div>
            <p><strong>Supplier:</strong> ${supplierName}</p>
            <p><strong>Invoice Number:</strong> ${invoiceNo}</p>
            <p><strong>Payment Date:</strong> ${new Date(expense.date).toLocaleDateString()}</p>
            <p><strong>Payment Status:</strong> <span class="status ${paymentStatus === 'Fully Paid' || paymentStatus === 'Completed' ? 'paid' : 'partial'}">${paymentStatus}</span></p>
          </div>
          
          <div class="detail-box">
            <div class="detail-title">Amount Information</div>
            <p><strong>Payment Amount:</strong> PKR ${expense.amount.toLocaleString()}</p>
            ${remainingAmount !== '0' ? `<p><strong>Remaining Balance:</strong> <span style="color: #dc3545;">PKR ${remainingAmount}</span></p>` : ''}
            <p><strong>Category:</strong> ${expense.category}</p>
          </div>
        </div>
        
        <div class="amount-box">
          <h3>Amount Paid</h3>
          <h2 style="color: #007bff; margin: 10px 0;">PKR ${expense.amount.toLocaleString()}</h2>
        </div>
        
        ${expense.description ? `
        <div style="border: 1px solid #ddd; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <div class="detail-title">Description</div>
          <p>${expense.description}</p>
        </div>
        ` : ''}
        
        <div class="footer">
          <p>Thank you for your business!</p>
          <p><em>This is a computer-generated receipt.</em></p>
          <p>Generated on: ${new Date().toLocaleString()}</p>
        </div>
        
        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() {
              window.close();
            }
          }
        </script>
      </body>
      </html>
    `
    
    // Open print window
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
    } else {
      alert('Please allow popups for printing functionality')
    }
  }

  const openEditModal = (expense: Expense) => {
    setSelectedExpense(expense)
    setFormData({
      title: expense.title,
      amount: expense.amount.toString(),
      category: expense.category || '',
      description: expense.description || '',
      date: new Date(expense.date).toISOString().split('T')[0]
    })
    setShowEditModal(true)
  }

  // Filter expenses
  const filteredExpenses = expenses.filter(expense => {
    const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (expense.description && expense.description.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesCategory = selectedCategory === '' || expense.category === selectedCategory
    
    let matchesDateRange = true
    if (selectedDateRange !== 'all') {
      const expenseDate = new Date(expense.date)
      const now = new Date()
      
      switch (selectedDateRange) {
        case 'today':
          matchesDateRange = expenseDate.toDateString() === now.toDateString()
          break
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          matchesDateRange = expenseDate >= weekAgo
          break
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          matchesDateRange = expenseDate >= monthAgo
          break
      }
    }
    
    return matchesSearch && matchesCategory && matchesDateRange
  })

  // Calculate total
  const totalExpenses = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading expenses...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <BanknotesIcon className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
              <p className="text-gray-600">Manage your business expenses</p>
            </div>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={() => window.location.reload()}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              title="Refresh Page"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh</span>
            </button>
            <button
              onClick={() => {
                resetForm()
                setShowAddModal(true)
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BanknotesIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Expenses</p>
              <p className="text-2xl font-bold text-gray-900">PKR {totalExpenses.toLocaleString()}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CalendarIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-2xl font-bold text-gray-900">
                {filteredExpenses.filter(e => {
                  const expenseDate = new Date(e.date)
                  const now = new Date()
                  return expenseDate.getMonth() === now.getMonth() && 
                         expenseDate.getFullYear() === now.getFullYear()
                }).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <FunnelIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Categories</p>
              <p className="text-2xl font-bold text-gray-900">
                {[...new Set(expenses.map(e => e.category).filter(Boolean))].length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          
          <select
            value={selectedDateRange}
            onChange={(e) => setSelectedDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          
          <div className="text-sm text-gray-600 flex items-center">
            Showing {filteredExpenses.length} of {expenses.length} expenses
          </div>
        </div>
      </div>

      {/* Expenses/Purchase Invoices Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {selectedCategory === 'Purchase Invoices' ? (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remaining</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {selectedCategory === 'Purchase Invoices' ? (
                loadingInvoices ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center">
                      <div className="flex justify-center items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Loading purchase invoices...
                      </div>
                    </td>
                  </tr>
                ) : purchaseInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                      No outstanding purchase invoices found
                    </td>
                  </tr>
                ) : (
                  purchaseInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{invoice.invoiceNo}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{invoice.supplier?.name || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">PKR {invoice.totalAmount.toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">PKR {invoice.paidAmount.toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-red-600">PKR {invoice.balanceAmount.toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          invoice.paymentStatus === 'PAID' ? 'bg-green-100 text-green-800' :
                          invoice.paymentStatus === 'PARTIAL' ? 'bg-yellow-100 text-yellow-800' :
                          invoice.paymentStatus === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {invoice.paymentStatus || 'PENDING'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(invoice.date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => openPaymentModal(invoice)}
                            disabled={payingInvoice}
                            className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 disabled:opacity-50"
                          >
                            Pay Now
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )
              ) : (
                filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{expense.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">PKR {expense.amount.toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {expense.category ? (
                        <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                          {expense.category}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(expense.date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {expense.description || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {(() => {
                          // Extract remaining amount from description for Purchase Invoices
                          if (expense.category === 'Purchase Invoices' && expense.description) {
                            // Check for "done" (fully paid)
                            if (expense.description.includes('. done')) {
                              return (
                                <span className="text-green-600 font-medium bg-green-100 px-2 py-1 rounded-full text-xs">
                                  ✓ Done
                                </span>
                              )
                            }
                            // Check for "Fully Paid" pattern
                            else if (expense.description.includes('(Fully Paid)') || expense.description.includes('Fully Paid')) {
                              return (
                                <span className="text-green-600 font-medium bg-green-100 px-2 py-1 rounded-full text-xs">
                                  ✓ Done
                                </span>
                              )
                            }
                            // Check for remaining amount pattern
                            else if (expense.description.includes('Remaining: PKR')) {
                              const remainingMatch = expense.description.match(/Remaining: PKR ([\d,]+)/)
                              if (remainingMatch) {
                                return (
                                  <span className="text-red-600 font-medium">
                                    PKR {remainingMatch[1]}
                                  </span>
                                )
                              }
                            }
                            // Check for "half" (partial payment) - we need to calculate remaining from invoice
                            else if (expense.description.includes('. half')) {
                              // For "half" payments, we need to find the corresponding invoice to calculate remaining
                              // Extract invoice number from title
                              const invoiceMatch = expense.title.match(/Invoice ([^\s]+)/)
                              if (invoiceMatch) {
                                const invoiceNo = invoiceMatch[1]
                                // Find the invoice in purchaseInvoices to get remaining amount
                                const relatedInvoice = purchaseInvoices.find(inv => inv.invoiceNo === invoiceNo)
                                if (relatedInvoice && relatedInvoice.balanceAmount > 0) {
                                  return (
                                    <span className="text-red-600 font-medium">
                                      PKR {relatedInvoice.balanceAmount.toLocaleString()}
                                    </span>
                                  )
                                } else if (relatedInvoice && relatedInvoice.balanceAmount === 0) {
                                  return (
                                    <span className="text-green-600 font-medium bg-green-100 px-2 py-1 rounded-full text-xs">
                                      ✓ Done
                                    </span>
                                  )
                                }
                              }
                              // Fallback for partial payments
                              return (
                                <span className="text-yellow-600 font-medium">
                                  Partial
                                </span>
                              )
                            }
                          }
                          return <span className="text-gray-400">-</span>
                        })()
                        }
                      </div>
                    </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex space-x-2">
                      {expense.category === 'Purchase Invoices' && (
                        <button
                          onClick={() => printInvoice(expense)}
                          className="text-green-600 hover:text-green-900"
                          title="Print Invoice"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zM7 21h10a2 2 0 002-2v-4a2 2 0 00-2-2H7a2 2 0 00-2 2v4a2 2 0 002 2z" />
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={() => openEditModal(expense)}
                        disabled={editingExpense || deletingExpense}
                        className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteExpense(expense)}
                        disabled={editingExpense || deletingExpense}
                        className="text-red-600 hover:text-red-900 disabled:opacity-50"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          
          {filteredExpenses.length === 0 && (
            <div className="text-center py-12">
              <BanknotesIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No expenses found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {expenses.length === 0 
                  ? "Get started by adding your first expense."
                  : "Try adjusting your search or filter criteria."
                }
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Add New Expense</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Office rent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (PKR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0.00"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Optional description..."
                />
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={addExpense}
                disabled={addingExpense}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded-lg flex items-center justify-center"
              >
                {addingExpense ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Adding...
                  </>
                ) : (
                  'Add Expense'
                )}
              </button>
              <button
                onClick={() => setShowAddModal(false)}
                disabled={addingExpense}
                className="flex-1 bg-gray-300 hover:bg-gray-400 disabled:opacity-50 text-gray-700 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Expense Modal */}
      {showEditModal && selectedExpense && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Edit Expense</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Office rent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (PKR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0.00"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Optional description..."
                />
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={editExpense}
                disabled={editingExpense}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded-lg flex items-center justify-center"
              >
                {editingExpense ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </>
                ) : (
                  'Update Expense'
                )}
              </button>
              <button
                onClick={() => setShowEditModal(false)}
                disabled={editingExpense}
                className="flex-1 bg-gray-300 hover:bg-gray-400 disabled:opacity-50 text-gray-700 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal for Purchase Invoices */}
      {showPaymentModal && selectedInvoice && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Pay Invoice</h3>
                <button
                  onClick={() => {
                    setShowPaymentModal(false)
                    setSelectedInvoice(null)
                    resetPaymentForm()
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="text-sm">
                  <p><strong>Invoice:</strong> {selectedInvoice.invoiceNo}</p>
                  <p><strong>Supplier:</strong> {selectedInvoice.supplier?.name || 'N/A'}</p>
                  <p><strong>Total Amount:</strong> PKR {selectedInvoice.totalAmount.toLocaleString()}</p>
                  <p><strong>Paid Amount:</strong> PKR {selectedInvoice.paidAmount.toLocaleString()}</p>
                  <p><strong>Outstanding Balance:</strong> PKR {selectedInvoice.balanceAmount.toLocaleString()}</p>
                </div>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={selectedInvoice.balanceAmount}
                  value={paymentData.amount}
                  onChange={(e) => {
                    const amount = e.target.value
                    setPaymentData({...paymentData, amount})
                    setPaymentAmount(amount)
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter payment amount"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Maximum: PKR {selectedInvoice.balanceAmount.toLocaleString()}
                </p>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={paymentData.date}
                  onChange={(e) => setPaymentData({...paymentData, date: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks (Optional)</label>
                <textarea
                  value={paymentData.remarks}
                  onChange={(e) => setPaymentData({...paymentData, remarks: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Add payment remarks..."
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={payPurchaseInvoice}
                disabled={payingInvoice || !paymentData.amount}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {payingInvoice && (
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                )}
                {payingInvoice ? 'Processing...' : 'Record Payment'}
              </button>
              <button
                onClick={() => {
                  setShowPaymentModal(false)
                  setSelectedInvoice(null)
                  resetPaymentForm()
                }}
                disabled={payingInvoice}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
