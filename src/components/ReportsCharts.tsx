'use client'

import React, { useState } from 'react'

// Common Tooltip Component
interface TooltipProps {
  active: boolean
  x: number
  y: number
  label: string
  value: string | number
}

function ChartTooltip({ active, x, y, label, value }: TooltipProps) {
  if (!active) return null
  return (
    <div
      className="absolute z-10 bg-gray-900 text-white text-xs rounded px-2 py-1.5 pointer-events-none shadow-md transform -translate-x-1/2 -translate-y-full transition-all duration-150"
      style={{ left: `${x}px`, top: `${y - 8}px` }}
    >
      <div className="font-semibold">{label}</div>
      <div>{value}</div>
    </div>
  )
}

// 1. Line/Area Chart Component
interface LineChartProps {
  data: Array<{ label: string; value: number }>
  height?: number
  color?: string
  fillColor?: string
  valuePrefix?: string
}

export function SVGLineChart({ data, height = 200, color = '#3B82F6', fillColor = 'rgba(59, 130, 246, 0.1)', valuePrefix = '' }: LineChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

  if (!data || data.length === 0) return <div className="text-gray-400 text-sm text-center py-8">No data</div>

  const paddingLeft = 50
  const paddingRight = 20
  const paddingTop = 20
  const paddingBottom = 30

  const width = 500 // Base width for coordinates calculation (SVG is viewBox responsive)
  const chartWidth = width - paddingLeft - paddingRight
  const chartHeight = height - paddingTop - paddingBottom

  const values = data.map(d => d.value)
  const maxValue = Math.max(...values, 100) * 1.15
  const minValue = 0

  const getX = (index: number) => {
    if (data.length <= 1) return paddingLeft + chartWidth / 2
    return paddingLeft + (index / (data.length - 1)) * chartWidth
  }

  const getY = (value: number) => {
    const range = maxValue - minValue
    const pct = (value - minValue) / range
    return paddingTop + chartHeight - pct * chartHeight
  }

  // Create path points
  const points = data.map((d, i) => ({
    x: getX(i),
    y: getY(d.value),
    label: d.label,
    value: d.value
  }))

  const linePath = points.reduce((path, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`
  }, '')

  const areaPath = points.length > 0 
    ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`
    : ''

  // Y Axis ticks
  const yTicks = 4
  const yAxisTicks = Array.from({ length: yTicks + 1 }).map((_, i) => {
    const val = minValue + (maxValue - minValue) * (i / yTicks)
    return { val, y: getY(val) }
  })

  const formatYLabel = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`
    return val.toFixed(0)
  }

  return (
    <div className="relative w-full h-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
        {/* Gridlines */}
        {yAxisTicks.map((tick, i) => (
          <g key={i}>
            <line 
              x1={paddingLeft} 
              y1={tick.y} 
              x2={width - paddingRight} 
              y2={tick.y} 
              stroke="#E5E7EB" 
              strokeWidth="1" 
              strokeDasharray="4 4"
            />
            <text 
              x={paddingLeft - 8} 
              y={tick.y + 4} 
              fill="#9CA3AF" 
              fontSize="10" 
              textAnchor="end"
            >
              {formatYLabel(tick.val)}
            </text>
          </g>
        ))}

        {/* Area Fill */}
        {areaPath && (
          <path 
            d={areaPath} 
            fill={fillColor} 
          />
        )}

        {/* Line Path */}
        {linePath && (
          <path 
            d={linePath} 
            fill="none" 
            stroke={color} 
            strokeWidth="2.5" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        )}

        {/* X Axis Labels */}
        {points.map((p, i) => (
          <text
            key={i}
            x={p.x}
            y={height - 8}
            fill="#9CA3AF"
            fontSize="10"
            textAnchor="middle"
          >
            {p.label}
          </text>
        ))}

        {/* Interactive Circles & Hover Area */}
        {points.map((p, i) => (
          <g key={i}>
            {/* Transparent hover target */}
            <circle
              cx={p.x}
              cy={p.y}
              r="15"
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
            {/* Visible circle */}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIndex === i ? '6' : '3.5'}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth="2"
              className="transition-all duration-150 pointer-events-none"
            />
          </g>
        ))}

        {/* Tooltip inside SVG */}
        {hoveredIndex !== null && (() => {
          const p = points[hoveredIndex]
          const tooltipWidth = 130
          const halfWidth = tooltipWidth / 2
          const boundedX = Math.max(halfWidth + 5, Math.min(width - halfWidth - 5, p.x))
          const arrowOffset = p.x - boundedX
          return (
            <g transform={`translate(${boundedX}, ${p.y - 12})`} className="pointer-events-none">
              <rect
                x="-65"
                y="-35"
                width="130"
                height="30"
                fill="#111827"
                rx="4"
                ry="4"
                opacity="0.95"
              />
              <text x="0" y="-20" fill="#FFFFFF" fontSize="9" fontWeight="600" textAnchor="middle">
                {p.label}
              </text>
              <text x="0" y="-8" fill="#60A5FA" fontSize="10" fontWeight="700" textAnchor="middle">
                {valuePrefix}{p.value.toLocaleString()}
              </text>
              <polygon points={`${arrowOffset - 4},-5 ${arrowOffset + 4},-5 ${arrowOffset},-1`} fill="#111827" opacity="0.95" />
            </g>
          )
        })()}
      </svg>
    </div>
  )
}

// 2. Bar Chart Component
interface BarChartProps {
  data: Array<{ label: string; value: number }>
  height?: number
  color?: string
  valuePrefix?: string
}

export function SVGBarChart({ data, height = 200, color = '#3B82F6', valuePrefix = '' }: BarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

  if (!data || data.length === 0) return <div className="text-gray-400 text-sm text-center py-8">No data</div>

  const paddingLeft = 50
  const paddingRight = 20
  const paddingTop = 20
  const paddingBottom = 30

  const width = 500
  const chartWidth = width - paddingLeft - paddingRight
  const chartHeight = height - paddingTop - paddingBottom

  const values = data.map(d => d.value)
  const maxValue = Math.max(...values, 100) * 1.15
  const minValue = 0

  const barCount = data.length
  const gapRatio = 0.4
  const totalBarWidth = chartWidth / barCount
  const barWidth = totalBarWidth * (1 - gapRatio)
  const barGap = totalBarWidth * gapRatio

  const getX = (index: number) => {
    return paddingLeft + index * totalBarWidth + barGap / 2
  }

  const getY = (value: number) => {
    const pct = value / maxValue
    return paddingTop + chartHeight - pct * chartHeight
  }

  // Y Axis ticks
  const yTicks = 4
  const yAxisTicks = Array.from({ length: yTicks + 1 }).map((_, i) => {
    const val = minValue + (maxValue - minValue) * (i / yTicks)
    return { val, y: getY(val) }
  })

  const formatYLabel = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`
    return val.toFixed(0)
  }

  return (
    <div className="relative w-full h-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
        {/* Gridlines */}
        {yAxisTicks.map((tick, i) => (
          <g key={i}>
            <line 
              x1={paddingLeft} 
              y1={tick.y} 
              x2={width - paddingRight} 
              y2={tick.y} 
              stroke="#E5E7EB" 
              strokeWidth="1" 
              strokeDasharray="4 4"
            />
            <text 
              x={paddingLeft - 8} 
              y={tick.y + 4} 
              fill="#9CA3AF" 
              fontSize="10" 
              textAnchor="end"
            >
              {formatYLabel(tick.val)}
            </text>
          </g>
        ))}

        {/* Bars */}
        {data.map((d, i) => {
          const x = getX(i)
          const y = getY(d.value)
          const barHeight = Math.max(2, paddingTop + chartHeight - y)
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill={hoveredIndex === i ? `${color}dd` : color}
                rx="3"
                ry="3"
                className="cursor-pointer transition-colors duration-150"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              <text
                x={x + barWidth / 2}
                y={height - 8}
                fill="#9CA3AF"
                fontSize="10"
                textAnchor="middle"
              >
                {d.label}
              </text>
            </g>
          )
        })}

        {/* Tooltip inside SVG */}
        {hoveredIndex !== null && (() => {
          const d = data[hoveredIndex]
          const barX = getX(hoveredIndex) + barWidth / 2
          const barY = getY(d.value)
          const tooltipWidth = 130
          const halfWidth = tooltipWidth / 2
          const boundedX = Math.max(halfWidth + 5, Math.min(width - halfWidth - 5, barX))
          const arrowOffset = barX - boundedX
          return (
            <g transform={`translate(${boundedX}, ${barY - 10})`} className="pointer-events-none">
              <rect
                x="-65"
                y="-35"
                width="130"
                height="30"
                fill="#111827"
                rx="4"
                ry="4"
                opacity="0.95"
              />
              <text x="0" y="-20" fill="#FFFFFF" fontSize="9" fontWeight="600" textAnchor="middle">
                {d.label}
              </text>
              <text x="0" y="-8" fill="#10B981" fontSize="10" fontWeight="700" textAnchor="middle">
                {valuePrefix}{d.value.toLocaleString()}
              </text>
              <polygon points={`${arrowOffset - 4},-5 ${arrowOffset + 4},-5 ${arrowOffset},-1`} fill="#111827" opacity="0.95" />
            </g>
          )
        })()}
      </svg>
    </div>
  )
}

