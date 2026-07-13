'use client'

import { useState, useEffect } from 'react'
import {
  BellAlertIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  CheckCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'

interface DrugAlert {
  id: string
  title: string
  description: string
  alertType: 'DRUG_RECALL' | 'COUNTERFEIT_WARNING' | 'SHORTAGE_ALERT' | 'PRICE_REVISION' | 'DRAP_NOTICE'
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'EMERGENCY'
  drapReference?: string
  isResolved: boolean
  createdAt: string
  affectedMedicines: any // JSON array
}

interface Batch {
  id: string
  batchNo: string
  quantity: number
  isRecalled: boolean
  recallReason: string | null
  medicine: {
    name: string
    company: { name: string }
  }
}

export default function DrugRecallCenter() {
  const [alerts, setAlerts] = useState<DrugAlert[]>([])
  const [recalledBatches, setRecalledBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  
  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [alertType, setAlertType] = useState('DRUG_RECALL')
  const [severity, setSeverity] = useState('CRITICAL')
  const [drapRef, setDrapRef] = useState('')
  const [targetBatch, setTargetBatch] = useState('')
  const [targetMedicine, setTargetMedicine] = useState('')
  const [publishing, setPublishing] = useState(false)

  const fetchAlerts = async () => {
    try {
      const res = await fetch('/api/alerts')
      if (res.ok) {
        const data = await res.json()
        setAlerts(data.alerts || [])
      }
    } catch (err) {
      console.error('Error loading alerts:', err)
    }
  }

  const fetchRecalledBatches = async () => {
    try {
      // Query medicines to identify if any matching active batch is quarantined
      const res = await fetch('/api/medicines')
      if (res.ok) {
        const data = await res.json()
        const allMedicines = data.data || []
        const list: Batch[] = []
        allMedicines.forEach((m: any) => {
          m.batches?.forEach((b: any) => {
            if (b.isRecalled) {
              list.push({
                ...b,
                medicine: {
                  name: m.name,
                  company: m.company
                }
              })
            }
          })
        })
        setRecalledBatches(list)
      }
    } catch (err) {
      console.error('Error loading active batch recalls:', err)
    }
  }

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true)
      await Promise.all([fetchAlerts(), fetchRecalledBatches()])
      setLoading(false)
    }
    loadAll()
  }, [])

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !description || !targetBatch) {
      alert('Please fill out all required fields')
      return
    }

    setPublishing(true)
    try {
      const payload = {
        title,
        description,
        alertType,
        severity,
        drapReference: drapRef,
        affectedMedicines: [
          {
            medicineName: targetMedicine || 'Target Molecule',
            batchNos: [targetBatch.trim()],
            reason: description
          }
        ]
      }

      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        alert('Recall Alert published successfully and matching inventory batches quarantined!')
        setShowAddModal(false)
        // Reset form
        setTitle('')
        setDescription('')
        setDrapRef('')
        setTargetBatch('')
        setTargetMedicine('')
        
        await Promise.all([fetchAlerts(), fetchRecalledBatches()])
      } else {
        const err = await res.json()
        alert(`Error: ${err.error}`)
      }
    } catch (err) {
      console.error('Error creating alert:', err)
      alert('Failed to publish alert')
    } finally {
      setPublishing(false)
    }
  }

  const handleResolveAlert = async (alertId: string) => {
    if (!confirm('Resolve this recall advisory and lift the batch quarantines?')) return

    try {
      const res = await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId })
      })

      if (res.ok) {
        alert('Alert resolved and quarantine lifted!')
        await Promise.all([fetchAlerts(), fetchRecalledBatches()])
      } else {
        alert('Failed to resolve alert')
      }
    } catch (err) {
      console.error('Error resolving alert:', err)
    }
  }

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'EMERGENCY':
        return 'bg-red-500 text-white animate-pulse shadow-red-500/50 shadow-md'
      case 'CRITICAL':
        return 'bg-orange-500 text-white shadow-orange-500/50 shadow-md'
      case 'WARNING':
        return 'bg-yellow-500 text-black'
      default:
        return 'bg-blue-500 text-white'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <ArrowPathIcon className="animate-spin h-8 w-8 text-blue-600 mr-2" />
        <span>Loading Recall Advisories...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <BellAlertIcon className="h-7 w-7 text-red-600 mr-2" />
            Drug Recall & Regulation Center
          </h1>
          <p className="text-gray-600">Track official DRAP directives, quarantine counterfeit stock, and isolate risk batches.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition flex items-center shadow-lg shadow-red-600/30"
        >
          <PlusIcon className="h-5 w-5 mr-1" />
          Publish Alert
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Alerts Feed */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-orange-500 mr-2" />
              Active Drug Advisories & DRAP Recalls
            </h2>
            
            {alerts.length === 0 ? (
              <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
                No active recall alerts or safety notifications.
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border transition-all duration-300 ${
                      alert.isResolved
                        ? 'bg-gray-50 border-gray-200 opacity-75'
                        : 'bg-red-50/50 border-red-100 hover:shadow-lg'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${getSeverityBadge(alert.severity)}`}>
                            {alert.severity}
                          </span>
                          <span className="text-xs text-gray-500 font-mono">Ref: {alert.drapReference}</span>
                        </div>
                        <h3 className="text-base font-semibold text-gray-900">{alert.title}</h3>
                        <p className="text-sm text-gray-600">{alert.description}</p>
                        <p className="text-xs text-gray-400 mt-2">
                          Published on {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                      
                      {!alert.isResolved && (
                        <button
                          onClick={() => handleResolveAlert(alert.id)}
                          className="bg-green-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-green-700 transition"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Quarantined Stocks Ledger */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <ShieldCheckIcon className="h-5 w-5 text-green-600 mr-2" />
              Quarantined Store Batches ({recalledBatches.length})
            </h2>
            <p className="text-xs text-gray-500 mb-4">
              These items match active safety recalls and are **permanently locked** from POS checkout.
            </p>

            {recalledBatches.length === 0 ? (
              <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
                No active quarantined stock in the inventory.
              </div>
            ) : (
              <div className="space-y-3">
                {recalledBatches.map((b) => (
                  <div key={b.id} className="p-3 bg-red-50 rounded-lg border border-red-100 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-red-900">{b.medicine?.name}</h4>
                      <p className="text-xs text-red-700">Manufacturer: {b.medicine?.company?.name}</p>
                      <p className="text-xs text-gray-500 mt-1 font-mono">
                        Batch: **{b.batchNo}** | Qty: **{b.quantity}**
                      </p>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        LOCKED
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Alert Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-lg font-bold text-gray-900">Publish Safety Recall Alert</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateAlert} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Alert Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Abbott Recall: Solvalin Batch A-20"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Alert Type *</label>
                  <select
                    value={alertType}
                    onChange={(e) => setAlertType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                  >
                    <option value="DRUG_RECALL">Drug Recall</option>
                    <option value="COUNTERFEIT_WARNING">Counterfeit Warning</option>
                    <option value="PRICE_REVISION">Price Revision</option>
                    <option value="DRAP_NOTICE">DRAP Official Notice</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Severity Level *</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                  >
                    <option value="EMERGENCY">Emergency (Red)</option>
                    <option value="CRITICAL">Critical (Orange)</option>
                    <option value="WARNING">Warning (Yellow)</option>
                    <option value="INFO">Informational (Blue)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">DRAP Ref #</label>
                  <input
                    type="text"
                    value={drapRef}
                    onChange={(e) => setDrapRef(e.target.value)}
                    placeholder="e.g. DRAP-12345"
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Target Batch # *</label>
                  <input
                    type="text"
                    required
                    value={targetBatch}
                    onChange={(e) => setTargetBatch(e.target.value)}
                    placeholder="e.g. AUG-401 or P-102"
                    className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Target Medicine Name</label>
                <input
                  type="text"
                  value={targetMedicine}
                  onChange={(e) => setTargetMedicine(e.target.value)}
                  placeholder="e.g. Panadol 500mg"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Reason & Description *</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide clinical recall details or counterfeit detection markers..."
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-gray-150 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm shadow-md"
                >
                  {publishing ? 'Publishing...' : 'Publish Recall'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
