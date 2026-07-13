'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  ClockIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  CheckCircleIcon,
  DocumentArrowDownIcon,
  PrinterIcon,
  ArrowPathIcon,
  XMarkIcon,
  CheckIcon,
  ArrowUturnLeftIcon
} from '@heroicons/react/24/outline'

interface ExpiringMedicine {
  id: string
  name: string
  salt: string
  batchNo: string
  expiryDate: Date
  quantity: number
  rackNo: string
  purchasePrice: number
  salePrice: number
  daysLeft: number
  status: 'expired' | 'critical' | 'warning' | 'caution' | 'good' | 'returned'
  company: {
    name: string
  }
  // Additional fields for returned items
  returnDate?: Date
  returnReason?: string
  returnAmount?: number
  purchaseInvoice?: {
    id: string
    invoiceNo: string
    date: Date
    supplierName: string
    totalAmount: number
    paidAmount: number
    balanceAmount: number
    paymentStatus: string
    remarks?: string
  }
}

const getStatusInfo = (daysLeft: number) => {
  if (daysLeft <= 0) {
    return {
      status: 'expired',
      color: 'text-red-800 bg-red-100 border-red-300',
      icon: XCircleIcon,
      label: 'Expired'
    }
  } else if (daysLeft <= 30) {
    return {
      status: 'critical',
      color: 'text-red-600 bg-red-50 border-red-200',
      icon: XCircleIcon,
      label: 'Critical (≤30 days)'
    }
  } else if (daysLeft <= 60) {
    return {
      status: 'warning',
      color: 'text-orange-600 bg-orange-50 border-orange-200',
      icon: ExclamationTriangleIcon,
      label: 'Warning (≤60 days)'
    }
  } else if (daysLeft <= 180) {
    return {
      status: 'caution',
      color: 'text-yellow-600 bg-yellow-50 border-yellow-200',
      icon: ClockIcon,
      label: 'Caution (≤6 months)'
    }
  } else {
    return {
      status: 'good',
      color: 'text-green-600 bg-green-50 border-green-200',
      icon: CheckCircleIcon,
      label: 'Good (>6 months)'
    }
  }
}

// Handle returned status separately
const getStatusInfoForMedicine = (medicine: ExpiringMedicine) => {
  if (medicine.status === 'returned') {
    return {
      status: 'returned',
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      icon: ArrowUturnLeftIcon,
      label: 'Returned to Supplier'
    }
  }
  return getStatusInfo(medicine.daysLeft)
}

