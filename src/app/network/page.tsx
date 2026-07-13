'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  GlobeAltIcon,
  BuildingOfficeIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
  PlusIcon,
  CreditCardIcon,
  ShoppingBagIcon,
  MapIcon,
  SparklesIcon,
  ExclamationTriangleIcon,
  TruckIcon,
  CheckCircleIcon,
  ClipboardDocumentCheckIcon
} from '@heroicons/react/24/outline'

interface Connection {
  id: string
  distributorId: string
  pharmacyId: string
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED'
  creditLimit: number
  creditDays: number
  approvedAt?: string
  distributor?: {
    name: string
    city: string
    phone: string
    licenseNumber?: string
  }
  pharmacy?: {
    name: string
    city: string
    phone: string
    email?: string
    licenseNumber?: string
    province?: string
  }
}

interface DemandAlert {
  id: string
  name: string
  currentStock: number
  minStock: number
  companyName: string
  genericName?: string
  requestedQty?: number
  suggestedQty?: number
  distributorId?: string
  distributorName?: string
  linkedDistributors?: Array<{ id: string; name: string }>
}

interface DemandOrder {
  id: string
  poNumber: string
  status: string
  totalItems: number
  estimatedTotal: number
  urgencyLevel: string
  createdAt: string
  pharmacy?: {
    name: string
    city: string
  }
  items?: Array<{
    id: string
    medicineName: string
    requestedQty: number
  }>
}

