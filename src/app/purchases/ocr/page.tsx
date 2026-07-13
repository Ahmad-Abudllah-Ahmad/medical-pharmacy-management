'use client'

import { useState, useEffect } from 'react'
import {
  CameraIcon,
  DocumentArrowUpIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ShieldCheckIcon,
  ListBulletIcon
} from '@heroicons/react/24/outline'

interface OCRLineItem {
  id: string
  rawText: string
  matchedMedicineId: string | null
  medicineName: string
  batchNo: string
  expiryDate: string
  quantity: number
  purchasePrice: number
  mrp: number
  gstPercent: number
  totalAmount: number
  matchConfidence: number
}

interface OCRJob {
  id: string
  supplierName: string
  supplierOrgId: string
  status: string
  confidenceScore: number
  imageUrl: string
  extractedLines: OCRLineItem[]
}

interface Medicine {
  id: string
  name: string
}

export default function AIInvoiceScanner() {
  const [file, setFile] = useState<File | null>(null)
  const [scanning, setScanning] = useState(false)
  const [scanStep, setScanStep] = useState(0)
  const [job, setJob] = useState<OCRJob | null>(null)
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [importing, setImporting] = useState(false)
  const [invoiceNo, setInvoiceNo] = useState('AHD-2026-4521')

  useEffect(() => {
    // Load medicines for manual mapping dropdowns
    const fetchMeds = async () => {
      try {
        const res = await fetch('/api/medicines')
        if (res.ok) {
          const data = await res.json()
          setMedicines(data.data || [])
        }
      } catch (err) {
        console.error('Error fetching medicines:', err)
      }
    }
    fetchMeds()
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const startSimulatedScan = async () => {
    if (!file) return

    setScanning(true)
    setScanStep(1) // Image deskewing and pre-processing

    setTimeout(() => {
      setScanStep(2) // Claude Vision text extraction
    }, 1500)

    setTimeout(() => {
      setScanStep(3) // Fuzzy matching with DB medicines
    }, 3000)

    setTimeout(async () => {
      // Hit POST API to create OCR Job
      try {
        const res = await fetch('/api/purchases/ocr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageUrl: '/mock-invoice-upload.png' })
        })

        if (res.ok) {
          const data = await res.json()
          const parsedJob = data.job
          
          // Re-format dates from backend
          if (parsedJob.extractedLines) {
            parsedJob.extractedLines = parsedJob.extractedLines.map((line: any) => ({
              ...line,
              expiryDate: line.expiryDate ? new Date(line.expiryDate).toISOString().split('T')[0] : ''
            }))
          }

          setJob(parsedJob)
        } else {
          alert('Failed to start OCR parsing')
        }
      } catch (err) {
        console.error('Error initiating OCR mock:', err)
      } finally {
        setScanning(false)
        setScanStep(0)
      }
    }, 4500)
  }

  const handleRowChange = (index: number, field: keyof OCRLineItem, value: any) => {
    if (!job) return

    const updatedLines = [...job.extractedLines]
    updatedLines[index] = {
      ...updatedLines[index],
      [field]: value
    }

    // Recalculate total amount
    if (field === 'quantity' || field === 'purchasePrice' || field === 'gstPercent') {
      const qty = parseFloat(updatedLines[index].quantity as any) || 0
      const price = parseFloat(updatedLines[index].purchasePrice as any) || 0
      const gst = parseFloat(updatedLines[index].gstPercent as any) || 0
      updatedLines[index].totalAmount = qty * price * (1 + gst / 100)
    }

    // If manual medicine selection
    if (field === 'matchedMedicineId') {
      const selectedMed = medicines.find(m => m.id === value)
      if (selectedMed) {
        updatedLines[index].medicineName = selectedMed.name
        updatedLines[index].matchConfidence = 1.0 // Fully verified
      }
    }

    setJob({ ...job, extractedLines: updatedLines })
  }

  const handleImportInvoice = async () => {
    if (!job) return

    // Verify all lines have a valid medicine selection
    const unmappedItem = job.extractedLines.find(line => !line.matchedMedicineId && !line.medicineName.trim())
    if (unmappedItem) {
      alert('Please select or specify a valid medicine formulation name for all line items.')
      return
    }

    setImporting(true)
    try {
      const payload = {
        jobId: job.id,
        supplierId: job.supplierOrgId,
        invoiceNo: invoiceNo,
        items: job.extractedLines
      }

      const res = await fetch('/api/purchases/ocr', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        alert('Invoice successfully confirmed and imported to purchases database! Stocks updated.')
        setJob(null)
        setFile(null)
      } else {
        const err = await res.json()
        alert(`Error: ${err.error}`)
      }
    } catch (err) {
      console.error('Error importing OCR results:', err)
      alert('Failed to import invoice')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <CameraIcon className="h-7 w-7 text-blue-600 mr-2" />
          AI-Powered OCR Invoice Scanner
        </h1>
        <p className="text-gray-600">Scan physical paper invoices using Claude Vision and instantly ingest inventory batches without typing.</p>
      </div>

      {!job ? (
        // Upload View
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-md border border-gray-150 p-8 space-y-6">
          <div className="border-4 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-blue-400 transition relative">
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={scanning}
            />
            <DocumentArrowUpIcon className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <p className="text-gray-700 font-semibold text-lg">
              {file ? file.name : 'Drag & drop invoice document here'}
            </p>
            <p className="text-sm text-gray-500 mt-1">Supports JPEG, PNG, HEIC, and PDF scan invoices</p>
          </div>

          {file && !scanning && (
            <div className="flex justify-center">
              <button
                onClick={startSimulatedScan}
                className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition shadow-lg shadow-blue-600/30 flex items-center"
              >
                <CameraIcon className="h-5 w-5 mr-1" />
                Analyze Invoice with Vision AI
              </button>
            </div>
          )}

          {scanning && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <ArrowPathIcon className="animate-spin h-8 w-8 text-blue-600" />
              </div>
              <div className="text-center font-medium text-gray-700">
                {scanStep === 1 && '1. Enhancing image contrast & deskewing...'}
                {scanStep === 2 && '2. Extracting invoice lines table using Claude Vision API...'}
                {scanStep === 3 && '3. Performing fuzzy-matching against master drug catalogue...'}
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${(scanStep / 3) * 100}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      ) : (
        // Match Verification View
        <div className="space-y-6">
          {/* Metadata */}
          <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase">Supplier (Fuzzy Matched)</label>
              <p className="text-base font-bold text-gray-900">{job.supplierName}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase">Invoice Number *</label>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="mt-1 border border-gray-300 rounded px-2 py-1 text-sm w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase">Match Accuracy Confidence</label>
              <div className="flex items-center space-x-1 mt-1 text-green-600 font-bold text-sm">
                <ShieldCheckIcon className="h-5 w-5 text-green-600" />
                <span>{(job.confidenceScore * 100).toFixed(0)}% (High)</span>
              </div>
            </div>
            <div className="flex items-end justify-end">
              <button
                onClick={handleImportInvoice}
                disabled={importing}
                className="bg-green-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-green-700 transition shadow-lg shadow-green-600/30"
              >
                {importing ? 'Importing...' : 'Confirm & Import to Batches'}
              </button>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <span className="text-sm font-semibold text-gray-700">Vision Extracted Line Items</span>
              <span className="text-xs text-yellow-600 font-bold bg-yellow-50 px-2 py-0.5 rounded-full border border-yellow-100 flex items-center">
                <ExclamationCircleIcon className="h-4 w-4 mr-1 text-yellow-500" />
                Review matches highlighted in yellow
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Extracted Medicine</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Database Match</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Batch</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Expiry</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Qty</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Purchase Price</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">GST %</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-150">
                  {job.extractedLines.map((line, index) => {
                    const lowConfidence = line.matchConfidence < 0.8
                    return (
                      <tr key={line.id} className={lowConfidence ? 'bg-yellow-50/40' : ''}>
                        <td className="px-4 py-3">
                          <div className="text-xs font-mono text-gray-400 mb-1">Raw: {line.rawText.slice(0, 30)}...</div>
                          <input
                            type="text"
                            value={line.medicineName}
                            onChange={(e) => handleRowChange(index, 'medicineName', e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm font-semibold text-gray-800 w-full"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={line.matchedMedicineId || ''}
                            onChange={(e) => handleRowChange(index, 'matchedMedicineId', e.target.value)}
                            className={`border rounded px-2 py-1 text-sm w-full bg-white font-medium ${
                              lowConfidence ? 'border-yellow-400 text-yellow-800' : 'border-gray-300 text-gray-800'
                            }`}
                          >
                            <option value="">-- Unresolved (Select Match) --</option>
                            {medicines.map(m => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                          {line.matchConfidence && (
                            <span className={`text-[10px] font-bold ${lowConfidence ? 'text-yellow-600' : 'text-green-600'} mt-1 block`}>
                              Confidence: {(line.matchConfidence * 100).toFixed(0)}%
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={line.batchNo}
                            onChange={(e) => handleRowChange(index, 'batchNo', e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm font-mono text-gray-800 w-24"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="date"
                            value={line.expiryDate}
                            onChange={(e) => handleRowChange(index, 'expiryDate', e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm text-gray-800 w-32"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            value={line.quantity}
                            onChange={(e) => handleRowChange(index, 'quantity', parseInt(e.target.value) || 0)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm text-gray-800 w-16 text-center"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            step="0.01"
                            value={line.purchasePrice}
                            onChange={(e) => handleRowChange(index, 'purchasePrice', parseFloat(e.target.value) || 0)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm text-gray-800 w-20 text-center"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            value={line.gstPercent}
                            onChange={(e) => handleRowChange(index, 'gstPercent', parseInt(e.target.value) || 0)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm text-gray-800 w-16 text-center"
                          />
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-900 text-sm">
                          PKR {line.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