// 3. Horizontal Progress-Bar Style Chart
interface HorizontalBarChartProps {
  data: Array<{ label: string; value: number }>
  valuePrefix?: string
}

export function SVGHorizontalBarChart({ data, valuePrefix = '' }: HorizontalBarChartProps) {
  if (!data || data.length === 0) return <div className="text-gray-400 text-sm text-center py-8">No data</div>

  const maxValue = Math.max(...data.map(d => d.value), 1)

  return (
    <div className="space-y-4">
      {data.map((item, idx) => {
        const percentage = Math.min(100, Math.max(3, (item.value / maxValue) * 100))
        return (
          <div key={idx} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-gray-700">{item.label}</span>
              <span className="text-gray-600 font-semibold">{valuePrefix}{item.value.toLocaleString()}</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-blue-600 h-full rounded-full transition-all duration-500 ease-out" 
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// 4. Donut / Pie Chart Component
interface DonutChartProps {
  data: Array<{ label: string; value: number; color?: string }>
  valuePrefix?: string
}

export function SVGDonutChart({ data, valuePrefix = '' }: DonutChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  if (!data || data.length === 0) return <div className="text-gray-400 text-sm text-center py-8">No data</div>

  const total = data.reduce((sum, item) => sum + item.value, 0)
  
  // Colors palette fallback
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#374151', '#06B6D4', '#F43F5E']

  const size = 150
  const center = size / 2
  const radius = 48
  const strokeWidth = 18
  const circumference = 2 * Math.PI * radius

  // Format total value for the center to avoid overlap
  const formatCenterValue = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(2)}M`
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k`
    return val.toLocaleString()
  }

  let accumulated = 0
  const segments = data.map((item, idx) => {
    const percentage = item.value / (total || 1)
    const strokeLength = percentage * circumference
    const strokeOffset = circumference - strokeLength
    const rotationOffset = (accumulated / 100) * circumference
    
    // Middle angle calculation (in degrees)
    const startAngle = (accumulated / 100) * 360
    const sweepAngle = percentage * 360
    const middleAngle = startAngle + sweepAngle / 2
    // Convert to radians (offset by -90 deg for standard math direction matching the SVG rotation)
    const angleRadians = ((middleAngle - 90) * Math.PI) / 180

    accumulated += percentage * 100
    const itemColor = item.color || colors[idx % colors.length]

    return {
      ...item,
      percentage,
      strokeLength,
      strokeOffset,
      rotationOffset,
      angleRadians,
      color: itemColor
    }
  })

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6 h-full w-full">
      {/* SVG Donut */}
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90 select-none">
          {segments.map((segment, idx) => (
            <circle
              key={idx}
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke={segment.color}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={segment.strokeOffset}
              transform={`rotate(${(segment.rotationOffset / circumference) * 360} ${center} ${center})`}
              className="cursor-pointer transition-all duration-150"
              style={{
                strokeWidth: hoveredIndex === idx ? strokeWidth + 3 : strokeWidth
              }}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
          ))}
        </svg>

        {/* Centered label - static to prevent overlap */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Total</span>
          <span className="text-xs font-bold text-gray-800 truncate max-w-[85px]">
            {valuePrefix}{formatCenterValue(total)}
          </span>
        </div>

        {/* Floating Tooltip outside the circle on hover */}
        {hoveredIndex !== null && segments[hoveredIndex] && (() => {
          const seg = segments[hoveredIndex]
          const dist = radius + strokeWidth / 2 + 12
          const tx = center + dist * Math.cos(seg.angleRadians)
          const ty = center + dist * Math.sin(seg.angleRadians)

          return (
            <div
              className="absolute z-20 bg-slate-900/95 text-[10px] rounded px-2 py-1 shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border border-slate-800 transition-all duration-100"
              style={{
                left: `${tx}px`,
                top: `${ty}px`,
              }}
            >
              <style>{`
                .donut-tooltip-text {
                  color: #ffffff !important;
                  -webkit-text-fill-color: #ffffff !important;
                }
                .donut-tooltip-value {
                  color: #e2e8f0 !important;
                  -webkit-text-fill-color: #e2e8f0 !important;
                }
              `}</style>
              <div className="flex items-center space-x-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="truncate max-w-[90px] donut-tooltip-text">{seg.label}</span>
              </div>
              <div className="text-[9px] donut-tooltip-value">
                {valuePrefix}{seg.value.toLocaleString()} ({((seg.value / (total || 1)) * 100).toFixed(1)}%)
              </div>
            </div>
          )
        })()}
      </div>

      {/* Legends */}
      <div className="flex-1 grid grid-cols-1 gap-1.5 min-w-[120px] max-w-[200px]">
        {segments.map((item, idx) => {
          const pct = (item.percentage * 100).toFixed(1)
          return (
            <div 
              key={idx} 
              className={`flex items-center justify-between p-1 rounded transition-all duration-150 border text-[11px] ${
                hoveredIndex === idx ? 'bg-gray-50 border-gray-100' : 'border-transparent'
              }`}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                <span className="font-medium text-gray-700 truncate">{item.label}</span>
              </div>
              <span className="text-gray-500 font-semibold ml-2 flex-shrink-0">{pct}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// 5. Dual Bar Chart (Grouped comparison, e.g. Income vs Expenses)
interface GroupedBarChartProps {
  data: Array<{ label: string; value1: number; value2: number }>
  label1: string
  label2: string
  color1?: string
  color2?: string
  valuePrefix?: string
  height?: number
}

export function SVGDualBarChart({
  data,
  label1,
  label2,
  color1 = '#10B981', // green
  color2 = '#EF4444', // red
  valuePrefix = '',
  height = 220
}: GroupedBarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<{ idx: number; bar: 1 | 2 } | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

  if (!data || data.length === 0) return <div className="text-gray-400 text-sm text-center py-8">No data</div>

  const paddingLeft = 50
  const paddingRight = 20
  const paddingTop = 25
  const paddingBottom = 30

  const width = 500
  const chartWidth = width - paddingLeft - paddingRight
  const chartHeight = height - paddingTop - paddingBottom

  const maxVal = Math.max(...data.map(d => Math.max(d.value1, d.value2)), 100) * 1.15
  const minVal = 0

  const barCount = data.length
  const groupGapRatio = 0.3
  const innerGap = 2
  const totalGroupWidth = chartWidth / barCount
  const usableWidth = totalGroupWidth * (1 - groupGapRatio)
  const barWidth = (usableWidth - innerGap) / 2
  const groupGap = totalGroupWidth * groupGapRatio

  const getX = (index: number, barNum: 1 | 2) => {
    const groupX = paddingLeft + index * totalGroupWidth + groupGap / 2
    return barNum === 1 ? groupX : groupX + barWidth + innerGap
  }

  const getY = (value: number) => {
    const pct = value / maxVal
    return paddingTop + chartHeight - pct * chartHeight
  }

  const formatYLabel = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`
    return val.toFixed(0)
  }

  // Y ticks
  const yTicks = 4
  const yAxisTicks = Array.from({ length: yTicks + 1 }).map((_, i) => {
    const val = minVal + (maxVal - minVal) * (i / yTicks)
    return { val, y: getY(val) }
  })

  return (
    <div className="relative w-full h-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
        {/* Gridlines */}
        {yAxisTicks.map((tick, i) => (
          <g key={i}>
            <line 
              x1={paddingLeft} 
              y1={tick.y} 
              x2={width - paddingRight} 
              y2={tick.y} 
              stroke="#E5E7EB" 
              strokeWidth="1" 
              strokeDasharray="4 4"
            />
            <text 
              x={paddingLeft - 8} 
              y={tick.y + 4} 
              fill="#9CA3AF" 
              fontSize="10" 
              textAnchor="end"
            >
              {formatYLabel(tick.val)}
            </text>
          </g>
        ))}

        {/* Groups */}
        {data.map((d, i) => {
          const x1 = getX(i, 1)
          const y1 = getY(d.value1)
          const h1 = Math.max(2, paddingTop + chartHeight - y1)

          const x2 = getX(i, 2)
          const y2 = getY(d.value2)
          const h2 = Math.max(2, paddingTop + chartHeight - y2)

          return (
            <g key={i}>
              {/* Bar 1 */}
              <rect
                x={x1}
                y={y1}
                width={barWidth}
                height={h1}
                fill={hoveredIndex?.idx === i && hoveredIndex?.bar === 1 ? `${color1}dd` : color1}
                rx="2"
                ry="2"
                className="cursor-pointer transition-colors duration-150"
                onMouseEnter={() => setHoveredIndex({ idx: i, bar: 1 })}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* Bar 2 */}
              <rect
                x={x2}
                y={y2}
                width={barWidth}
                height={h2}
                fill={hoveredIndex?.idx === i && hoveredIndex?.bar === 2 ? `${color2}dd` : color2}
                rx="2"
                ry="2"
                className="cursor-pointer transition-colors duration-150"
                onMouseEnter={() => setHoveredIndex({ idx: i, bar: 2 })}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* Group label */}
              <text
                x={paddingLeft + i * totalGroupWidth + totalGroupWidth / 2}
                y={height - 8}
                fill="#9CA3AF"
                fontSize="10"
                textAnchor="middle"
              >
                {d.label}
              </text>
            </g>
          )
        })}

        {/* Tooltip inside SVG */}
        {hoveredIndex !== null && (() => {
          const isBar1 = hoveredIndex.bar === 1
          const barX = getX(hoveredIndex.idx, hoveredIndex.bar) + barWidth / 2
          const barY = getY(isBar1 ? data[hoveredIndex.idx].value1 : data[hoveredIndex.idx].value2)
          const labelText = `${data[hoveredIndex.idx].label} - ${isBar1 ? label1 : label2}`
          const valText = `${valuePrefix}${(isBar1 ? data[hoveredIndex.idx].value1 : data[hoveredIndex.idx].value2).toLocaleString()}`
          
          const tooltipWidth = 150
          const halfWidth = tooltipWidth / 2
          const boundedX = Math.max(halfWidth + 5, Math.min(width - halfWidth - 5, barX))
          const arrowOffset = barX - boundedX
          
          return (
            <g transform={`translate(${boundedX}, ${barY - 10})`} className="pointer-events-none">
              <rect
                x="-75"
                y="-35"
                width="150"
                height="30"
                fill="#111827"
                rx="4"
                ry="4"
                opacity="0.95"
              />
              <text x="0" y="-20" fill="#FFFFFF" fontSize="9" fontWeight="600" textAnchor="middle">
                {labelText}
              </text>
              <text x="0" y="-8" fill="#10B981" fontSize="10" fontWeight="700" textAnchor="middle">
                {valText}
              </text>
              <polygon points={`${arrowOffset - 4},-5 ${arrowOffset + 4},-5 ${arrowOffset},-1`} fill="#111827" opacity="0.95" />
            </g>
          )
        })()}
      </svg>

      {/* Legends */}
      <div className="absolute top-1 right-2 flex space-x-3 text-xxs font-medium text-gray-500 bg-white bg-opacity-70 px-1.5 py-0.5 rounded shadow-sm">
        <div className="flex items-center space-x-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color1 }} />
          <span>{label1}</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color2 }} />
          <span>{label2}</span>
        </div>
      </div>
    </div>
  )
}