export default function ExpiryManagementPage() {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'expired' | 'critical' | 'warning' | 'caution' | 'returned'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedMedicines, setSelectedMedicines] = useState<string[]>([])
  const [expiringMedicines, setExpiringMedicines] = useState<ExpiringMedicine[]>([])
  const [loading, setLoading] = useState(true)
  const [processingBulkAction, setProcessingBulkAction] = useState(false)
  const [generatingReport, setGeneratingReport] = useState(false)
  const [downloadingExcel, setDownloadingExcel] = useState(false)
  const [processingReturn, setProcessingReturn] = useState(false)
  const [generatingClaim, setGeneratingClaim] = useState(false)
  const [printingClaim, setPrintingClaim] = useState(false)
  const [showReportPreview, setShowReportPreview] = useState(false)
  const [reportData, setReportData] = useState<ExpiringMedicine[]>([])  
  const [showClaimReport, setShowClaimReport] = useState(false)
  const [claimReportData, setClaimReportData] = useState<ExpiringMedicine[]>([])

  // Fetch expiring medicines from database
  const fetchExpiringMedicines = useCallback(async () => {
    try {
      setLoading(true)
      
      // Build API URL with status parameter if needed
      let apiUrl = '/api/expiry'
      if (selectedFilter !== 'all') {
        apiUrl += `?status=${selectedFilter}`
      }
      
      console.log('Fetching expiring medicines with URL:', apiUrl)
      const response = await fetch(apiUrl)
      if (response.ok) {
        const medicineData = await response.json()
        console.log('API Response:', medicineData)
        
        if (medicineData.success && medicineData.data && Array.isArray(medicineData.data)) {
          const processedMedicines = medicineData.data.map((medicine: any) => {
            // Ensure medicine has required properties
            if (!medicine || !medicine.id || !medicine.name) {
              console.warn('Invalid medicine data:', medicine)
              return null
            }
            
            // Calculate days left from expiry date
            const expiryDate = new Date(medicine.expiryDate || medicine.expiry_date)
            const today = new Date()
            const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
            
            return {
              id: medicine.id,
              name: medicine.name,
              salt: medicine.salt || medicine.composition || '',
              batchNo: medicine.batchNumber || medicine.batch_number || medicine.batchNo || '',
              expiryDate: expiryDate,
              quantity: medicine.quantity || 0,
              rackNo: medicine.rackNo || medicine.rack_no || '',
              purchasePrice: medicine.purchasePrice || medicine.purchase_price || medicine.costPrice || 0,
              salePrice: medicine.salePrice || medicine.sale_price || medicine.price || 0,
              daysLeft: daysLeft,
              status: medicine.status || (daysLeft <= 0 ? 'expired' : daysLeft <= 30 ? 'critical' : daysLeft <= 60 ? 'warning' : daysLeft <= 180 ? 'caution' : 'good'),
              company: {
                name: medicine.company?.name || medicine.companyName || medicine.manufacturer || 'Unknown'
              },
              // Additional fields for returned items
              returnDate: medicine.returnDate ? new Date(medicine.returnDate) : undefined,
              returnReason: medicine.returnReason,
              returnAmount: medicine.returnAmount,
              purchaseInvoice: medicine.purchaseInvoice
            }
          }).filter(Boolean) // Remove null entries
          
          setExpiringMedicines(processedMedicines as ExpiringMedicine[])
        } else {
          console.error('Invalid expiry data structure:', medicineData)
          setExpiringMedicines([]) // Set empty array as fallback
        }
      } else {
        const errorText = await response.text()
        console.error('Failed to fetch expiring medicines:', response.status, errorText)
        setExpiringMedicines([]) // Set empty array as fallback
      }
    } catch (error) {
      console.error('Error fetching expiring medicines:', error)
      setExpiringMedicines([]) // Set empty array as fallback on error
    } finally {
      setLoading(false)
    }
  }, [selectedFilter])

  useEffect(() => {
    fetchExpiringMedicines()
  }, [selectedFilter]) // Refetch when filter changes

  const filteredMedicines = expiringMedicines.filter(medicine => {
    const matchesSearch = medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         medicine.batchNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         medicine.salt.toLowerCase().includes(searchTerm.toLowerCase())
    
    let matchesFilter = true
    if (selectedFilter !== 'all') {
      if (selectedFilter === 'expired') {
        matchesFilter = medicine.daysLeft <= 0
      } else {
        matchesFilter = medicine.status === selectedFilter
      }
    }
    
    return matchesSearch && matchesFilter
  })

  const expiredCount = expiringMedicines.filter(m => m.daysLeft <= 0).length
  const criticalCount = expiringMedicines.filter(m => m.daysLeft > 0 && m.daysLeft <= 30).length
  const warningCount = expiringMedicines.filter(m => m.daysLeft > 30 && m.daysLeft <= 60).length
  const cautionCount = expiringMedicines.filter(m => m.daysLeft > 60 && m.daysLeft <= 180).length
  const totalValue = expiringMedicines.reduce((sum, m) => sum + (m.quantity * m.purchasePrice), 0)

  const handleSelectMedicine = (medicineId: string) => {
    setSelectedMedicines(prev => 
      prev.includes(medicineId) 
        ? prev.filter(id => id !== medicineId)
        : [...prev, medicineId]
    )
  }

  const handleSelectAll = () => {
    if (selectedMedicines.length === filteredMedicines.length) {
      setSelectedMedicines([])
    } else {
      setSelectedMedicines(filteredMedicines.map(m => m.id))
    }
  }

  const handleBulkAction = async (action: string) => {
    if (selectedMedicines.length === 0) {
      alert('Please select medicines to perform bulk action')
      return
    }

    // Special handling for return to supplier - show claim report first
    if (action === 'return') {
      const selectedMedicineData = expiringMedicines.filter(med => selectedMedicines.includes(med.id))
      setClaimReportData(selectedMedicineData)
      setShowClaimReport(true)
      return
    }

    setProcessingBulkAction(true)
    try {
      const confirmed = confirm(`Are you sure you want to ${action} ${selectedMedicines.length} selected medicines?`)
      if (!confirmed) {
        setProcessingBulkAction(false)
        return
      }
      const response = await fetch('/api/expiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action,
          batchIds: selectedMedicines,
          reason: `Bulk ${action} - Expiry Management`
        })
      })

      if (response.ok) {
        alert(`Successfully ${action}ed ${selectedMedicines.length} medicines`)
        setSelectedMedicines([])
        fetchExpiringMedicines() // Refresh data
      } else {
        alert(`Failed to ${action} medicines`)
      }
    } catch (error) {
      console.error(`Error performing ${action}:`, error)
      alert(`Error performing ${action}`)
    } finally {
      setProcessingBulkAction(false)
    }
  }

  const generateReport = () => {
    const reportMedicines = selectedFilter === 'all' ? expiringMedicines : filteredMedicines
    setReportData(reportMedicines)
    setShowReportPreview(true)
  }

  const downloadExcelReport = () => {
    try {
      // Create CSV content (Excel-compatible)
      const headers = [
        'Medicine Name',
        'Salt',
        'Batch No',
        'Company',
        'Expiry Date',
        'Days Left',
        'Quantity',
        'Status',
        'Rack No'
      ]
      
      const csvContent = [
        headers.join(','),
        ...reportData.map(medicine => [
          `"${medicine.name}"`,
          `"${medicine.salt || ''}"`,
          `"${medicine.batchNo}"`,
          `"${medicine.company.name}"`,
          `"${new Date(medicine.expiryDate).toLocaleDateString()}"`,
          medicine.daysLeft,
          medicine.quantity,
          `"${medicine.status.toUpperCase()}"`,
          `"${medicine.rackNo || 'N/A'}"`
        ].join(','))
      ].join('\n')
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `expiry-report-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Error downloading Excel report:', error)
      alert('Error downloading Excel report')
    }
  }

  const printReport = () => {
    window.print()
  }

  // Returned section specific report functions

  const printReturnedReport = () => {
    const selectedReturnedMedicines = expiringMedicines.filter(medicine => 
      selectedMedicines.includes(medicine.id) && medicine.status === 'returned'
    )
    
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Returned Medicines Report - Chugtai Medical Store</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .header { text-align: center; margin-bottom: 30px; }
              .company-name { font-size: 24px; font-weight: bold; color: #2563eb; }
              .report-title { font-size: 18px; margin-top: 10px; }
              .summary { background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0; }
              .status-breakdown { display: flex; gap: 20px; margin: 20px 0; }
              .status-card { background: white; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center; }
              .status-card.expired { border-color: #ef4444; color: #dc2626; }
              .status-card.critical { border-color: #f97316; color: #ea580c; }
              .status-card.warning { border-color: #eab308; color: #ca8a04; }
              .status-card.caution { border-color: #3b82f6; color: #2563eb; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f8f9fa; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="company-name">CHUGTAI MEDICAL STORE</div>
              <div class="report-title">RETURNED MEDICINES REPORT</div>
              <div>Generated on: ${new Date().toLocaleDateString()}</div>
            </div>
            
            <div class="summary">
              <h3>SUMMARY</h3>
              <p><strong>Total Returned Items:</strong> ${selectedReturnedMedicines.length}</p>
              <p><strong>Total Returned Quantity:</strong> ${selectedReturnedMedicines.reduce((sum, med) => sum + med.quantity, 0)} units</p>
              <p><strong>Total Return Value:</strong> PKR ${selectedReturnedMedicines.reduce((sum, med) => sum + (med.returnAmount || 0), 0).toLocaleString()}</p>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>Medicine Name</th>
                  <th>Salt</th>
                  <th>Batch No</th>
                  <th>Company</th>
                  <th>Quantity</th>
                  <th>Return Amount (PKR)</th>
                  <th>Days Left at Return</th>
                  <th>Rack No</th>
                </tr>
              </thead>
              <tbody>
                ${selectedReturnedMedicines.map(medicine => `
                  <tr>
                    <td>${medicine.name}</td>
                    <td>${medicine.salt || 'N/A'}</td>
                    <td>${medicine.batchNo}</td>
                    <td>${medicine.company.name}</td>
                    <td>${medicine.quantity}</td>
                    <td>${(medicine.returnAmount || 0).toLocaleString()}</td>
                    <td>${medicine.daysLeft}</td>
                    <td>${medicine.rackNo || 'N/A'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </body>
        </html>
      `
      printWindow.document.write(htmlContent)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const downloadReturnedReport = () => {
    const selectedReturnedMedicines = expiringMedicines.filter(medicine => 
      selectedMedicines.includes(medicine.id) && medicine.status === 'returned'
    )
    
    try {
      const headers = [
        'Medicine Name',
        'Salt',
        'Batch No',
        'Company',
        'Quantity',
        'Return Amount (PKR)',
        'Days Left at Return',
        'Return Date',
        'Rack No'
      ]
      
      const csvContent = [
        headers.join(','),
        ...selectedReturnedMedicines.map(medicine => [
          `"${medicine.name}"`,
          `"${medicine.salt || ''}"`,
          `"${medicine.batchNo}"`,
          `"${medicine.company.name}"`,
          medicine.quantity,
          medicine.returnAmount || 0,
          medicine.daysLeft,
          `"${medicine.returnDate ? new Date(medicine.returnDate).toLocaleDateString() : 'N/A'}"`,
          `"${medicine.rackNo || 'N/A'}"`
        ].join(','))
      ].join('\n')
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `returned-medicines-report-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Error downloading returned report:', error)
      alert('Error downloading returned report')
    }
  }

  const confirmAndProcessReturn = async () => {
    const confirmed = confirm(`Are you sure you want to process the return for ${claimReportData.length} medicines? This action cannot be undone.`)
    if (!confirmed) return

    setProcessingReturn(true)
    try {
      const response = await fetch('/api/expiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'return',
          batchIds: selectedMedicines,
          reason: 'Return to Supplier - Near Expiry/Expired'
        })
      })

      if (response.ok) {
        alert(`Successfully processed return for ${selectedMedicines.length} medicines`)
        setSelectedMedicines([])
        setShowClaimReport(false)
        fetchExpiringMedicines() // Refresh data
      } else {
        alert('Failed to process return')
      }
    } catch (error) {
      console.error('Error processing return:', error)
      alert('Error processing return')
    } finally {
      setProcessingReturn(false)
    }
  }

  const generateClaimReport = async () => {
    setGeneratingClaim(true)
    try {
    const currentDate = new Date().toLocaleDateString()
    const claimNumber = `CLAIM-${Date.now()}`
    
    const csvContent = [
      ['CLAIM REPORT FOR RETURN TO SUPPLIER'],
      [''],
      [`Claim Number: ${claimNumber}`],
      [`Date: ${currentDate}`],
      [`Store: Chugtai Medical Store`],
      [''],
      ['ITEMS TO BE RETURNED:'],
      ['Medicine Name', 'Salt', 'Batch No', 'Company', 'Expiry Date', 'Days Left', 'Quantity', 'Status', 'Rack No'],
      ...claimReportData.map(medicine => [
        medicine.name,
        medicine.salt,
        medicine.batchNo,
        medicine.company.name,
        medicine.expiryDate,
        medicine.daysLeft.toString(),
        medicine.quantity.toString(),
        medicine.status.toUpperCase(),
        medicine.rackNo || 'N/A'
      ]),
      [''],
      [`Total Items: ${claimReportData.length}`],
      [`Total Quantity: ${claimReportData.reduce((sum, med) => sum + med.quantity, 0)} units`],
      [''],
      ['REASON FOR RETURN:'],
      ['Items are near expiry or expired and need to be returned to supplier for credit/replacement.'],
      [''],
      ['Prepared by: _________________'],
      ['Approved by: _________________'],
      ['Date: _________________']
    ]

      const csvString = csvContent.map(row => row.join(',')).join('\n')
      const blob = new Blob([csvString], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `claim-report-${claimNumber}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error generating claim report:', error)
      alert('Failed to generate claim report')
    } finally {
      setGeneratingClaim(false)
    }
  }

  const printClaimReport = async () => {
    setPrintingClaim(true)
    try {
    const currentDate = new Date().toLocaleDateString()
    const claimNumber = `CLAIM-${Date.now()}`
    
    const printContent = `
      <html>
        <head>
          <title>Claim Report - Return to Supplier</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .info { margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .summary { margin-top: 20px; }
            .signatures { margin-top: 40px; }
            .signature-line { margin-bottom: 30px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>CLAIM REPORT FOR RETURN TO SUPPLIER</h1>
            <h2>Chugtai Medical Store</h2>
          </div>
          
          <div class="info">
            <p><strong>Claim Number:</strong> ${claimNumber}</p>
            <p><strong>Date:</strong> ${currentDate}</p>
          </div>
          
          <h3>ITEMS TO BE RETURNED:</h3>
          <table>
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th>Salt</th>
                <th>Batch No</th>
                <th>Company</th>
                <th>Expiry Date</th>
                <th>Days Left</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Rack No</th>
              </tr>
            </thead>
            <tbody>
              ${claimReportData.map(medicine => `
                <tr>
                  <td>${medicine.name}</td>
                  <td>${medicine.salt}</td>
                  <td>${medicine.batchNo}</td>
                  <td>${medicine.company.name}</td>
                  <td>${medicine.expiryDate}</td>
                  <td>${medicine.daysLeft}</td>
                  <td>${medicine.quantity}</td>
                  <td>${medicine.status.toUpperCase()}</td>
                  <td>${medicine.rackNo || 'N/A'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="summary">
            <p><strong>Total Items:</strong> ${claimReportData.length}</p>
            <p><strong>Total Quantity:</strong> ${claimReportData.reduce((sum, med) => sum + med.quantity, 0)} units</p>
          </div>
          
          <div class="info">
            <h3>REASON FOR RETURN:</h3>
            <p>Items are near expiry or expired and need to be returned to supplier for credit/replacement.</p>
          </div>
          
          <div class="signatures">
            <div class="signature-line">
              <p>Prepared by: ___________________ Date: ___________</p>
            </div>
            <div class="signature-line">
              <p>Approved by: ___________________ Date: ___________</p>
            </div>
          </div>
        </body>
      </html>
    `
    
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(printContent)
        printWindow.document.close()
        printWindow.print()
      }
    } catch (error) {
      console.error('Error printing claim report:', error)
      alert('Failed to print claim report')
    } finally {
      setPrintingClaim(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading expiry data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expiry Management</h1>
          <p className="text-gray-600">Monitor and manage medicines approaching expiry dates</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => fetchExpiringMedicines()}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
          >
            <ArrowPathIcon className="h-5 w-5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={generateReport}
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            <DocumentArrowDownIcon className="h-5 w-5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <XCircleIcon className="h-8 w-8 text-red-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">Expired</p>
              <p className="text-2xl font-bold text-red-900">{expiredCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <XCircleIcon className="h-8 w-8 text-red-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">Critical</p>
              <p className="text-2xl font-bold text-red-900">{criticalCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-8 w-8 text-orange-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-orange-800">Warning</p>
              <p className="text-2xl font-bold text-orange-900">{warningCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <ClockIcon className="h-8 w-8 text-yellow-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-yellow-800">Caution</p>
              <p className="text-2xl font-bold text-yellow-900">{cautionCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircleIcon className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-blue-800">Total Value</p>
              <p className="text-lg font-bold text-blue-900">PKR {totalValue.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-wrap gap-2">
            {['all', 'expired', 'critical', 'warning', 'caution', 'returned'].map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  selectedFilter === filter
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex space-x-4">
            <input
              type="text"
              placeholder="Search medicines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg w-64"
            />
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedMedicines.length > 0 && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-800">
                {selectedMedicines.length} medicine(s) selected
              </span>
              <div className="flex space-x-2">
                {selectedFilter === 'returned' ? (
                  // Returned section: Only show print and download options
                  <>
                    <button
                      onClick={printReturnedReport}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg font-medium"
                    >
                      🖨️ Print Report
                    </button>
                    <button
                      onClick={downloadReturnedReport}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg font-medium"
                    >
                      📥 Download Report
                    </button>
                  </>
                ) : (
                  // Regular expiry management actions
                  <>
                    <button
                      onClick={() => handleBulkAction('return')}
                      disabled={processingBulkAction}
                      className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white text-sm rounded flex items-center"
                    >
                      {processingBulkAction ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing...
                        </>
                      ) : (
                        'Return to Supplier'
                      )}
                    </button>
                    <button
                      onClick={() => handleBulkAction('discount')}
                      disabled={processingBulkAction}
                      className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white text-sm rounded flex items-center"
                    >
                      {processingBulkAction ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing...
                        </>
                      ) : (
                        'Apply Discount'
                      )}
                    </button>
                    <button
                      onClick={() => handleBulkAction('dispose')}
                      disabled={processingBulkAction}
                      className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white text-sm rounded flex items-center"
                    >
                      {processingBulkAction ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing...
                        </>
                      ) : (
                        'Dispose'
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Medicines Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Expiring Medicines ({filteredMedicines.length})
            </h3>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={selectedMedicines.length === filteredMedicines.length && filteredMedicines.length > 0}
                onChange={handleSelectAll}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-600">Select All</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Select
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Medicine Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batch & Expiry
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quantity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMedicines.map((medicine) => {
                const statusInfo = getStatusInfoForMedicine(medicine)
                const StatusIcon = statusInfo.icon

                return (
                  <tr key={medicine.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedMedicines.includes(medicine.id)}
                        onChange={() => handleSelectMedicine(medicine.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{medicine.name}</div>
                        <div className="text-sm text-gray-500">Salt: {medicine.salt}</div>
                        <div className="text-xs text-gray-500">Rack: {medicine.rackNo || 'N/A'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {medicine.status === 'returned' ? (
                        <div>
                          <div className="text-sm font-medium text-gray-900">Batch: {medicine.batchNo}</div>
                          <div className="text-sm text-blue-600">Returned: {medicine.returnDate ? new Date(medicine.returnDate).toLocaleDateString() : 'N/A'}</div>
                          <div className="text-xs text-gray-500">Amount: PKR {medicine.returnAmount?.toFixed(2) || '0.00'}</div>
                        </div>
                      ) : (
                        <div>
                          <div className="text-sm font-medium text-gray-900">Batch: {medicine.batchNo}</div>
                          <div className="text-sm text-gray-500">Expires: {new Date(medicine.expiryDate).toLocaleDateString()}</div>
                          <div className="text-xs text-gray-500">{medicine.daysLeft} days left</div>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusInfo.color}`}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {medicine.status === 'returned' ? (
                        <div>
                          <span className="text-blue-600 font-medium">Returned to Supplier</span>
                          <div className="text-xs text-gray-500 mt-1">
                            Qty: {medicine.quantity} units
                          </div>
                          <div className="text-xs text-gray-500">
                            Amount: PKR {medicine.returnAmount?.toLocaleString() || 0}
                          </div>
                          {medicine.purchaseInvoice && (
                            <div className="mt-2 p-2 bg-blue-50 rounded border-l-2 border-blue-400">
                              <div className="text-xs font-semibold text-blue-800">Purchase Invoice:</div>
                              <div className="text-xs text-blue-700">
                                <div>{medicine.purchaseInvoice.invoiceNo}</div>
                                <div>{new Date(medicine.purchaseInvoice.date).toLocaleDateString()}</div>
                                <div>Total: PKR {medicine.purchaseInvoice.totalAmount?.toLocaleString()}</div>
                                <div>Paid: PKR {medicine.purchaseInvoice.paidAmount?.toLocaleString()}</div>
                                <div>Due: PKR {medicine.purchaseInvoice.balanceAmount?.toLocaleString()}</div>
                                <div className="font-medium">{medicine.purchaseInvoice.paymentStatus}</div>
                                {medicine.purchaseInvoice.remarks?.includes('FULLY_RETURNED') && (
                                  <div className="text-red-600 font-semibold mt-1 text-xs">
                                    ⚠️ Removed from Active Purchases
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        `${medicine.quantity} units`
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {medicine.status === 'returned' ? (
                        <div className="flex space-x-2">
                          <span className="text-blue-600 bg-blue-50 px-3 py-1 rounded-full text-xs font-medium">
                            ✓ Processed
                          </span>
                          <span className="text-gray-500 text-xs">
                            Return completed
                          </span>
                        </div>
                      ) : (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              setSelectedMedicines([medicine.id])
                              handleBulkAction('return')
                            }}
                            className="text-green-600 hover:text-green-900 text-xs bg-green-50 px-2 py-1 rounded"
                          >
                            Return
                          </button>
                          <button
                            onClick={() => {
                              setSelectedMedicines([medicine.id])
                              handleBulkAction('discount')
                            }}
                            className="text-yellow-600 hover:text-yellow-900 text-xs bg-yellow-50 px-2 py-1 rounded"
                          >
                            Discount
                          </button>
                          <button
                            onClick={() => {
                              setSelectedMedicines([medicine.id])
                              handleBulkAction('dispose')
                            }}
                            className="text-red-600 hover:text-red-900 text-xs bg-red-50 px-2 py-1 rounded"
                          >
                            Dispose
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filteredMedicines.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No medicines found matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Summary Statistics */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Expiry Analysis</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{expiredCount}</div>
            <div className="text-sm text-gray-600">Already expired</div>
            <div className="text-xs text-gray-500 mt-1">
              Loss: PKR {expiringMedicines
                .filter(m => m.daysLeft <= 0)
                .reduce((sum, m) => sum + (m.quantity * m.purchasePrice), 0)
                .toLocaleString()}
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{criticalCount}</div>
            <div className="text-sm text-gray-600">Expiring in 30 days</div>
            <div className="text-xs text-gray-500 mt-1">
              Risk: PKR {expiringMedicines
                .filter(m => m.daysLeft > 0 && m.daysLeft <= 30)
                .reduce((sum, m) => sum + (m.quantity * m.purchasePrice), 0)
                .toLocaleString()}
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">{warningCount}</div>
            <div className="text-sm text-gray-600">Expiring in 60 days</div>
            <div className="text-xs text-gray-500 mt-1">
              Risk: PKR {expiringMedicines
                .filter(m => m.daysLeft > 30 && m.daysLeft <= 60)
                .reduce((sum, m) => sum + (m.quantity * m.purchasePrice), 0)
                .toLocaleString()}
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{cautionCount}</div>
            <div className="text-sm text-gray-600">Expiring in 6 months</div>
            <div className="text-xs text-gray-500 mt-1">
              Risk: PKR {expiringMedicines
                .filter(m => m.daysLeft > 60 && m.daysLeft <= 180)
                .reduce((sum, m) => sum + (m.quantity * m.purchasePrice), 0)
                .toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-yellow-800 mb-3">💡 Recommendations</h3>
        <div className="space-y-2 text-sm text-yellow-700">
          <p>• Immediately dispose of {expiredCount} expired items to prevent accidental sale</p>
          <p>• Consider returning {criticalCount} critical items to suppliers if return policy allows</p>
          <p>• Apply discounts to {warningCount} warning items to accelerate sales</p>
          <p>• Monitor {cautionCount} caution items and plan promotional activities</p>
          <p>• Total potential loss: PKR {totalValue.toLocaleString()} - Take immediate action!</p>
        </div>
      </div>

      {/* Report Preview Modal */}
      {showReportPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-11/12 max-w-4xl max-h-5/6 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Expiry Report Preview</h3>
              <button
                onClick={() => setShowReportPreview(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            
            <div className="mb-4 text-sm text-gray-600">
              Report contains {reportData.length} medicines | Generated on {new Date().toLocaleDateString()}
            </div>

            <div className="overflow-x-auto mb-6">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Batch</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Expiry</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Value (PKR)</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {reportData.slice(0, 10).map((medicine, index) => (
                    <tr key={medicine.id || index}>
                      <td className="px-3 py-2">{medicine.name}</td>
                      <td className="px-3 py-2">{medicine.batchNo}</td>
                      <td className="px-3 py-2">{new Date(medicine.expiryDate).toLocaleDateString()}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-1 rounded text-xs ${getStatusInfo(medicine.daysLeft).color}`}>
                          {getStatusInfo(medicine.daysLeft).label}
                        </span>
                      </td>
                      <td className="px-3 py-2">{medicine.quantity}</td>
                      <td className="px-3 py-2">PKR {(medicine.quantity * medicine.purchasePrice).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {reportData.length > 10 && (
                <div className="text-center py-2 text-sm text-gray-500">
                  ... and {reportData.length - 10} more items
                </div>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                onClick={downloadExcelReport}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg flex items-center justify-center space-x-2"
              >
                <DocumentArrowDownIcon className="h-5 w-5" />
                <span>Download Excel</span>
              </button>
              <button
                onClick={printReport}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg flex items-center justify-center space-x-2"
              >
                <PrinterIcon className="h-5 w-5" />
                <span>Print Report</span>
              </button>
              <button
                onClick={() => setShowReportPreview(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Claim Report Modal */}
      {showClaimReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Claim Report - Return to Supplier</h2>
              <button
                onClick={() => setShowClaimReport(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            
            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Claim Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Claim Number:</span> CLAIM-{Date.now()}
                </div>
                <div>
                  <span className="font-medium">Date:</span> {new Date().toLocaleDateString()}
                </div>
                <div>
                  <span className="font-medium">Store:</span> Chugtai Medical Store
                </div>
                <div>
                  <span className="font-medium">Total Items:</span> {claimReportData.length}
                </div>
              </div>
            </div>

            <div className="mb-4 text-sm text-gray-600">
              Items to be returned: {claimReportData.length} medicines | Total Quantity: {claimReportData.reduce((sum, med) => sum + med.quantity, 0)} units
            </div>

            <div className="overflow-x-auto mb-6">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Salt</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Batch</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Company</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Expiry</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Days Left</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {claimReportData.map((medicine) => (
                    <tr key={medicine.id}>
                      <td className="px-3 py-2 font-medium">{medicine.name}</td>
                      <td className="px-3 py-2">{medicine.salt}</td>
                      <td className="px-3 py-2">{medicine.batchNo}</td>
                      <td className="px-3 py-2">{medicine.company.name}</td>
                      <td className="px-3 py-2">{new Date(medicine.expiryDate).toLocaleDateString()}</td>
                      <td className="px-3 py-2">{medicine.daysLeft}</td>
                      <td className="px-3 py-2">{medicine.quantity}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-1 rounded text-xs ${getStatusInfo(medicine.daysLeft).color}`}>
                          {getStatusInfo(medicine.daysLeft).label}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mb-6 p-4 bg-yellow-50 rounded-lg">
              <h4 className="font-semibold text-yellow-900 mb-2">Reason for Return:</h4>
              <p className="text-sm text-yellow-800">
                Items are near expiry or expired and need to be returned to supplier for credit/replacement.
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={generateClaimReport}
                disabled={generatingClaim}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded-lg flex items-center justify-center space-x-2"
              >
                {generatingClaim ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generating...
                  </>
                ) : (
                  <>
                    <DocumentArrowDownIcon className="h-5 w-5" />
                    <span>Download Claim Report</span>
                  </>
                )}
              </button>
              <button
                onClick={printClaimReport}
                disabled={printingClaim}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded-lg flex items-center justify-center space-x-2"
              >
                {printingClaim ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Printing...
                  </>
                ) : (
                  <>
                    <PrinterIcon className="h-5 w-5" />
                    <span>Print Claim Report</span>
                  </>
                )}
              </button>
              <button
                onClick={confirmAndProcessReturn}
                disabled={processingReturn}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded-lg flex items-center justify-center space-x-2"
              >
                {processingReturn ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  <>
                    <CheckIcon className="h-5 w-5" />
                    <span>Process Return</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setShowClaimReport(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded-lg"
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
