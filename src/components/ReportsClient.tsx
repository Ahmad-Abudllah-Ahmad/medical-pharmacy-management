'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  ChartBarIcon, 
  TruckIcon, 
  BuildingStorefrontIcon, 
  ClockIcon, 
  UserGroupIcon,
  PrinterIcon,
  ShoppingCartIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  DocumentChartBarIcon
} from '@heroicons/react/24/outline'
import {
  demoSalesData,
  demoPurchaseData,
  demoStockData,
  demoExpiryData,
  demoCustomerData,
  demoSupplierData,
  demoExpenseData
} from './ReportsDemoData'
import {
  SVGLineChart,
  SVGBarChart,
  SVGHorizontalBarChart,
  SVGDonutChart,
  SVGDualBarChart
} from './ReportsCharts'

// Type definitions for report data
interface SalesData {
  periods?: {
    daily?: { sales: number; transactions: number }
    weekly?: { sales: number; transactions: number }
    monthly?: { sales: number; transactions: number }
  }
  fixedPeriods?: {
    daily?: { sales: number; transactions: number }
    weekly?: { sales: number; transactions: number }
    monthly?: { sales: number; transactions: number }
  }
  summary?: {
    totalTransactions: number
  }
  topProducts?: Array<{
    name: string
    quantity: number
    revenue: number
  }>
}

interface PurchaseData {
  summary?: {
    totalPurchases: number
    totalAmount: number
    totalItems: number
    averageOrderValue: number
  }
  periods?: {
    daily?: { purchases: number; amount: number }
    weekly?: { purchases: number; amount: number }
    monthly?: { purchases: number; amount: number }
  }
  topSuppliers?: Array<{
    name: string
    totalPurchases: number
    totalAmount: number
    totalItems: number
  }>
  topMedicines?: Array<{
    medicineName: string
    supplierName: string
    quantity: number
    rate: number
    totalAmount: number
    purchaseDate: string
    invoiceNo: string
  }>
}

interface StockData {
  summary?: {
    totalMedicines: number
    totalStock: number
    totalValue: number
    lowStockItems: number
    outOfStockItems: number
  }
  lowStockMedicines?: Array<{
    name: string
    currentStock: number
    minStock: number
    value: number
    status: string
  }>
  outOfStockMedicines?: Array<{
    name: string
    currentStock: number
    minStock: number
    value: number
    status: string
  }>
  medicines?: Array<{
    name: string
    currentStock: number
    minStock: number
    value: number
    status: string
  }>
}

interface ExpiryData {
  summary?: {
    totalExpiring: number
    expiredItems: number
    expiredCount: number
    criticalCount: number
    warningCount: number
    sixtyDayCount: number // New 60-day category count
    totalValue: number
    totalAtRiskValue: number
    totalSixtyDayValue: number // New 60-day category value
  }
  categories?: {
    expired: Array<{
      name: string
      batchNumber: string
      expiryDate: string
      daysLeft: number
      quantity: number
      value: number
    }>
    critical: Array<{
      name: string
      batchNumber: string
      expiryDate: string
      daysLeft: number
      quantity: number
      value: number
    }>
    warning: Array<{
      name: string
      batchNumber: string
      expiryDate: string
      daysLeft: number
      quantity: number
      value: number
    }>
    sixtyDay: Array<{ // New 60-day category
      name: string
      batchNumber: string
      expiryDate: string
      daysLeft: number
      quantity: number
      value: number
    }>
  }
  medicines?: Array<{
    name: string
    batchNumber: string
    expiryDate: string
    daysLeft: number
    quantity: number
    value: number
  }>
}

interface CustomerData {
  summary?: {
    totalCustomers: number
    activeCustomers: number
    totalSales: number
    totalRevenue: number
    averageOrderValue: number
    averageCustomerValue: number
    newCustomers: number
  }
  customers?: Array<{
    name: string
    totalPurchases: number
    totalAmount: number
    lastVisit: string
  }>
  topCustomers?: Array<{
    id: string
    name: string
    phone: string
    email?: string
    address?: string
    tier: string
    totalPurchases: number
    totalAmount: number
    totalItems: number
    averageOrderValue: number
    lastPurchase: string
    daysSinceLastPurchase: number
    registrationDate: string
    discountTier?: string
  }>
  tierSummary?: Array<{
    tier: string
    count: number
    totalRevenue: number
    averageSpent: number
  }>
}

interface SupplierData {
  summary?: {
    totalSuppliers: number
    activeSuppliers: number
    totalPurchases: number
    totalAmount: number
    totalPurchaseAmount: number
    currentStockValue: number
  }
  suppliers?: Array<{
    name: string
    totalPurchases: number
    totalAmount: number
    lastPurchase: string
  }>
  topByRevenue?: Array<{
    id: string
    name: string
    contact: string
    email?: string
    address?: string
    totalOrders: number
    totalAmount: number
    totalItems: number
    averageOrderValue: number
    lastPurchase: string
    daysSinceLastPurchase: number
    currentStockValue: number
    performanceScore: number
    performanceRating: string
  }>
  topByOrders?: Array<{
    id: string
    name: string
    contact: string
    totalOrders: number
    totalAmount: number
    performanceRating: string
  }>
  topByPerformance?: Array<{
    id: string
    name: string
    contact: string
    totalOrders: number
    totalAmount: number
    performanceRating: string
  }>
}

interface ExpenseData {
  summary: {
    totalExpenses: number
    paidAmount: number
    totalCategories: number
    averageExpense: number
  }
  categoryBreakdown: Array<{
    category: string
    totalAmount: number
    count: number
    percentage: number
  }>
  expenses: Array<{
    id: string
    title: string
    type: string
    description: string
    amount: number
    date: string
    paymentStatus: string
    remainingAmount: number
  }>
  monthlyTrends: Array<{
    month: string
    totalExpenses: number
    totalAmount: number
  }>
  paymentStatus?: {
    paid: { count: number; amount: number }
    pending: { count: number; amount: number }
    partial: { count: number; amount: number; remaining: number }
  }
}

// Report types configuration
const reportTypes = [
  {
    id: 'sales',
    name: 'Sales Report',
    description: 'Daily, weekly, monthly sales analysis',
    icon: ShoppingCartIcon,
    color: 'bg-green-50 text-green-600'
  },
  {
    id: 'purchase',
    name: 'Purchase Report',
    description: 'Supplier purchase history and analysis',
    icon: TruckIcon,
    color: 'bg-blue-50 text-blue-600'
  },
  {
    id: 'stock',
    name: 'Stock Report',
    description: 'Current inventory levels and valuation',
    icon: BuildingStorefrontIcon,
    color: 'bg-purple-50 text-purple-600'
  },
  {
    id: 'expiry',
    name: 'Expiry Report',
    description: 'Medicines approaching expiration',
    icon: ClockIcon,
    color: 'bg-red-50 text-red-600'
  },
  {
    id: 'customer',
    name: 'Customer Report',
    description: 'Customer purchase patterns and loyalty',
    icon: UserGroupIcon,
    color: 'bg-indigo-50 text-indigo-600'
  },
  {
    id: 'supplier',
    name: 'Supplier Report',
    description: 'Supplier performance and payments',
    icon: BuildingStorefrontIcon,
    color: 'bg-orange-50 text-orange-600'
  },
  {
    id: 'expense',
    name: 'Expense Report',
    description: 'Expense tracking and payment analysis',
    icon: CurrencyDollarIcon,
    color: 'bg-yellow-50 text-yellow-600'
  }
]

const dateRangeOptions = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' }
]

