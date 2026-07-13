import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get('dateRange') || 'month'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    console.log('Supplier Report API - Params:', { dateRange, startDate, endDate })

    // Calculate date range
    let dateFilter: any = {}
    const now = new Date()
    
    switch (dateRange) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        dateFilter = {
          createdAt: {
            gte: today,
            lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
          }
        }
        break
      case 'week':
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        dateFilter = {
          createdAt: {
            gte: weekStart,
            lte: now
          }
        }
        break
      case 'month':
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        dateFilter = {
          createdAt: {
            gte: monthStart,
            lte: now
          }
        }
        break
      case 'quarter':
        const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        dateFilter = {
          createdAt: {
            gte: quarterStart,
            lte: now
          }
        }
        break
      case 'year':
        const yearStart = new Date(now.getFullYear(), 0, 1)
        dateFilter = {
          createdAt: {
            gte: yearStart,
            lte: now
          }
        }
        break
      case 'custom':
        if (startDate && endDate) {
          dateFilter = {
            createdAt: {
              gte: new Date(startDate),
              lte: new Date(new Date(endDate).getTime() + 24 * 60 * 60 * 1000 - 1)
            }
          }
        }
        break
    }

    // Fetch all suppliers with their purchase data
    const suppliers = await prisma.supplier.findMany({
      include: {
        purchases: {
          where: {
            ...dateFilter
          },
          include: {
            purchaseItems: {
              include: {
                medicine: true,
                batch: true
              }
            }
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    console.log(`Found ${suppliers.length} suppliers`)

    // Calculate supplier statistics
    const supplierStats = suppliers.map(supplier => {
      const supplierPurchases = supplier.purchases
      const totalOrders = supplierPurchases.length
      const totalAmount = supplierPurchases.reduce((sum, purchase) => sum + purchase.totalAmount, 0)
      const totalItems = supplierPurchases.reduce((sum, purchase) => 
        sum + purchase.purchaseItems.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
      )

      // Calculate average order value
      const averageOrderValue = totalOrders > 0 ? totalAmount / totalOrders : 0

      // Find last purchase date
      const lastPurchase = supplierPurchases.length > 0 ? 
        new Date(Math.max(...supplierPurchases.map(purchase => new Date(purchase.createdAt).getTime()))) : null

      // Calculate days since last purchase
      const daysSinceLastPurchase = lastPurchase ? 
        Math.floor((now.getTime() - lastPurchase.getTime()) / (1000 * 60 * 60 * 24)) : null

      // Calculate current stock value from this supplier's purchases
      const currentStockValue = supplier.purchases.reduce((sum, purchase) => {
        return sum + purchase.purchaseItems.reduce((itemSum, item) => {
          return itemSum + (item.batch.quantity * item.batch.purchasePrice)
        }, 0)
      }, 0)

      // Get most purchased medicines from this supplier
      const medicineStats = {}
      supplierPurchases.forEach(purchase => {
        purchase.purchaseItems.forEach(item => {
          const medicineId = item.medicine.id
          const medicineName = item.medicine.name
          
          if (!medicineStats[medicineId]) {
            medicineStats[medicineId] = {
              name: medicineName,
              quantity: 0,
              amount: 0,
              orders: 0
            }
          }
          
          medicineStats[medicineId].quantity += item.quantity
          medicineStats[medicineId].amount += item.total
          medicineStats[medicineId].orders += 1
        })
      })

      const topMedicines = Object.values(medicineStats)
        .sort((a: any, b: any) => b.amount - a.amount)
        .slice(0, 5)

      // Calculate payment analysis (assuming payment terms and status)
      const paymentAnalysis = {
        totalDue: totalAmount, // Simplified - in real scenario, you'd track payments
        overdue: 0, // Would need payment tracking
        onTime: totalOrders // Simplified
      }

      // Performance rating based on various factors
      let performanceScore = 0
      if (totalOrders > 0) performanceScore += 20
      if (totalAmount > 10000) performanceScore += 20
      if (daysSinceLastPurchase !== null && daysSinceLastPurchase < 30) performanceScore += 20
      if (averageOrderValue > 5000) performanceScore += 20
      if (currentStockValue > 0) performanceScore += 20

      let performanceRating = 'Poor'
      if (performanceScore >= 80) performanceRating = 'Excellent'
      else if (performanceScore >= 60) performanceRating = 'Good'
      else if (performanceScore >= 40) performanceRating = 'Average'

      return {
        id: supplier.id,
        name: supplier.name,
        contact: supplier.contactPerson,
        email: supplier.email,
        address: supplier.address,
        totalOrders,
        totalAmount,
        totalItems,
        averageOrderValue,
        lastPurchase,
        daysSinceLastPurchase,
        currentStockValue,
        topMedicines,
        paymentAnalysis,
        performanceScore,
        performanceRating,
        registrationDate: supplier.createdAt
      }
    })

    // Filter suppliers who had transactions in the selected period
    const activeSuppliers = supplierStats.filter(supplier => supplier.totalOrders > 0)

    // Top suppliers by different metrics
    const topByRevenue = [...activeSuppliers]
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 10)

    const topByOrders = [...activeSuppliers]
      .sort((a, b) => b.totalOrders - a.totalOrders)
      .slice(0, 10)

    const topByPerformance = [...activeSuppliers]
      .sort((a, b) => b.performanceScore - a.performanceScore)
      .slice(0, 10)

    // Supplier performance distribution
    const performanceDistribution = {
      excellent: activeSuppliers.filter(s => s.performanceRating === 'Excellent').length,
      good: activeSuppliers.filter(s => s.performanceRating === 'Good').length,
      average: activeSuppliers.filter(s => s.performanceRating === 'Average').length,
      poor: activeSuppliers.filter(s => s.performanceRating === 'Poor').length
    }

    // Payment analysis summary
    const paymentSummary = {
      totalDue: activeSuppliers.reduce((sum, s) => sum + s.paymentAnalysis.totalDue, 0),
      totalOverdue: activeSuppliers.reduce((sum, s) => sum + s.paymentAnalysis.overdue, 0),
      onTimePayments: activeSuppliers.reduce((sum, s) => sum + s.paymentAnalysis.onTime, 0)
    }

    // Geographic distribution
    const locationStats = {}
    activeSuppliers.forEach(supplier => {
      if (supplier.address) {
        const city = supplier.address.split(',').pop()?.trim() || 'Unknown'
        if (!locationStats[city]) {
          locationStats[city] = {
            city,
            suppliers: 0,
            totalAmount: 0,
            orders: 0
          }
        }
        locationStats[city].suppliers++
        locationStats[city].totalAmount += supplier.totalAmount
        locationStats[city].orders += supplier.totalOrders
      }
    })

    const topLocations = Object.values(locationStats)
      .sort((a: any, b: any) => b.totalAmount - a.totalAmount)
      .slice(0, 10)

    // Monthly purchase trends
    const monthlyTrends = {}
    const last12Months: string[] = []
    
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthKey = month.toISOString().slice(0, 7)
      monthlyTrends[monthKey] = {
        month: month.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        suppliers: 0,
        orders: 0,
        amount: 0
      }
      last12Months.push(monthKey)
    }

    suppliers.forEach(supplier => {
      supplier.purchases?.forEach((purchase: any) => {
        const purchaseMonth = new Date(purchase.createdAt).toISOString().slice(0, 7)
        if (monthlyTrends[purchaseMonth]) {
          monthlyTrends[purchaseMonth].orders += 1
          monthlyTrends[purchaseMonth].amount += purchase.totalAmount
        }
      })
    })

    // Count unique suppliers per month
    last12Months.forEach(month => {
      const suppliersInMonth = new Set()
      suppliers.forEach(supplier => {
        supplier.purchases?.forEach((purchase: any) => {
          const purchaseMonth = new Date(purchase.createdAt).toISOString().slice(0, 7)
          if (purchaseMonth === month) {
            suppliersInMonth.add(supplier.id)
          }
        })
      })
      monthlyTrends[month].suppliers = suppliersInMonth.size
    })

    const monthlyData = last12Months.map(month => monthlyTrends[month])

    const reportData = {
      summary: {
        totalSuppliers: suppliers.length,
        activeSuppliers: activeSuppliers.length,
        totalPurchaseAmount: activeSuppliers.reduce((sum, s) => sum + s.totalAmount, 0),
        totalOrders: activeSuppliers.reduce((sum, s) => sum + s.totalOrders, 0),
        averageOrderValue: activeSuppliers.length > 0 ? 
          activeSuppliers.reduce((sum, s) => sum + s.totalAmount, 0) / 
          activeSuppliers.reduce((sum, s) => sum + s.totalOrders, 0) : 0,
        currentStockValue: activeSuppliers.reduce((sum, s) => sum + s.currentStockValue, 0)
      },
      topByRevenue,
      topByOrders,
      topByPerformance,
      performanceDistribution,
      paymentSummary,
      topLocations,
      monthlyData,
      dateRange: {
        start: dateFilter.createdAt?.gte || null,
        end: dateFilter.createdAt?.lte || dateFilter.createdAt?.lt || null,
        type: dateRange
      }
    }

    console.log('Supplier report data generated:', {
      totalSuppliers: suppliers.length,
      activeSuppliers: activeSuppliers.length,
      totalAmount: reportData.summary.totalPurchaseAmount
    })

    return NextResponse.json({
      success: true,
      data: reportData
    })

  } catch (error) {
    console.error('Error generating supplier report:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate supplier report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
