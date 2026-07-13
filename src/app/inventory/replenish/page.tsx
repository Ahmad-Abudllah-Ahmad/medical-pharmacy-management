'use client'

import { useState, useEffect } from 'react'
import {
  ArrowTrendingUpIcon,
  SparklesIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  DocumentPlusIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'

interface Suggestion {
  id: string
  medicineId: string
  medicineName: string
  genericName?: string
  currentStock: number
  reorderPoint: number
  suggestedQty: number
  avgDailySales: number
  daysToStockout: number
  urgencyScore: number
  aiExplanation: string
  supplierId: string
  supplierName: string
  companyName: string
}

export default function SmartReplenishment() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [reordering, setReordering] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState<Suggestion | null>(null)

  const fetchSuggestions = async () => {
    try {
      const res = await fetch('/api/inventory/replenish')
      if (res.ok) {
        const data = await res.json()
        setSuggestions(data.suggestions || [])
        if (data.suggestions && data.suggestions.length > 0) {
          setActiveSuggestion(data.suggestions[0])
        }
      }
    } catch (err) {
      console.error('Error fetching replenishment suggestions:', err)
    }
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      await fetchSuggestions()
      setLoading(false)
    }
    load()
  }, [])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(suggestions.map(s => s.id))
    } else {
      setSelectedItems([])
    }
  }

  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedItems([...selectedItems, id])
    } else {
      setSelectedItems(selectedItems.filter(item => item !== id))
    }
  }

  const handleBulkReorder = async () => {
    if (selectedItems.length === 0) {
      alert('Please select at least one item to reorder')
      return
    }

    setReordering(true)
    try {
      const selectedSuggestions = suggestions.filter(s => selectedItems.includes(s.id))
      const res = await fetch('/api/inventory/replenish/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: selectedSuggestions })
      })

      if (res.ok) {
        const data = await res.json()
        alert(`Successfully generated ${data.count} Draft Purchase Order(s) grouped by supplier!`)
        setSelectedItems([])
        await fetchSuggestions()
      } else {
        alert('Failed to generate purchase orders')
      }
    } catch (err) {
      console.error('Error generating POs:', err)
      alert('Network error during bulk PO generation')
    } finally {
      setReordering(false)
    }
  }

  const handleSingleReorder = async (suggestion: Suggestion, qty: number) => {
    setReordering(true)
    try {
      const res = await fetch('/api/inventory/replenish/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          items: [{
            ...suggestion,
            suggestedQty: qty
          }] 
        })
      })

      if (res.ok) {
        const data = await res.json()
        alert(`Successfully generated Draft Purchase Order for ${qty} units of ${suggestion.medicineName}!`)
        setSelectedItems([])
        await fetchSuggestions()
      } else {
        alert('Failed to generate purchase order')
      }
    } catch (err) {
      console.error('Error generating PO:', err)
      alert('Network error during PO generation')
    } finally {
      setReordering(false)
    }
  }

  const getUrgencyColor = (score: number) => {
    if (score >= 0.8) return 'text-red-600 bg-red-50 border-red-100 shadow-sm shadow-red-100'
    if (score >= 0.5) return 'text-orange-600 bg-orange-50 border-orange-100'
    return 'text-blue-600 bg-blue-50 border-blue-100'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <ArrowPathIcon className="animate-spin h-8 w-8 text-blue-600 mr-2" />
        <span>Computing Daily Velocity and AI Forecasts...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <ArrowTrendingUpIcon className="h-7 w-7 text-blue-600 mr-2" />
            AI Smart Replenishment Planner
          </h1>
          <p className="text-gray-600">Continuous rolling sales analysis, time-series demand forecasting, and automated reorder signals.</p>
        </div>
        <button
          onClick={handleBulkReorder}
          disabled={reordering || selectedItems.length === 0}
          className={`px-4 py-2 rounded-lg font-medium transition flex items-center shadow-lg ${
            selectedItems.length > 0
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-600/30'
              : 'bg-gray-150 text-gray-400 cursor-not-allowed'
          }`}
        >
          <DocumentPlusIcon className="h-5 w-5 mr-1" />
          {reordering ? 'Generating...' : `Bulk Create PO (${selectedItems.length})`}
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Suggestions Table */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <span className="text-sm font-semibold text-gray-700">Replenishment Signals</span>
              <span className="text-xs text-gray-500 font-mono">Algorithm: time-series time-rolling regression</span>
            </div>

            {suggestions.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                All inventory molecules are operating within standard safety thresholds. No reorder triggers needed.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          checked={selectedItems.length === suggestions.length && suggestions.length > 0}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Molecule / Medicine
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Stock Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Daily Velocity
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Shortage Urgency
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-150">
                    {suggestions.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setActiveSuggestion(item)}
                        className={`hover:bg-blue-50/30 cursor-pointer transition ${
                          activeSuggestion?.id === item.id ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(item.id)}
                            onChange={(e) => handleSelectItem(item.id, e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div>
                            <div className="text-sm font-bold text-gray-950">{item.medicineName}</div>
                            <div className="text-xs text-gray-500 font-mono">{item.companyName} | {item.genericName}</div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div>
                            <div className="text-sm text-gray-900">
                              Stock: **{item.currentStock}** / Min: **{item.reorderPoint}**
                            </div>
                            <div className="text-xs text-red-600">
                              Stockout in **{item.daysToStockout}** day(s)
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div>
                            <div className="text-sm text-gray-900">{item.avgDailySales} units/day</div>
                            <div className="text-xs text-gray-500">Rec. Order: **{item.suggestedQty}**</div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2 py-1 text-xs font-bold rounded-full border ${getUrgencyColor(item.urgencyScore)}`}>
                            {item.urgencyScore >= 0.8 ? 'CRITICAL' : item.urgencyScore >= 0.5 ? 'HIGH' : 'NORMAL'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: AI Analysis Card Panel */}
        <div>
          <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
              <SparklesIcon className="h-5 w-5 text-yellow-500" />
              <h3 className="text-base font-bold text-gray-900">PharmaNet AI Analysis</h3>
            </div>

            {activeSuggestion ? (() => {
              const curStock = activeSuggestion.currentStock
              const reorderPt = activeSuggestion.reorderPoint
              const sugQty = activeSuggestion.suggestedQty
              const days = activeSuggestion.daysToStockout
              const maxVal = Math.max(curStock, reorderPt, sugQty * 1.5, 100)
              
              const getXVal = (dayNum: number) => {
                return 40 + (dayNum / 30) * 320
              }
              const getYVal = (stockVal: number) => {
                return 170 - (stockVal / maxVal) * 140
              }

              return (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Selected Molecule</h4>
                    <p className="text-base font-bold text-gray-900">{activeSuggestion.medicineName}</p>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Assigned supplier</h4>
                    <p className="text-sm font-medium text-gray-900">{activeSuggestion.supplierName}</p>
                  </div>

                  <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                    <h4 className="text-xs font-bold text-blue-800 uppercase mb-2 flex items-center">
                      <SparklesIcon className="h-4 w-4 mr-1 text-blue-600" />
                      Demand Forecasting logic
                    </h4>
                    <p className="text-sm text-blue-900 leading-relaxed font-medium">
                      {activeSuggestion.aiExplanation}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Suggested replenishment qty:</span>
                      <span className="font-bold text-gray-950">{activeSuggestion.suggestedQty} units</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Days to absolute stockout:</span>
                      <span className="font-bold text-red-600">{activeSuggestion.daysToStockout} days</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Est. gross cost:</span>
                      <span className="font-bold text-gray-950">PKR {(activeSuggestion.suggestedQty * 10).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* SVG Chart */}
                  <div className="pt-2">
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">30-Day AI Stock Forecast & Scenarios</h4>
                    <div className="relative">
                      <svg viewBox="0 0 400 200" className="w-full h-44 bg-slate-950 rounded-xl p-3 shadow-inner">
                        {/* Grid Lines */}
                        <line x1={getXVal(0)} y1={getYVal(maxVal)} x2={getXVal(30)} y2={getYVal(maxVal)} stroke="#1e293b" strokeWidth="1" />
                        <line x1={getXVal(0)} y1={getYVal(maxVal * 0.75)} x2={getXVal(30)} y2={getYVal(maxVal * 0.75)} stroke="#1e293b" strokeWidth="1" />
                        <line x1={getXVal(0)} y1={getYVal(maxVal * 0.5)} x2={getXVal(30)} y2={getYVal(maxVal * 0.5)} stroke="#1e293b" strokeWidth="1" />
                        <line x1={getXVal(0)} y1={getYVal(maxVal * 0.25)} x2={getXVal(30)} y2={getYVal(maxVal * 0.25)} stroke="#1e293b" strokeWidth="1" />
                        <line x1={getXVal(0)} y1={getYVal(0)} x2={getXVal(30)} y2={getYVal(0)} stroke="#334155" strokeWidth="1.5" />
                        
                        {/* Grid X Gridlines */}
                        <line x1={getXVal(10)} y1={getYVal(maxVal)} x2={getXVal(10)} y2={getYVal(0)} stroke="#1e293b" strokeWidth="1" />
                        <line x1={getXVal(20)} y1={getYVal(maxVal)} x2={getXVal(20)} y2={getYVal(0)} stroke="#1e293b" strokeWidth="1" />
                        
                        {/* Y-Axis Label */}
                        <text x="5" y={getYVal(maxVal) + 4} className="text-[9px] fill-slate-500 font-mono font-semibold">{Math.round(maxVal)}</text>
                        <text x="5" y={getYVal(maxVal * 0.5) + 4} className="text-[9px] fill-slate-500 font-mono font-semibold">{Math.round(maxVal * 0.5)}</text>
                        <text x="5" y={getYVal(0) - 2} className="text-[9px] fill-slate-500 font-mono font-semibold">0</text>
                        
                        {/* X-Axis Label */}
                        <text x={getXVal(0) - 5} y="192" className="text-[9px] fill-slate-500 font-mono font-semibold">Today</text>
                        <text x={getXVal(10) - 12} y="192" className="text-[9px] fill-slate-500 font-mono font-semibold">Day 10</text>
                        <text x={getXVal(20) - 12} y="192" className="text-[9px] fill-slate-500 font-mono font-semibold">Day 20</text>
                        <text x={getXVal(30) - 25} y="192" className="text-[9px] fill-slate-500 font-mono font-semibold">Day 30</text>

                        {/* Safety Limit (Amber Dotted) */}
                        <line x1={getXVal(0)} y1={getYVal(reorderPt)} x2={getXVal(30)} y2={getYVal(reorderPt)} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" />
                        
                        {/* Scenario A: Status Quo Stockout Line (Solid Red) */}
                        <path d={`M ${getXVal(0)} ${getYVal(curStock)} L ${getXVal(days)} ${getYVal(0)} L ${getXVal(30)} ${getYVal(0)}`} fill="none" stroke="#ef4444" strokeWidth="2.5" />
                        
                        {/* Scenario B: Standard Reorder Suggested (Dotted Green) */}
                        <path d={`M ${getXVal(0)} ${getYVal(curStock)} L ${getXVal(days)} ${getYVal(0)} L ${getXVal(days)} ${getYVal(sugQty)} L ${getXVal(30)} ${getYVal(sugQty)}`} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />

                        {/* Scenario C: AI-Recommended Bulk Buy (Dotted Purple) */}
                        <path d={`M ${getXVal(0)} ${getYVal(curStock)} L ${getXVal(days)} ${getYVal(0)} L ${getXVal(days)} ${getYVal(sugQty * 1.5)} L ${getXVal(30)} ${getYVal(sugQty * 1.5)}`} fill="none" stroke="#a78bfa" strokeWidth="2" strokeDasharray="4 2" />
                        
                        {/* Dots on points */}
                        <circle cx={getXVal(0)} cy={getYVal(curStock)} r="3" fill="#38bdf8" />
                        <circle cx={getXVal(days)} cy={getYVal(0)} r="3" fill="#ef4444" />
                      </svg>
                    </div>
                    {/* Legend */}
                    <div className="grid grid-cols-3 gap-1 mt-2 text-[10px] font-semibold">
                      <span className="text-red-500 flex items-center">
                        <span className="w-2.5 h-0.5 bg-red-500 mr-1 inline-block"></span>
                        Status Quo
                      </span>
                      <span className="text-green-500 flex items-center">
                        <span className="w-2.5 h-0.5 border-t border-dashed border-green-500 mr-1 inline-block"></span>
                        Standard ({sugQty})
                      </span>
                      <span className="text-purple-400 flex items-center">
                        <span className="w-2.5 h-0.5 border-t border-dashed border-purple-400 mr-1 inline-block"></span>
                        Bulk ({Math.round(sugQty * 1.5)})
                      </span>
                    </div>
                  </div>

                  {/* Profit-Maximized Recommendation Card */}
                  <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-purple-700 bg-purple-100 px-2 py-0.5 rounded flex items-center">
                        <SparklesIcon className="h-3.5 w-3.5 mr-0.5 text-purple-600" />
                        AI BULK BUY RECOMMENDATION
                      </span>
                      <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded">
                        +8% Margin Boost
                      </span>
                    </div>
                    <p className="text-xs text-purple-900 leading-relaxed font-semibold">
                      Buy <span className="font-bold underline">{Math.round(sugQty * 1.5)} units</span> instead of standard {sugQty} to unlock a <span className="font-bold text-green-700">10% Wholesale Volume Discount</span> from {activeSuggestion.supplierName}. 
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-purple-200/50">
                      <div>
                        <span className="text-purple-600 block">Unit Cost:</span>
                        <span className="font-bold text-purple-900">PKR 9.00 <span className="line-through text-[10px] text-purple-400">PKR 10.00</span></span>
                      </div>
                      <div>
                        <span className="text-purple-600 block">Extra Profit:</span>
                        <span className="font-bold text-green-700">+PKR {Math.round(sugQty * 1.5 * 1.5)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Order Actions */}
                  <div className="pt-2 flex flex-col space-y-2">
                    <button
                      onClick={() => handleSingleReorder(activeSuggestion, Math.round(sugQty * 1.5))}
                      disabled={reordering}
                      className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white font-bold py-2.5 px-4 rounded-lg shadow-md hover:shadow-lg transition flex items-center justify-center space-x-1.5"
                    >
                      <SparklesIcon className="h-5 w-5" />
                      <span>Approve Recommended Bulk Buy ({Math.round(sugQty * 1.5)})</span>
                    </button>
                    <button
                      onClick={() => handleSingleReorder(activeSuggestion, sugQty)}
                      disabled={reordering}
                      className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold py-2 px-4 rounded-lg hover:shadow transition flex items-center justify-center"
                    >
                      <span>Approve Standard Reorder ({sugQty})</span>
                    </button>
                  </div>
                </div>
              )
            })() : (
              <p className="text-sm text-gray-500 py-12 text-center">
                Select an item in the suggestions list to load RAG analytics.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