export default function ReportsClient() {
  const [mounted, setMounted] = useState(false)
  const [selectedReport, setSelectedReport] = useState('sales')
  const [dateRange, setDateRange] = useState('month')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [exportFormat, setExportFormat] = useState('pdf')
  
  const [useDemoData, setUseDemoData] = useState(true)
  
  // Real data states
  const [salesDataState, setSalesDataState] = useState<SalesData | null>(null)
  const [purchaseDataState, setPurchaseDataState] = useState<PurchaseData | null>(null)
  const [stockDataState, setStockDataState] = useState<StockData | null>(null)
  const [expiryDataState, setExpiryDataState] = useState<ExpiryData | null>(null)
  const [customerDataState, setCustomerDataState] = useState<CustomerData | null>(null)
  const [supplierDataState, setSupplierDataState] = useState<SupplierData | null>(null)
  const [expenseDataState, setExpenseDataState] = useState<ExpenseData | null>(null)

  const salesData = useDemoData ? (demoSalesData as any) : salesDataState
  const purchaseData = useDemoData ? (demoPurchaseData as any) : purchaseDataState
  const stockData = useDemoData ? (demoStockData as any) : stockDataState
  const expiryData = useDemoData ? (demoExpiryData as any) : expiryDataState
  const customerData = useDemoData ? (demoCustomerData as any) : customerDataState
  const supplierData = useDemoData ? (demoSupplierData as any) : supplierDataState
  const expenseData = useDemoData ? (demoExpenseData as any) : expenseDataState

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)


  // Initialize dates after component mounts to avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    setStartDate(thirtyDaysAgo.toISOString().split('T')[0])
    setEndDate(now.toISOString().split('T')[0])
  }, [])

  // Generic data fetching function
  const fetchReportData = useCallback(async (reportType: string) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams({
        dateRange,
        ...(startDate && { startDate }),
        ...(endDate && { endDate })
      })
      
      console.log(`Fetching ${reportType} data with params:`, params.toString())
      const response = await fetch(`/api/reports/${reportType}?${params}`)
      
      if (response.ok) {
        const data = await response.json()
        console.log(`${reportType} API Response:`, data)
        if (data.success) {
          // Set the appropriate data based on report type
          switch (reportType) {
            case 'sales':
              setSalesDataState(data.data)
              break
            case 'purchase':
              setPurchaseDataState(data.data)
              break
            case 'stock':
              setStockDataState(data.data)
              break
            case 'expiry':
              setExpiryDataState(data.data)
              break
            case 'customer':
              setCustomerDataState(data.data)
              break
            case 'supplier':
              setSupplierDataState(data.data)
              break
            case 'expense':
              setExpenseDataState(data.data)
              break
          }
          console.log(`${reportType} data fetched successfully:`, data.data)
        } else {
          console.error(`${reportType} API returned error:`, data.error)
          setError(data.error || `Failed to fetch ${reportType} data`)
        }
      } else {
        const errorText = await response.text()
        console.error(`${reportType} HTTP Error:`, response.status, errorText)
        setError(`HTTP ${response.status}: Failed to fetch ${reportType} data`)
      }
    } catch (error) {
      console.error(`Network error fetching ${reportType} data:`, error)
      setError(`Network error: Unable to fetch ${reportType} data`)
    } finally {
      setLoading(false)
    }
  }, [dateRange, startDate, endDate])

  // Fetch data when component mounts or filters change
  useEffect(() => {
    if (mounted && selectedReport === 'sales' && startDate && endDate) {
      fetchReportData(selectedReport)
    }
  }, [mounted, selectedReport, fetchReportData, startDate, endDate])

  // Generate report based on selected type
  const generateReport = () => {
    fetchReportData(selectedReport)
  }

  // Get current report data based on selected type
  const getCurrentReportData = () => {
    switch (selectedReport) {
      case 'sales': return salesData
      case 'purchase': return purchaseData
      case 'stock': return stockData
      case 'expiry': return expiryData
      case 'customer': return customerData
      case 'supplier': return supplierData
      case 'expense': return expenseData
      default: return null
    }
  }

  const showPrintPreview = () => {
    const currentData = getCurrentReportData()
    if (!currentData) return

    const reportTitle = reportTypes.find(r => r.id === selectedReport)?.name || 'Report'
    const printContent = generatePrintContent(reportTitle, currentData)
    
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      
      // Show preview first, then allow printing
      setTimeout(() => {
        const shouldPrint = confirm('Do you want to print this report?')
        if (shouldPrint) {
          printWindow.print()
        }
        printWindow.close()
      }, 500)
    }
  }

  const generatePrintContent = (title: string, data: any) => {
    const currentDate = new Date().toLocaleDateString()
    
    if (selectedReport === 'sales') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-title { font-weight: bold; color: #666; font-size: 14px; }
            .summary-value { font-size: 24px; font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .print-date { text-align: right; margin-bottom: 20px; color: #666; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Chugtai Medical Store</h1>
            <h2>${title}</h2>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Daily Sales</div>
              <div class="summary-value">PKR ${data.periods?.daily?.sales?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Weekly Sales</div>
              <div class="summary-value">PKR ${data.periods?.weekly?.sales?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Monthly Sales</div>
              <div class="summary-value">PKR ${data.periods?.monthly?.sales?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Transactions</div>
              <div class="summary-value">${data.summary?.totalTransactions || 0}</div>
            </div>
          </div>

          <h3>Top Selling Products</h3>
          <table>
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Quantity Sold</th>
                <th>Total Price (PKR)</th>
              </tr>
            </thead>
            <tbody>
              ${data.topProducts?.map(product => `
                <tr>
                  <td>${product.name}</td>
                  <td>${product.quantity}</td>
                  <td>PKR ${product.revenue.toLocaleString()}</td>
                </tr>
              `).join('') || '<tr><td colspan="3">No data available</td></tr>'}
            </tbody>
          </table>
        </body>
        </html>
      `
    }
    
    if (selectedReport === 'purchase') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-title { font-weight: bold; color: #666; font-size: 14px; }
            .summary-value { font-size: 24px; font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .print-date { text-align: right; margin-bottom: 20px; color: #666; }
            .period-section { margin-bottom: 30px; }
            .period-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; text-align: center; }
            .period-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Chugtai Medical Store</h1>
            <h2>${title}</h2>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Total Purchases</div>
              <div class="summary-value">${data.summary?.totalPurchases || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Amount</div>
              <div class="summary-value">PKR ${data.summary?.totalAmount?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Items</div>
              <div class="summary-value">${data.summary?.totalItems?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Average Order Value</div>
              <div class="summary-value">PKR ${data.summary?.averageOrderValue?.toLocaleString() || '0'}</div>
            </div>
          </div>

          <div class="period-section">
            <h3>Period Breakdown</h3>
            <div class="period-grid">
              <div class="period-card">
                <div class="summary-title">Today</div>
                <div class="summary-value">${data.periods?.daily?.purchases || 0}</div>
                <div style="font-size: 12px; color: #666;">PKR ${data.periods?.daily?.amount?.toLocaleString() || '0'}</div>
              </div>
              <div class="period-card">
                <div class="summary-title">This Week</div>
                <div class="summary-value">${data.periods?.weekly?.purchases || 0}</div>
                <div style="font-size: 12px; color: #666;">PKR ${data.periods?.weekly?.amount?.toLocaleString() || '0'}</div>
              </div>
              <div class="period-card">
                <div class="summary-title">This Month</div>
                <div class="summary-value">${data.periods?.monthly?.purchases || 0}</div>
                <div style="font-size: 12px; color: #666;">PKR ${data.periods?.monthly?.amount?.toLocaleString() || '0'}</div>
              </div>
            </div>
          </div>

          <h3>Top Suppliers</h3>
          <table>
            <thead>
              <tr>
                <th>Supplier Name</th>
                <th>Purchases</th>
                <th>Total Amount (PKR)</th>
                <th>Items</th>
              </tr>
            </thead>
            <tbody>
              ${data.topSuppliers?.map(supplier => `
                <tr>
                  <td>${supplier.name}</td>
                  <td>${supplier.totalPurchases}</td>
                  <td>PKR ${supplier.totalAmount.toLocaleString()}</td>
                  <td>${supplier.totalItems}</td>
                </tr>
              `).join('') || '<tr><td colspan="4">No data available</td></tr>'}
            </tbody>
          </table>

          <div class="section">
            <h3>Recent Medicine Purchases</h3>
            <p style="margin-bottom: 15px; color: #666; font-size: 14px;">Individual purchase entries sorted by date</p>
            <table class="data-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Supplier</th>
                  <th>Quantity</th>
                  <th>Rate</th>
                  <th>Total Amount</th>
                  <th>Purchase Date</th>
                  <th>Invoice</th>
                </tr>
              </thead>
              <tbody>
                ${data.topMedicines?.map((purchase: any) => `
                  <tr>
                    <td>${purchase.medicineName}</td>
                    <td>${purchase.supplierName}</td>
                    <td>${purchase.quantity}</td>
                    <td>PKR ${purchase.rate.toLocaleString()}</td>
                    <td>PKR ${purchase.totalAmount.toLocaleString()}</td>
                    <td>
                      ${new Date(purchase.purchaseDate).toLocaleDateString('en-GB')}<br/>
                      <small>${new Date(purchase.purchaseDate).toLocaleTimeString('en-GB', { hour12: false })}</small>
                    </td>
                    <td>${purchase.invoiceNo}</td>
                  </tr>
                `).join('') || '<tr><td colspan="7">No data available</td></tr>'}
              </tbody>
            </table>
          </div>
        </body>
        </html>
      `
    }

    if (selectedReport === 'stock') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-title { font-weight: bold; color: #666; font-size: 14px; }
            .summary-value { font-size: 24px; font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .print-date { text-align: right; margin-bottom: 20px; color: #666; }
            .section { margin-bottom: 30px; }
            .status-badge { padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; }
            .status-low { background-color: #fee2e2; color: #dc2626; }
            .status-out { background-color: #fef2f2; color: #b91c1c; }
            .status-in { background-color: #dcfce7; color: #16a34a; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Chugtai Medical Store</h1>
            <h2>${title}</h2>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Total Medicines</div>
              <div class="summary-value">${data.summary?.totalMedicines || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Stock</div>
              <div class="summary-value">${data.summary?.totalStock?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Value</div>
              <div class="summary-value">PKR ${data.summary?.totalValue?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Low Stock Items</div>
              <div class="summary-value">${data.summary?.lowStockItems || 0}</div>
            </div>
          </div>

          <div class="section">
            <h3>Stock Alert (Low Stock & Out of Stock)</h3>
            <table>
              <thead>
                <tr>
                  <th>Medicine Name</th>
                  <th>Company</th>
                  <th>Stock Quantity</th>
                  <th>Stock Value</th>
                  <th>Unit Price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${[...(data.lowStockMedicines || []), ...(data.outOfStockMedicines || [])].map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.company}</td>
                    <td>${medicine.totalQuantity}</td>
                    <td>PKR ${medicine.totalValue?.toLocaleString() || '0'}</td>
                    <td>PKR ${medicine.latestBatch?.purchasePrice?.toLocaleString() || 'N/A'}</td>
                    <td><span class="status-badge ${medicine.status === 'OUT_OF_STOCK' ? 'status-out' : 'status-low'}">${medicine.status.replace('_', ' ')}</span></td>
                  </tr>
                `).join('') || '<tr><td colspan="6">No stock alert items</td></tr>'}
              </tbody>
            </table>
          </div>

          <div class="section">
            <h3>High Value Stock</h3>
            <table>
              <thead>
                <tr>
                  <th>Medicine Name</th>
                  <th>Company</th>
                  <th>Stock Quantity</th>
                  <th>Stock Value</th>
                  <th>Unit Price</th>
                </tr>
              </thead>
              <tbody>
                ${data.highValueStock?.map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.company}</td>
                    <td>${medicine.totalQuantity}</td>
                    <td>PKR ${medicine.totalValue.toLocaleString()}</td>
                    <td>PKR ${medicine.latestBatch?.purchasePrice?.toLocaleString() || 'N/A'}</td>
                  </tr>
                `).join('') || '<tr><td colspan="5">No high value stock data</td></tr>'}
              </tbody>
            </table>
          </div>
        </body>
        </html>
      `
    }

    if (selectedReport === 'expiry') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-title { font-weight: bold; color: #666; font-size: 14px; }
            .summary-value { font-size: 24px; font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .print-date { text-align: right; margin-bottom: 20px; color: #666; }
            .section-title { font-size: 18px; font-weight: bold; margin: 30px 0 15px 0; color: #333; }
            .expired { color: #dc2626; }
            .critical { color: #ea580c; }
            .warning { color: #ca8a04; }
            .sixty-day { color: #2563eb; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Chugtai Medical Store</h1>
            <h2>${title}</h2>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Expired</div>
              <div class="summary-value expired">${data.summary?.expiredCount || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Critical (≤7 days)</div>
              <div class="summary-value critical">${data.summary?.criticalCount || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Warning (≤30 days)</div>
              <div class="summary-value warning">${data.summary?.warningCount || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Within 60 days</div>
              <div class="summary-value" style="color: #2563eb;">${data.summary?.sixtyDayCount || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">At Risk Value</div>
              <div class="summary-value">PKR ${data.summary?.totalAtRiskValue?.toLocaleString() || '0'}</div>
            </div>
          </div>

          ${data.categories?.expired && data.categories.expired.length > 0 ? `
            <div class="section-title expired">Expired Medicines</div>
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Company</th>
                  <th>Batch No</th>
                  <th>Quantity</th>
                  <th>Expiry Date</th>
                  <th>Days Overdue</th>
                  <th>Value (PKR)</th>
                </tr>
              </thead>
              <tbody>
                ${data.categories.expired.map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.company}</td>
                    <td>${medicine.batchNumber}</td>
                    <td>${medicine.quantity}</td>
                    <td>${new Date(medicine.expiryDate).toLocaleDateString()}</td>
                    <td class="expired">${medicine.daysOverdue} days</td>
                    <td>PKR ${medicine.value.toLocaleString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${data.categories?.critical && data.categories.critical.length > 0 ? `
            <div class="section-title critical">Critical Medicines (≤7 days)</div>
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Company</th>
                  <th>Batch No</th>
                  <th>Quantity</th>
                  <th>Expiry Date</th>
                  <th>Days Left</th>
                  <th>Value (PKR)</th>
                </tr>
              </thead>
              <tbody>
                ${data.categories.critical.map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.company}</td>
                    <td>${medicine.batchNumber}</td>
                    <td>${medicine.quantity}</td>
                    <td>${new Date(medicine.expiryDate).toLocaleDateString()}</td>
                    <td class="critical">${medicine.daysLeft} days</td>
                    <td>PKR ${medicine.value.toLocaleString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${data.categories?.warning && data.categories.warning.length > 0 ? `
            <div class="section-title warning">Warning Medicines (8-30 days)</div>
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Company</th>
                  <th>Batch No</th>
                  <th>Quantity</th>
                  <th>Expiry Date</th>
                  <th>Days Left</th>
                  <th>Value (PKR)</th>
                </tr>
              </thead>
              <tbody>
                ${data.categories.warning.map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.company}</td>
                    <td>${medicine.batchNumber}</td>
                    <td>${medicine.quantity}</td>
                    <td>${new Date(medicine.expiryDate).toLocaleDateString()}</td>
                    <td class="warning">${medicine.daysLeft} days</td>
                    <td>PKR ${medicine.value.toLocaleString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${data.categories?.sixtyDay && data.categories.sixtyDay.length > 0 ? `
            <div class="section-title sixty-day">Within 60 Days (31-60 days)</div>
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Company</th>
                  <th>Batch No</th>
                  <th>Quantity</th>
                  <th>Expiry Date</th>
                  <th>Days Left</th>
                  <th>Value (PKR)</th>
                </tr>
              </thead>
              <tbody>
                ${data.categories.sixtyDay.map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.company}</td>
                    <td>${medicine.batchNumber}</td>
                    <td>${medicine.quantity}</td>
                    <td>${new Date(medicine.expiryDate).toLocaleDateString()}</td>
                    <td class="sixty-day">${medicine.daysLeft} days</td>
                    <td>PKR ${medicine.value.toLocaleString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}
        </body>
        </html>
      `
    }

    if (selectedReport === 'customer') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-title { font-weight: bold; color: #666; font-size: 14px; }
            .summary-value { font-size: 24px; font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .print-date { text-align: right; margin-bottom: 20px; color: #666; }
            .section-title { font-size: 18px; font-weight: bold; margin: 30px 0 15px 0; color: #333; }
            .tier-badge { padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; }
            .tier-regular { background-color: #dbeafe; color: #1e40af; }
            .tier-gold { background-color: #fef3c7; color: #d97706; }
            .tier-vip { background-color: #e9d5ff; color: #7c3aed; }
            .tier-platinum { background-color: #f3f4f6; color: #374151; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Chugtai Medical Store</h1>
            <h2>${title}</h2>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Total Customers</div>
              <div class="summary-value">${data.summary?.totalCustomers || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Active Customers</div>
              <div class="summary-value">${data.summary?.activeCustomers || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Revenue</div>
              <div class="summary-value">PKR ${data.summary?.totalRevenue?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Avg Customer Value</div>
              <div class="summary-value">PKR ${data.summary?.averageCustomerValue?.toLocaleString() || '0'}</div>
            </div>
          </div>

          <div class="section-title">Customer Details</div>
          <table>
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Contact</th>
                <th>Total Purchases</th>
                <th>Total Amount</th>
                <th>Last Visit</th>
                <th>Discount Tier</th>
              </tr>
            </thead>
            <tbody>
              ${data.topCustomers?.slice(0, 50).map(customer => `
                <tr>
                  <td>${customer.name}</td>
                  <td>${customer.phone}</td>
                  <td>${customer.totalPurchases || 0}</td>
                  <td>PKR ${customer.totalAmount?.toLocaleString() || '0'}</td>
                  <td>${customer.lastPurchase ? new Date(customer.lastPurchase).toLocaleDateString() : 'N/A'}</td>
                  <td><span class="tier-badge tier-${(customer.tier || 'REGULAR').toLowerCase()}">${customer.tier || 'REGULAR'}</span></td>
                </tr>
              `).join('') || '<tr><td colspan="6">No customer data available</td></tr>'}
            </tbody>
          </table>
        </body>
        </html>
      `
    }

    if (selectedReport === 'supplier') {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-title { font-weight: bold; color: #666; font-size: 14px; }
            .summary-value { font-size: 24px; font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .print-date { text-align: right; margin-bottom: 20px; color: #666; }
            .section-title { font-size: 18px; font-weight: bold; margin: 30px 0 15px 0; color: #333; }
            .performance-badge { padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; }
            .performance-excellent { background-color: #dcfce7; color: #16a34a; }
            .performance-good { background-color: #dbeafe; color: #2563eb; }
            .performance-average { background-color: #fef3c7; color: #d97706; }
            .performance-poor { background-color: #fee2e2; color: #dc2626; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Chugtai Medical Store</h1>
            <h2>${title}</h2>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Total Suppliers</div>
              <div class="summary-value">${data.summary?.totalSuppliers || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Active Suppliers</div>
              <div class="summary-value">${data.summary?.activeSuppliers || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Purchase Amount</div>
              <div class="summary-value">PKR ${data.summary?.totalPurchaseAmount?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Stock Value</div>
              <div class="summary-value">PKR ${data.summary?.currentStockValue?.toLocaleString() || '0'}</div>
            </div>
          </div>

          <div class="section-title">Supplier Details</div>
          <table>
            <thead>
              <tr>
                <th>Supplier Name</th>
                <th>Contact</th>
                <th>Total Orders</th>
                <th>Total Amount</th>
                <th>Last Purchase</th>
                <th>Performance</th>
              </tr>
            </thead>
            <tbody>
              ${data.topByRevenue?.slice(0, 50).map(supplier => `
                <tr>
                  <td>${supplier.name}</td>
                  <td>${supplier.contact}</td>
                  <td>${supplier.totalOrders || 0}</td>
                  <td>PKR ${supplier.totalAmount?.toLocaleString() || '0'}</td>
                  <td>${supplier.lastPurchase ? new Date(supplier.lastPurchase).toLocaleDateString() : 'N/A'}</td>
                  <td><span class="performance-badge performance-${(supplier.performanceRating || 'N/A').toLowerCase()}">${supplier.performanceRating || 'N/A'}</span></td>
                </tr>
              `).join('') || '<tr><td colspan="6">No supplier data available</td></tr>'}
            </tbody>
          </table>
        </body>
        </html>
      `
    }
  
    if (selectedReport === 'expense') {
      // Calculate total remaining amount from all expenses
      const totalRemainingAmount = data.expenses?.reduce((sum, expense) => {
        return sum + (expense.remainingAmount || 0)
      }, 0) || 0
      
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 20px;
              color: #000;
            }
            .header { 
              text-align: center; 
              margin-bottom: 30px;
              border-bottom: 2px solid #333;
              padding-bottom: 10px;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            .report-title {
              font-size: 18px;
              margin-bottom: 10px;
            }
            .print-date { 
              text-align: right; 
              margin-bottom: 20px; 
              color: #666;
              font-size: 12px;
            }
            .summary { 
              display: grid; 
              grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); 
              gap: 20px; 
              margin-bottom: 30px; 
            }
            .summary-card { 
              border: 1px solid #ddd; 
              padding: 15px; 
              border-radius: 5px;
              text-align: center;
            }
            .summary-title { 
              font-weight: bold; 
              color: #666; 
              font-size: 14px;
              margin-bottom: 5px;
            }
            .summary-value { 
              font-size: 20px; 
              font-weight: bold; 
              color: #333; 
            }
            .remaining-highlight {
              color: #dc3545;
              background-color: #f8d7da;
              border-color: #f5c6cb;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 20px;
            }
            th, td { 
              border: 1px solid #ddd; 
              padding: 12px; 
              text-align: left; 
            }
            th { 
              background-color: #f8f9fa; 
              font-weight: bold;
              color: #333;
            }
            .amount { 
              text-align: right;
              font-weight: bold;
            }
            .status-paid {
              background-color: #d4edda;
              color: #155724;
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 11px;
              font-weight: bold;
            }
            .status-partial {
              background-color: #fff3cd;
              color: #856404;
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 11px;
              font-weight: bold;
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              font-size: 10px;
              color: #666;
              border-top: 1px solid #ddd;
              padding-top: 10px;
            }
            .totals-section {
              margin-top: 30px;
              padding: 20px;
              background-color: #f8f9fa;
              border-radius: 5px;
              border: 2px solid #dee2e6;
            }
            .totals-title {
              font-size: 18px;
              font-weight: bold;
              margin-bottom: 15px;
              text-align: center;
            }
            .totals-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
              gap: 15px;
            }
            .total-item {
              display: flex;
              justify-content: space-between;
              padding: 10px;
              background-color: white;
              border-radius: 4px;
              border: 1px solid #ddd;
            }
            .total-remaining {
              background-color: #fff5f5;
              border-color: #fed7d7;
            }
            @media print {
              body { margin: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">Chugtai Medical Store</div>
            <div class="report-title">${title}</div>
          </div>
          <div class="print-date">Generated on: ${currentDate}</div>
          
          <div class="summary">
            <div class="summary-card">
              <div class="summary-title">Total Expenses</div>
              <div class="summary-value">${data.summary?.totalExpenses || 0}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Total Amount</div>
              <div class="summary-value">PKR ${data.summary?.paidAmount?.toLocaleString() || '0'}</div>
            </div>
            <div class="summary-card">
              <div class="summary-title">Categories</div>
              <div class="summary-value">${data.summary?.totalCategories || 0}</div>
            </div>
            <div class="summary-card remaining-highlight">
              <div class="summary-title">Total Remaining</div>
              <div class="summary-value">PKR ${totalRemainingAmount.toLocaleString()}</div>
            </div>
          </div>

          ${data.categoryBreakdown && data.categoryBreakdown.length > 0 ? `
            <h3>Category Breakdown</h3>
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Count</th>
                  <th>Total Amount</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                ${data.categoryBreakdown.map(category => `
                  <tr>
                    <td>${category.category}</td>
                    <td>${category.count}</td>
                    <td class="amount">PKR ${category.totalAmount?.toLocaleString() || '0'}</td>
                    <td>${category.percentage?.toFixed(1) || '0'}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${data.expenses && data.expenses.length > 0 ? `
            <h3>Expense Details</h3>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Payment Status</th>
                  <th>Remaining Amount</th>
                </tr>
              </thead>
              <tbody>
                ${data.expenses.map(expense => `
                  <tr>
                    <td>${expense.date}</td>
                    <td>${expense.title}</td>
                    <td>${expense.type}</td>
                    <td class="amount">PKR ${expense.amount?.toLocaleString() || '0'}</td>
                    <td>
                      <span class="${
                        expense.paymentStatus === 'PAID' ? 'status-paid' : 
                        expense.paymentStatus === 'PARTIAL' ? 'status-partial' : ''
                      }">
                        ${expense.paymentStatus === 'PAID' ? 'Fully Paid' : 
                          expense.paymentStatus === 'PARTIAL' ? 'Partially Paid' : 
                          expense.paymentStatus}
                      </span>
                    </td>
                    <td class="amount">
                      ${expense.remainingAmount > 0 ? `PKR ${expense.remainingAmount.toLocaleString()}` : '-'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          <div class="totals-section">
            <div class="totals-title">Payment Summary</div>
            <div class="totals-grid">
              <div class="total-item">
                <span><strong>Total Expenses:</strong></span>
                <span>${data.summary?.totalExpenses || 0}</span>
              </div>
              <div class="total-item">
                <span><strong>Total Paid Amount:</strong></span>
                <span>PKR ${data.summary?.paidAmount?.toLocaleString() || '0'}</span>
              </div>
              <div class="total-item total-remaining">
                <span><strong>Total Remaining to Pay:</strong></span>
                <span><strong>PKR ${totalRemainingAmount.toLocaleString()}</strong></span>
              </div>
              <div class="total-item">
                <span><strong>Average Expense:</strong></span>
                <span>PKR ${data.summary?.averageExpense?.toLocaleString() || '0'}</span>
              </div>
            </div>
          </div>
          
          <div class="footer">
            <p>This is a computer-generated report from Chugtai Medical Store Management System</p>
          </div>
          
          <script>
            setTimeout(() => {
              window.print();
            }, 500);
          </script>
        </body>
        </html>
      `
    }
  
    // Default fallback for other reports
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .print-date { text-align: right; margin-bottom: 20px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Chugtai Medical Store</h1>
          <h2>${title}</h2>
        </div>
        <div class="print-date">Generated on: ${currentDate}</div>
        <p>Report content will be displayed here.</p>
      </body>
      </html>
    `
  }

  const printExpenseDetailsTable = () => {
    if (!expenseData?.expenses || expenseData.expenses.length === 0) {
      alert('No expense data to print')
      return
    }

    const printWindow = window.open('', '_blank')
    if (printWindow) {
      const currentDate = new Date().toLocaleDateString()
      const fromDate = startDate || 'N/A'
      const toDate = endDate || 'N/A'
      
      printWindow.document.write(`
        <html>
          <head>
            <title>Expense Details Report</title>
            <style>
              body { 
                font-family: Arial, sans-serif; 
                margin: 20px;
                color: #000;
              }
              .header {
                text-align: center;
                margin-bottom: 30px;
                border-bottom: 2px solid #333;
                padding-bottom: 10px;
              }
              .company-name {
                font-size: 24px;
                font-weight: bold;
                margin-bottom: 5px;
              }
              .report-title {
                font-size: 18px;
                margin-bottom: 10px;
              }
              .report-info {
                font-size: 12px;
                color: #666;
              }
              table { 
                border-collapse: collapse; 
                width: 100%; 
                margin-top: 20px;
              }
              th, td { 
                border: 1px solid #ddd; 
                padding: 12px; 
                text-align: left; 
              }
              th { 
                background-color: #f8f9fa; 
                font-weight: bold;
                color: #333;
              }
              .amount { 
                text-align: right;
                font-weight: bold;
              }
              .status-paid {
                background-color: #d4edda;
                color: #155724;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: bold;
              }
              .status-partial {
                background-color: #fff3cd;
                color: #856404;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: bold;
              }
              .footer {
                margin-top: 30px;
                text-align: center;
                font-size: 10px;
                color: #666;
                border-top: 1px solid #ddd;
                padding-top: 10px;
              }
              @media print {
                body { margin: 0; }
                .no-print { display: none; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="company-name">Chugtai Medical Store</div>
              <div class="report-title">Expense Details Report</div>
              <div class="report-info">
                Period: ${fromDate} to ${toDate} | Generated on: ${currentDate}
              </div>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Payment Status</th>
                  <th>Remaining Amount</th>
                </tr>
              </thead>
              <tbody>
                ${expenseData.expenses.map(expense => `
                  <tr>
                    <td>${expense.date}</td>
                    <td>${expense.title}</td>
                    <td>${expense.type}</td>
                    <td class="amount">PKR ${expense.amount?.toLocaleString() || '0'}</td>
                    <td>
                      <span class="${
                        expense.paymentStatus === 'PAID' ? 'status-paid' : 
                        expense.paymentStatus === 'PARTIAL' ? 'status-partial' : ''
                      }">
                        ${expense.paymentStatus === 'PAID' ? 'Fully Paid' : 
                          expense.paymentStatus === 'PARTIAL' ? 'Partially Paid' : 
                          expense.paymentStatus}
                      </span>
                    </td>
                    <td class="amount">
                      ${expense.remainingAmount > 0 ? `PKR ${expense.remainingAmount.toLocaleString()}` : '-'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            
            <div class="footer">
              <p>Total Expenses: ${expenseData.expenses.length} | Total Amount: PKR ${expenseData.summary?.paidAmount?.toLocaleString() || '0'}</p>
              <p>This is a computer-generated report from Chugtai Medical Store Management System</p>
            </div>
            
            <script>
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            </script>
          </body>
        </html>
      `)
      printWindow.document.close()
    }
  }

  const renderSalesReport = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      )
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={() => fetchReportData('sales')}
            className="mt-2 text-red-600 underline hover:text-red-800"
          >
            Try again
          </button>
        </div>
      )
    }

    if (!salesData) {
      return (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="text-gray-600">No sales data available</p>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        {/* Fixed Sales Summary Cards - Always show actual daily/weekly/monthly stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Daily Sales</p>
                <p className="text-2xl font-bold text-gray-900">PKR {salesData?.fixedPeriods?.daily?.sales?.toLocaleString() || '0'}</p>
                <p className="text-sm text-gray-500">{salesData?.fixedPeriods?.daily?.transactions || 0} transactions</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <ShoppingCartIcon className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Weekly Sales</p>
                <p className="text-2xl font-bold text-gray-900">PKR {salesData?.fixedPeriods?.weekly?.sales?.toLocaleString() || '0'}</p>
                <p className="text-sm text-gray-500">{salesData?.fixedPeriods?.weekly?.transactions || 0} transactions</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <ShoppingCartIcon className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Monthly Sales</p>
                <p className="text-2xl font-bold text-gray-900">PKR {salesData?.fixedPeriods?.monthly?.sales?.toLocaleString() || '0'}</p>
                <p className="text-sm text-gray-500">{salesData?.fixedPeriods?.monthly?.transactions || 0} transactions</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <CurrencyDollarIcon className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Sales Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Daily Sales Trend (Jun)</h3>
            <div className="h-60">
              <SVGLineChart data={useDemoData ? demoSalesData.dailyTrend : [
                { label: 'Today', value: salesData?.fixedPeriods?.daily?.sales || 0 }
              ]} valuePrefix="PKR " />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Category Sales Breakdown</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoSalesData.categoryBreakdown : [
                { label: 'Sales', value: salesData?.fixedPeriods?.monthly?.sales || 1 }
              ]} valuePrefix="PKR " />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Order Value Distribution</h3>
            <div className="h-60">
              <SVGBarChart data={useDemoData ? demoSalesData.orderValueDistribution : [
                { label: 'Avg Sale', value: salesData?.summary?.averageOrderValue || 0 }
              ]} valuePrefix="" color="#10B981" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Hourly Sales Peak</h3>
            <div className="h-60">
              <SVGLineChart data={useDemoData ? demoSalesData.hourlyPeak : [
                { label: '09 AM', value: 5 }, { label: '03 PM', value: 12 }, { label: '09 PM', value: 8 }
              ]} color="#8B5CF6" fillColor="rgba(139, 92, 246, 0.1)" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Average Profit Margin (Jan - Jun)</h3>
          <div className="h-60">
            <SVGBarChart data={useDemoData ? demoSalesData.profitMarginTrend : [
              { label: 'Current', value: 20.2 }
            ]} valuePrefix="%" color="#F59E0B" />
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity Sold</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {salesData.topProducts && salesData.topProducts.length > 0 ? (
                  salesData.topProducts.map((product, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {product.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        PKR {product.revenue.toLocaleString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-6 py-4 text-center text-sm text-gray-500">
                      No product sales data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  const renderPurchaseReport = () => {
    if (!purchaseData) return null
    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-blue-50 p-6 rounded-lg">
            <div className="flex items-center">
              <TruckIcon className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-blue-600">Total Purchases</p>
                <p className="text-2xl font-bold text-blue-900">{purchaseData?.summary?.totalPurchases || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-green-50 p-6 rounded-lg">
            <div className="flex items-center">
              <CurrencyDollarIcon className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-green-600">Total Amount</p>
                <p className="text-2xl font-bold text-green-900">PKR {purchaseData?.summary?.totalAmount?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
          <div className="bg-purple-50 p-6 rounded-lg">
            <div className="flex items-center">
              <ShoppingCartIcon className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-purple-600">Total Items</p>
                <p className="text-2xl font-bold text-purple-900">{purchaseData?.summary?.totalItems?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
          <div className="bg-orange-50 p-6 rounded-lg">
            <div className="flex items-center">
              <ChartBarIcon className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-orange-600">Avg Order Value</p>
                <p className="text-2xl font-bold text-orange-900">PKR {purchaseData?.summary?.averageOrderValue?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Period Breakdown */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Period Breakdown</h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">Today</p>
                <p className="text-2xl font-bold text-gray-900">{purchaseData?.periods?.daily?.purchases || 0}</p>
                <p className="text-sm text-gray-500">PKR {purchaseData?.periods?.daily?.amount?.toLocaleString() || '0'}</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">This Week</p>
                <p className="text-2xl font-bold text-gray-900">{purchaseData?.periods?.weekly?.purchases || 0}</p>
                <p className="text-sm text-gray-500">PKR {purchaseData?.periods?.weekly?.amount?.toLocaleString() || '0'}</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">This Month</p>
                <p className="text-2xl font-bold text-gray-900">{purchaseData?.periods?.monthly?.purchases || 0}</p>
                <p className="text-sm text-gray-500">PKR {purchaseData?.periods?.monthly?.amount?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Purchase Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Monthly Purchase Volume</h3>
            <div className="h-60">
              <SVGBarChart data={useDemoData ? demoPurchaseData.monthlyVolume : [
                { label: 'This Month', value: purchaseData?.summary?.totalAmount || 0 }
              ]} valuePrefix="PKR " color="#3B82F6" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Supplier Purchase Shares</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoPurchaseData.supplierShares : [
                { label: 'Current Purchases', value: purchaseData?.summary?.totalAmount || 1 }
              ]} valuePrefix="PKR " />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Supplier Order Fulfillment Lead Time (Days)</h3>
            <div className="h-60">
              <SVGBarChart data={useDemoData ? demoPurchaseData.leadTimes : [
                { label: 'Avg', value: 3 }
              ]} valuePrefix=" Days" color="#EF4444" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Payment Terms Allocation</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoPurchaseData.paymentTerms : [
                { label: 'COD', value: 100 }
              ]} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Category Purchase Distribution</h3>
          <div className="p-2">
            <SVGHorizontalBarChart data={useDemoData ? demoPurchaseData.categoryPurchaseDistribution : [
              { label: 'All Items', value: purchaseData?.summary?.totalAmount || 0 }
            ]} valuePrefix="PKR " />
          </div>
        </div>

        {/* Top Suppliers */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Top Suppliers</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purchases</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Items</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {purchaseData?.topSuppliers?.map((supplier: any, index: number) => (
                  <tr key={supplier.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{supplier.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{supplier.totalPurchases}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">PKR {supplier.totalAmount.toLocaleString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{supplier.totalItems}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Medicine Purchases */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Recent Medicine Purchases</h3>
            <p className="text-sm text-gray-600">Individual purchase entries sorted by date</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rate</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purchase Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {purchaseData?.topMedicines?.map((purchase: any, index: number) => (
                  <tr key={purchase.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{purchase.medicineName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{purchase.supplierName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{purchase.quantity}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">PKR {purchase.rate.toLocaleString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">PKR {purchase.totalAmount.toLocaleString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(purchase.purchaseDate).toLocaleDateString('en-GB')}<br/>
                      <span className="text-xs text-gray-400">{new Date(purchase.purchaseDate).toLocaleTimeString('en-GB', { hour12: false })}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{purchase.invoiceNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  const renderStockReport = () => {
    if (!stockData) return null
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-blue-50 p-6 rounded-lg">
            <div className="flex items-center">
              <BuildingStorefrontIcon className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-blue-600">Total Medicines</p>
                <p className="text-2xl font-bold text-blue-900">{stockData?.summary?.totalMedicines || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-green-50 p-6 rounded-lg">
            <div className="flex items-center">
              <ChartBarIcon className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-green-600">Total Stock</p>
                <p className="text-2xl font-bold text-green-900">{stockData?.summary?.totalStock?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
          <div className="bg-purple-50 p-6 rounded-lg">
            <div className="flex items-center">
              <CurrencyDollarIcon className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-purple-600">Total Value</p>
                <p className="text-2xl font-bold text-purple-900">PKR {stockData?.summary?.totalValue?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
          <div className="bg-red-50 p-6 rounded-lg">
            <div className="flex items-center">
              <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-red-600">Stock Alerts</p>
                <p className="text-2xl font-bold text-red-900">{(stockData?.summary?.lowStockItems || 0) + (stockData?.summary?.outOfStockItems || 0)}</p>
                <p className="text-xs text-red-600">Low: {stockData?.summary?.lowStockItems || 0} | Out: {stockData?.summary?.outOfStockItems || 0}</p>
              </div>
            </div>
          </div>
        </div>
        {/* Stock Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Stock Value by Category</h3>
            <div className="h-60">
              <SVGBarChart data={useDemoData ? demoStockData.categoryValuation : [
                { label: 'Total Value', value: stockData?.summary?.totalValue || 0 }
              ]} valuePrefix="PKR " color="#8B5CF6" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Stock Level Status</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoStockData.stockStatus : [
                { label: 'In Stock', value: stockData?.summary?.totalMedicines || 1 }
              ]} valuePrefix="" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Inventory Ageing Analysis</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoStockData.stockAgeing : [
                { label: 'Active Stock', value: 100 }
              ]} valuePrefix=" Items" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Storage Rack Occupancy</h3>
            <div className="h-60">
              <SVGBarChart data={useDemoData ? demoStockData.rackOccupancy : [
                { label: 'Cold Storage', value: 75 }
              ]} valuePrefix="%" color="#10B981" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Top 5 High-Valued Medicines</h3>
          <div className="p-2">
            <SVGHorizontalBarChart data={useDemoData ? demoStockData.highValueMedicines : [
              { label: 'Total Value', value: stockData?.summary?.totalValue || 0 }
            ]} valuePrefix="PKR " />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Stock Alert (Low Stock & Out of Stock)</h3>
            <p className="text-sm text-gray-600">Items requiring immediate attention</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Value</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(() => {
                  const combinedItems = [
                    ...(stockData.lowStockMedicines || []),
                    ...(stockData.outOfStockMedicines || [])
                  ];
                  return combinedItems.length > 0 ? (
                    combinedItems.slice(0, 20).map((medicine: any, index: number) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{medicine.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.company}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.totalQuantity}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {medicine.totalValue?.toLocaleString() || '0'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {medicine.latestBatch?.purchasePrice?.toLocaleString() || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            medicine.status === 'OUT_OF_STOCK' 
                              ? 'bg-red-100 text-red-800' 
                              : 'bg-orange-100 text-orange-800'
                          }`}>
                            {medicine.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">No stock alert items</td>
                    </tr>
                  );
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  const renderExpenseReport = () => {
    if (!expenseData) return null
    
    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-yellow-50 p-6 rounded-lg">
            <div className="flex items-center">
              <CurrencyDollarIcon className="h-8 w-8 text-yellow-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-yellow-600">Total Expenses</p>
                <p className="text-2xl font-bold text-yellow-900">{expenseData?.summary?.totalExpenses || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-blue-50 p-6 rounded-lg">
            <div className="flex items-center">
              <ChartBarIcon className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-blue-600">Total Amount</p>
                <p className="text-2xl font-bold text-blue-900">PKR {expenseData?.summary?.paidAmount?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
          <div className="bg-green-50 p-6 rounded-lg">
            <div className="flex items-center">
              <DocumentChartBarIcon className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-green-600">Categories</p>
                <p className="text-2xl font-bold text-green-900">{expenseData?.summary?.totalCategories || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-purple-50 p-6 rounded-lg">
            <div className="flex items-center">
              <CurrencyDollarIcon className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-purple-600">Average Expense</p>
                <p className="text-2xl font-bold text-purple-900">PKR {expenseData?.summary?.averageExpense?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Expense Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Expenses by Category</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoExpenseData.expenseCategoriesChart : [
                { label: 'Total Paid', value: expenseData?.summary?.paidAmount || 1 }
              ]} valuePrefix="PKR " />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Monthly Operational Cost Trend</h3>
            <div className="h-60">
              <SVGLineChart data={useDemoData ? demoExpenseData.monthlyExpenseTrend : [
                { label: 'This Month', value: expenseData?.summary?.paidAmount || 0 }
              ]} valuePrefix="PKR " color="#EF4444" fillColor="rgba(239, 68, 68, 0.1)" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Cash Flow (Income vs Expenses)</h3>
            <div className="h-60">
              <SVGDualBarChart data={useDemoData ? demoExpenseData.cashFlowComparison.map(c => ({ label: c.label, value1: c.income, value2: c.expense })) : [
                { label: 'Current', value1: 2450890, value2: expenseData?.summary?.paidAmount || 0 }
              ]} label1="Income" label2="Expense" valuePrefix="PKR " />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Expense Payment Status</h3>
            <div className="h-60">
              <SVGDonutChart data={useDemoData ? demoExpenseData.paymentStatusShares : [
                { label: 'Paid', value: 100 }
              ]} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Utility Bills Cost Comparison (LESCO, PTCL, WASA)</h3>
          <div className="h-60">
            <SVGBarChart data={useDemoData ? demoExpenseData.utilityBreakdown : [
              { label: 'Utilities', value: expenseData?.summary?.paidAmount || 0 }
            ]} valuePrefix="PKR " color="#F59E0B" />
          </div>
        </div>

        {/* Category Breakdown */}
        {expenseData?.categoryBreakdown && expenseData.categoryBreakdown.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Category Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Count</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Percentage</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {expenseData.categoryBreakdown.map((category, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{category.category}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{category.count}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {category.totalAmount?.toLocaleString() || '0'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{category.percentage?.toFixed(1) || '0'}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Detailed Expenses Table */}
        {expenseData?.expenses && expenseData.expenses.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900">Expense Details</h3>
              <button
                onClick={() => printExpenseDetailsTable()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <PrinterIcon className="h-5 w-5" />
                <span>Print Expense Details</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remaining Amount</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {expenseData.expenses.slice(0, 20).map((expense, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{expense.date}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{expense.title}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{expense.type}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">PKR {expense.amount?.toLocaleString() || '0'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          expense.paymentStatus === 'PAID' 
                            ? 'bg-green-100 text-green-800' 
                            : expense.paymentStatus === 'PARTIAL'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {expense.paymentStatus === 'PAID' ? 'Fully Paid' : 
                           expense.paymentStatus === 'PARTIAL' ? 'Partially Paid' : 
                           expense.paymentStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {expense.remainingAmount > 0 ? `PKR ${expense.remainingAmount.toLocaleString()}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Monthly Trends */}
        {expenseData?.monthlyTrends && expenseData.monthlyTrends.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Monthly Trends</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Expenses</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {expenseData.monthlyTrends.map((trend, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{trend.month}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{trend.totalExpenses}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {trend.totalAmount?.toLocaleString() || '0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderReportContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading report data...</span>
        </div>
      )
    }

    if (error) {
      return (
        <div className="text-center py-12">
          <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-red-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Error Loading Report</h3>
          <p className="mt-1 text-sm text-red-600">{error}</p>
          <button
            onClick={() => generateReport()}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      )
    }

    switch (selectedReport) {
      case 'sales':
        return renderSalesReport()
      case 'purchase':
        return renderPurchaseReport()
      case 'stock':
        return renderStockReport()
      case 'expiry':
        return expiryData ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="bg-red-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-red-600">Expired</p>
                    <p className="text-2xl font-bold text-red-900">{expiryData?.summary?.expiredCount || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-orange-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <ClockIcon className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-orange-600">Critical (≤7 days)</p>
                    <p className="text-2xl font-bold text-orange-900">{expiryData?.summary?.criticalCount || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-yellow-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <ExclamationTriangleIcon className="h-8 w-8 text-yellow-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-yellow-600">Warning (≤30 days)</p>
                    <p className="text-2xl font-bold text-yellow-900">{expiryData?.summary?.warningCount || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-blue-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <ClockIcon className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-blue-600">Within 60 days</p>
                    <p className="text-2xl font-bold text-blue-900">{expiryData?.summary?.sixtyDayCount || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-purple-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <CurrencyDollarIcon className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-purple-600">At Risk Value</p>
                    <p className="text-2xl font-bold text-purple-900">PKR {expiryData?.summary?.totalAtRiskValue?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Expiry Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Expiry Timeline Breakdown</h3>
                <div className="h-60">
                  <SVGBarChart data={useDemoData ? demoExpiryData.expiryTimeline : [
                    { label: 'Expired', value: expiryData?.summary?.expiredCount || 0 },
                    { label: 'Critical', value: expiryData?.summary?.criticalCount || 0 },
                    { label: 'Warning', value: expiryData?.summary?.warningCount || 0 }
                  ]} valuePrefix="" color="#EF4444" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Financial Value At Risk By Manufacturer</h3>
                <div className="h-60">
                  <SVGDonutChart data={useDemoData ? demoExpiryData.riskValueByManufacturer : [
                    { label: 'At Risk Value', value: expiryData?.summary?.totalAtRiskValue || 1 }
                  ]} valuePrefix="PKR " />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Batch Status Distribution</h3>
                <div className="h-60">
                  <SVGDonutChart data={useDemoData ? demoExpiryData.batchStatusDistribution : [
                    { label: 'Warning', value: 100 }
                  ]} />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Clearance Sales Value (Monthly)</h3>
                <div className="h-60">
                  <SVGLineChart data={useDemoData ? demoExpiryData.clearanceSales : [
                    { label: 'Current Month', value: 10000 }
                  ]} color="#10B981" fillColor="rgba(16, 185, 129, 0.1)" valuePrefix="PKR " />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Category Expiry Exposure</h3>
              <div className="p-2">
                <SVGHorizontalBarChart data={useDemoData ? demoExpiryData.categoryExposure : [
                  { label: 'At Risk', value: expiryData?.summary?.totalAtRiskValue || 0 }
                ]} valuePrefix="PKR " />
              </div>
            </div>

            {/* Expired Medicines Table */}
            {expiryData?.categories?.expired && expiryData?.categories?.expired.length > 0 && (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Expired Medicines</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch No</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days Overdue</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {expiryData?.categories?.expired?.slice(0, 20).map((medicine: any, index: number) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{medicine.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.company}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.batchNumber}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.quantity}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(medicine.expiryDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-medium">{medicine.daysOverdue} days</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {medicine.value.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* Critical Medicines Table */}
            {expiryData?.categories?.critical && expiryData?.categories?.critical.length > 0 && (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Critical Medicines (≤7 days)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch No</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days Left</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {expiryData?.categories?.critical?.slice(0, 20).map((medicine: any, index: number) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{medicine.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.company}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.batchNumber}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.quantity}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(medicine.expiryDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-orange-600 font-medium">{medicine.daysLeft} days</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {medicine.value.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* Warning Medicines Table */}
            {expiryData?.categories?.warning && expiryData?.categories?.warning.length > 0 && (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Warning Medicines (8-30 days)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch No</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days Left</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {expiryData?.categories?.warning?.slice(0, 20).map((medicine: any, index: number) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{medicine.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.company}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.batchNumber}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.quantity}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(medicine.expiryDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-yellow-600 font-medium">{medicine.daysLeft} days</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {medicine.value.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* Sixty Day Medicines Table - NEW */}
            {expiryData?.categories?.sixtyDay && expiryData?.categories?.sixtyDay.length > 0 && (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Within 60 Days (31-60 days)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medicine</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch No</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days Left</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {expiryData?.categories?.sixtyDay?.slice(0, 20).map((medicine: any, index: number) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{medicine.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.company}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.batchNumber}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{medicine.quantity}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(medicine.expiryDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-medium">{medicine.daysLeft} days</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {medicine.value.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : null
      case 'customer':
        return customerData ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-blue-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <UserGroupIcon className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-blue-600">Total Customers</p>
                    <p className="text-2xl font-bold text-blue-900">{customerData?.summary?.totalCustomers || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-green-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <UserGroupIcon className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-green-600">Active Customers</p>
                    <p className="text-2xl font-bold text-green-900">{customerData?.summary?.activeCustomers || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-purple-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <CurrencyDollarIcon className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-purple-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-purple-900">PKR {customerData?.summary?.totalRevenue?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </div>
              <div className="bg-orange-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <ChartBarIcon className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-orange-600">Avg Customer Value</p>
                    <p className="text-2xl font-bold text-orange-900">PKR {customerData?.summary?.averageCustomerValue?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Customer Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Loyalty Tier Distribution</h3>
                <div className="h-60">
                  <SVGDonutChart data={useDemoData ? demoCustomerData.tierDistribution : [
                    { label: 'Regular', value: customerData?.summary?.totalCustomers || 1 }
                  ]} valuePrefix="" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Customer Retention Rate Trend (Jan - Jun)</h3>
                <div className="h-60">
                  <SVGLineChart data={useDemoData ? demoCustomerData.retentionRate : [
                    { label: 'Retention', value: 75 }
                  ]} valuePrefix="%" color="#10B981" fillColor="rgba(16, 185, 129, 0.1)" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Payment Methods Usage</h3>
                <div className="h-60">
                  <SVGDonutChart data={useDemoData ? demoCustomerData.paymentModes : [
                    { label: 'Cash', value: 100 }
                  ]} />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Visit Frequency Distribution</h3>
                <div className="h-60">
                  <SVGBarChart data={useDemoData ? demoCustomerData.visitFrequency : [
                    { label: '1 Visit', value: customerData?.summary?.totalCustomers || 0 }
                  ]} valuePrefix=" Customers" color="#F59E0B" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Top 5 Customers Total Spend</h3>
              <div className="p-2">
                <SVGHorizontalBarChart data={useDemoData ? demoCustomerData.topSpendCustomers : [
                  { label: 'Top Customer', value: customerData?.summary?.totalRevenue || 0 }
                ]} valuePrefix="PKR " />
              </div>
            </div>

            {/* Customer Details Table */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Customer Details</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Purchases</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Visit</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {customerData?.topCustomers && customerData.topCustomers.length > 0 ? (
                      customerData.topCustomers.slice(0, 20).map((customer: any, index: number) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.phone}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.totalPurchases || 0}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {customer.totalAmount?.toLocaleString() || '0'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.lastPurchase ? new Date(customer.lastPurchase).toLocaleDateString() : 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              customer.tier === 'PLATINUM' ? 'bg-gray-100 text-gray-800' :
                              customer.tier === 'VIP' ? 'bg-purple-100 text-purple-800' :
                              customer.tier === 'GOLD' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {customer.tier || 'REGULAR'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                          No customer data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null
      case 'supplier':
        return supplierData ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-blue-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <TruckIcon className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-blue-600">Total Suppliers</p>
                    <p className="text-2xl font-bold text-blue-900">{supplierData?.summary?.totalSuppliers || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-green-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <TruckIcon className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-green-600">Active Suppliers</p>
                    <p className="text-2xl font-bold text-green-900">{supplierData?.summary?.activeSuppliers || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-purple-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <CurrencyDollarIcon className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-purple-600">Total Purchase Amount</p>
                    <p className="text-2xl font-bold text-purple-900">PKR {supplierData?.summary?.totalPurchaseAmount?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </div>
              <div className="bg-orange-50 p-6 rounded-lg">
                <div className="flex items-center">
                  <ChartBarIcon className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-orange-600">Stock Value</p>
                    <p className="text-2xl font-bold text-orange-900">PKR {supplierData?.summary?.currentStockValue?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Supplier Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Supplier Fulfillment Rate (%)</h3>
                <div className="h-60">
                  <SVGBarChart data={useDemoData ? demoSupplierData.fulfillmentRates : [
                    { label: 'Avg Fulfillment', value: 92 }
                  ]} valuePrefix="%" color="#10B981" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Outstanding Accounts Payable</h3>
                <div className="h-60">
                  <SVGBarChart data={useDemoData ? demoSupplierData.outstandingPayables : [
                    { label: 'Pending', value: 0 }
                  ]} valuePrefix="PKR " color="#EF4444" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Performance Rating Shares</h3>
                <div className="h-60">
                  <SVGDonutChart data={useDemoData ? demoSupplierData.ratingDistribution : [
                    { label: 'Good', value: 100 }
                  ]} />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Supplier Purchase Return Rate (%)</h3>
                <div className="h-60">
                  <SVGLineChart data={useDemoData ? demoSupplierData.purchaseReturnRate : [
                    { label: 'Returns', value: 1.2 }
                  ]} valuePrefix="%" color="#F59E0B" fillColor="rgba(245, 158, 11, 0.1)" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Price Variance Index (Base 100 - LCY)</h3>
              <div className="h-60">
                <SVGLineChart data={useDemoData ? demoSupplierData.priceVarianceIndex : [
                  { label: 'Variance', value: 100 }
                ]} color="#3B82F6" />
              </div>
            </div>

            {/* Supplier Details Table */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Supplier Details</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Orders</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Purchase</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {supplierData?.topByRevenue && supplierData.topByRevenue.length > 0 ? (
                      supplierData.topByRevenue.slice(0, 20).map((supplier: any, index: number) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{supplier.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.contact}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.totalOrders || 0}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">PKR {supplier.totalAmount?.toLocaleString() || '0'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.lastPurchase ? new Date(supplier.lastPurchase).toLocaleDateString() : 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              supplier.performanceRating === 'Excellent' ? 'bg-green-100 text-green-800' :
                              supplier.performanceRating === 'Good' ? 'bg-blue-100 text-blue-800' :
                              supplier.performanceRating === 'Average' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {supplier.performanceRating || 'N/A'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                          No supplier data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null
      case 'expense':
        return renderExpenseReport()
      default:
        return (
          <div className="text-center py-12">
            <DocumentChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No Report Generated</h3>
            <p className="mt-1 text-sm text-gray-500">
              Click &quot;Generate Report&quot; to view {reportTypes.find(r => r.id === selectedReport)?.name}
            </p>
          </div>
        )
    }
  }

  // Don't render until mounted to prevent hydration issues
  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600">Generate comprehensive reports for business insights</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={showPrintPreview}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 shadow-sm"
          >
            <PrinterIcon className="h-5 w-5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>


      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Sub-Sidebar navigation */}
        <div className="lg:col-span-1 space-y-2 bg-white rounded-lg shadow-sm border border-gray-200 p-4 h-fit">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 px-2">Select Report Type</h2>
          <nav className="space-y-1">
            {reportTypes.map((report) => {
              const Icon = report.icon
              const isSelected = selectedReport === report.id
              return (
                <button
                  key={report.id}
                  onClick={() => setSelectedReport(report.id)}
                  className={`w-full p-3 rounded-lg border text-left transition-all duration-200 flex items-start space-x-3 ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 shadow-sm ring-1 ring-blue-500'
                      : 'border-transparent hover:border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className={`p-2 rounded-lg flex-shrink-0 ${report.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="truncate">
                    <h3 className={`font-semibold text-sm ${isSelected ? 'text-blue-700' : 'text-gray-900'}`}>{report.name}</h3>
                    <p className="text-xxs text-gray-500 truncate">{report.description}</p>
                  </div>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Right Column: Filters and Content Area */}
        <div className="lg:col-span-3 space-y-6">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Report Filters</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {dateRangeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              
              {dateRange === 'custom' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Export Format</label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="pdf">PDF</option>
                  <option value="excel">Excel</option>
                  <option value="csv">CSV</option>
                </select>
              </div>
            </div>
            
            <div className="mt-4 flex justify-end">
              <button
                onClick={generateReport}
                disabled={loading && !useDemoData}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg flex items-center space-x-2"
              >
                {loading && !useDemoData ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <DocumentChartBarIcon className="h-5 w-5" />
                    <span>Generate Report</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Report Content */}
          <div className="space-y-6">
            {renderReportContent()}
          </div>
        </div>
      </div>
    </div>
  )
}
