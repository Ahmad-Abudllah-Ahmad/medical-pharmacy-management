import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get('dateRange') || 'month'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    console.log('Purchase Report API - Params:', { dateRange, startDate, endDate })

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

    console.log('Date filter:', dateFilter)

    // Fetch purchase data with related information
    const purchases = await prisma.purchase.findMany({
      where: {
        ...dateFilter
      },
      include: {
        supplier: true,
        purchaseItems: {
          include: {
            medicine: true,
            batch: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    console.log(`Found ${purchases.length} purchases`)

    // Calculate summary statistics
    const totalPurchases = purchases.length
    const totalAmount = purchases.reduce((sum, purchase) => sum + purchase.totalAmount, 0)
    const totalItems = purchases.reduce((sum, purchase) => 
      sum + purchase.purchaseItems.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    )

    // Calculate supplier statistics
    const supplierStats = purchases.reduce((acc, purchase) => {
      const supplierId = purchase.supplier.id
      const supplierName = purchase.supplier.name
      
      if (!acc[supplierId]) {
        acc[supplierId] = {
          id: supplierId,
          name: supplierName,
          totalPurchases: 0,
          totalAmount: 0,
          totalItems: 0
        }
      }
      
      acc[supplierId].totalPurchases += 1
      acc[supplierId].totalAmount += purchase.totalAmount
      acc[supplierId].totalItems += purchase.purchaseItems.reduce((sum, item) => sum + item.quantity, 0)
      
      return acc
    }, {} as Record<string, any>)

    const topSuppliers = Object.values(supplierStats)
      .sort((a: any, b: any) => b.totalAmount - a.totalAmount)
      .slice(0, 10)

    // Calculate period breakdowns
    const periods = {
      daily: { purchases: 0, amount: 0, items: 0 },
      weekly: { purchases: 0, amount: 0, items: 0 },
      monthly: { purchases: 0, amount: 0, items: 0 }
    }

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    purchases.forEach(purchase => {
      const purchaseDate = new Date(purchase.createdAt)
      const purchaseItems = purchase.purchaseItems.reduce((sum, item) => sum + item.quantity, 0)
      
      if (purchaseDate >= todayStart) {
        periods.daily.purchases += 1
        periods.daily.amount += purchase.totalAmount
        periods.daily.items += purchaseItems
      }
      
      if (purchaseDate >= weekStart) {
        periods.weekly.purchases += 1
        periods.weekly.amount += purchase.totalAmount
        periods.weekly.items += purchaseItems
      }
      
      if (purchaseDate >= monthStart) {
        periods.monthly.purchases += 1
        periods.monthly.amount += purchase.totalAmount
        periods.monthly.items += purchaseItems
      }
    })

    // Get individual purchase entries for medicines
    const purchaseEntries: any[] = []
    
    purchases.forEach(purchase => {
      purchase.purchaseItems.forEach(item => {
        purchaseEntries.push({
          id: `${purchase.id}-${item.id}`,
          medicineName: item.medicine.name,
          quantity: item.quantity,
          totalAmount: item.total,
          purchaseDate: purchase.createdAt,
          invoiceNo: purchase.invoiceNo,
          supplierName: purchase.supplier.name,
          rate: item.rate,
          gstAmount: item.gstAmount
        })
      })
    })

    // Sort by purchase date (most recent first) and limit to top entries
    const topMedicines = purchaseEntries
      .sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime())
      .slice(0, 20) // Show top 20 recent purchases

    const reportData = {
      summary: {
        totalPurchases,
        totalAmount,
        totalItems,
        averageOrderValue: totalPurchases > 0 ? totalAmount / totalPurchases : 0
      },
      periods,
      topSuppliers,
      topMedicines,
      dateRange: {
        start: dateFilter.createdAt?.gte || null,
        end: dateFilter.createdAt?.lte || dateFilter.createdAt?.lt || null,
        type: dateRange
      },
      purchaseCount: totalPurchases
    }

    console.log('Purchase report data generated:', {
      totalPurchases,
      totalAmount,
      topSuppliersCount: topSuppliers.length,
      topMedicinesCount: topMedicines.length
    })

    return NextResponse.json({
      success: true,
      data: reportData
    })

  } catch (error) {
    console.error('Error generating purchase report:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate purchase report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