export default function PharmaNetNetwork() {
  const [portalView, setPortalView] = useState<'retailer' | 'distributor'>('retailer')
  const [activeTab, setActiveTab] = useState<'connections' | 'alerts' | 'orders' | 'link-requests'>('connections')
  const { user } = useAuth()
  
  // Data States
  const [connections, setConnections] = useState<Connection[]>([])
  const [catalogDistributors, setCatalogDistributors] = useState<any[]>([])
  const [demandAlerts, setDemandAlerts] = useState<DemandAlert[]>([])
  const [demandOrders, setDemandOrders] = useState<DemandOrder[]>([])
  
  // Selection and form states
  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [submittingDemand, setSubmittingDemand] = useState(false)
  const [processingActionId, setProcessingActionId] = useState<string | null>(null)

  // Force and lock view depending on user role
  useEffect(() => {
    if (user) {
      if (user.organizationType === 'DISTRIBUTOR') {
        setPortalView('distributor')
        setActiveTab('orders')
      } else if (user.organizationType === 'PHARMACY') {
        setPortalView('retailer')
      }
    }
  }, [user])

  const fetchConnections = async () => {
    try {
      const orgParam = user?.organizationId || 'default-org'
      const res = await fetch(`/api/network?orgId=${orgParam}`)
      if (res.ok) {
        const data = await res.json()
        setConnections(data.connections || [])
      }
    } catch (err) {
      console.error('Error fetching connections:', err)
    }
  }

  const fetchCatalogDistributors = async () => {
    try {
      const orgParam = user?.organizationId || 'default-org'
      const res = await fetch(`/api/network?type=all-distributors&orgId=${orgParam}`)
      if (res.ok) {
        const data = await res.json()
        setCatalogDistributors(data.distributors || [])
      }
    } catch (err) {
      console.error('Error loading distributors catalog:', err)
    }
  }

  const fetchDemandAlerts = async () => {
    try {
      const orgParam = user?.organizationId || 'default-org'
      const res = await fetch(`/api/network/demands?type=alerts&orgId=${orgParam}`)
      if (res.ok) {
        const data = await res.json()
        // Map quantity and pre-selected distributor to each low stock item
        const mapped = (data.alerts || []).map((a: any) => ({
          ...a,
          requestedQty: a.suggestedQty || 50,
          distributorId: a.distributorId || 'default-dist'
        }))
        setDemandAlerts(mapped)
      }
    } catch (err) {
      console.error('Error loading demand alerts:', err)
    }
  }

  const fetchDemandOrders = async () => {
    try {
      const orgParam = user?.organizationId || 'default-org'
      const apiView = portalView === 'distributor' ? 'distributor' : 'pharmacy'
      const res = await fetch(`/api/network/demands?view=${apiView}&orgId=${orgParam}`)
      if (res.ok) {
        const data = await res.json()
        setDemandOrders(data.orders || [])
      }
    } catch (err) {
      console.error('Error loading demand orders:', err)
    }
  }

  useEffect(() => {
    let active = true

    const loadAll = async () => {
      setLoading(true)
      
      const orgParam = user?.organizationId || 'default-org'
      const apiView = portalView === 'distributor' ? 'distributor' : 'pharmacy'

      // Prepare requests
      const requests = [
        fetch(`/api/network?orgId=${orgParam}`),
        fetch(`/api/network/demands?view=${apiView}&orgId=${orgParam}`)
      ]

      if (portalView === 'retailer') {
        requests.push(fetch(`/api/network?type=all-distributors&orgId=${orgParam}`))
        requests.push(fetch(`/api/network/demands?type=alerts&orgId=${orgParam}`))
      }

      try {
        const responses = await Promise.all(requests)
        
        if (!active) return

        // Response 0: Connections
        if (responses[0].ok) {
          const data = await responses[0].json()
          setConnections(data.connections || [])
        }
        
        // Response 1: Demand Orders
        if (responses[1].ok) {
          const data = await responses[1].json()
          setDemandOrders(data.orders || [])
        }

        if (portalView === 'retailer') {
          // Response 2: Catalog Distributors
          if (responses[2] && responses[2].ok) {
            const data = await responses[2].json()
            setCatalogDistributors(data.distributors || [])
          }
          // Response 3: Demand Alerts
          if (responses[3] && responses[3].ok) {
            const data = await responses[3].json()
            const mapped = (data.alerts || []).map((a: any) => ({
              ...a,
              requestedQty: a.suggestedQty || 50,
              distributorId: a.distributorId || 'default-dist'
            }))
            setDemandAlerts(mapped)
          }
        }
      } catch (err) {
        console.error('Error loading data:', err)
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    if (user) {
      loadAll()
    }

    return () => {
      active = false
    }
  }, [portalView, user])

  const handleRequestConnection = async (distributorId: string) => {
    try {
      const orgParam = user?.organizationId || 'default-org'
      const res = await fetch('/api/network', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          distributorId,
          pharmacyId: orgParam,
          creditLimit: 75000,
          creditDays: 15
        })
      })

      if (res.ok) {
        alert('Connection Request successfully sent to distributor!')
        await Promise.all([fetchConnections(), fetchCatalogDistributors()])
      } else {
        alert('Failed to request connection')
      }
    } catch (err) {
      console.error('Error sending link request:', err)
    }
  }

  const handleAlertQtyChange = (id: string, qty: number) => {
    setDemandAlerts(prev => prev.map(a => a.id === id ? { ...a, requestedQty: qty } : a))
  }

  const handleAlertDistributorChange = (id: string, distributorId: string) => {
    setDemandAlerts(prev => prev.map(a => a.id === id ? { ...a, distributorId } : a))
  }

  const handleSelectAlert = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedAlerts([...selectedAlerts, id])
    } else {
      setSelectedAlerts(selectedAlerts.filter(item => item !== id))
    }
  }

  const handleSelectAllAlerts = (checked: boolean) => {
    if (checked) {
      setSelectedItems(demandAlerts.map(a => a.id))
    } else {
      setSelectedItems([])
    }
  }

  const setSelectedItems = (ids: string[]) => {
    setSelectedAlerts(ids)
  }

  const handleSubmitDemand = async () => {
    if (selectedAlerts.length === 0) {
      alert('Please select at least one low-stock medicine to approve')
      return
    }

    setSubmittingDemand(true)
    try {
      const orgParam = user?.organizationId || 'default-org'
      const selectedMeds = demandAlerts.filter(a => selectedAlerts.includes(a.id))
      const res = await fetch('/api/network/demands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          items: selectedMeds,
          orgId: orgParam,
          userId: user?.id
        })
      })

      if (res.ok) {
        alert('Approved demand request submitted to the distributor successfully!')
        setSelectedAlerts([])
        await Promise.all([fetchDemandAlerts(), fetchDemandOrders()])
        setActiveTab('orders')
      } else {
        alert('Failed to submit demand request')
      }
    } catch (err) {
      console.error('Error submitting demand:', err)
    } finally {
      setSubmittingDemand(false)
    }
  }

  const handleOrderAction = async (orderId: string, action: 'approve' | 'reject' | 'pack' | 'ship' | 'delay' | 'deliver' | 'confirm_delivery') => {
    setProcessingActionId(orderId)
    try {
      const orgParam = user?.organizationId || 'default-org'
      const res = await fetch('/api/network/demands', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderId, 
          action,
          orgId: orgParam
        })
      })

      if (res.ok) {
        if (action === 'approve') {
          alert('Demand request approved successfully!')
        } else if (action === 'reject') {
          alert('Demand request rejected.')
        } else if (action === 'pack') {
          alert('Order status updated: PACKED.')
        } else if (action === 'ship') {
          alert('Order status updated: DISPATCHED (Shipped).')
        } else if (action === 'delay') {
          alert('Order status updated: DELAYED.')
        } else if (action === 'deliver') {
          alert('Order status updated: DELIVERED.')
        } else if (action === 'confirm_delivery') {
          alert('Delivery confirmed! Retailer inventory has been incremented.')
        }
        await Promise.all([fetchDemandOrders(), fetchDemandAlerts()])
      } else {
        alert('Failed to process demand action')
      }
    } catch (err) {
      console.error('Error running order action:', err)
    } finally {
      setProcessingActionId(null)
    }
  }

  const handleLinkAction = async (linkId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await fetch('/api/network', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkId, status })
      })

      if (res.ok) {
        alert(`Link request ${status.toLowerCase()} successfully!`)
        await fetchConnections()
      } else {
        alert('Failed to update connection link status')
      }
    } catch (err) {
      console.error('Error updating connection link:', err)
    }
  }

  const getStatusTextAndColor = (status: string) => {
    switch (status) {
      case 'SUBMITTED':
        return { text: 'Submitted (Pending Approval)', color: 'text-yellow-600 bg-yellow-50 border-yellow-100' }
      case 'PROCESSING':
        return { text: 'Approved (Processing)', color: 'text-blue-600 bg-blue-50 border-blue-100' }
      case 'PACKED':
        return { text: 'Packed (Ready for Dispatch)', color: 'text-indigo-600 bg-indigo-55 border-indigo-150' }
      case 'DELAYED':
        return { text: 'Delayed', color: 'text-red-500 bg-red-50 border-red-100' }
      case 'DISPATCHED':
        return { text: 'Shipped (In Transit)', color: 'text-purple-600 bg-purple-50 border-purple-100 animate-pulse' }
      case 'DELIVERED':
        return { text: 'Delivered (Completed) ✅', color: 'text-green-600 bg-green-50 border-green-100 font-bold' }
      case 'REJECTED':
        return { text: 'Rejected ❌', color: 'text-red-700 bg-red-50 border-red-200 font-medium' }
      default:
        return { text: status, color: 'text-gray-600 bg-gray-50 border-gray-100' }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <ArrowPathIcon className="animate-spin h-8 w-8 text-blue-600 mr-2" />
        <span>Loading Network Portal...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Banner and Toggle */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-150 p-6 flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <GlobeAltIcon className="h-8 w-8 text-blue-600 mr-2" />
            PharmaNet Pro Network Portal
          </h1>
          <p className="text-gray-600">Cross-tenant retail replenishment network, logistics sync, and ledger registry.</p>
        </div>

        {(user?.organizationType === 'PLATFORM') && (
          <div className="flex space-x-2 bg-gray-100 p-1.5 rounded-xl border self-start md:self-auto">
            <button
              onClick={() => {
                setPortalView('retailer')
                setActiveTab('connections')
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center ${
                portalView === 'retailer' ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-white/50'
              }`}
            >
              🛒 Retailer View
            </button>
            <button
              onClick={() => {
                setPortalView('distributor')
                setActiveTab('orders')
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center ${
                portalView === 'distributor' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-white/50'
              }`}
            >
              🏢 Distributor View
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {portalView === 'retailer' ? (
          <>
            <button
              onClick={() => setActiveTab('connections')}
              className={`py-3 px-6 border-b-2 font-semibold text-sm ${
                activeTab === 'connections' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Wholesale Catalog Connections
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`py-3 px-6 border-b-2 font-semibold text-sm flex items-center ${
                activeTab === 'alerts' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <SparklesIcon className="h-4.5 w-4.5 mr-1 text-yellow-500" />
              AI Threshold Auto-Alerts
              {demandAlerts.length > 0 && (
                <span className="ml-2 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-extrabold animate-bounce">
                  {demandAlerts.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-3 px-6 border-b-2 font-semibold text-sm ${
                activeTab === 'orders' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              My Outgoing Demands (Live Status)
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-3 px-6 border-b-2 font-semibold text-sm ${
                activeTab === 'orders' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Incoming Demand Requests
            </button>
            <button
              onClick={() => setActiveTab('link-requests')}
              className={`py-3 px-6 border-b-2 font-semibold text-sm flex items-center ${
                activeTab === 'link-requests' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Retailer Link Requests
              {connections.filter(c => c.status === 'PENDING').length > 0 && (
                <span className="ml-2 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
                  {connections.filter(c => c.status === 'PENDING').length}
                </span>
              )}
            </button>
          </>
        )}
      </div>

      {/* Connection Ledger Tab */}
      {activeTab === 'connections' && portalView === 'retailer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-150 p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center">
              <ShieldCheckIcon className="h-5 w-5 text-blue-600 mr-2" />
              Connected Wholesalers (Active Links)
            </h2>

            {connections.length === 0 ? (
              <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
                No active linked distributors. Request connection links from the directory catalog.
              </div>
            ) : (
              <div className="space-y-4">
                {connections.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl border border-gray-150 flex items-center justify-between bg-gray-50/50">
                    <div className="flex items-center space-x-4">
                      <BuildingOfficeIcon className="h-10 w-10 text-gray-400 p-2 bg-gray-150 rounded-lg" />
                      <div>
                        <h3 className="text-base font-bold text-gray-950">{c.distributor?.name}</h3>
                        <p className="text-xs text-gray-500">{c.distributor?.city} | Phone: {c.distributor?.phone}</p>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-xs font-semibold text-gray-600 bg-white border px-2 py-0.5 rounded flex items-center">
                            <CreditCardIcon className="h-3.5 w-3.5 mr-1" />
                            Credit Limit: PKR {c.creditLimit.toLocaleString()}
                          </span>
                          <span className="text-xs font-semibold text-gray-600 bg-white border px-2 py-0.5 rounded">
                            Credit Days: {c.creditDays} days
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${getStatusBadge(c.status)}`}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Directory Catalogue */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-150 p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center">
              <BuildingOfficeIcon className="h-5 w-5 text-gray-600 mr-2" />
              City Distributors Directory
            </h2>

            <div className="space-y-3">
              {catalogDistributors.map((d) => (
                <div key={d.id} className="p-3 bg-gray-50 rounded-lg border border-gray-150 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">{d.name}</h4>
                    <p className="text-xs text-gray-500">License: {d.licenseNumber || 'DRAP-VERIFIED'}</p>
                    <p className="text-xs text-gray-500">City: {d.city}</p>
                  </div>
                  {d.connectionStatus === 'NOT_CONNECTED' ? (
                    <button
                      onClick={() => handleRequestConnection(d.id)}
                      className="bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-blue-700 transition flex items-center"
                    >
                      <PlusIcon className="h-4 w-4 mr-0.5" />
                      Request Link
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-gray-500 bg-white px-2.5 py-1 rounded border">
                      {d.connectionStatus}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Threshold Auto-Alerts Tab */}
      {activeTab === 'alerts' && portalView === 'retailer' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-150 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <SparklesIcon className="h-6 w-6 text-yellow-500" />
              <h2 className="text-lg font-bold text-gray-950">AI Threshold Auto-Detection (&lt; 5 pieces)</h2>
            </div>
            <button
              onClick={handleSubmitDemand}
              disabled={submittingDemand || selectedAlerts.length === 0}
              className={`px-5 py-2.5 rounded-lg font-semibold transition flex items-center shadow-lg ${
                selectedAlerts.length > 0
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-600/30'
                  : 'bg-gray-150 text-gray-400 cursor-not-allowed'
              }`}
            >
              <ClipboardDocumentCheckIcon className="h-5 w-5 mr-1" />
              {submittingDemand ? 'Submitting...' : `Approve & Submit Demand (${selectedAlerts.length})`}
            </button>
          </div>

          {demandAlerts.length === 0 ? (
            <div className="text-center py-16 border border-dashed rounded-xl space-y-2 bg-gray-50/50">
              <CheckCircleIcon className="h-12 w-12 text-green-600 mx-auto" />
              <p className="font-bold text-gray-800 text-base">All molecules are safe!</p>
              <p className="text-sm text-gray-500 max-w-sm mx-auto">No inventory items are currently below the critical threshold of 5 pieces.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-150">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left w-12">
                      <input
                        type="checkbox"
                        onChange={(e) => handleSelectAllAlerts(e.target.checked)}
                        checked={selectedAlerts.length === demandAlerts.length && demandAlerts.length > 0}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Medicine Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Manufacturer</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Current Stock</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Linked Wholesaler</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Order Quantity</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-150">
                  {demandAlerts.map((med) => (
                    <tr key={med.id} className="hover:bg-blue-50/20">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedAlerts.includes(med.id)}
                          onChange={(e) => handleSelectAlert(med.id, e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <div className="text-sm font-bold text-gray-900">{med.name}</div>
                          <div className="text-xs text-gray-500">{med.genericName}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">{med.companyName}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="font-bold text-red-600 bg-red-50 border border-red-100 px-2.5 py-0.5 rounded-full">
                          {med.currentStock} pieces
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={med.distributorId}
                          onChange={(e) => handleAlertDistributorChange(med.id, e.target.value)}
                          className="border rounded px-2 py-1 text-xs font-semibold text-gray-800 bg-white shadow-sm focus:border-blue-500 focus:ring-blue-500 w-full max-w-[180px]"
                        >
                          {med.linkedDistributors && med.linkedDistributors.length > 0 ? (
                            med.linkedDistributors.map((d: any) => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))
                          ) : (
                            connections.filter(c => c.status === 'APPROVED').map(c => (
                              <option key={c.distributorId} value={c.distributorId}>{c.distributor?.name}</option>
                            ))
                          )}
                          {(!med.linkedDistributors || med.linkedDistributors.length === 0) && connections.filter(c => c.status === 'APPROVED').length === 0 && (
                            <option value={med.distributorId}>{med.distributorName || 'Al-Hafiz Distributors'}</option>
                          )}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <input
                            type="number"
                            value={med.requestedQty || 50}
                            onChange={(e) => handleAlertQtyChange(med.id, parseInt(e.target.value) || 0)}
                            className="border rounded px-2 py-1 text-sm font-semibold text-center w-24 text-gray-800"
                          />
                          <span className="text-[10px] text-blue-600 font-semibold mt-1">
                            🤖 AI Suggestion: {med.suggestedQty || 50}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Demand Orders List (Retailer Outgoing / Distributor Incoming) */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-150 p-6 space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center justify-between">
            <span>
              {portalView === 'retailer' ? 'My Outgoing Demands (Live Status & History)' : 'Incoming Demand Requests Ledger'}
            </span>
            <span className="text-xs font-semibold text-gray-500 font-mono">
              Total: {demandOrders.length} demand(s)
            </span>
          </h2>

          {demandOrders.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
              No demand orders found in the ledger history.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-150">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Demand Ref</th>
                    {portalView === 'distributor' && (
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Retail Pharmacy</th>
                    )}
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Fulfillment Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Item Count</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Est. Total Cost</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Created Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-150">
                  {demandOrders.map((order) => {
                    const statusMeta = getStatusTextAndColor(order.status)
                    const isProcessing = processingActionId === order.id
                    return (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-bold text-sm text-gray-900 font-mono">{order.poNumber}</td>
                        {portalView === 'distributor' && (
                          <td className="px-4 py-3 text-sm text-gray-800">
                            <div>
                              <div className="font-semibold text-gray-950">{order.pharmacy?.name}</div>
                              <div className="text-xs text-gray-500">{order.pharmacy?.city}</div>
                            </div>
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full border ${statusMeta.color}`}>
                            {statusMeta.text}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-800">{order.totalItems} formulation(s)</td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-950">PKR {order.estimatedTotal.toLocaleString()}</td>
                        <td className="px-4 py-3 text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-sm font-medium">
                          {/* Retailer Actions */}
                          {portalView === 'retailer' && (
                            <>
                              {order.status === 'REJECTED' ? (
                                <span className="text-xs text-red-600 font-semibold bg-red-50 px-2 py-1 rounded">
                                  Rejected by Wholesaler
                                </span>
                              ) : order.status === 'DELIVERED' ? (
                                <span className="text-xs text-green-600 font-semibold flex items-center bg-green-50 px-2.5 py-1 rounded">
                                  <CheckCircleIcon className="h-4 w-4 mr-0.5 text-green-500" />
                                  Stock Ingested
                                </span>
                              ) : order.status === 'SUBMITTED' ? (
                                <span className="text-xs text-gray-400 italic">Awaiting Wholesaler Approval...</span>
                              ) : (
                                <button
                                  onClick={() => handleOrderAction(order.id, 'confirm_delivery')}
                                  disabled={isProcessing}
                                  className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center transition shadow-md shadow-green-600/20"
                                >
                                  <CheckCircleIcon className="h-4 w-4 mr-1" />
                                  Confirm Delivery
                                </button>
                              )}
                            </>
                          )}

                          {/* Distributor Actions */}
                          {portalView === 'distributor' && (
                            <>
                              {order.status === 'SUBMITTED' ? (
                                <div className="flex space-x-2">
                                  <button
                                    onClick={() => handleOrderAction(order.id, 'approve')}
                                    disabled={isProcessing}
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleOrderAction(order.id, 'reject')}
                                    disabled={isProcessing}
                                    className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : order.status === 'REJECTED' ? (
                                <span className="text-xs text-red-600 font-bold bg-red-50 border border-red-200 px-2.5 py-1 rounded">
                                  Rejected ❌
                                </span>
                              ) : order.status === 'DELIVERED' ? (
                                <span className="text-xs text-green-600 font-bold bg-green-50 border border-green-200 px-2.5 py-1 rounded">
                                  Delivered (Completed) ✅
                                </span>
                              ) : (
                                <div className="flex items-center space-x-2">
                                  <span className="text-xs text-gray-500">Status:</span>
                                  <select
                                    value={order.status}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      let action: any = null;
                                      if (val === 'PROCESSING') action = 'approve';
                                      else if (val === 'PACKED') action = 'pack';
                                      else if (val === 'DISPATCHED') action = 'ship';
                                      else if (val === 'DELAYED') action = 'delay';
                                      else if (val === 'DELIVERED') action = 'deliver';
                                      
                                      if (action) {
                                        handleOrderAction(order.id, action);
                                      }
                                    }}
                                    disabled={isProcessing}
                                    className="border rounded px-2 py-1 text-xs font-semibold text-gray-800 bg-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                  >
                                    <option value="PROCESSING">Approved (Processing)</option>
                                    <option value="PACKED">Packed (Ready)</option>
                                    <option value="DISPATCHED">Shipped (In Transit)</option>
                                    <option value="DELAYED">Delayed</option>
                                    <option value="DELIVERED">Delivered</option>
                                  </select>
                                </div>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Retailer Link Requests (Distributor View) */}
      {activeTab === 'link-requests' && portalView === 'distributor' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-150 p-6 space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center justify-between">
            <span>Retailer Link Requests Ledger</span>
            <span className="text-xs font-semibold text-gray-500 font-mono">
              Total: {connections.length} request(s)
            </span>
          </h2>

          {connections.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
              No link requests from retail pharmacies found.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-150">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Retail Pharmacy</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Region / City</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">License Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Credit Limit</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Credit Days</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-150">
                  {connections.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div>
                          <div className="font-bold text-gray-950">{c.pharmacy?.name}</div>
                          <div className="text-xs text-gray-500">Email: {c.pharmacy?.email || 'N/A'}</div>
                          <div className="text-xs text-gray-500">Phone: {c.pharmacy?.phone || 'N/A'}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">{c.pharmacy?.city}, {c.pharmacy?.province}</td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        <span className="bg-blue-50 text-blue-600 border border-blue-150 text-[10px] px-2 py-0.5 rounded font-bold">
                          {c.pharmacy?.licenseNumber || 'DRAP-VERIFIED'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900 font-sans">PKR {c.creditLimit.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-gray-850">{c.creditDays} days</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full ${getStatusBadge(c.status)}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">
                        {c.status === 'PENDING' ? (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleLinkAction(c.id, 'APPROVED')}
                              className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleLinkAction(c.id, 'REJECTED')}
                              className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">No actions available</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'APPROVED': return 'bg-green-50 text-green-600 border border-green-150'
    case 'PENDING': return 'bg-yellow-50 text-yellow-600 border border-yellow-150'
    case 'SUSPENDED': return 'bg-red-50 text-red-600 border border-red-150'
    default: return 'bg-gray-50 text-gray-600 border border-gray-150'
  }
}
